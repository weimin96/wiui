import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { clampRectToBounds, computeResizeRect, type Bounds, type Rect, type ResizeEdge } from '@weimin96/wiui-interaction'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { isPrimaryPointerDown } from './interaction-helpers.js'

export type DraggablePosition = { x: number; y: number }

export type DraggableProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  position?: DraggablePosition
  defaultPosition?: DraggablePosition
  onPositionChange?: (next: DraggablePosition) => void
  onDragCommit?: (pos: DraggablePosition) => void
  boundsRef?: React.RefObject<HTMLElement | null>
  disabled?: boolean
  step?: number
  'aria-label': string
  children: ReactNode
}

export function Draggable({
  position: controlledPos,
  defaultPosition = { x: 0, y: 0 },
  onPositionChange,
  onDragCommit,
  boundsRef,
  disabled = false,
  step = 16,
  className,
  style,
  children,
  ...props
}: DraggableProps) {
  const [uncontrolled, setUncontrolled] = useState<DraggablePosition>(defaultPosition)
  const isControlled = controlledPos !== undefined
  const pos = isControlled ? controlledPos : uncontrolled
  const posRef = useRef(pos)
  const elRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    origin: DraggablePosition
    activated: boolean
  } | null>(null)

  useEffect(() => {
    posRef.current = pos
  }, [pos])

  const clampPos = useCallback(
    (next: DraggablePosition): DraggablePosition => {
      const container = boundsRef?.current
      const el = elRef.current
      if (!container || !el) return next
      const b = container.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const clamped = clampRectToBounds(
        { x: next.x, y: next.y, width: r.width || 120, height: r.height || 40 },
        { width: b.width || 800, height: b.height || 600 },
        { minWidth: 1, minHeight: 1 },
      )
      return { x: clamped.x, y: clamped.y }
    },
    [boundsRef],
  )

  const updatePos = useCallback(
    (next: DraggablePosition, commit: boolean) => {
      const clamped = clampPos(next)
      posRef.current = clamped
      if (!isControlled) setUncontrolled(clamped)
      onPositionChange?.(clamped)
      if (commit) onDragCommit?.(clamped)
    },
    [clampPos, isControlled, onPositionChange, onDragCommit],
  )

  const cancel = useCallback(() => {
    const active = dragRef.current
    if (!active) return
    dragRef.current = null
    updatePos(active.origin, false)
  }, [updatePos])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && dragRef.current) {
        e.preventDefault()
        cancel()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [cancel])

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    if (!isPrimaryPointerDown(event)) return
    const target = event.target as HTMLElement | null
    if (target?.closest('button, a, input, select, textarea')) return
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic pointer
    }
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: posRef.current,
      activated: false,
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const g = dragRef.current
    if (!g || g.pointerId !== event.pointerId) return
    const dx = event.clientX - g.startX
    const dy = event.clientY - g.startY
    if (!g.activated && Math.hypot(dx, dy) < 4) return
    g.activated = true
    updatePos({ x: g.origin.x + dx, y: g.origin.y + dy }, false)
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const g = dragRef.current
    if (!g || g.pointerId !== event.pointerId) return
    const { activated } = g
    dragRef.current = null
    if (activated) updatePos(posRef.current, true)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const delta = event.shiftKey ? step * 2 : step
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      updatePos({ x: posRef.current.x - delta, y: posRef.current.y }, true)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      updatePos({ x: posRef.current.x + delta, y: posRef.current.y }, true)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      updatePos({ x: posRef.current.x, y: posRef.current.y - delta }, true)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      updatePos({ x: posRef.current.x, y: posRef.current.y + delta }, true)
    }
  }

  return (
    <div
      {...props}
      ref={elRef}
      tabIndex={disabled ? undefined : 0}
      role="region"
      data-wii-draggable=""
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-draggable', className)}
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        ...style,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  )
}

export type ResizableSize = { width: number; height: number }

export type ResizableProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  size?: ResizableSize
  defaultSize?: ResizableSize
  minWidth?: number
  minHeight?: number
  maxWidth?: number
  maxHeight?: number
  edges?: ResizeEdge[]
  onSizeChange?: (next: ResizableSize) => void
  onSizeCommit?: (next: ResizableSize) => void
  children: ReactNode
}

