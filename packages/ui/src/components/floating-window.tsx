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
  buildContainerSnapCandidates,
  buildElementSnapCandidates,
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
} from '@weimin96/wiui-interaction'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { isPrimaryPointerDown } from './interaction-helpers.js'

export type FloatingDockSide = 'left' | 'right' | 'bottom'

export type FloatingWindowProps = {
  id: string
  scope?: string
  title: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultRect?: Rect
  minWidth?: number
  minHeight?: number
  boundsRef?: React.RefObject<HTMLElement | null>
  storageKey?: string
  onLayoutCommit?: (rect: Rect) => void
  onDock?: (side: FloatingDockSide) => void
  dockThreshold?: number
  /** Show a minimize control that folds the window down to its title bar. */
  minimizable?: boolean
  /** Show a maximize/restore control that fills the current bounds. */
  maximizable?: boolean
  className?: string
  children: ReactNode
}

// Scoped multi-window z-order & peer-snap registry (isolates separate Workspaces cleanly)
type WindowScopeState = {
  order: string[]
  rects: Map<string, Rect>
  listeners: Set<() => void>
}

const namedScopes = new Map<string, WindowScopeState>()
const elementScopes = new WeakMap<HTMLElement, WindowScopeState>()

function createScopeState(): WindowScopeState {
  return { order: [], rects: new Map(), listeners: new Set() }
}

function getScopeState(scope: string | undefined, boundsEl: HTMLElement | null): WindowScopeState {
  if (scope) {
    let s = namedScopes.get(scope)
    if (!s) {
      s = createScopeState()
      namedScopes.set(scope, s)
    }
    return s
  }
  if (boundsEl) {
    let s = elementScopes.get(boundsEl)
    if (!s) {
      s = createScopeState()
      elementScopes.set(boundsEl, s)
    }
    return s
  }
  let fallback = namedScopes.get('__default__')
  if (!fallback) {
    fallback = createScopeState()
    namedScopes.set('__default__', fallback)
  }
  return fallback
}

function registerWindow(scopeState: WindowScopeState, id: string) {
  if (!scopeState.order.includes(id)) {
    scopeState.order.push(id)
    scopeState.listeners.forEach(fn => fn())
  }
}

function unregisterWindow(scopeState: WindowScopeState, id: string) {
  scopeState.rects.delete(id)
  const idx = scopeState.order.indexOf(id)
  if (idx !== -1) {
    scopeState.order.splice(idx, 1)
    scopeState.listeners.forEach(fn => fn())
  }
}

function bringWindowToFront(scopeState: WindowScopeState, id: string) {
  const idx = scopeState.order.indexOf(id)
  if (idx !== -1 && idx === scopeState.order.length - 1) return
  if (idx !== -1) scopeState.order.splice(idx, 1)
  scopeState.order.push(id)
  scopeState.listeners.forEach(fn => fn())
}

function getWindowStackRank(scopeState: WindowScopeState, id: string): { rank: number; isTop: boolean } {
  const idx = scopeState.order.indexOf(id)
  if (idx === -1) return { rank: 0, isTop: true }
  return { rank: idx, isTop: idx === scopeState.order.length - 1 }
}

