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
  type Dispatch,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
import { assignRef, cn } from './cn.js'
import { returnOverlayFocus, type OpenChangeHandler, type OpenChangeReason } from './overlay-stack.js'
import { useLocale } from './locale.js'
import { useOverlayManager, UIPortal } from './provider.js'

type MenuContextValue = {
  open: boolean
  overlayId: string
  menuId: string
  triggerRef: React.RefObject<HTMLElement | null>
  setTriggerEl: (el: HTMLElement | null) => void
  requestOpenChange: (next: boolean, reason: OpenChangeReason, restoreFocus?: boolean) => void
  menuElementsRef: React.RefObject<Set<HTMLElement>>
}

const MenuContext = createContext<MenuContextValue | null>(null)

function useMenuContext(name: string) {
  const ctx = useContext(MenuContext)
  if (!ctx) throw new Error(`${name} must be used inside DropdownMenu.Root`)
  return ctx
}

type SubGroupValue = {
  activeId: string | null
  setActiveId: Dispatch<SetStateAction<string | null>>
}

// Sibling submenus share one group. Each submenu panel creates a new group for its children,
// so nested submenus do not close their parent branch.
const SubGroupContext = createContext<SubGroupValue | null>(null)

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
  const menuElementsRef = useRef<Set<HTMLElement>>(new Set())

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
    <MenuContext.Provider
      value={{
        open,
        overlayId,
        menuId,
        triggerRef,
        setTriggerEl,
        requestOpenChange,
        menuElementsRef,
      }}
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

const TYPEAHEAD_RESET_MS = 500

function useTypeahead() {
  const bufferRef = useRef('')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  return useCallback((items: HTMLElement[], key: string) => {
    if (key.length !== 1 || !key.trim()) return null
    if (timerRef.current) clearTimeout(timerRef.current)
    bufferRef.current += key.toLowerCase()
    timerRef.current = setTimeout(() => {
      bufferRef.current = ''
    }, TYPEAHEAD_RESET_MS)
    const needle = bufferRef.current
    const active = document.activeElement as HTMLElement | null
    const start = active ? Math.max(0, items.indexOf(active)) : -1
    const ordered = [...items.slice(start + 1), ...items.slice(0, start + 1)]
    return (
      ordered.find(item => {
        const text = (item.textContent ?? '').trim().toLowerCase()
        return text.startsWith(needle)
      }) ?? null
    )
  }, [])
}

type DropdownMenuContentOwnProps = ComponentPropsWithRef<'div'> & { sideOffset?: number }

function DropdownMenuContent(props: DropdownMenuContentOwnProps) {
  const { open } = useMenuContext('DropdownMenu.Content')
  if (!open) return null
  return <DropdownMenuContentPortal {...props} />
}

function DropdownMenuContentPortal({
  sideOffset = 6,
  className,
  style,
  children,
  ...props
}: DropdownMenuContentOwnProps) {
  const { dir } = useLocale()
  const overlayManager = useOverlayManager()
  const { overlayId, menuId, triggerRef, requestOpenChange, menuElementsRef } =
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
  const [activeSubId, setActiveSubId] = useState<string | null>(null)
  const typeahead = useTypeahead()

  const getItems = () =>
    Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])') ?? [],
    )

  useEffect(() => {
    const el = menuRef.current
    if (!el) return
    const set = menuElementsRef.current
    menuElementsRef.current.add(el)
    return () => {
      set.delete(el)
    }
  }, [menuElementsRef])

  useEffect(() => {
    overlayManager.pushOverlay(overlayId)
    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchorRect = triggerRef.current?.getBoundingClientRect()
      const menuRect = menuRef.current?.getBoundingClientRect()
      if (!anchorRect) return
      setPos(
        computeFloatingPosition(
          anchorRect,
          { width: menuRect?.width || 180, height: menuRect?.height || 120 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset, padding: 8, direction: dir },
        ),
      )
    }
    const items = getItems()
    items[0]?.focus()
    const raf = requestAnimationFrame(update)

    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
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
      } else if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1) {
        const hit = typeahead(items, event.key)
        if (hit) {
          event.preventDefault()
          hit.focus()
        }
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (!target) return
      for (const el of menuElementsRef.current) {
        if (el.contains(target)) return
      }
      if (triggerRef.current?.contains(target)) return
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
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, overlayId, triggerRef, sideOffset, requestOpenChange, menuElementsRef, typeahead, dir])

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
        <SubGroupContext.Provider value={{ activeId: activeSubId, setActiveId: setActiveSubId }}>
          {children}
        </SubGroupContext.Provider>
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
  onPointerEnter,
  className,
  children,
  ...props
}: DropdownMenuItemProps) {
  const { requestOpenChange } = useMenuContext('DropdownMenu.Item')
  const group = useContext(SubGroupContext)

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
      onPointerEnter={event => {
        onPointerEnter?.(event)
        if (disabled || event.defaultPrevented) return
        if (group?.activeId) group.setActiveId(null)
        event.currentTarget.focus({ preventScroll: true })
      }}
      onClick={activate}
    >
      {children}
    </button>
  )
}

