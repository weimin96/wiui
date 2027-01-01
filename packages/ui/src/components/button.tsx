import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { cn } from './cn.js'
import { Slot } from './slot.js'

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'
export type ButtonShape = 'pill' | 'rounded' | 'square'

export type ButtonGroupContextValue = {
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  softDisabled?: boolean
  value?: string
  onSelectValue?: (val: string) => void
}

export const ButtonGroupContext = createContext<ButtonGroupContextValue | null>(null)

export type ButtonProps = Omit<ComponentPropsWithRef<'button'>, 'type'> & {
  type?: 'button' | 'submit' | 'reset'
  variant?: ButtonVariant
  /** Inverted neutral emphasis only affects primary buttons. */
  tone?: 'brand' | 'neutral'
  /** Logical alignment for a full-width or fixed-width action. */
  align?: 'start' | 'center' | 'end'
  size?: ButtonSize
  shape?: ButtonShape
  fullWidth?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  loading?: boolean
  /** Optional text shown alongside the spinner while loading. */
  loadingText?: ReactNode
  spinnerDelay?: number
  /** Brief activation feedback for one explicitly marked data-wii-feedback-icon. */
  feedback?: 'rotate'
  /** Marks a toggle button as pressed (sets aria-pressed and data-pressed). */
  pressed?: boolean
  /** Keeps the button focusable (for Tooltip/disabledReason) while preventing activation. */
  softDisabled?: boolean
  /** Render styles and behavior onto the single child element (e.g. a router Link). */
  asChild?: boolean
  /** Value identifier when used inside a selectable ButtonGroup. */
  groupValue?: string
}

type RotateFeedbackRun = { cancel: () => void; finished: Promise<void> }

/** A real activation may be synchronous. Feedback is purely decorative and
 * must never hold up the action, change loading, or imply completion. */
function startRotateFeedback(button: HTMLElement): RotateFeedbackRun | null {
  const targets = button.querySelectorAll('[data-wii-feedback-icon]')
  if (targets.length !== 1) return null
  const glyph = targets[0]!
  const view = glyph.ownerDocument.defaultView
  if (!view || typeof glyph.animate !== 'function') return null
  const scope = glyph.closest('[data-wii]')
  if (scope?.getAttribute('data-wii-motion') === 'reduced') return null
  const media = typeof view.matchMedia === 'function'
    ? ['(prefers-reduced-motion: reduce)', '(forced-colors: active)'].map(query => view.matchMedia(query)) : []
  if (media.some(query => query.matches)) return null
  const style = view.getComputedStyle(glyph)
  const scaleText = style.getPropertyValue('--wii-motion-scale').trim()
  const scale = scaleText ? Number(scaleText) : 1
  const duration = 520 * scale
  if (!Number.isFinite(duration) || duration <= 0) return null
  let animation: Animation
  try {
    // Individual rotate preserves the icon's existing CSS transform. A
    // finished animation has no fill mode, so the exact original style returns.
    animation = glyph.animate([
      { rotate: '0deg', transformOrigin: 'center' },
      { rotate: '360deg', transformOrigin: 'center' },
    ], { duration, easing: style.getPropertyValue('--wii-ease-standard').trim() || 'ease-out' })
  } catch {
    // Unsupported/custom visual styling cannot prevent the underlying action.
    return null
  }
  let resolveFinished!: () => void
  const finished = new Promise<void>(resolve => { resolveFinished = resolve })
  let disposed = false
  let observer: MutationObserver | null = null
  const cleanup = (cancel: boolean) => {
    if (disposed) return
    disposed = true
    for (const query of media) query.removeEventListener?.('change', onPreferenceChange)
    observer?.disconnect()
    animation.removeEventListener('finish', onFinished)
    animation.removeEventListener('cancel', onFinished)
    try {
      if (cancel) animation.cancel()
    } catch {
      // A visual cleanup failure must not affect the pending action.
    } finally {
      resolveFinished()
    }
  }
  const onFinished = () => cleanup(false)
  const onPreferenceChange = () => {
    const currentScale = view.getComputedStyle(glyph).getPropertyValue('--wii-motion-scale').trim()
    if (scope?.getAttribute('data-wii-motion') === 'reduced' || media.some(query => query.matches) || (currentScale && Number(currentScale) <= 0)) cleanup(true)
  }
  animation.addEventListener('finish', onFinished)
  animation.addEventListener('cancel', onFinished)
  for (const query of media) query.addEventListener?.('change', onPreferenceChange)
  if (scope && typeof view.MutationObserver === 'function') {
    observer = new view.MutationObserver(onPreferenceChange)
    observer.observe(scope, { attributes: true, attributeFilter: ['data-wii-motion', 'style'] })
  }
  return { cancel: () => cleanup(true), finished }
}

