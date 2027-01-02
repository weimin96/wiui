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
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
import { assignRef, cn } from './cn.js'
import { usePresence } from './presence.js'
import { getFocusableElements, returnOverlayFocus, type OpenChangeHandler, type OpenChangeReason } from './overlay-stack.js'
import { useLocale } from './locale.js'
import { useOverlayManager, UIPortal } from './provider.js'

type PopoverContextValue = {
  open: boolean
  overlayId: string
  contentId: string
  triggerRef: React.RefObject<HTMLElement | null>
  setTriggerEl: (el: HTMLElement | null) => void
  requestOpenChange: (next: boolean, reason: OpenChangeReason, restoreFocus?: boolean) => void
}

const PopoverContext = createContext<PopoverContextValue | null>(null)

function usePopoverContext(name: string) {
  const ctx = useContext(PopoverContext)
  if (!ctx) throw new Error(`${name} must be used inside Popover.Root`)
  return ctx
}

export type PopoverRootProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: OpenChangeHandler
  children: ReactNode
}

function PopoverRoot({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
}: PopoverRootProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const overlayId = useId()
  const contentId = useId()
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
    (next: boolean, reason: OpenChangeReason, restoreFocus = false) => {
      if (next === openRef.current) return
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChangeRef.current?.(next, { reason })
      if (!next && restoreFocus) {
        returnOverlayFocus(triggerRef.current)
      }
    },
    [isControlled],
  )

  return (
    <PopoverContext.Provider
      value={{ open, overlayId, contentId, triggerRef, setTriggerEl, requestOpenChange }}
    >
      {children}
    </PopoverContext.Provider>
  )
}

function PopoverTrigger({ children }: { children: ReactElement<Record<string, unknown>> }) {
  const ctx = usePopoverContext('Popover.Trigger')
  if (!isValidElement(children)) return children
  const childProps = children.props as Record<string, unknown>
  const existingRef = childProps.ref
  return cloneElement(children, {
    ref: (node: HTMLElement | null) => {
      ctx.setTriggerEl(node)
      assignRef(existingRef, node)
    },
    'aria-expanded': ctx.open,
    'aria-controls': ctx.open ? ctx.contentId : undefined,
    onClick: (event: MouseEvent<HTMLElement>) => {
      ;(childProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented) {
        ctx.requestOpenChange(!ctx.open, 'trigger')
      }
    },
  })
}

export type PopoverContentProps = ComponentPropsWithRef<'div'> & {
  side?: 'top' | 'bottom'
  align?: 'start' | 'center' | 'end'
  sideOffset?: number
  collisionPadding?: number
  /** Measure vertical boundaries against this element, retaining the trigger's inline edges. */
  verticalAnchorRef?: React.RefObject<HTMLElement | null>
  /** Dismiss when focus moves away from both trigger and content. */
  closeOnFocusOutside?: boolean
}