function DropdownMenuSeparator({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} role="separator" className={cn('wii-menu-separator', className)} />
}

/* ---------- Submenu ---------- */

type SubMenuContextValue = {
  open: boolean
  overlayId: string
  contentId: string
  triggerId: string
  setTriggerEl: (el: HTMLButtonElement | null) => void
  getTriggerRect: () => DOMRect | null
  focusTrigger: () => void
  triggerProps: {
    onPointerEnter: (event: ReactPointerEvent<HTMLButtonElement>) => void
    onPointerLeave: () => void
  }
  cancelClose: () => void
  scheduleClose: () => void
  close: (restoreFocus?: boolean) => void
  openWithFocus: (focusFirst: boolean) => void
  consumeFocusFirst: () => boolean
}

const SubMenuContext = createContext<SubMenuContextValue | null>(null)

function useSubMenuContext(name: string) {
  const ctx = useContext(SubMenuContext)
  if (!ctx) throw new Error(`${name} must be used inside DropdownMenu.Sub`)
  return ctx
}

function DropdownMenuSub({ children }: { children: ReactNode }) {
  const root = useMenuContext('DropdownMenu.Sub')
  const parentGroup = useContext(SubGroupContext)
  const subId = useId()
  const overlayId = useId()
  const contentId = useId()
  const triggerId = useId()
  const [open, setOpen] = useState(false)
  const [fallbackActive, setFallbackActive] = useState<string | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const focusFirstRef = useRef(false)
  const groupActiveId = parentGroup ? parentGroup.activeId : fallbackActive
  const setGroupActiveId = parentGroup ? parentGroup.setActiveId : setFallbackActive
  const visibleOpen = open && root.open && groupActiveId === subId

  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }
  }, [])

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const setTriggerEl = useCallback((el: HTMLButtonElement | null) => {
    triggerRef.current = el
  }, [])

  const getTriggerRect = useCallback(
    () => triggerRef.current?.getBoundingClientRect() ?? null,
    [],
  )

  const focusTrigger = useCallback(() => {
    returnOverlayFocus(triggerRef.current)
  }, [])

  useEffect(
    () => () => {
      clearOpenTimer()
      clearCloseTimer()
    },
    [clearOpenTimer, clearCloseTimer],
  )

  const close = useCallback(
    (restoreFocus = false) => {
      clearOpenTimer()
      clearCloseTimer()
      setOpen(false)
      setGroupActiveId(prev => (prev === subId ? null : prev))
      if (restoreFocus) focusTrigger()
    },
    [clearCloseTimer, clearOpenTimer, focusTrigger, setGroupActiveId, subId],
  )

  const openMenu = useCallback(
    (focusFirst: boolean) => {
      clearOpenTimer()
      clearCloseTimer()
      focusFirstRef.current = focusFirst
      setGroupActiveId(subId)
      setOpen(true)
    },
    [clearCloseTimer, clearOpenTimer, setGroupActiveId, subId],
  )

  const consumeFocusFirst = useCallback(() => {
    const intent = focusFirstRef.current
    focusFirstRef.current = false
    return intent
  }, [])

  const triggerProps = {
    onPointerEnter: (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.currentTarget.disabled) return
      clearCloseTimer()
      clearOpenTimer()
      if (!visibleOpen && groupActiveId !== subId) {
        openTimerRef.current = setTimeout(() => openMenu(false), 90)
      }
      event.currentTarget.focus({ preventScroll: true })
    },
    onPointerLeave: () => {
      clearOpenTimer()
      if (visibleOpen || groupActiveId === subId) {
        clearCloseTimer()
        closeTimerRef.current = setTimeout(() => close(false), 170)
      }
    },
  }

  const value: SubMenuContextValue = {
    open: visibleOpen,
    overlayId,
    contentId,
    triggerId,
    setTriggerEl,
    getTriggerRect,
    focusTrigger,
    triggerProps,
    cancelClose: () => {
      clearCloseTimer()
    },
    scheduleClose: () => {
      clearCloseTimer()
      closeTimerRef.current = setTimeout(() => close(false), 170)
    },
    close,
    openWithFocus: openMenu,
    consumeFocusFirst,
  }

  return <SubMenuContext.Provider value={value}>{children}</SubMenuContext.Provider>
}

