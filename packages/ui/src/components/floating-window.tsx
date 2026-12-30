import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import {
  cancelDragSession,
  clampRectToBounds,
  commitDragSession,
  computeResizeRect,
  computeSnap,
  readVersionedLayout,
  startDragSession,
  writeVersionedLayout,
  type Bounds,
  type DragSession,
  type Rect,
  type ResizeEdge,
  type SnapGuide,
} from '@wii/interaction'
import { cn } from './cn.js'

export type FloatingWindowProps = {
  id: string
  title: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultRect?: Rect
  minWidth?: number
  minHeight?: number
  boundsRef?: React.RefObject<HTMLElement | null>
  storageKey?: string
  onLayoutCommit?: (rect: Rect) => void
  className?: string
  children: ReactNode
}

function validateRect(raw: unknown): Rect | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<Rect>
  if (
    typeof r.x === 'number' &&
    typeof r.y === 'number' &&
    typeof r.width === 'number' &&
    typeof r.height === 'number' &&
    Number.isFinite(r.x) &&
    Number.isFinite(r.y) &&
    Number.isFinite(r.width) &&
    Number.isFinite(r.height)
  ) {
    return { x: r.x, y: r.y, width: r.width, height: r.height }
  }
  return null
}

const DEFAULT_RECT: Rect = { x: 24, y: 24, width: 320, height: 220 }

const RESIZE_EDGES: Array<{ edge: ResizeEdge; label: string }> = [
  { edge: 'n', label: '上边' },
  { edge: 's', label: '下边' },
  { edge: 'e', label: '右边' },
  { edge: 'w', label: '左边' },
  { edge: 'ne', label: '右上角' },
  { edge: 'nw', label: '左上角' },
  { edge: 'se', label: '右下角' },
  { edge: 'sw', label: '左下角' },
]

type ActiveGesture = {
  kind: 'move' | 'resize'
  edge?: ResizeEdge
  pointerId: number
  startX: number
  startY: number
  activated: boolean
  session: DragSession
}