export function Resizable({
  size: controlledSize,
  defaultSize = { width: 280, height: 180 },
  minWidth = 140,
  minHeight = 96,
  maxWidth = 1200,
  maxHeight = 900,
  edges = ['e', 's', 'se'],
  onSizeChange,
  onSizeCommit,
  className,
  style,
  children,
  ...props
}: ResizableProps) {
  const text = useText()
  const [uncontrolled, setUncontrolled] = useState<ResizableSize>(defaultSize)
  const isControlled = controlledSize !== undefined
  const size = isControlled ? controlledSize : uncontrolled
  const sizeRef = useRef(size)
  const gestureRef = useRef<{
    edge: ResizeEdge
    pointerId: number
    startX: number
    startY: number
    origin: Rect
  } | null>(null)

  useEffect(() => {
    sizeRef.current = size
  }, [size])

  const bounds: Bounds = { width: maxWidth, height: maxHeight }

  const applySize = useCallback(
    (next: ResizableSize, commit: boolean) => {
      sizeRef.current = next
      if (!isControlled) setUncontrolled(next)
      onSizeChange?.(next)
      if (commit) onSizeCommit?.(next)
    },
    [isControlled, onSizeChange, onSizeCommit],
  )

  const cancel = useCallback(() => {
    const g = gestureRef.current
    if (!g) return
    gestureRef.current = null
    applySize({ width: g.origin.width, height: g.origin.height }, false)
  }, [applySize])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && gestureRef.current) {
        e.preventDefault()
        cancel()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [cancel])

  return (
    <div
      {...props}
      data-wii-resizable=""
      className={cn('wii-resizable', className)}
      style={{ width: `${size.width}px`, height: `${size.height}px`, ...style }}
    >
      <div className="wii-resizable-body">{children}</div>
      {edges.map(edge => {
        const horizontal = edge === 'n' || edge === 's'
        return (
          <div
            key={edge}
            role="separator"
            tabIndex={0}
            aria-label={text('resizeSize', edge)}
            aria-orientation={horizontal ? 'horizontal' : 'vertical'}
            aria-valuenow={Math.round(horizontal ? size.height : size.width)}
            aria-valuemin={horizontal ? minHeight : minWidth}
            aria-valuemax={horizontal ? maxHeight : maxWidth}
            aria-valuetext={text('sizeDescription', Math.round(size.width), Math.round(size.height))}
            data-wii-resizer={edge}
            className={cn('wii-floating-resizer', `wii-floating-resizer-${edge}`)}
            onPointerDown={e => {
              if (!isPrimaryPointerDown(e)) return
              e.preventDefault()
              try {
                e.currentTarget.setPointerCapture?.(e.pointerId)
              } catch {
                // Synthetic
              }
              gestureRef.current = {
                edge,
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                origin: { x: 0, y: 0, width: sizeRef.current.width, height: sizeRef.current.height },
              }
            }}
            onPointerMove={e => {
              const g = gestureRef.current
              if (!g || g.pointerId !== e.pointerId) return
              const next = computeResizeRect(
                g.origin,
                g.edge,
                { dx: e.clientX - g.startX, dy: e.clientY - g.startY },
                bounds,
                { minWidth, minHeight, maxWidth, maxHeight },
              )
              applySize({ width: next.width, height: next.height }, false)
            }}
            onPointerUp={e => {
              const g = gestureRef.current
              if (!g || g.pointerId !== e.pointerId) return
              gestureRef.current = null
              applySize(sizeRef.current, true)
            }}
            onPointerCancel={cancel}
            onLostPointerCapture={cancel}
            onKeyDown={e => {
              const step = 16
              const cur = sizeRef.current
              if (e.key === 'ArrowRight') {
                e.preventDefault()
                applySize({ width: Math.min(maxWidth, cur.width + step), height: cur.height }, true)
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                applySize({ width: Math.max(minWidth, cur.width - step), height: cur.height }, true)
              } else if (e.key === 'ArrowDown') {
                e.preventDefault()
                applySize({ width: cur.width, height: Math.min(maxHeight, cur.height + step) }, true)
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                applySize({ width: cur.width, height: Math.max(minHeight, cur.height - step) }, true)
              }
            }}
          />
        )
      })}
    </div>
  )
}
