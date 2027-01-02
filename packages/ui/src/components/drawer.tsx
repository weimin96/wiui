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
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { assignRef, cn } from './cn.js'
import { isPrimaryPointerDown } from './interaction-helpers.js'
import { usePresence } from './presence.js'
import { getFocusableElements, returnOverlayFocus, trapFocusKeyDown, type OpenChangeHandler, type OpenChangeReason } from './overlay-stack.js'
import { useOverlayManager, ModalPortal } from './provider.js'

export type DrawerSide = 'right' | 'left' | 'bottom'

type DrawerContextValue = {
  open: boolean
  side: DrawerSide
  overlayId: string
  titleId: string
  triggerRef: React.RefObject<HTMLElement | null>
  setTriggerEl: (el: HTMLElement | null) => void
  requestOpenChange: (next: boolean, reason: OpenChangeReason) => void
}

const DrawerContext = createContext<DrawerContextValue | null>(null)

function useDrawerContext(name: string) {
  const ctx = useContext(DrawerContext)
  if (!ctx) throw new Error(`${name} must be used inside Drawer.Root`)
  return ctx
}

export type DrawerRootProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: OpenChangeHandler
  side?: DrawerSide
  children: ReactNode
}

function DrawerRoot({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  side = 'right',
  children,
}: DrawerRootProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const overlayId = useId()
  const titleId = useId()
  const triggerRef = useRef<HTMLElement | null>(null)
  const openRef = useRef(open)
  const onOpenChangeRef = useRef(onOpenChange)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
  }, [onOpenChange])

  const setTriggerEl = useCallback((el: HTMLElement | null) => {
    triggerRef.current = el
  }, [])

  const requestOpenChange = useCallback(
    (next: boolean, reason: OpenChangeReason) => {
      if (next === openRef.current) return
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChangeRef.current?.(next, { reason })
    },
    [isControlled],
  )

  return (
    <DrawerContext.Provider
      value={{ open, side, overlayId, titleId, triggerRef, setTriggerEl, requestOpenChange }}
    >
      {children}
    </DrawerContext.Provider>
  )
}

function DrawerTrigger({ children }: { children: ReactElement<Record<string, unknown>> }) {
  const ctx = useDrawerContext('Drawer.Trigger')
  if (!isValidElement(children)) return children
  const childProps = children.props as Record<string, unknown>
  const existingRef = childProps.ref
  return cloneElement(children, {
    ref: (node: HTMLElement | null) => {
      ctx.setTriggerEl(node)
      assignRef(existingRef, node)
    },
    'aria-haspopup': 'dialog',
    'aria-expanded': ctx.open,
    onClick: (event: MouseEvent<HTMLElement>) => {
      ;(childProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented) {
        ctx.requestOpenChange(true, 'trigger')
      }
    },
  })
}