function PopoverContent({
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  collisionPadding = 8,
  verticalAnchorRef,
  closeOnFocusOutside = false,
  ref,
  className,
  style,
  children,
  ...props
}: PopoverContentProps) {
  const { dir } = useLocale()
  const overlayManager = useOverlayManager()
  const { open, overlayId, contentId, triggerRef, requestOpenChange } =
    usePopoverContext('Popover.Content')
  const contentRef = useRef<HTMLDivElement | null>(null)
  const presence = usePresence(open, contentRef)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 400,
    transformOrigin: 'top left',
  })
  const [layerIndex, setLayerIndex] = useState(0)

  const frameRef = useRef<HTMLDivElement | null>(null)
  const setContentRef = useCallback((node: HTMLDivElement | null) => {
    contentRef.current = node
    assignRef(ref, node)
  }, [ref])

  useLayoutEffect(() => {
    const anchor = triggerRef.current
    const panel = contentRef.current
    const frame = frameRef.current
    const view = panel?.ownerDocument.defaultView
    if (!open || !anchor || !panel || !frame || !view) return
    const vertical = verticalAnchorRef?.current ?? anchor
    const visual = view.visualViewport
    const padding = Math.max(0, collisionPadding)
    let raf: number | undefined
    const update = () => {
      // The fixed frame stays unanimated. Measure its containing block once in
      // viewport coordinates, independently of the panel's entrance transform.
      const frameBox = frame.getBoundingClientRect()
      const sx = (frameBox.width / frame.offsetWidth) || 1
      const sy = (frameBox.height / frame.offsetHeight) || 1
      const ox = visual?.offsetLeft ?? 0
      const oy = visual?.offsetTop ?? 0
      const viewport = { width: visual?.width ?? view.innerWidth, height: visual?.height ?? view.innerHeight }
      const horizontal = anchor.getBoundingClientRect()
      const bounds = vertical.getBoundingClientRect()
      panel.style.setProperty('--wii-popover-available-width', `${Math.max(0, viewport.width - 2 * padding) / sx}px`)
      const next = computeFloatingPosition(
        { top: bounds.top - oy, bottom: bounds.bottom - oy, height: bounds.height,
          left: horizontal.left - ox, right: horizontal.right - ox, width: horizontal.width },
        { width: (panel.offsetWidth || 240) * sx, height: (Math.max(panel.offsetHeight, panel.scrollHeight) || 120) * sy },
        viewport,
        { preferredSide: side, align, sideOffset, padding, direction: dir },
      )
      setPos({ ...next, left: (next.left + ox - frameBox.left) / sx,
        top: (next.top + oy - frameBox.top) / sy, maxHeight: Math.min(next.maxHeight, Math.max(0, viewport.height - 2 * padding)) / sy })
    }
    const schedule = () => {
      if (raf === undefined) raf = view.requestAnimationFrame(() => { raf = undefined; update() })
    }
    const observer = typeof view.ResizeObserver === 'undefined' ? null : new view.ResizeObserver(schedule)
    observer?.observe(anchor)
    if (vertical !== anchor) observer?.observe(vertical)
    observer?.observe(panel)
    observer?.observe(frame)
    view.addEventListener('scroll', schedule, true)
    view.addEventListener('resize', schedule)
    visual?.addEventListener('scroll', schedule)
    visual?.addEventListener('resize', schedule)
    update()
    return () => {
      if (raf !== undefined) view.cancelAnimationFrame(raf)
      observer?.disconnect()
      view.removeEventListener('scroll', schedule, true)
      view.removeEventListener('resize', schedule)
      visual?.removeEventListener('scroll', schedule)
      visual?.removeEventListener('resize', schedule)
    }
  }, [open, triggerRef, verticalAnchorRef, side, align, sideOffset, collisionPadding, dir])

  useEffect(() => {
    const doc = contentRef.current?.ownerDocument
    if (!open || !doc) return
    overlayManager.pushOverlay(overlayId)
    setLayerIndex(overlayManager.getOverlayIndex(overlayId))

    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      if (closeOnFocusOutside && event.key === 'Tab' && !event.shiftKey &&
        triggerRef.current?.contains(doc.activeElement) && contentRef.current) {
        const panel = contentRef.current
        const first = getFocusableElements(panel)[0] ?? (panel.tabIndex >= 0 ? panel : null)
        if (first) { event.preventDefault(); first.focus(); return }
      }
      if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault()
        event.stopPropagation()
        requestOpenChange(false, 'escape', true)
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (!target) return
      if (contentRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      requestOpenChange(false, 'outside')
    }

    const onFocusIn = (event: FocusEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (target && !contentRef.current?.contains(target) && !triggerRef.current?.contains(target))
        requestOpenChange(false, 'outside')
    }

    doc.addEventListener('keydown', onKeyDown, true)
    doc.addEventListener('pointerdown', onPointerDown, true)
    if (closeOnFocusOutside) doc.addEventListener('focusin', onFocusIn, true)
    return () => {
      doc.removeEventListener('keydown', onKeyDown, true)
      doc.removeEventListener('pointerdown', onPointerDown, true)
      doc.removeEventListener('focusin', onFocusIn, true)
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, open, overlayId, triggerRef, requestOpenChange, closeOnFocusOutside])

  if (!presence.mounted) return null

  return (
    <UIPortal>
      <div ref={frameRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: style?.zIndex ?? 110 + layerIndex * 10 }}>
        <div
          {...props}
          ref={setContentRef}
          id={contentId}
          role="dialog"
          inert={!open || props.inert}
          aria-hidden={!open || props['aria-hidden']}
          data-wii-popover=""
          data-side={pos.side}
          data-state={presence.state}
          className={cn('wii-popover', className)}
          style={{
            position: 'absolute',
            pointerEvents: open ? 'auto' : 'none',
            top: `${pos.top}px`,
            left: `${pos.left}px`,
            maxHeight: `${pos.maxHeight}px`,
            overflowY: 'auto',
            transformOrigin: pos.transformOrigin,
            ...style,
          }}
        >
          {children}
        </div>
      </div>
    </UIPortal>
  )
}

function PopoverClose({ children }: { children: ReactElement<Record<string, unknown>> }) {
  const { requestOpenChange } = usePopoverContext('Popover.Close')
  if (!isValidElement(children)) return children
  const childProps = children.props as Record<string, unknown>
  return cloneElement(children, {
    onClick: (event: MouseEvent<HTMLElement>) => {
      ;(childProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented) {
        requestOpenChange(false, 'close', true)
      }
    },
  })
}

export const Popover = {
  Root: PopoverRoot,
  Trigger: PopoverTrigger,
  Content: PopoverContent,
  Close: PopoverClose,
}