export function Button({
  type = 'button',
  variant: variantProp,
  tone,
  align,
  size: sizeProp,
  shape,
  fullWidth = false,
  leftIcon,
  rightIcon,
  loading = false,
  loadingText,
  spinnerDelay = 150,
  feedback,
  disabled: disabledProp = false,
  softDisabled: softDisabledProp = false,
  pressed: pressedProp,
  asChild = false,
  groupValue,
  className,
  children,
  onClick,
  onKeyDown,
  ref,
  ...props
}: ButtonProps) {
  const group = useContext(ButtonGroupContext)
  const variant = variantProp ?? group?.variant ?? 'secondary'
  const size = sizeProp ?? group?.size ?? 'md'
  const disabled = disabledProp || Boolean(group?.disabled)
  const softDisabled = softDisabledProp || Boolean(group?.softDisabled)
  const isGroupSelected = groupValue !== undefined && group?.value !== undefined ? group.value === groupValue : undefined
  const pressed = pressedProp ?? isGroupSelected

  const [showSpinner, setShowSpinner] = useState(false)
  const feedbackRun = useRef<RotateFeedbackRun | null>(null)
  const stopFeedback = useCallback(() => {
    feedbackRun.current?.cancel()
    feedbackRun.current = null
  }, [])

  useEffect(() => feedback ? stopFeedback : undefined, [feedback, stopFeedback])
  useEffect(() => {
    // Hosts may also set native disabled while loading. An already accepted
    // activation must still finish its turn before handing off to the spinner.
    // Independent disablement (including after loading) cancels feedback.
    if (feedback && ((disabled && !loading) || softDisabled)) stopFeedback()
  }, [feedback, disabled, softDisabled, loading, stopFeedback])

  useEffect(() => {
    if (!loading) return
    const activation = feedbackRun.current
    let active = true
    const show = () => { if (active) setShowSpinner(true) }
    const timer = setTimeout(() => {
      // Let a one-shot icon finish its full turn before swapping it for a real
      // pending spinner. Loading/disabled semantics and the request are already
      // active; only the visual handoff waits. Completion cancels this handoff.
      if (activation) void activation.finished.then(show)
      else show()
    }, Math.max(0, spinnerDelay))
    return () => {
      active = false
      clearTimeout(timer)
      setShowSpinner(false)
    }
  }, [loading, spinnerDelay])

  const isBlocked = disabled || softDisabled || loading

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isBlocked) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (feedback === 'rotate') {
      stopFeedback()
      try {
        const run = startRotateFeedback(event.currentTarget)
        feedbackRun.current = run
        if (run) void run.finished.then(() => {
          if (feedbackRun.current === run) feedbackRun.current = null
        })
      } catch {
        // Optional animation must never prevent the accepted click.
      }
    }
    const doc = event.currentTarget.ownerDocument
    if (event.detail > 0 && doc.activeElement === doc.body) {
      event.currentTarget.focus({ preventScroll: true })
    }
    if (groupValue !== undefined && group?.onSelectValue) {
      group.onSelectValue(groupValue)
    }
    onClick?.(event)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (isBlocked && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    onKeyDown?.(event)
  }

  const sharedDataProps = {
    'aria-busy': loading || props['aria-busy'] || undefined,
    'aria-disabled': loading || softDisabled || (asChild && disabled) ? true : props['aria-disabled'],
    'aria-pressed': pressed !== undefined ? pressed : props['aria-pressed'],
    'data-wii-button': '',
    'data-variant': variant,
    'data-tone': tone,
    'data-align': align,
    'data-size': size,
    'data-shape': shape,
    'data-full-width': fullWidth ? '' : undefined,
    'data-loading': loading ? '' : undefined,
    'data-feedback': feedback,
    'data-pressed': pressed || props['aria-pressed'] === true ? '' : undefined,
    'data-disabled': isBlocked ? '' : undefined,
    'data-soft-disabled': softDisabled ? '' : undefined,
    className: cn('wii-button', className),
  }

  if (asChild) {
    return (
      <Slot
        {...(props as Record<string, unknown>)}
        {...sharedDataProps}
        tabIndex={disabled ? -1 : props.tabIndex}
        ref={ref as Ref<HTMLElement>}
        onClick={handleClick as unknown as (e: MouseEvent<HTMLElement>) => void}
        onKeyDown={handleKeyDown as unknown as (e: KeyboardEvent<HTMLElement>) => void}
      >
        {children}
      </Slot>
    )
  }

  const showLoadingOverlay = loading && showSpinner

  return (
    <button
      {...props}
      ref={ref}
      type={type}
      disabled={disabled}
      {...sharedDataProps}
      onMouseDown={event => {
        props.onMouseDown?.(event)
        // WebKit blurs a focused button on a second mouse press.
        if (event.button === 0 && event.currentTarget === event.currentTarget.ownerDocument.activeElement) {
          event.preventDefault()
        }
      }}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <span className="wii-button-content" data-hidden={showLoadingOverlay ? '' : undefined}>
        {leftIcon !== undefined && <span className="wii-button-icon" aria-hidden="true">{leftIcon}</span>}
        {children}
        {rightIcon !== undefined && <span className="wii-button-icon" aria-hidden="true">{rightIcon}</span>}
      </span>
      {showLoadingOverlay && (
        <span className="wii-button-loading-layer" aria-hidden={loadingText ? undefined : true}>
          <span className="wii-button-spinner" aria-hidden="true" data-wii-spinner="" />
          {loadingText !== undefined && <span className="wii-button-loading-text">{loadingText}</span>}
        </span>
      )}
    </button>
  )
}
