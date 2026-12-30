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
import { assignRef, cn } from './cn.js'
import {
  getOverlayIndex,
  isTopOverlay,
  popOverlay,
  pushOverlay,
  type OpenChangeHandler,
  type OpenChangeReason,
} from './overlay-stack.js'
import { UIPortal } from './provider.js'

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
  const { open, overlayId, contentId, triggerRef, requestOpenChange } =
    usePopoverContext('Popover.Content')
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 })
  const [layerIndex, setLayerIndex] = useState(0)

  useEffect(() => {
    if (!open) return
    pushOverlay(overlayId)
    const update = () => {
      setLayerIndex(getOverlayIndex(overlayId))
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const left = Math.max(8, Math.min(window.innerWidth - 260, rect.left))
      const top = Math.min(window.innerHeight - 60, rect.bottom + sideOffset)
      setCoords({ top, left })
    }
    const raf = requestAnimationFrame(update)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTopOverlay(overlayId)) return
      if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault()
        event.stopPropagation()
        requestOpenChange(false, 'escape')
        triggerRef.current?.focus()
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (!target) return
      if (contentRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      requestOpenChange(false, 'outside')
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      popOverlay(overlayId)
    }
  }, [open, overlayId, triggerRef, sideOffset, requestOpenChange])

  if (!open) return null

  return (
    <UIPortal>
      <div
        {...props}
        ref={contentRef}
        id={contentId}
        role="dialog"
        data-wii-popover=""
        data-state="open"
        className={cn('wii-popover', className)}
        style={{
          position: 'fixed',
          top: `${coords.top}px`,
          left: `${coords.left}px`,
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
