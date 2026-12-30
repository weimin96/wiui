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
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@wii/interaction'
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

type MenuContextValue = {
  open: boolean
  overlayId: string
  menuId: string
  triggerRef: React.RefObject<HTMLElement | null>
  setTriggerEl: (el: HTMLElement | null) => void
  requestOpenChange: (next: boolean, reason: OpenChangeReason, restoreFocus?: boolean) => void
}

const MenuContext = createContext<MenuContextValue | null>(null)

function useMenuContext(name: string) {
  const ctx = useContext(MenuContext)
  if (!ctx) throw new Error(`${name} must be used inside DropdownMenu.Root`)
  return ctx
}

export type DropdownMenuRootProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: OpenChangeHandler
  children: ReactNode
}

function DropdownMenuRoot({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
}: DropdownMenuRootProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const overlayId = useId()
  const menuId = useId()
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
    <MenuContext.Provider
      value={{ open, overlayId, menuId, triggerRef, setTriggerEl, requestOpenChange }}
    >
      {children}
    </MenuContext.Provider>
  )
}

function DropdownMenuTrigger({ children }: { children: ReactElement<Record<string, unknown>> }) {
  const ctx = useMenuContext('DropdownMenu.Trigger')
  if (!isValidElement(children)) return children
  const childProps = children.props as Record<string, unknown>
  const existingRef = childProps.ref
  return cloneElement(children, {
    ref: (node: HTMLElement | null) => {
      ctx.setTriggerEl(node)
      assignRef(existingRef, node)
    },
    'aria-haspopup': 'menu',
    'aria-expanded': ctx.open,
    'aria-controls': ctx.open ? ctx.menuId : undefined,
    onClick: (event: MouseEvent<HTMLElement>) => {
      ;(childProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented) {
        ctx.requestOpenChange(!ctx.open, 'trigger')
      }
    },
    onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => {
      ;(childProps.onKeyDown as ((e: ReactKeyboardEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault()
        ctx.requestOpenChange(true, 'trigger')
      }
    },
  })
}

function DropdownMenuContent({
  sideOffset = 6,
  className,
  style,
  children,
  ...props
}: ComponentPropsWithRef<'div'> & { sideOffset?: number }) {
  const { open, overlayId, menuId, triggerRef, requestOpenChange } =
    useMenuContext('DropdownMenu.Content')
  const menuRef = useRef<HTMLDivElement | null>(null)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 360,
    transformOrigin: 'top left',
  })
  const [layerIndex, setLayerIndex] = useState(0)

  const getItems = () =>
    Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [],
    )

  useEffect(() => {
    if (!open) return
    pushOverlay(overlayId)
    const update = () => {
      setLayerIndex(getOverlayIndex(overlayId))
      const anchorRect = triggerRef.current?.getBoundingClientRect()
      const menuRect = menuRef.current?.getBoundingClientRect()
      if (!anchorRect) return
      setPos(
        computeFloatingPosition(
          anchorRect,
          { width: menuRect?.width || 180, height: menuRect?.height || 120 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset, padding: 8 },
        ),
      )
    }
    const items = getItems()
    items[0]?.focus()
    const raf = requestAnimationFrame(update)

    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTopOverlay(overlayId)) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        requestOpenChange(false, 'escape', true)
        return
      }
      if (event.key === 'Tab') {
        requestOpenChange(false, 'outside')
        return
      }
      const items = getItems()
      if (items.length === 0) return
      const currentIdx = items.indexOf(document.activeElement as HTMLElement)
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        items[(currentIdx + 1 + items.length) % items.length]?.focus()
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        items[(currentIdx - 1 + items.length) % items.length]?.focus()
      } else if (event.key === 'Home') {
        event.preventDefault()
        items[0]?.focus()
      } else if (event.key === 'End') {
        event.preventDefault()
        items[items.length - 1]?.focus()
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (!target) return
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return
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
        ref={menuRef}
        id={menuId}
        role="menu"
        data-wii-menu=""
        data-side={pos.side}
        data-state="open"
        className={cn('wii-menu', className)}
        style={{
          position: 'fixed',
          top: `${pos.top}px`,
          left: `${pos.left}px`,
          maxHeight: `${pos.maxHeight}px`,
          overflowY: 'auto',
          transformOrigin: pos.transformOrigin,
          zIndex: 115 + layerIndex * 10,
          ...style,
        }}
      >
        {children}
      </div>
    </UIPortal>
  )
}

export type DropdownMenuItemProps = ComponentPropsWithRef<'button'> & {
  onSelect?: () => void
  danger?: boolean
}

function DropdownMenuItem({
  disabled = false,
  danger = false,
  onSelect,
  onClick,
  className,
  children,
  ...props
}: DropdownMenuItemProps) {
  const { requestOpenChange } = useMenuContext('DropdownMenu.Item')

  const activate = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled) {
      event.preventDefault()
      return
    }
    onClick?.(event)
    onSelect?.()
    requestOpenChange(false, 'close', true)
  }

  return (
    <button
      {...props}
      type="button"
      role="menuitem"
      tabIndex={-1}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      data-wii-menu-item=""
      data-danger={danger ? '' : undefined}
      className={cn('wii-menu-item', className)}
      onClick={activate}
    >
      {children}
    </button>
  )
}

function DropdownMenuSeparator({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} role="separator" className={cn('wii-menu-separator', className)} />
}

export const DropdownMenu = {
  Root: DropdownMenuRoot,
  Trigger: DropdownMenuTrigger,
  Content: DropdownMenuContent,
  Item: DropdownMenuItem,
  Separator: DropdownMenuSeparator,
}
