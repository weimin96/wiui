import {
  useCallback,
  useEffect,
  useRef,
  type ComponentPropsWithRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useLocale, useText } from './locale.js'
import { useReducedMotion } from './reduced-motion.js'

export type MagnifyDockItem = {
  id: string
  label: string
  icon: ReactNode
  badge?: ReactNode
  active?: boolean
  disabled?: boolean
  onSelect?: () => void
}

export type MagnifyDockProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  items: MagnifyDockItem[]
  /** Dock item size in CSS pixels. */
  baseSize?: number
  /** Maximum icon scale at pointer proximity centre. */
  maxScale?: number
  /** Influence radius in CSS pixels. */
  range?: number
  label?: string
}

export function MagnifyDock({
  items,
  baseSize = 46,
  maxScale = 1.65,
  range = 110,
  label,
  className,
  style,
  onPointerMove,
  onPointerLeave,
  onKeyDown,
  ...props
}: MagnifyDockProps) {
  const text = useText()
  const { dir } = useLocale()
  const resolvedLabel = label ?? text('quickToolbar')
  const hostRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const rafRef = useRef<number | null>(null)
  const pendingRef = useRef<{ x: number; y: number } | null>(null)
  const reduced = useReducedMotion()

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const setScale = useCallback((id: string, scale: number) => {
    const el = itemRefs.current.get(id)
    if (el) el.style.setProperty('--wii-dock-scale', scale.toFixed(3))
  }, [])

  const resetScales = useCallback(() => {
    for (const id of itemRefs.current.keys()) setScale(id, 1)
  }, [setScale])

  const applyMagnification = useCallback(() => {
    rafRef.current = null
    const host = hostRef.current
    const pointer = pendingRef.current
    if (!host || !pointer) return
    const hostRect = host.getBoundingClientRect()
    if (!hostRect.width) return
    const safeRange = Math.max(24, range)
    for (const item of items) {
      const el = itemRefs.current.get(item.id)
      if (!el) continue
      const rect = el.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const distance = Math.hypot(pointer.x - centerX, (pointer.y - centerY) * 1.4)
      const proximity = Math.max(0, 1 - distance / safeRange)
      const eased = proximity * proximity * (3 - 2 * proximity)
      setScale(item.id, item.active ? 1 + (maxScale - 1) * eased : 1 + (maxScale - 1) * eased)
    }
  }, [items, range, maxScale, setScale])

  const queueMagnify = (x: number, y: number) => {
    if (reduced || !hostRef.current) return
    pendingRef.current = { x, y }
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(applyMagnification)
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event)
    if (event.pointerType === 'touch') return
    queueMagnify(event.clientX, event.clientY)
  }

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(event)
    pendingRef.current = null
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    resetScales()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const focusable = items
      .filter(item => !item.disabled)
      .map(item => itemRefs.current.get(item.id))
      .filter((el): el is HTMLButtonElement => Boolean(el))
    if (focusable.length === 0) return
    const index = focusable.indexOf(document.activeElement as HTMLButtonElement)
    let next: HTMLButtonElement | undefined
    const nextKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const prevKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    if (event.key === nextKey || event.key === 'ArrowDown') {
      next = focusable[(index + 1 + focusable.length) % focusable.length]
    } else if (event.key === prevKey || event.key === 'ArrowUp') {
      next = focusable[(index - 1 + focusable.length) % focusable.length]
    } else if (event.key === 'Home') {
      next = focusable[0]
    } else if (event.key === 'End') {
      next = focusable[focusable.length - 1]
    }
    if (next) {
      event.preventDefault()
      next.focus()
    }
  }

  return (
    <div
      {...props}
      ref={node => {
        hostRef.current = node
      }}
      role="toolbar"
      aria-label={resolvedLabel}
      data-wii-magnify-dock=""
      className={cn('wii-magnify-dock', className)}
      style={
        {
          '--wii-dock-base': `${Math.max(28, baseSize)}px`,
          ...style,
        } as CSSProperties
      }
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
    >
      {items.map(item => (
        <button
          key={item.id}
          ref={node => {
            if (node) itemRefs.current.set(item.id, node)
            else itemRefs.current.delete(item.id)
          }}
          type="button"
          className="wii-magnify-dock-item"
          aria-label={item.badge !== undefined && item.badge !== null ? text('labelWithBadge', item.label, String(item.badge)) : item.label}
          aria-pressed={item.active}
          disabled={item.disabled}
          onClick={() => item.onSelect?.()}
        >
          <span className="wii-magnify-dock-icon" aria-hidden="true">
            {item.icon}
          </span>
          {item.badge !== undefined && item.badge !== null && (
            <span className="wii-magnify-dock-badge" aria-hidden="true">
              {item.badge}
            </span>
          )}
          <span className="wii-magnify-dock-label" aria-hidden="true">
            {item.label}
          </span>
        </button>
      ))}
    </div>
  )
}
