import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { cn } from './cn.js'
import { IconButton } from './icon-button.js'
import { useText } from './locale.js'
import { getFocusableElements, trapFocusKeyDown, type OpenChangeDetail, type OpenChangeReason } from './overlay-stack.js'
import { useOverlayManager } from './provider.js'

export type AdaptivePanelProps = {
  title: string
  /** Controlled open state. Omit to use defaultOpen/uncontrolled mode. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (next: boolean, detail: OpenChangeDetail) => void
  children: ReactNode
  footer?: ReactNode
  side?: 'left' | 'right'
  mobilePlacement?: 'bottom' | 'side'
  breakpoint?: number
  width?: number
  boundsRef?: RefObject<HTMLElement | null>
  closeOnOutsideClick?: boolean
  className?: string
}

function AdaptivePanel({
  title,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
  footer,
  side = 'right',
  mobilePlacement = 'bottom',
  breakpoint = 720,
  width = 360,
  boundsRef,
  closeOnOutsideClick = true,
  className,
}: AdaptivePanelProps) {
  const text = useText()
  const overlayManager = useOverlayManager()
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen
  const [mode, setMode] = useState<'inline' | 'overlay'>('inline')
  const hostRef = useRef<HTMLDivElement | null>(null)
  const surfaceRef = useRef<HTMLElement | null>(null)
  const overlayId = useId()
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const backdropDownRef = useRef(false)
  const onOpenChangeRef = useRef(onOpenChange)
  const openRef = useRef(open)

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
  }, [onOpenChange])

  useEffect(() => {
    openRef.current = open
  }, [open])

  useLayoutEffect(() => {
    let observer: ResizeObserver | null = null
    let observedTarget: HTMLElement | null = null
    let raf = 0
    let disposed = false

    const bindTarget = () => {
      const nextTarget = boundsRef?.current ?? hostRef.current
      if (nextTarget === observedTarget) return nextTarget
      observer?.disconnect()
      observer = null
      observedTarget = nextTarget
      if (nextTarget && typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(scheduleMeasure)
        observer.observe(nextTarget)
      }
      return nextTarget
    }

    const measure = () => {
      if (disposed) return
      // Re-resolve on every measure: an ancestor's boundsRef is attached after this
      // component's layout effect and may later point to a different element.
      const target = bindTarget()
      if (!target) return
      const measured = target.getBoundingClientRect().width
      if (measured <= 0) return
      const nextMode = measured < breakpoint ? 'overlay' : 'inline'
      setMode(prev => (prev === nextMode ? prev : nextMode))
    }

    const scheduleMeasure = () => {
      if (disposed) return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }

    bindTarget()
    // Microtask runs after all commit-phase refs are attached and before first paint.
    queueMicrotask(measure)
    scheduleMeasure()
    window.addEventListener('resize', scheduleMeasure)

    // Track late ref attachment or ref target swaps that never resize the old target.
    const doc = hostRef.current?.ownerDocument
    let mutationObserver: MutationObserver | null = null
    if (doc?.body && typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(scheduleMeasure)
      mutationObserver.observe(doc.body, { childList: true, subtree: true })
    }

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      observer?.disconnect()
      mutationObserver?.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
    }
  }, [boundsRef, breakpoint])

  const requestOpenChange = useCallback(
    (next: boolean, reason: OpenChangeReason) => {
      if (next === openRef.current) return
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChangeRef.current?.(next, { reason })
    },
    [isControlled],
  )

  const isOverlay = open && mode === 'overlay'

  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    return () => {
      const previous = previousFocusRef.current
      previousFocusRef.current = null
      if (previous && previous.isConnected) previous.focus()
    }
  }, [open])

  useEffect(() => {
    if (!isOverlay) return
    const surface = surfaceRef.current
    if (!surface) return
    overlayManager.pushOverlay(overlayId)
    overlayManager.lockBodyScroll(overlayId)

    const raf = requestAnimationFrame(() => {
      if (!surface.contains(document.activeElement)) {
        const target = getFocusableElements(surface)[0] ?? surface
        target.focus()
      }
    })

    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault()
        event.stopPropagation()
        requestOpenChange(false, 'escape')
        return
      }
      trapFocusKeyDown(event, surface)
    }

    const onFocusIn = (event: FocusEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (target && !surface.contains(target)) {
        const fallback = getFocusableElements(surface)[0] ?? surface
        fallback.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('focusin', onFocusIn, true)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('focusin', onFocusIn, true)
      overlayManager.popOverlay(overlayId)
      overlayManager.unlockBodyScroll(overlayId)
    }
  }, [overlayManager, isOverlay, overlayId, requestOpenChange])

  const handleBackdropPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    backdropDownRef.current = event.target === event.currentTarget
  }

  const handleBackdropPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const startedOutside = backdropDownRef.current
    backdropDownRef.current = false
    if (closeOnOutsideClick && startedOutside && event.target === event.currentTarget) {
      requestOpenChange(false, 'outside')
    }
  }

  return (
    <div
      ref={hostRef}
      className={cn('wii-adaptive-panel-host', className)}
      data-mode={mode}
      data-open={open ? 'true' : 'false'}
      style={{ '--wii-adaptive-panel-width': `${width}px` } as CSSProperties}
    >
      {open && (
        <>
          <div
            aria-hidden="true"
            className="wii-adaptive-panel-backdrop"
            data-mode={mode}
            data-placement={mobilePlacement}
            onPointerDown={handleBackdropPointerDown}
            onPointerUp={handleBackdropPointerUp}
          />
          <aside
            ref={surfaceRef}
            role={isOverlay ? 'dialog' : 'complementary'}
            aria-modal={isOverlay ? 'true' : undefined}
            aria-label={title}
            tabIndex={-1}
            data-wii-adaptive-panel=""
            data-mode={mode}
            data-side={side}
            data-placement={mobilePlacement}
            className="wii-adaptive-panel-surface"
          >
            <header className="wii-adaptive-panel-header">
              <strong className="wii-adaptive-panel-title">{title}</strong>
              <IconButton
                size="xs"
                variant="ghost"
                aria-label={text('closePanel')}
                onClick={() => requestOpenChange(false, 'close')}
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </IconButton>
            </header>
            <div className="wii-adaptive-panel-body">{children}</div>
            {footer && <footer className="wii-adaptive-panel-footer">{footer}</footer>}
          </aside>
        </>
      )}
    </div>
  )
}

export { AdaptivePanel }
