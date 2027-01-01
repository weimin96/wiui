import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { assignRef, cn } from './cn.js'
import { UIPortal } from './provider.js'

let lastClosedAt = 0

export function resetTooltipGroupTimingForTest() {
  lastClosedAt = 0
}

type TooltipContextValue = {
  open: boolean
  disabled: boolean
  contentId: string
  triggerRef: React.RefObject<HTMLElement | null>
  setTriggerEl: (node: HTMLElement | null) => void
  openWithDelay: () => void
  openImmediately: () => void
  scheduleClose: () => void
  cancelClose: () => void
  closeFromEscape: () => void
  resetEscapeSuppress: () => void
}

const TooltipContext = createContext<TooltipContextValue | null>(null)

function useTooltipContext(name: string) {
  const ctx = useContext(TooltipContext)
  if (!ctx) throw new Error(`${name} must be used inside Tooltip.Root`)
  return ctx
}

export type TooltipRootProps = {
  children: ReactNode
  delayDuration?: number
  skipDelayDuration?: number
  disabled?: boolean
}

function TooltipRoot({
  children,
  delayDuration = 400,
  skipDelayDuration = 80,
  disabled = false,
}: TooltipRootProps) {
  const [open, setOpen] = useState(false)
  const contentId = useId()
  const triggerRef = useRef<HTMLElement | null>(null)
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const suppressedByEscapeRef = useRef(false)

  const clearTimers = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const closeNow = useCallback(() => {
    clearTimers()
    setOpen(prev => {
      if (prev) lastClosedAt = Date.now()
      return false
    })
  }, [clearTimers])

  useEffect(() => {
    if (disabled && open) {
      const id = setTimeout(() => closeNow(), 0)
      return () => clearTimeout(id)
    }
  }, [disabled, open, closeNow])

  useEffect(() => clearTimers, [clearTimers])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        suppressedByEscapeRef.current = true
        closeNow()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, closeNow])

  const openWithDelay = useCallback(() => {
    if (disabled || suppressedByEscapeRef.current) return
    clearTimers()
    const warm = Date.now() - lastClosedAt < 600
    const delay = warm ? skipDelayDuration : delayDuration
    openTimerRef.current = setTimeout(() => {
      setOpen(true)
    }, delay)
  }, [disabled, clearTimers, delayDuration, skipDelayDuration])

  const openImmediately = useCallback(() => {
    if (disabled || suppressedByEscapeRef.current) return
    clearTimers()
    setOpen(true)
  }, [disabled, clearTimers])

  const scheduleClose = useCallback(() => {
    clearTimers()
    closeTimerRef.current = setTimeout(() => {
      closeNow()
    }, 80)
  }, [clearTimers, closeNow])

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const closeFromEscape = useCallback(() => {
    suppressedByEscapeRef.current = true
    closeNow()
  }, [closeNow])

  const resetEscapeSuppress = useCallback(() => {
    suppressedByEscapeRef.current = false
  }, [])

  const setTriggerEl = useCallback((node: HTMLElement | null) => {
    triggerRef.current = node
  }, [])

  return (
    <TooltipContext.Provider
      value={{
        open: !disabled && open,
        disabled,
        contentId,
        triggerRef,
        setTriggerEl,
        openWithDelay,
        openImmediately,
        scheduleClose,
        cancelClose,
        closeFromEscape,
        resetEscapeSuppress,
      }}
    >
      {children}
    </TooltipContext.Provider>
  )
}

export type TooltipTriggerProps = {
  children: ReactElement<Record<string, unknown>>
}