export type DropdownMenuSubTriggerProps = Omit<ComponentPropsWithRef<'button'>, 'children'> & {
  disabled?: boolean
  children: ReactNode
}

function DropdownMenuSubTrigger({
  disabled = false,
  className,
  children,
  onClick,
  onKeyDown,
  onPointerEnter,
  onPointerLeave,
  ...props
}: DropdownMenuSubTriggerProps) {
  const { dir } = useLocale()
  const { open, contentId, triggerId, triggerProps, setTriggerEl, close, openWithFocus } =
    useSubMenuContext('DropdownMenu.SubTrigger')
  return (
    <button
      {...props}
      {...triggerProps}
      ref={setTriggerEl}
      id={triggerId}
      type="button"
      role="menuitem"
      tabIndex={-1}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? contentId : undefined}
      data-wii-menu-item=""
      data-sub-trigger=""
      data-open={open ? '' : undefined}
      className={cn('wii-menu-item', 'wii-menu-subtrigger', className)}
      onPointerEnter={event => {
        onPointerEnter?.(event)
        if (!event.defaultPrevented) triggerProps.onPointerEnter(event)
      }}
      onPointerLeave={event => {
        onPointerLeave?.(event)
        triggerProps.onPointerLeave()
      }}
      onClick={event => {
        onClick?.(event)
        if (event.defaultPrevented || disabled) return
        if (open) close(false)
        else openWithFocus(false)
      }}
      onKeyDown={event => {
        onKeyDown?.(event)
        if (event.defaultPrevented || disabled) return
        const openKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
        const closeKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
        if (event.key === openKey || event.key === 'ArrowDown') {
          event.preventDefault()
          openWithFocus(true)
        } else if (event.key === closeKey && open) {
          event.preventDefault()
          close(true)
        }
      }}
    >
      <span className="wii-menu-item-label">{children}</span>
      <svg className="wii-menu-sub-caret" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="m6 4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

export type DropdownMenuSubContentProps = ComponentPropsWithRef<'div'> & {
  sideOffset?: number
}

function computeSubmenuPosition(
  anchor: DOMRect,
  floating: { width: number; height: number },
  viewport: { width: number; height: number },
  sideOffset: number,
  direction: 'ltr' | 'rtl' = 'ltr',
): { top: number; left: number; side: 'right' | 'left'; maxHeight: number } {
  const padding = 8
  const spaceRight = viewport.width - anchor.right - sideOffset - padding
  const spaceLeft = anchor.left - sideOffset - padding
  const preferRight = direction !== 'rtl'
  const fitsRight = spaceRight >= floating.width
  const fitsLeft = spaceLeft >= floating.width
  const side: 'right' | 'left' = preferRight
    ? fitsRight || !fitsLeft ? 'right' : 'left'
    : fitsLeft || !fitsRight ? 'left' : 'right'
  const rawLeft = side === 'right' ? anchor.right + sideOffset : anchor.left - floating.width - sideOffset
  const left = Math.max(padding, Math.min(viewport.width - floating.width - padding, rawLeft))
  const maxHeight = Math.max(120, viewport.height - padding * 2)
  const effectiveHeight = Math.min(floating.height, maxHeight)
  const rawTop = anchor.top - 6
  const top = Math.max(padding, Math.min(viewport.height - effectiveHeight - padding, rawTop))
  return { top: Math.round(top), left: Math.round(left), side, maxHeight }
}

type DropdownMenuSubContentOwnProps = ComponentPropsWithRef<'div'> & {
  sideOffset?: number
}

function DropdownMenuSubContent(props: DropdownMenuSubContentOwnProps) {
  const sub = useSubMenuContext('DropdownMenu.SubContent')
  if (!sub.open) return null
  return <DropdownMenuSubContentPortal {...props} />
}

function DropdownMenuSubContentPortal({
  sideOffset = 4,
  className,
  style,
  children,
  ...props
}: DropdownMenuSubContentOwnProps) {
  const overlayManager = useOverlayManager()
  const { dir } = useLocale()
  const root = useMenuContext('DropdownMenu.SubContent')
  const sub = useSubMenuContext('DropdownMenu.SubContent')
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [position, setPosition] = useState(() => ({
    top: 8,
    left: 8,
    side: 'right' as 'right' | 'left',
    maxHeight: 320,
  }))
  const [layerIndex, setLayerIndex] = useState(0)
  const [activeChildSubId, setActiveChildSubId] = useState<string | null>(null)
  const typeahead = useTypeahead()
  const {
    overlayId,
    getTriggerRect,
    close,
    cancelClose,
    scheduleClose,
    contentId,
    consumeFocusFirst,
  } = sub

  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    const set = root.menuElementsRef.current
    root.menuElementsRef.current.add(el)
    return () => {
      set.delete(el)
    }
  }, [contentRef, root.menuElementsRef])

  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    overlayManager.pushOverlay(overlayId)
    const getItems = () =>
      Array.from(el.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])'))

    const update = () => {
      const anchorRect = getTriggerRect()
      if (!anchorRect) return
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const rect = el.getBoundingClientRect()
      setPosition(
        computeSubmenuPosition(
          anchorRect,
          { width: rect.width || 196, height: rect.height || 140 },
          { width: window.innerWidth, height: window.innerHeight },
          sideOffset,
          dir,
        ),
      )
    }

    setLayerIndex(overlayManager.getOverlayIndex(overlayId))
    update()
    if (consumeFocusFirst()) {
      requestAnimationFrame(() => getItems()[0]?.focus())
    }
    const raf = requestAnimationFrame(update)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(update)
      resizeObserver.observe(el)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        close(true)
        return
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        event.stopPropagation()
        close(true)
        return
      }
      if (event.key === 'Tab') {
        close(false)
        root.requestOpenChange(false, 'outside')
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
      } else if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1) {
        const hit = typeahead(items, event.key)
        if (hit) {
          event.preventDefault()
          hit.focus()
        }
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      const triggerEl = typeof document !== 'undefined' ? document.getElementById(sub.triggerId) : null
      if (el.contains(target) || triggerEl?.contains(target)) return
      let insideMenuTree = false
      for (const node of root.menuElementsRef.current) {
        if (node.contains(target)) {
          insideMenuTree = true
          break
        }
      }
      if (insideMenuTree) {
        close(false)
      } else {
        close(false)
        root.requestOpenChange(false, 'outside')
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      resizeObserver?.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, overlayId, contentRef, getTriggerRect, sub.triggerId, root, sideOffset, close, typeahead, consumeFocusFirst, dir])

  return (
    <UIPortal>
      <div
        {...props}
        ref={contentRef}
        id={contentId}
        role="menu"
        aria-labelledby={sub.triggerId}
        data-wii-menu=""
        data-sub-menu=""
        data-side={position.side}
        data-state="open"
        className={cn('wii-menu', 'wii-menu-sub', className)}
        style={{
          position: 'fixed',
          top: `${position.top}px`,
          left: `${position.left}px`,
          maxHeight: `${position.maxHeight}px`,
          overflowY: 'auto',
          transformOrigin: position.side === 'right' ? 'left top' : 'right top',
          zIndex: 125 + layerIndex * 10,
          ...style,
        }}
        onPointerEnter={cancelClose}
        onPointerLeave={scheduleClose}
      >
        <SubGroupContext.Provider value={{ activeId: activeChildSubId, setActiveId: setActiveChildSubId }}>
          {children}
        </SubGroupContext.Provider>
      </div>
    </UIPortal>
  )
}

