import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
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
  closeImmediately: () => void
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
  delayDuration = 650,
  skipDelayDuration = 250,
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
        closeImmediately: closeNow,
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

function TooltipContent(props: TooltipContentProps) {
  const ctx = useTooltipContext('Tooltip.Content')
  if (!ctx.open) return null
  return <TooltipContentPortal {...props} />
}

// Measure the actual tooltip before choosing placement. The CSS box has an
// intrinsic, viewport-capped width, independent of space to the anchor's right.
function TooltipContentPortal({
  sideOffset = 6,
  className,
  style,
  children,
  ref,
  ...props
}: TooltipContentProps) {
  const { triggerRef, contentId, cancelClose, scheduleClose, closeImmediately } = useTooltipContext('Tooltip.Content')
  const floatingRef = useRef<HTMLDivElement | null>(null)
  const [position, setPosition] = useState<FloatingPositionResult | null>(null)
  const setRef = useCallback((node: HTMLDivElement | null) => {
    floatingRef.current = node
    assignRef(ref, node)
  }, [ref])

  useLayoutEffect(() => {
    const floating = floatingRef.current
    const anchor = triggerRef.current
    const view = floating?.ownerDocument.defaultView
    if (!floating || !anchor || !view) return

    const padding = 8
    const maximumHeight = 256
    let intersects = true
    let queuedFrame: number | null = null
    let lastAnchor: DOMRect | null = null
    let lastAnchorVisible = true

    const update = () => {
      if (!anchor.isConnected || triggerRef.current !== anchor) {
        closeImmediately()
        return
      }
      const rect = anchor.getBoundingClientRect()
      lastAnchor = rect
      const visual = view.visualViewport
      const viewport = { width: visual?.width ?? view.innerWidth, height: visual?.height ?? view.innerHeight }
      const offsetX = visual?.offsetLeft ?? 0
      const offsetY = visual?.offsetTop ?? 0
      const anchorStyle = view.getComputedStyle(anchor)
      lastAnchorVisible = anchor.isConnected && anchorStyle.visibility === 'visible' && anchorStyle.display !== 'none'
      if (!intersects || !lastAnchorVisible || rect.right < offsetX || rect.bottom < offsetY ||
        rect.left > offsetX + viewport.width || rect.top > offsetY + viewport.height) {
        setPosition(null)
        return
      }

      // A scoped portal may be inside a translated/scaled fixed containing
      // block. Convert the measured box to viewport coordinates, then convert
      // the placement back to that block's CSS coordinates.
      let box = floating.getBoundingClientRect()
      let css = view.getComputedStyle(floating)
      const scaleX = box.width / (parseFloat(css.width) || box.width) || 1
      const scaleY = box.height / (parseFloat(css.height) || box.height) || 1
      floating.style.setProperty('--wii-tooltip-viewport-width', `${viewport.width / scaleX}px`)
      floating.style.setProperty('--wii-tooltip-viewport-height', `${viewport.height / scaleY}px`)
      box = floating.getBoundingClientRect()
      css = view.getComputedStyle(floating)

      const originX = box.left - (parseFloat(css.left) || 0) * scaleX
      const originY = box.top - (parseFloat(css.top) || 0) * scaleY
      const heightLimit = Math.max(1, Math.min(maximumHeight * scaleY, viewport.height - 2 * padding))
      const intrinsicHeight = Math.min(heightLimit, Math.max(box.height, floating.scrollHeight * scaleY))
      const next = computeFloatingPosition(
        {
          top: rect.top - offsetY, bottom: rect.bottom - offsetY,
          left: rect.left - offsetX, right: rect.right - offsetX,
          width: rect.width, height: rect.height,
        },
        { width: box.width, height: intrinsicHeight },
        viewport,
        { preferredSide: 'top', align: 'center', sideOffset, padding },
      )
      const measured: FloatingPositionResult = {
        ...next,
        top: (next.top + offsetY - originY) / scaleY,
        left: (next.left + offsetX - originX) / scaleX,
        maxHeight: Math.min(next.maxHeight, heightLimit) / scaleY,
      }
      setPosition(prev =>
        prev && prev.side === measured.side &&
        Math.abs(prev.top - measured.top) < 0.25 &&
        Math.abs(prev.left - measured.left) < 0.25 &&
        Math.abs(prev.maxHeight - measured.maxHeight) < 0.25
          ? prev : measured)
    }

    // Capture scroll in nested containers; visualViewport events account for
    // browser zoom/pan. Size changes and clipping are observed while open.
    const schedule = () => {
      if (queuedFrame !== null) return
      queuedFrame = view.requestAnimationFrame(() => {
        queuedFrame = null
        update()
      })
    }
    const resizeObserver = typeof view.ResizeObserver === 'undefined' ? null : new view.ResizeObserver(schedule)
    resizeObserver?.observe(anchor)
    resizeObserver?.observe(floating)
    const intersectionObserver = typeof view.IntersectionObserver === 'undefined'
      ? null : new view.IntersectionObserver(([entry]) => {
        if (!entry) return
        intersects = entry.isIntersecting
        schedule()
      })
    intersectionObserver?.observe(anchor)
    const visual = view.visualViewport
    view.addEventListener('resize', schedule)
    view.addEventListener('scroll', schedule, true)
    visual?.addEventListener('resize', schedule)
    visual?.addEventListener('scroll', schedule)
    // A normal tooltip is non-interactive and must not eat clicks aimed at
    // nearby controls. Keep it hoverable by observing the pointer's geometry
    // rather than requiring the tooltip to be the pointer-event target.
    let overTooltip = false
    const onPointerMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType === 'touch') return
      const rect = floating.getBoundingClientRect()
      const inside = view.getComputedStyle(floating).visibility === 'visible' &&
        event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom
      if (inside) cancelClose()
      else if (overTooltip && !(event.target instanceof view.Node && anchor.contains(event.target))) scheduleClose()
      overTooltip = inside
    }
    const onOutsidePress = (event: globalThis.PointerEvent) => {
      const target = event.target
      if (target instanceof view.Node && !anchor.contains(target) && !floating.contains(target)) closeImmediately()
    }
    view.addEventListener('pointermove', onPointerMove, true)
    view.addEventListener('pointerdown', onOutsidePress, true)
    // A position-only shift (such as a moving toolbar) need not resize either
    // box. Track its rect while the tooltip is open, without state churn.
    let trackingFrame: number | null = null
    const trackAnchor = () => {
      if (!anchor.isConnected || triggerRef.current !== anchor) {
        closeImmediately()
        return
      }
      const rect = anchor.getBoundingClientRect()
      const anchorStyle = view.getComputedStyle(anchor)
      const visible = anchor.isConnected && anchorStyle.visibility === 'visible' && anchorStyle.display !== 'none'
      if (!lastAnchor || rect.x !== lastAnchor.x || rect.y !== lastAnchor.y ||
        rect.width !== lastAnchor.width || rect.height !== lastAnchor.height ||
        visible !== lastAnchorVisible) schedule()
      trackingFrame = view.requestAnimationFrame(trackAnchor)
    }
    update()
    trackingFrame = view.requestAnimationFrame(trackAnchor)

    return () => {
      if (queuedFrame !== null) view.cancelAnimationFrame(queuedFrame)
      if (trackingFrame !== null) view.cancelAnimationFrame(trackingFrame)
      resizeObserver?.disconnect()
      intersectionObserver?.disconnect()
      view.removeEventListener('resize', schedule)
      view.removeEventListener('scroll', schedule, true)
      visual?.removeEventListener('resize', schedule)
      visual?.removeEventListener('scroll', schedule)
      view.removeEventListener('pointermove', onPointerMove, true)
      view.removeEventListener('pointerdown', onOutsidePress, true)
    }
  }, [triggerRef, cancelClose, scheduleClose, closeImmediately, sideOffset])

  return (
    <UIPortal>
      <div
        {...props}
        ref={setRef}
        id={contentId}
        role="tooltip"
        data-wii-tooltip=""
        data-state="open"
        data-side={position?.side}
        className={cn('wii-tooltip', className)}
        style={{
          position: 'fixed',
          top: `${position?.top ?? 0}px`,
          left: `${position?.left ?? 0}px`,
          maxHeight: position ? `${position.maxHeight}px` : undefined,
          transformOrigin: position?.transformOrigin,
          visibility: position ? undefined : 'hidden',
          ...style,
        }}
        onPointerEnter={() => cancelClose()}
        onPointerLeave={() => scheduleClose()}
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
