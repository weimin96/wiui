import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { readVersionedLayout, writeVersionedLayout } from '@weimin96/wiui-interaction'
import { cn } from './cn.js'
import { isPrimaryPointerDown } from './interaction-helpers.js'
import { useText } from './locale.js'

export type DockSide = 'left' | 'right' | 'bottom'

type PersistedDock = {
  size: number
  collapsed: boolean
}

function validateDock(raw: unknown): PersistedDock | null {
  if (!raw || typeof raw !== 'object') return null
  const d = raw as Partial<PersistedDock>
  if (typeof d.size === 'number' && Number.isFinite(d.size) && typeof d.collapsed === 'boolean') {
    return { size: d.size, collapsed: d.collapsed }
  }
  return null
}

export type DockProps = ComponentPropsWithRef<'aside'> & {
  title: string
  side?: DockSide
  defaultSize?: number
  minSize?: number
  maxSize?: number
  defaultCollapsed?: boolean
  storageKey?: string
  /** Allow pointer drag and keyboard resize on the dock's inner edge (default true). */
  resizable?: boolean
  onSizeChange?: (size: number) => void
  children: ReactNode
}

export function Dock({
  title,
  side = 'right',
  defaultSize = 260,
  minSize = 180,
  maxSize = 480,
  defaultCollapsed = false,
  storageKey,
  resizable = true,
  onSizeChange,
  className,
  style,
  children,
  ...props
}: DockProps) {
  const text = useText()
  const clamp = useCallback(
    (size: number) => Math.max(minSize, Math.min(maxSize, size)),
    [minSize, maxSize],
  )
  const [state, setState] = useState<PersistedDock>(() => {
    const saved = readVersionedLayout<PersistedDock>(storageKey, 1, validateDock)
    if (saved) {
      return {
        size: clamp(saved.size),
        collapsed: saved.collapsed,
      }
    }
    return { size: clamp(defaultSize), collapsed: defaultCollapsed }
  })
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; startSize: number } | null>(null)
  const [dragging, setDragging] = useState(false)

  const update = useCallback(
    (next: PersistedDock) => {
      const clamped: PersistedDock = {
        size: clamp(next.size),
        collapsed: next.collapsed,
      }
      stateRef.current = clamped
      setState(clamped)
      writeVersionedLayout(storageKey, 1, clamped)
    },
    [clamp, storageKey],
  )

  const resizeTo = (size: number, persist: boolean) => {
    const clamped = clamp(size)
    if (clamped === stateRef.current.size) return
    const next: PersistedDock = { ...stateRef.current, size: clamped }
    stateRef.current = next
    setState(next)
    onSizeChange?.(clamped)
    if (persist) writeVersionedLayout(storageKey, 1, next)
  }

  const deltaFromPointer = (event: ReactPointerEvent<HTMLElement>, drag: { startX: number; startY: number; startSize: number }) => {
    if (side === 'bottom') return drag.startSize - (event.clientY - drag.startY)
    const dx = event.clientX - drag.startX
    return side === 'left' ? drag.startSize + dx : drag.startSize - dx
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isPrimaryPointerDown(event)) return
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic pointer events in tests
    }
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startSize: stateRef.current.size,
    }
    setDragging(true)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    resizeTo(deltaFromPointer(event, drag), false)
  }

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    setDragging(false)
    writeVersionedLayout(storageKey, 1, stateRef.current)
  }

  const handleResizeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 48 : 16
    let next: number | null = null
    if (event.key === 'Home') next = minSize
    else if (event.key === 'End') next = maxSize
    else if (side === 'bottom') {
      if (event.key === 'ArrowUp') next = stateRef.current.size + step
      else if (event.key === 'ArrowDown') next = stateRef.current.size - step
    } else if (side === 'left') {
      if (event.key === 'ArrowRight') next = stateRef.current.size + step
      else if (event.key === 'ArrowLeft') next = stateRef.current.size - step
    } else {
      if (event.key === 'ArrowLeft') next = stateRef.current.size + step
      else if (event.key === 'ArrowRight') next = stateRef.current.size - step
    }
    if (next === null) return
    event.preventDefault()
    resizeTo(next, true)
  }

  const dimensionStyle =
    side === 'bottom'
      ? { height: state.collapsed ? 'auto' : `${state.size}px` }
      : { width: state.collapsed ? 'auto' : `min(${state.size}px, 100%)` }

  return (
    <aside
      {...props}
      aria-label={title}
      data-wii-dock=""
      data-side={side}
      data-collapsed={state.collapsed ? '' : undefined}
      data-resizing={dragging ? '' : undefined}
      className={cn('wii-dock', className)}
      style={{ ...dimensionStyle, ...style }}
    >
      <div className="wii-dock-header">
        <strong>{title}</strong>
        <button
          type="button"
          className="wii-button"
          data-variant="ghost"
          data-size="xs"
          aria-expanded={!state.collapsed}
          onClick={() => update({ ...stateRef.current, collapsed: !stateRef.current.collapsed })}
        >
          {state.collapsed ? text('expand') : text('collapse')}
        </button>
      </div>
      {!state.collapsed && <div className="wii-dock-body">{children}</div>}
      {resizable && !state.collapsed && (
        <div
          role="separator"
          tabIndex={0}
          aria-label={text('resizeNamed', title)}
          aria-orientation={side === 'bottom' ? 'horizontal' : 'vertical'}
          aria-valuemin={minSize}
          aria-valuemax={maxSize}
          aria-valuenow={state.size}
          data-wii-dock-resizer=""
          className="wii-dock-resizer"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onDoubleClick={() => resizeTo(defaultSize, true)}
          onKeyDown={handleResizeKeyDown}
        />
      )}
    </aside>
  )
}