export type DropdownMenuCheckboxItemProps = Omit<ComponentPropsWithRef<'button'>, 'onSelect'> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** Keep menu open after toggling (default true for multi-select checkboxes). */
  keepOpen?: boolean
}

function DropdownMenuCheckboxItem({
  checked,
  onCheckedChange,
  keepOpen = true,
  disabled = false,
  className,
  children,
  onClick,
  ...props
}: DropdownMenuCheckboxItemProps) {
  const ctx = useContext(MenuContext)
  if (!ctx) throw new Error('DropdownMenu.CheckboxItem must be used inside DropdownMenu.Root')

  return (
    <button
      {...props}
      type="button"
      role="menuitemcheckbox"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      tabIndex={-1}
      data-wii-menu-item=""
      data-checked={checked ? '' : undefined}
      className={cn('wii-menu-item wii-menu-check-item', className)}
      onClick={event => {
        if (disabled) return
        onClick?.(event)
        onCheckedChange(!checked)
        if (!keepOpen) ctx.requestOpenChange(false, 'close', true)
      }}
    >
      <span className="wii-menu-indicator" aria-hidden="true">{checked ? '✓' : ''}</span>
      <span>{children}</span>
    </button>
  )
}

type RadioGroupContextValue = {
  value: string
  onValueChange?: (value: string) => void
}

