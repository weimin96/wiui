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
import { cn } from './cn.js'
import { returnOverlayFocus } from './overlay-stack.js'
import { useOverlayManager, UIPortal } from './provider.js'

type ContextMenuState = {
  open: boolean
  coords: { x: number; y: number }
  overlayId: string
  openAt: (x: number, y: number, triggerEl?: HTMLElement | null) => void
  close: (restoreFocus?: boolean) => void
}

const ContextMenuContext = createContext<ContextMenuState | null>(null)

function useContextMenuState(name: string) {
  const ctx = useContext(ContextMenuContext)
  if (!ctx) throw new Error(`${name} must be used inside ContextMenu.Root`)
  return ctx
}

function ContextMenuRoot({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState({ x: 0, y: 0 })
  const overlayId = useId()
  const triggerElRef = useRef<HTMLElement | null>(null)

  const openAt = useCallback((x: number, y: number, triggerEl?: HTMLElement | null) => {
    triggerElRef.current = triggerEl ?? null
    const clampedX = typeof window !== 'undefined' ? Math.max(8, Math.min(window.innerWidth - 200, x)) : x
    const clampedY = typeof window !== 'undefined' ? Math.max(8, Math.min(window.innerHeight - 120, y)) : y
    setCoords({ x: clampedX, y: clampedY })
    setOpen(true)
  }, [])

  const close = useCallback((restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus && triggerElRef.current?.isConnected) {
      returnOverlayFocus(triggerElRef.current)
    }
  }, [])

  return (
    <ContextMenuContext.Provider value={{ open, coords, overlayId, openAt, close }}>
      {children}
    </ContextMenuContext.Provider>
  )
}

function ContextMenuTrigger({ children }: { children: ReactElement<Record<string, unknown>> }) {
  const { openAt } = useContextMenuState('ContextMenu.Trigger')
  if (!isValidElement(children)) return children
  const childProps = children.props as Record<string, unknown>

  return cloneElement(children, {
    onContextMenu: (event: MouseEvent<HTMLElement>) => {
      ;(childProps.onContextMenu as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented) {
        event.preventDefault()
        openAt(event.clientX, event.clientY, event.currentTarget)
      }
    },
    onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => {
      ;(childProps.onKeyDown as ((e: ReactKeyboardEvent<HTMLElement>) => void) | undefined)?.(event)
      if (
        !event.defaultPrevented &&
        ((event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu')
      ) {
        event.preventDefault()
        const rect = event.currentTarget.getBoundingClientRect()
        openAt(rect.left + 12, rect.bottom + 4, event.currentTarget)
      }
    },
  })
}

function ContextMenuContent({ className, style, children, ...props }: ComponentPropsWithRef<'div'>) {
  const overlayManager = useOverlayManager()
  const { open, coords, overlayId, close } = useContextMenuState('ContextMenu.Content')
  const menuRef = useRef<HTMLDivElement | null>(null)
  const [layerIndex, setLayerIndex] = useState(0)

  const getItems = () =>
    Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [],
    )

  useEffect(() => {
    if (!open) return
    overlayManager.pushOverlay(overlayId)
    getItems()[0]?.focus()
    const raf = requestAnimationFrame(() => setLayerIndex(overlayManager.getOverlayIndex(overlayId)))

    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        close(true)
        return
      }
      const items = getItems()
      if (items.length === 0) return
      const idx = items.indexOf(document.activeElement as HTMLElement)
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        items[(idx + 1 + items.length) % items.length]?.focus()
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        items[(idx - 1 + items.length) % items.length]?.focus()
      } else if (event.key === 'Home') {
        event.preventDefault()
        items[0]?.focus()
      } else if (event.key === 'End') {
        event.preventDefault()
        items[items.length - 1]?.focus()
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (target && menuRef.current?.contains(target)) return
      close(false)
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, open, overlayId, close])

  if (!open) return null

  return (
    <UIPortal>
      <div
        {...props}
        ref={menuRef}
        role="menu"
        data-wii-context-menu=""
        className={cn('wii-menu', className)}
        style={{
          position: 'fixed',
          left: `${coords.x}px`,
          top: `${coords.y}px`,
          zIndex: 125 + layerIndex * 10,
          ...style,
        }}
      >
        {children}
      </div>
    </UIPortal>
  )
}

function ContextMenuItem({
  disabled = false,
  danger = false,
  onSelect,
  onClick,
  className,
  children,
  ...props
}: ComponentPropsWithRef<'button'> & { onSelect?: () => void; danger?: boolean }) {
  const { close } = useContextMenuState('ContextMenu.Item')
  return (
    <button
      {...props}
      type="button"
      role="menuitem"
      tabIndex={-1}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      data-danger={danger ? '' : undefined}
      className={cn('wii-menu-item', className)}
      onClick={e => {
        if (disabled) {
          e.preventDefault()
          return
        }
        onClick?.(e)
        onSelect?.()
        close(true)
      }}
    >
      {children}
    </button>
  )
}

function ContextMenuSeparator({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} role="separator" className={cn('wii-menu-separator', className)} />
}

export const ContextMenu = {
  Root: ContextMenuRoot,
  Trigger: ContextMenuTrigger,
  Content: ContextMenuContent,
  Item: ContextMenuItem,
  Separator: ContextMenuSeparator,
}