function TooltipTrigger({ children }: TooltipTriggerProps) {
  const ctx = useTooltipContext('Tooltip.Trigger')

  if (!isValidElement(children)) {
    return children
  }

  const childProps = children.props as Record<string, unknown>

  const existingRef = childProps.ref
  const setRef = (node: HTMLElement | null) => {
    ctx.setTriggerEl(node)
    assignRef(existingRef, node)
  }

  const existingDescription = childProps['aria-describedby']
  // A tooltip supplements, rather than replaces, the trigger's permanent
  // instructions. Preserve the original attribute verbatim while closed.
  const tooltipDescription = ctx.open
    ? [...new Set([...(typeof existingDescription === 'string' ? existingDescription.split(/\s+/).filter(Boolean) : []), ctx.contentId])].join(' ')
    : existingDescription

  return cloneElement(children, {
    ref: setRef,
    'aria-describedby': tooltipDescription,
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== 'touch') {
        ctx.openWithDelay()
      }
      ;(childProps.onPointerEnter as ((e: PointerEvent<HTMLElement>) => void) | undefined)?.(event)
    },
    onPointerLeave: (event: PointerEvent<HTMLElement>) => {
      ctx.resetEscapeSuppress()
      ctx.scheduleClose()
      ;(childProps.onPointerLeave as ((e: PointerEvent<HTMLElement>) => void) | undefined)?.(event)
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      ctx.openImmediately()
      ;(childProps.onFocus as ((e: FocusEvent<HTMLElement>) => void) | undefined)?.(event)
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      ctx.resetEscapeSuppress()
      ctx.scheduleClose()
      ;(childProps.onBlur as ((e: FocusEvent<HTMLElement>) => void) | undefined)?.(event)
    },
  })
}

export type TooltipContentProps = ComponentPropsWithRef<'div'> & {
  sideOffset?: number
}

function TooltipContent({
  sideOffset = 6,
  className,
  style,
  children,
  ...props
}: TooltipContentProps) {
  const ctx = useTooltipContext('Tooltip.Content')
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 })

  useEffect(() => {
    if (!ctx.open || !ctx.triggerRef.current) return
    const update = () => {
      const rect = ctx.triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const left = Math.max(8, Math.min(window.innerWidth - 8, rect.left + rect.width / 2))
      const top = Math.max(8, rect.top - sideOffset)
      setCoords({ top, left })
    }
    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [ctx.open, ctx.triggerRef, sideOffset])

  if (!ctx.open) return null

  return (
    <UIPortal>
      <div
        {...props}
        id={ctx.contentId}
        role="tooltip"
        data-wii-tooltip=""
        data-state="open"
        className={cn('wii-tooltip', className)}
        style={{
          position: 'fixed',
          top: `${coords.top}px`,
          left: `${coords.left}px`,
          transform: 'translate(-50%, -100%)',
          ...style,
        }}
        onPointerEnter={() => ctx.cancelClose()}
        onPointerLeave={() => ctx.scheduleClose()}
      >
        {children}
      </div>
    </UIPortal>
  )
}

export const Tooltip = {
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Content: TooltipContent,
}

export type OverflowTooltipProps = {
  text: string
  lines?: number
  className?: string
}

export function OverflowTooltip({ text, lines = 1, className }: OverflowTooltipProps) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const [truncated, setTruncated] = useState(false)

  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const isOverflow =
      lines <= 1
        ? el.scrollWidth > el.clientWidth + 1
        : el.scrollHeight > el.clientHeight + 1
    setTruncated(isOverflow)
  }, [lines])

  useEffect(() => {
    const raf = requestAnimationFrame(measure)
    const el = ref.current
    let observer: ResizeObserver | null = null
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(el)
    }
    let active = true
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(() => {
        if (active) measure()
      })
    }
    return () => {
      active = false
      cancelAnimationFrame(raf)
      observer?.disconnect()
    }
  }, [text, measure])

  const clampStyle =
    lines > 1
      ? ({
          display: '-webkit-box',
          WebkitLineClamp: lines,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        } as const)
      : undefined

  return (
    <Tooltip.Root disabled={!truncated}>
      <Tooltip.Trigger>
        <span
          ref={ref}
          tabIndex={truncated ? 0 : undefined}
          data-wii-overflow-text=""
          data-truncated={truncated ? '' : undefined}
          className={cn(lines <= 1 ? 'wii-truncate' : 'wii-line-clamp', className)}
          style={clampStyle}
        >
          {text}
        </span>
      </Tooltip.Trigger>
      <Tooltip.Content>{text}</Tooltip.Content>
    </Tooltip.Root>
  )
}