function DrawerContent({ className, style, children, ...props }: ComponentPropsWithRef<'div'>) {
  const overlayManager = useOverlayManager()
  const { open, side, overlayId, titleId, triggerRef, requestOpenChange } =
    useDrawerContext('Drawer.Content')
  const contentRef = useRef<HTMLDivElement | null>(null)
  const presence = usePresence(open, contentRef)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const backdropDownRef = useRef(false)
  const dragStartYRef = useRef<{ pointerId: number; startY: number } | null>(null)
  const [dragOffsetY, setDragOffsetY] = useState(0)
  const [layerIndex, setLayerIndex] = useState(0)

  useEffect(() => {
    if (!open) return
    const doc = contentRef.current?.ownerDocument ?? document
    previousFocusRef.current =
      triggerRef.current ?? (doc.activeElement as HTMLElement | null)

    overlayManager.pushOverlay(overlayId)
    overlayManager.lockBodyScroll(overlayId)
    const raf = requestAnimationFrame(() => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const container = contentRef.current
      if (!container) return
      overlayManager.registerModalIsolation(overlayId, container)
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = getFocusableElements(container)[0] ?? container
      target.focus()
    })

    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault()
        event.stopPropagation()
        requestOpenChange(false, 'escape')
        return
      }
      if (contentRef.current) {
        trapFocusKeyDown(event, contentRef.current)
      }
    }

    const onFocusIn = (event: FocusEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const container = contentRef.current
      const target = event.target as Node | null
      if (!container || !target || container.contains(target)) return
      const fallback = getFocusableElements(container)[0] ?? container
      fallback.focus()
    }

    doc.addEventListener('keydown', onKeyDown, true)
    doc.addEventListener('focusin', onFocusIn, true)
    return () => {
      const wasTop = overlayManager.isTopOverlay(overlayId)
      cancelAnimationFrame(raf)
      doc.removeEventListener('keydown', onKeyDown, true)
      doc.removeEventListener('focusin', onFocusIn, true)
      overlayManager.unregisterModalIsolation(overlayId)
      overlayManager.popOverlay(overlayId)
      overlayManager.unlockBodyScroll(overlayId)
      const restore = previousFocusRef.current
      if (wasTop) returnOverlayFocus(restore)
    }
  }, [overlayManager, open, overlayId, triggerRef, requestOpenChange])

  if (!presence.mounted) return null

  const handleContentPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (side !== 'bottom') return
    if (!isPrimaryPointerDown(event)) return
    const target = event.target as HTMLElement | null
    if (target?.closest('button, a, input, textarea, select')) return
    const body = contentRef.current?.querySelector<HTMLElement>('[data-wii-drawer-body]')
    // Scroll takes priority over swipe-to-dismiss when body is scrolled down
    if (body && body.contains(target) && body.scrollTop > 0) return
    dragStartYRef.current = { pointerId: event.pointerId, startY: event.clientY }
  }

  const handleContentPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStartYRef.current
    if (!start || start.pointerId !== event.pointerId) return
    const delta = Math.max(0, event.clientY - start.startY)
    setDragOffsetY(delta)
  }

  const handleContentPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStartYRef.current
    if (!start || start.pointerId !== event.pointerId) return
    const delta = Math.max(0, event.clientY - start.startY)
    dragStartYRef.current = null
    setDragOffsetY(0)
    if (delta >= 96) {
      requestOpenChange(false, 'close')
    }
  }

  const zIndex = 100 + layerIndex * 10

  return (
    <ModalPortal id={overlayId}>
      <div
        className="wii-drawer-backdrop"
        data-wii-drawer-backdrop=""
        data-side={side}
        data-state={presence.state}
        style={{ zIndex }}
        onPointerDown={e => {
          backdropDownRef.current = e.target === e.currentTarget
        }}
        onPointerUp={e => {
          const startedOutside = backdropDownRef.current
          backdropDownRef.current = false
          if (startedOutside && e.target === e.currentTarget && overlayManager.isTopOverlay(overlayId)) {
            requestOpenChange(false, 'outside')
          }
        }}
      >
        <div
          {...props}
          ref={contentRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          data-wii-drawer=""
          data-side={side}
          data-state={presence.state}
          className={cn('wii-drawer', className)}
          style={{
            transform: dragOffsetY > 0 ? `translateY(${dragOffsetY}px)` : undefined,
            ...style,
          }}
          onPointerDown={handleContentPointerDown}
          onPointerMove={handleContentPointerMove}
          onPointerUp={handleContentPointerUp}
          onPointerCancel={() => {
            dragStartYRef.current = null
            setDragOffsetY(0)
          }}
        >
          {side === 'bottom' && <div className="wii-drawer-handle" aria-hidden="true" />}
          {children}
        </div>
      </div>
    </ModalPortal>
  )
}

function DrawerHeader({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} data-wii-drawer-header="" className={cn('wii-dialog-header', className)} />
}

function DrawerTitle({ className, ...props }: ComponentPropsWithRef<'h2'>) {
  const { titleId } = useDrawerContext('Drawer.Title')
  return <h2 {...props} id={titleId} data-wii-drawer-title="" className={cn('wii-dialog-title', className)} />
}

function DrawerBody({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} data-wii-drawer-body="" className={cn('wii-dialog-body', className)} />
}

function DrawerFooter({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} data-wii-drawer-footer="" className={cn('wii-dialog-footer', className)} />
}

function DrawerClose({ children }: { children: ReactElement<Record<string, unknown>> }) {
  const { requestOpenChange } = useDrawerContext('Drawer.Close')
  if (!isValidElement(children)) return children
  const childProps = children.props as Record<string, unknown>
  return cloneElement(children, {
    onClick: (event: MouseEvent<HTMLElement>) => {
      ;(childProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented) {
        requestOpenChange(false, 'close')
      }
    },
  })
}

export const Drawer = {
  Root: DrawerRoot,
  Trigger: DrawerTrigger,
  Content: DrawerContent,
  Header: DrawerHeader,
  Title: DrawerTitle,
  Body: DrawerBody,
  Footer: DrawerFooter,
  Close: DrawerClose,
}
