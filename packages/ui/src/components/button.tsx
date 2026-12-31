import {
  createContext,
  useContext,
  useEffect,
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
  size?: ButtonSize
  shape?: ButtonShape
  fullWidth?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  loading?: boolean
  /** Optional text shown alongside the spinner while loading. */
  loadingText?: ReactNode
  spinnerDelay?: number
  /** Marks a toggle button as pressed (sets aria-pressed and data-pressed). */
  pressed?: boolean
  /** Keeps the button focusable (for Tooltip/disabledReason) while preventing activation. */
  softDisabled?: boolean
  /** Render styles and behavior onto the single child element (e.g. a router Link). */
  asChild?: boolean
  /** Value identifier when used inside a selectable ButtonGroup. */
  groupValue?: string
}

export function Button({
  type = 'button',
  variant: variantProp,
  size: sizeProp,
  shape,
  fullWidth = false,
  leftIcon,
  rightIcon,
  loading = false,
  loadingText,
  spinnerDelay = 150,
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

  useEffect(() => {
    if (!loading) {
      return
    }
    if (spinnerDelay <= 0) {
      const id = setTimeout(() => setShowSpinner(true), 0)
      return () => {
        clearTimeout(id)
        setShowSpinner(false)
      }
    }
    const timer = setTimeout(() => setShowSpinner(true), spinnerDelay)
    return () => {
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
    'data-size': size,
    'data-shape': shape,
    'data-full-width': fullWidth ? '' : undefined,
    'data-loading': loading ? '' : undefined,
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