function getPeerRects(scopeState: WindowScopeState, selfId: string): Array<{ id: string; rect: Rect }> {
  const peers: Array<{ id: string; rect: Rect }> = []
  for (const [peerId, rect] of scopeState.rects.entries()) {
    if (peerId === selfId) continue
    peers.push({ id: peerId, rect })
  }
  return peers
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

const RESIZE_EDGES: ResizeEdge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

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
  scope,
  title,
  open = true,
  onOpenChange,
  defaultRect = DEFAULT_RECT,
  minWidth = 220,
  minHeight = 140,
  boundsRef,
  storageKey,
  onLayoutCommit,
  onDock,
  dockThreshold = 28,
  minimizable = false,
  maximizable = false,
  className,
  children,
}: FloatingWindowProps) {
  const text = useText()
  const getBounds = useCallback((): Bounds => {
    const el = boundsRef?.current
    if (el) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        // The window is absolutely positioned against the bounds element's padding box
        // (inside its border). Subtracting borders keeps maximize/clamp inside a bordered stage.
        const style = window.getComputedStyle(el)
        const borderX =
          (Number.parseFloat(style.borderLeftWidth) || 0) +
          (Number.parseFloat(style.borderRightWidth) || 0)
        const borderY =
          (Number.parseFloat(style.borderTopWidth) || 0) +
          (Number.parseFloat(style.borderBottomWidth) || 0)
        return {
          width: Math.max(0, r.width - borderX),
          height: Math.max(0, r.height - borderY),
        }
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
  const [boundsWidth, setBoundsWidth] = useState(1024)
  const [dockPreview, setDockPreview] = useState<FloatingDockSide | null>(null)
  const [minimized, setMinimized] = useState(false)
  const [maximized, setMaximized] = useState(false)
  const restoreRectRef = useRef<Rect | null>(null)
  const dockPreviewRef = useRef<FloatingDockSide | null>(null)
  const scopeStateRef = useRef<WindowScopeState | null>(null)
  const [stackRank, setStackRank] = useState<{ rank: number; isTop: boolean }>({ rank: 0, isTop: true })
  const rectRef = useRef<Rect>(rect)
  useEffect(() => {
    rectRef.current = rect
    if (open) {
      const s = getScopeState(scope, boundsRef?.current ?? null)
      scopeStateRef.current = s
      s.rects.set(id, rect)
    }
  }, [id, scope, open, boundsRef, rect])

  useEffect(() => {
    if (!open) return
    const s = getScopeState(scope, boundsRef?.current ?? null)
    scopeStateRef.current = s
    registerWindow(s, id)
    const sync = () => setStackRank(getWindowStackRank(s, id))
    sync()
    s.listeners.add(sync)
    return () => {
      s.listeners.delete(sync)
      unregisterWindow(s, id)
    }
  }, [id, scope, open, boundsRef])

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
    dockPreviewRef.current = null
    setDockPreview(null)
    rectRef.current = cancelled.rect
    setRect(cancelled.rect)
  }, [])

  // Re-clamp on container/viewport resize (e.g. external monitor removal or window shrink)
  useEffect(() => {
    const reclamp = () => {
      const width = getBounds().width
      setBoundsWidth(prev => (prev === width ? prev : width))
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

  const toggleMinimized = () => {
    setMinimized(prev => {
      if (!prev) {
        setMaximized(false)
        if (restoreRectRef.current) {
          rectRef.current = restoreRectRef.current
          setRect(restoreRectRef.current)
          restoreRectRef.current = null
        }
      }
      return !prev
    })
  }

  const toggleMaximized = () => {
    if (maximized) {
      const restored = restoreRectRef.current ?? rectRef.current
      restoreRectRef.current = null
      rectRef.current = restored
      setRect(restored)
      setMaximized(false)
    } else {
      setMinimized(false)
      restoreRectRef.current = rectRef.current
      const bounds = getBounds()
      const full: Rect = { x: 0, y: 0, width: Math.max(minWidth, bounds.width), height: Math.max(minHeight, bounds.height) }
      rectRef.current = full
      setRect(full)
      setMaximized(true)
    }
  }

  if (!open) return null

  const startGesture = (
    kind: 'move' | 'resize',
    event: PointerEvent<HTMLDivElement>,
    edge?: ResizeEdge,
  ) => {
    // Only activate drag/resize for primary button/pointer so right-click/middle-click never hijack host gestures
    if (!isPrimaryPointerDown(event)) return
    if (maximized || minimized) return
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
      const bounds = getBounds()
      const currentScope = scopeStateRef.current ?? getScopeState(scope, boundsRef?.current ?? null)
      const peers = getPeerRects(currentScope, id)
      const candidates = [
        ...buildContainerSnapCandidates(bounds),
        ...buildElementSnapCandidates(peers),
      ]
      const snapped = computeSnap(raw, {
        bounds,
        candidates,
        lockState: g.session.lock,
        altKey: event.altKey,
        constraints: { minWidth, minHeight },
      })
      g.session.preview = snapped.rect
      g.session.lock = snapped.lock
      setGuides(snapped.guides)
      rectRef.current = snapped.rect
      setRect(snapped.rect)

      if (onDock && !event.altKey) {
        const bounds = getBounds()
        // Only allow left/right side docking when stage has enough width for both canvas & docked panel
        const allowSideDock = bounds.width >= minWidth + 240
        let side: FloatingDockSide | null = null
        if (allowSideDock && snapped.rect.x <= dockThreshold) side = 'left'
        else if (allowSideDock && bounds.width - (snapped.rect.x + snapped.rect.width) <= dockThreshold) side = 'right'
        else if (bounds.height - (snapped.rect.y + snapped.rect.height) <= dockThreshold) side = 'bottom'
        dockPreviewRef.current = side
        setDockPreview(side)
      } else if (dockPreviewRef.current !== null) {
        dockPreviewRef.current = null
        setDockPreview(null)
      }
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
    const { activated, session, kind } = g
    const pendingDock = dockPreviewRef.current
    const committed = commitDragSession(session)
    gestureRef.current = null
    setGuides([])
    dockPreviewRef.current = null
    setDockPreview(null)
    if (activated && kind === 'move' && pendingDock && onDock) {
      onDock(pendingDock)
      return
    }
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
    if (maximized || minimized) return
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
      {dockPreview && (
        <div
          aria-hidden="true"
          data-wii-dock-preview={dockPreview}
          className={cn('wii-dock-preview', `wii-dock-preview-${dockPreview}`)}
        />
      )}
      <section
        aria-label={title}
        data-wii-floating-window=""
        data-window-id={id}
        data-active={stackRank.isTop ? 'true' : 'false'}
        data-minimized={minimized ? '' : undefined}
        data-maximized={maximized ? '' : undefined}
        className={cn('wii-floating-window', className)}
        style={{
          left: `${rect.x}px`,
          top: `${rect.y}px`,
          width: `${rect.width}px`,
          height: minimized ? 'auto' : `${rect.height}px`,
          zIndex: 20 + stackRank.rank,
        }}
        onPointerDownCapture={() => {
          const s = scopeStateRef.current ?? getScopeState(scope, boundsRef?.current ?? null)
          bringWindowToFront(s, id)
        }}
        onFocusCapture={() => {
          const s = scopeStateRef.current ?? getScopeState(scope, boundsRef?.current ?? null)
          bringWindowToFront(s, id)
        }}
      >
        <div
          className="wii-floating-header"
          tabIndex={0}
          role="region"
          aria-label={text('titleBarHint', title)}
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={moveGesture}
          onPointerUp={finishGesture}
          onPointerCancel={cancelGesture}
          onLostPointerCapture={cancelGesture}
          onKeyDown={handleHeaderKeyDown}
        >
          <strong className="wii-floating-title">{title}</strong>
          <div className="wii-floating-actions">
            {onDock && (
              <button
                type="button"
                className="wii-button"
                data-variant="ghost"
                data-size="xs"
                onClick={() => onDock('right')}
              >
                {text('dock')}
              </button>
            )}
            {minimizable && (
              <button
                type="button"
                className="wii-button wii-icon-button"
                data-variant="ghost"
                data-size="xs"
                aria-label={minimized ? text('restoreDownNamed', title) : text('minimizeNamed', title)}
                aria-pressed={minimized || undefined}
                onClick={toggleMinimized}
              >
                {minimized ? '▢' : '−'}
              </button>
            )}
            {maximizable && (
              <button
                type="button"
                className="wii-button wii-icon-button"
                data-variant="ghost"
                data-size="xs"
                aria-label={maximized ? text('restoreDownNamed', title) : text('maximizeNamed', title)}
                aria-pressed={maximized || undefined}
                onClick={toggleMaximized}
              >
                {maximized ? '❐' : '□'}
              </button>
            )}
            <button
              type="button"
              className="wii-button"
              data-variant="ghost"
              data-size="xs"
              onClick={() => commitRect(defaultRect)}
            >
              {text('resetPosition')}
            </button>
            {onOpenChange && (
              <button
                type="button"
                className="wii-button wii-icon-button"
                data-variant="ghost"
                data-size="xs"
                aria-label={text('closeNamed', title)}
                onClick={() => onOpenChange(false)}
              >
                ×
              </button>
            )}
          </div>
        </div>
        {!minimized && <div className="wii-floating-body">{children}</div>}
        {!minimized && !maximized && RESIZE_EDGES.map(edge => (
          <div
            key={edge}
            role={edge === 'se' ? 'separator' : undefined}
            tabIndex={edge === 'se' ? 0 : undefined}
            aria-label={edge === 'se' ? text('resizeNamed', title) : undefined}
            aria-orientation={edge === 'se' ? 'vertical' : undefined}
            aria-valuenow={edge === 'se' ? Math.round(rect.width) : undefined}
            aria-valuemin={edge === 'se' ? minWidth : undefined}
            aria-valuemax={
              edge === 'se'
                ? Math.max(minWidth, Math.round(rect.width), Math.round(boundsWidth - rect.x))
                : undefined
            }
            aria-valuetext={
              edge === 'se'
                ? text('sizeDescription', Math.round(rect.width), Math.round(rect.height))
                : undefined
            }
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