const MenuRadioGroupContext = createContext<RadioGroupContextValue | null>(null)

export type DropdownMenuRadioGroupProps = {
  value: string
  onValueChange?: (value: string) => void
  children: ReactNode
}

function DropdownMenuRadioGroup({ value, onValueChange, children }: DropdownMenuRadioGroupProps) {
  return (
    <MenuRadioGroupContext.Provider value={{ value, onValueChange }}>
      <div role="group">{children}</div>
    </MenuRadioGroupContext.Provider>
  )
}

export type DropdownMenuRadioItemProps = Omit<ComponentPropsWithRef<'button'>, 'onSelect' | 'value'> & {
  value: string
}

function DropdownMenuRadioItem({
  value,
  disabled = false,
  className,
  children,
  onClick,
  ...props
}: DropdownMenuRadioItemProps) {
  const ctx = useContext(MenuContext)
  const radio = useContext(MenuRadioGroupContext)
  if (!ctx || !radio) {
    throw new Error('DropdownMenu.RadioItem must be used inside DropdownMenu.RadioGroup')
  }
  const checked = radio.value === value
  return (
    <button
      {...props}
      type="button"
      role="menuitemradio"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      tabIndex={-1}
      data-wii-menu-item=""
      data-checked={checked ? '' : undefined}
      className={cn('wii-menu-item wii-menu-check-item', className)}
      onClick={event => {
        if (disabled) return
        onClick?.(event)
        radio.onValueChange?.(value)
        ctx.requestOpenChange(false, 'close', true)
      }}
    >
      <span className="wii-menu-indicator" aria-hidden="true">{checked ? '●' : ''}</span>
      <span>{children}</span>
    </button>
  )
}

export const DropdownMenu = {
  Root: DropdownMenuRoot,
  Trigger: DropdownMenuTrigger,
  Content: DropdownMenuContent,
  Item: DropdownMenuItem,
  CheckboxItem: DropdownMenuCheckboxItem,
  RadioGroup: DropdownMenuRadioGroup,
  RadioItem: DropdownMenuRadioItem,
  Separator: DropdownMenuSeparator,
  Sub: DropdownMenuSub,
  SubTrigger: DropdownMenuSubTrigger,
  SubContent: DropdownMenuSubContent,
}