export function FloatingWindow({
  id,
  title,
  open = true,
  onOpenChange,
  defaultRect = DEFAULT_RECT,
  minWidth = 220,
  minHeight = 140,
  boundsRef,
  storageKey,
  onLayoutCommit,
  className,
  children,
}: FloatingWindowProps) {
  const getBounds = useCallback((): Bounds => {
    const el = boundsRef?.current
    if (el) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        return { width: r.width, height: r.height }
      }
    }
    if (typeof window !== 'undefined') {
      return { width: Math.max(320, window.innerWidth), height: Math.max(320, window.innerHeight) }
    }
    return { width: 1024, height: 768 }
  }, [boundsRef])

  const [rect, setRect] = useState<Rect>(() => {
    const saved = readVersionedLayout<Rect>(storageKey, 1, validateRect)
    return saved ?? defaultRect
  })
  const [guides, setGuides] = useState<SnapGuide[]>([])
  const rectRef = useRef<Rect>(rect)
  useEffect(() => {
    rectRef.current = rect
  }, [rect])

  // Unified gesture lifecycle shared by move and all 8 resize handles
  const gestureRef = useRef<ActiveGesture | null>(null)

  const commitRect = useCallback(
    (next: Rect) => {
      const clamped = clampRectToBounds(next, getBounds(), { minWidth, minHeight })
      rectRef.current = clamped
      setRect(clamped)
      writeVersionedLayout(storageKey, 1, clamped)
      onLayoutCommit?.(clamped)
    },
    [getBounds, minWidth, minHeight, storageKey, onLayoutCommit],
  )

  const cancelGesture = useCallback(() => {
    const active = gestureRef.current
    if (!active) return
    const cancelled = cancelDragSession(active.session)
    gestureRef.current = null
    setGuides([])
    rectRef.current = cancelled.rect
    setRect(cancelled.rect)
  }, [])

  // Re-clamp on container/viewport resize (e.g. external monitor removal or window shrink)
  useEffect(() => {
    const reclamp = () => {
      const next = clampRectToBounds(rectRef.current, getBounds(), { minWidth, minHeight })
      if (
        next.x !== rectRef.current.x ||
        next.y !== rectRef.current.y ||
        next.width !== rectRef.current.width ||
        next.height !== rectRef.current.height
      ) {
        rectRef.current = next
        setRect(next)
      }
    }
    const raf = requestAnimationFrame(reclamp)
    window.addEventListener('resize', reclamp)
    const el = boundsRef?.current
    let observer: ResizeObserver | null = null
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(reclamp)
      observer.observe(el)
    }
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', reclamp)
      observer?.disconnect()
    }
  }, [boundsRef, getBounds, minWidth, minHeight])

  // Escape cancels ANY in-progress gesture (move OR resize) without persisting
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && gestureRef.current) {
        event.preventDefault()
        cancelGesture()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      cancelGesture()
    }
  }, [cancelGesture])

  if (!open) return null

  const startGesture = (
    kind: 'move' | 'resize',
    event: PointerEvent<HTMLDivElement>,
    edge?: ResizeEdge,
  ) => {
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic pointer
    }
    gestureRef.current = {
      kind,
      edge,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      activated: kind === 'resize',
      session: startDragSession(rectRef.current),
    }
  }

  const moveGesture = (event: PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current
    if (!g || g.pointerId !== event.pointerId) return
    const dx = event.clientX - g.startX
    const dy = event.clientY - g.startY

    if (g.kind === 'move') {
      if (!g.activated && Math.hypot(dx, dy) < 4) return
      g.activated = true
      const raw: Rect = {
        ...g.session.origin,
        x: g.session.origin.x + dx,
        y: g.session.origin.y + dy,
      }
      const snapped = computeSnap(raw, {
        bounds: getBounds(),
        lockState: g.session.lock,
        altKey: event.altKey,
        constraints: { minWidth, minHeight },
      })
      g.session.preview = snapped.rect
      g.session.lock = snapped.lock
      setGuides(snapped.guides)
      rectRef.current = snapped.rect
      setRect(snapped.rect)
    } else if (g.edge) {
      if (dx !== 0 || dy !== 0) g.activated = true
      const next = computeResizeRect(
        g.session.origin,
        g.edge,
        { dx, dy },
        getBounds(),
        { minWidth, minHeight },
      )
      g.session.preview = next
      rectRef.current = next
      setRect(next)
    }
  }

  const finishGesture = (event: PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current
    if (!g || g.pointerId !== event.pointerId) return
    const { activated, session } = g
    const committed = commitDragSession(session)
    gestureRef.current = null
    setGuides([])
    if (activated) {
      commitRect(committed.rect)
    }
  }

  const handleHeaderPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null
    if (target?.closest('button, a, input, select, textarea')) return
    const sel = typeof window !== 'undefined' ? window.getSelection()?.toString() : ''
    if (sel && sel.length > 0) return
    startGesture('move', event)
  }

  const handleHeaderKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 32 : 16
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      commitRect({ ...rectRef.current, x: rectRef.current.x - step })
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      commitRect({ ...rectRef.current, x: rectRef.current.x + step })
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      commitRect({ ...rectRef.current, y: rectRef.current.y - step })
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      commitRect({ ...rectRef.current, y: rectRef.current.y + step })
    }
  }

  return (
    <>
      {guides.map(guide => (
        <div
          key={`${guide.axis}-${guide.targetId}`}
          aria-hidden="true"
          data-wii-snap-guide=""
          data-state={guide.state}
          className="wii-snap-guide"
          style={
            guide.axis === 'x'
              ? { left: `${guide.position}px`, top: 0, bottom: 0, width: '1px' }
              : { top: `${guide.position}px`, left: 0, right: 0, height: '1px' }
          }
        />
      ))}
      <section
        aria-label={title}
        data-wii-floating-window=""
        data-window-id={id}
        className={cn('wii-floating-window', className)}
        style={{
          left: `${rect.x}px`,
          top: `${rect.y}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
        }}
      >
        <div
          className="wii-floating-header"
          tabIndex={0}
          role="region"
          aria-label={`${title} 标题栏（方向键移动）`}
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={moveGesture}
          onPointerUp={finishGesture}
          onPointerCancel={cancelGesture}
          onLostPointerCapture={cancelGesture}
          onKeyDown={handleHeaderKeyDown}
        >
          <strong className="wii-floating-title">{title}</strong>
          <div className="wii-floating-actions">
            <button
              type="button"
              className="wii-button"
              data-variant="ghost"
              data-size="xs"
              onClick={() => commitRect(defaultRect)}
            >
              复位
            </button>
            {onOpenChange && (
              <button
                type="button"
                className="wii-button wii-icon-button"
                data-variant="ghost"
                data-size="xs"
                aria-label={`关闭 ${title}`}
                onClick={() => onOpenChange(false)}
              >
                ×
              </button>
            )}
          </div>
        </div>
        <div className="wii-floating-body">{children}</div>
        {RESIZE_EDGES.map(({ edge, label }) => (
          <div
            key={edge}
            role={edge === 'se' ? 'separator' : undefined}
            tabIndex={edge === 'se' ? 0 : undefined}
            aria-label={edge === 'se' ? `调整 ${title} 尺寸` : `拖动${label}调整 ${title} 尺寸`}
            data-wii-resizer={edge}
            className={cn('wii-floating-resizer', `wii-floating-resizer-${edge}`)}
            onPointerDown={e => startGesture('resize', e, edge)}
            onPointerMove={moveGesture}
            onPointerUp={finishGesture}
            onPointerCancel={cancelGesture}
            onLostPointerCapture={cancelGesture}
            onKeyDown={
              edge === 'se'
                ? e => {
                    const step = 20
                    if (e.key === 'ArrowRight') {
                      e.preventDefault()
                      commitRect(computeResizeRect(rectRef.current, 'se', { dx: step, dy: 0 }, getBounds(), { minWidth, minHeight }))
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault()
                      commitRect(computeResizeRect(rectRef.current, 'se', { dx: -step, dy: 0 }, getBounds(), { minWidth, minHeight }))
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault()
                      commitRect(computeResizeRect(rectRef.current, 'se', { dx: 0, dy: step }, getBounds(), { minWidth, minHeight }))
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault()
                      commitRect(computeResizeRect(rectRef.current, 'se', { dx: 0, dy: -step }, getBounds(), { minWidth, minHeight }))
                    }
                  }
                : undefined
            }
          />
        ))}
      </section>
    </>
  )
}
