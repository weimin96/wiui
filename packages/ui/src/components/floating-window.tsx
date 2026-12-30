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

  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    activated: boolean
    session: DragSession
  } | null>(null)

  const resizeRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    origin: Rect
  } | null>(null)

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

  // Escape cancels in-progress drag without writing persistence
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && dragRef.current) {
        const { rect: restored } = cancelDragSession(dragRef.current.session)
        dragRef.current = null
        setGuides([])
        rectRef.current = restored
        setRect(restored)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (!open) return null

  const handleHeaderPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null
    if (target?.closest('button, a, input, select, textarea')) return
    const sel = typeof window !== 'undefined' ? window.getSelection()?.toString() : ''
    if (sel && sel.length > 0) return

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
      activated: false,
      session: startDragSession(rectRef.current),
    }
  }

  const handleHeaderPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.activated && Math.hypot(dx, dy) < 4) return
    drag.activated = true

    const raw: Rect = {
      ...drag.session.origin,
      x: drag.session.origin.x + dx,
      y: drag.session.origin.y + dy,
    }
    const snapped = computeSnap(raw, {
      bounds: getBounds(),
      lockState: drag.session.lock,
      altKey: event.altKey,
      constraints: { minWidth, minHeight },
    })
    drag.session.preview = snapped.rect
    drag.session.lock = snapped.lock
    setGuides(snapped.guides)
    rectRef.current = snapped.rect
    setRect(snapped.rect)
  }

  const handleHeaderPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const { activated, session } = drag
    dragRef.current = null
    setGuides([])
    if (activated) {
      const committed = commitDragSession(session)
      commitRect(committed.rect)
    }
  }

  const handleHeaderPointerCancel = () => {
    const drag = dragRef.current
    if (!drag) return
    const cancelled = cancelDragSession(drag.session)
    dragRef.current = null
    setGuides([])
    rectRef.current = cancelled.rect
    setRect(cancelled.rect)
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

  const handleResizePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic pointer
    }
    resizeRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: { ...rectRef.current },
    }
  }

  const handleResizePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const resize = resizeRef.current
    if (!resize || resize.pointerId !== event.pointerId) return
    const next = computeResizeRect(
      resize.origin,
      'se',
      { dx: event.clientX - resize.startX, dy: event.clientY - resize.startY },
      getBounds(),
      { minWidth, minHeight },
    )
    rectRef.current = next
    setRect(next)
  }

  const handleResizePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const resize = resizeRef.current
    if (!resize || resize.pointerId !== event.pointerId) return
    resizeRef.current = null
    commitRect(rectRef.current)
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
          onPointerMove={handleHeaderPointerMove}
          onPointerUp={handleHeaderPointerUp}
          onPointerCancel={handleHeaderPointerCancel}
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
        <div
          role="separator"
          tabIndex={0}
          aria-label={`调整 ${title} 尺寸`}
          className="wii-floating-resizer"
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          onKeyDown={e => {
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
          }}
        />
      </section>
    </>
  )
}
