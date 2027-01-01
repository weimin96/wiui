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
  type ReactElement,
  type ReactNode,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
import { assignRef, cn } from './cn.js'
import { usePresence } from './presence.js'
import { type OpenChangeHandler, type OpenChangeReason } from './overlay-stack.js'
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
        triggerRef.current?.focus()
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
  sideOffset?: number
}

function PopoverContent({
  sideOffset = 6,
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

  useEffect(() => {
    if (!open) return
    overlayManager.pushOverlay(overlayId)
    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchorRect = triggerRef.current?.getBoundingClientRect()
      const floating = contentRef.current
      // Position the final, untransformed border box. Entrance scaling changes
      // getBoundingClientRect without triggering ResizeObserver when it settles.
      if (!anchorRect) return
      const next = computeFloatingPosition(
        anchorRect,
        {
          width: floating?.offsetWidth || 240,
          height: floating?.offsetHeight || 120,
        },
        { width: window.innerWidth, height: window.innerHeight },
        { preferredSide: 'bottom', align: 'start', sideOffset, padding: 8, direction: dir },
      )
      setPos(next)
    }
    const raf = requestAnimationFrame(update)
    const observer =
      contentRef.current && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(update)
        : null
    if (contentRef.current && observer) observer.observe(contentRef.current)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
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

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, open, overlayId, triggerRef, sideOffset, requestOpenChange, dir])

  if (!presence.mounted) return null

  return (
    <UIPortal>
      <div
        {...props}
        ref={contentRef}
        id={contentId}
        role="dialog"
        data-wii-popover=""
        data-side={pos.side}
        data-state={presence.state}
        className={cn('wii-popover', className)}
        style={{
          position: 'fixed',
          top: `${pos.top}px`,
          left: `${pos.left}px`,
          maxHeight: `${pos.maxHeight}px`,
          overflowY: 'auto',
          transformOrigin: pos.transformOrigin,
          zIndex: 110 + layerIndex * 10,
          ...style,
        }}
      >
        {children}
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
