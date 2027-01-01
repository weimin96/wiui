export * from './grid-engine.js'
export * from './history.js'
export * from './command-registry.js'
export * from './filter-engine.js'
export * from './transaction-bus.js'
export * from './grid-datasource.js'

export type Rect = {
  x: number
  y: number
  width: number
  height: number
}

export type Bounds = {
  x?: number
  y?: number
  width: number
  height: number
}

export type SizeConstraints = {
  minWidth?: number
  minHeight?: number
  maxWidth?: number
  maxHeight?: number
}

export type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

export type SnapTargetKind = 'container' | 'element' | 'center' | 'grid'

export type SnapAnchor = 'start' | 'end' | 'center'

export type SnapCandidate = {
  id: string
  kind: SnapTargetKind
  axis: 'x' | 'y'
  position: number
  anchor: SnapAnchor
  rect?: Rect
}

export type SnapLock = {
  id: string
  kind: SnapTargetKind
  axis: 'x' | 'y'
  position: number
  anchor: SnapAnchor
}

export type SnapLockState = {
  x: SnapLock | null
  y: SnapLock | null
}

export type SnapGuide = {
  axis: 'x' | 'y'
  position: number
  state: 'preview' | 'locked'
  targetId: string
}

export type SnapThresholds = {
  preview?: number
  lock?: number
  release?: number
}

export type SnapResult = {
  rect: Rect
  lock: SnapLockState
  guides: SnapGuide[]
  status: {
    x: 'free' | 'preview' | 'locked'
    y: 'free' | 'preview' | 'locked'
  }
}

const KIND_PRIORITY: Record<SnapTargetKind, number> = {
  container: 0,
  element: 1,
  center: 2,
  grid: 3,
}

export function clampRectToBounds(
  rect: Rect,
  bounds: Bounds,
  constraints: SizeConstraints = {},
): Rect {
  const bx = bounds.x ?? 0
  const by = bounds.y ?? 0
  const bw = Math.max(1, bounds.width)
  const bh = Math.max(1, bounds.height)

  const minW = Math.min(constraints.minWidth ?? 120, bw)
  const minH = Math.min(constraints.minHeight ?? 80, bh)
  const maxW = Math.min(constraints.maxWidth ?? bw, bw)
  const maxH = Math.min(constraints.maxHeight ?? bh, bh)

  const width = Math.max(minW, Math.min(maxW, Number.isFinite(rect.width) ? rect.width : minW))
  const height = Math.max(minH, Math.min(maxH, Number.isFinite(rect.height) ? rect.height : minH))

  const maxX = bx + Math.max(0, bw - width)
  const maxY = by + Math.max(0, bh - height)
  const x = Math.max(bx, Math.min(maxX, Number.isFinite(rect.x) ? rect.x : bx))
  const y = Math.max(by, Math.min(maxY, Number.isFinite(rect.y) ? rect.y : by))

  return { x, y, width, height }
}

export function computeResizeRect(
  origin: Rect,
  edge: ResizeEdge,
  delta: { dx: number; dy: number },
  bounds: Bounds,
  constraints: SizeConstraints = {},
): Rect {
  const bx = bounds.x ?? 0
  const by = bounds.y ?? 0
  const bw = Math.max(1, bounds.width)
  const bh = Math.max(1, bounds.height)

  const minW = Math.min(constraints.minWidth ?? 120, bw)
  const minH = Math.min(constraints.minHeight ?? 80, bh)
  const maxW = Math.min(constraints.maxWidth ?? bw, bw)
  const maxH = Math.min(constraints.maxHeight ?? bh, bh)

  let { x, y, width, height } = origin
  const right = origin.x + origin.width
  const bottom = origin.y + origin.height

  if (edge.includes('e')) {
    const rawW = origin.width + delta.dx
    const maxAvail = bx + bw - origin.x
    width = Math.max(minW, Math.min(Math.min(maxW, maxAvail), rawW))
  }
  if (edge.includes('w')) {
    const rawW = origin.width - delta.dx
    const maxAvail = right - bx
    width = Math.max(minW, Math.min(Math.min(maxW, maxAvail), rawW))
    x = right - width
  }
  if (edge.includes('s')) {
    const rawH = origin.height + delta.dy
    const maxAvail = by + bh - origin.y
    height = Math.max(minH, Math.min(Math.min(maxH, maxAvail), rawH))
  }
  if (edge.includes('n')) {
    const rawH = origin.height - delta.dy
    const maxAvail = bottom - by
    height = Math.max(minH, Math.min(Math.min(maxH, maxAvail), rawH))
    y = bottom - height
  }

  return clampRectToBounds({ x, y, width, height }, bounds, constraints)
}

function getEdgeCoord(rect: Rect, axis: 'x' | 'y', anchor: SnapAnchor): number {
  const start = axis === 'x' ? rect.x : rect.y
  const size = axis === 'x' ? rect.width : rect.height
  if (anchor === 'start') return start
  if (anchor === 'end') return start + size
  return start + size / 2
}

function applyAnchorCoord(rect: Rect, axis: 'x' | 'y', anchor: SnapAnchor, targetPos: number): number {
  const size = axis === 'x' ? rect.width : rect.height
  if (anchor === 'start') return targetPos
  if (anchor === 'end') return targetPos - size
  return targetPos - size / 2
}

function overlapsOrthogonal(rawRect: Rect, other: Rect, axis: 'x' | 'y'): boolean {
  if (axis === 'x') {
    return rawRect.y < other.y + other.height && rawRect.y + rawRect.height > other.y
  }
  return rawRect.x < other.x + other.width && rawRect.x + rawRect.width > other.x
}

export function buildContainerSnapCandidates(bounds: Bounds): SnapCandidate[] {
  const bx = bounds.x ?? 0
  const by = bounds.y ?? 0
  return [
    { id: 'container:left', kind: 'container', axis: 'x', position: bx, anchor: 'start' },
    { id: 'container:right', kind: 'container', axis: 'x', position: bx + bounds.width, anchor: 'end' },
    { id: 'container:top', kind: 'container', axis: 'y', position: by, anchor: 'start' },
    { id: 'container:bottom', kind: 'container', axis: 'y', position: by + bounds.height, anchor: 'end' },
    { id: 'container:center-x', kind: 'center', axis: 'x', position: bx + bounds.width / 2, anchor: 'center' },
    { id: 'container:center-y', kind: 'center', axis: 'y', position: by + bounds.height / 2, anchor: 'center' },
  ]
}

export function buildElementSnapCandidates(
  peers: Array<{ id: string; rect: Rect }>,
): SnapCandidate[] {
  const out: SnapCandidate[] = []
  for (const { id, rect } of peers) {
    const right = rect.x + rect.width
    const bottom = rect.y + rect.height
    const cx = rect.x + rect.width / 2
    const cy = rect.y + rect.height / 2
    // X-axis: edge alignment + side-by-side adjacency + center
    out.push(
      { id: `el:${id}:left-align`, kind: 'element', axis: 'x', position: rect.x, anchor: 'start', rect },
      { id: `el:${id}:right-align`, kind: 'element', axis: 'x', position: right, anchor: 'end', rect },
      { id: `el:${id}:snap-right`, kind: 'element', axis: 'x', position: right, anchor: 'start', rect },
      { id: `el:${id}:snap-left`, kind: 'element', axis: 'x', position: rect.x, anchor: 'end', rect },
      { id: `el:${id}:center-x`, kind: 'element', axis: 'x', position: cx, anchor: 'center', rect },
    )
    // Y-axis: edge alignment + top/bottom adjacency + center
    out.push(
      { id: `el:${id}:top-align`, kind: 'element', axis: 'y', position: rect.y, anchor: 'start', rect },
      { id: `el:${id}:bottom-align`, kind: 'element', axis: 'y', position: bottom, anchor: 'end', rect },
      { id: `el:${id}:snap-bottom`, kind: 'element', axis: 'y', position: bottom, anchor: 'start', rect },
      { id: `el:${id}:snap-top`, kind: 'element', axis: 'y', position: rect.y, anchor: 'end', rect },
      { id: `el:${id}:center-y`, kind: 'element', axis: 'y', position: cy, anchor: 'center', rect },
    )
  }
  return out
}

export function computeSnap(
  rawRect: Rect,
  options: {
    bounds: Bounds
    candidates?: SnapCandidate[]
    lockState?: SnapLockState
    altKey?: boolean
    thresholds?: SnapThresholds
    constraints?: SizeConstraints
  },
): SnapResult {
  const previewDist = options.thresholds?.preview ?? 16
  const lockDist = options.thresholds?.lock ?? 8
  const releaseDist = options.thresholds?.release ?? 20
  const prevLock = options.lockState ?? { x: null, y: null }

  if (options.altKey) {
    return {
      rect: clampRectToBounds(rawRect, options.bounds, options.constraints),
      lock: { x: null, y: null },
      guides: [],
      status: { x: 'free', y: 'free' },
    }
  }

  const allCandidates = options.candidates ?? buildContainerSnapCandidates(options.bounds)
  const guides: SnapGuide[] = []
  const nextLock: SnapLockState = { x: null, y: null }
  const status: { x: 'free' | 'preview' | 'locked'; y: 'free' | 'preview' | 'locked' } = {
    x: 'free',
    y: 'free',
  }

  let nextX = rawRect.x
  let nextY = rawRect.y

  for (const axis of ['x', 'y'] as const) {
    const axisCandidates = allCandidates.filter(c => {
      if (c.axis !== axis) return false
      if (c.kind === 'element' && c.rect && !overlapsOrthogonal(rawRect, c.rect, axis)) {
        return false
      }
      return true
    })

    const existingLock = prevLock[axis]
    if (existingLock) {
      const stillExists = axisCandidates.find(
        c => c.id === existingLock.id && c.anchor === existingLock.anchor,
      )
      if (stillExists) {
        const dist = Math.abs(getEdgeCoord(rawRect, axis, stillExists.anchor) - stillExists.position)
        if (dist < releaseDist) {
          nextLock[axis] = {
            id: stillExists.id,
            kind: stillExists.kind,
            axis,
            position: stillExists.position,
            anchor: stillExists.anchor,
          }
          status[axis] = 'locked'
          guides.push({
            axis,
            position: stillExists.position,
            state: 'locked',
            targetId: stillExists.id,
          })
          const snapped = applyAnchorCoord(rawRect, axis, stillExists.anchor, stillExists.position)
          if (axis === 'x') nextX = snapped
          else nextY = snapped
          continue
        }
      }
    }

    // Choose best unlocked candidate by: distance -> kind priority -> stable id
    let best: { candidate: SnapCandidate; dist: number } | null = null
    for (const candidate of axisCandidates) {
      const dist = Math.abs(getEdgeCoord(rawRect, axis, candidate.anchor) - candidate.position)
      if (dist > previewDist) continue
      if (
        !best ||
        dist < best.dist ||
        (dist === best.dist && KIND_PRIORITY[candidate.kind] < KIND_PRIORITY[best.candidate.kind]) ||
        (dist === best.dist &&
          KIND_PRIORITY[candidate.kind] === KIND_PRIORITY[best.candidate.kind] &&
          candidate.id < best.candidate.id)
      ) {
        best = { candidate, dist }
      }
    }

    if (best) {
      if (best.dist <= lockDist) {
        nextLock[axis] = {
          id: best.candidate.id,
          kind: best.candidate.kind,
          axis,
          position: best.candidate.position,
          anchor: best.candidate.anchor,
        }
        status[axis] = 'locked'
        guides.push({
          axis,
          position: best.candidate.position,
          state: 'locked',
          targetId: best.candidate.id,
        })
        const snapped = applyAnchorCoord(rawRect, axis, best.candidate.anchor, best.candidate.position)
        if (axis === 'x') nextX = snapped
        else nextY = snapped
      } else {
        status[axis] = 'preview'
        guides.push({
          axis,
          position: best.candidate.position,
          state: 'preview',
          targetId: best.candidate.id,
        })
      }
    }
  }

  return {
    rect: clampRectToBounds({ ...rawRect, x: nextX, y: nextY }, options.bounds, options.constraints),
    lock: nextLock,
    guides,
    status,
  }
}

export type DragSession = {
  origin: Rect
  preview: Rect
  lock: SnapLockState
  active: boolean
  committed: boolean
}

export function startDragSession(origin: Rect): DragSession {
  return {
    origin: { ...origin },
    preview: { ...origin },
    lock: { x: null, y: null },
    active: true,
    committed: false,
  }
}

export function commitDragSession(session: DragSession): { session: DragSession; rect: Rect } {
  if (!session.active) {
    return { session, rect: session.preview }
  }
  return {
    session: { ...session, active: false, committed: true },
    rect: { ...session.preview },
  }
}

export function cancelDragSession(session: DragSession): { session: DragSession; rect: Rect } {
  // Normal release followed by lostpointercapture must NOT roll back a committed drag
  if (session.committed) {
    return { session, rect: session.preview }
  }
  return {
    session: {
      ...session,
      preview: { ...session.origin },
      lock: { x: null, y: null },
      active: false,
      committed: false,
    },
    rect: { ...session.origin },
  }
}

export type VersionedLayoutRecord<T> = {
  schemaVersion: number
  data: T
}

export function readVersionedLayout<T>(
  storageKey: string | undefined,
  schemaVersion: number,
  validate: (raw: unknown) => T | null,
): T | null {
  if (!storageKey || typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<VersionedLayoutRecord<unknown>>
    if (parsed.schemaVersion !== schemaVersion) return null
    return validate(parsed.data)
  } catch {
    return null
  }
}

export function writeVersionedLayout<T>(
  storageKey: string | undefined,
  schemaVersion: number,
  data: T,
): boolean {
  if (!storageKey || typeof window === 'undefined') return false
  try {
    const record: VersionedLayoutRecord<T> = { schemaVersion, data }
    window.localStorage.setItem(storageKey, JSON.stringify(record))
    return true
  } catch {
    return false
  }
}

export type FloatingSide = 'top' | 'bottom'

export type FloatingPositionResult = {
  top: number
  left: number
  side: FloatingSide
  maxHeight: number
  transformOrigin: string
}

export function computeFloatingPosition(
  anchor: { top: number; bottom: number; left: number; right: number; width: number; height: number },
  floating: { width: number; height: number },
  viewport: { width: number; height: number },
  options: {
    preferredSide?: FloatingSide
    align?: 'start' | 'center'
    sideOffset?: number
    padding?: number
    direction?: 'ltr' | 'rtl'
  } = {},
): FloatingPositionResult {
  const preferredSide = options.preferredSide ?? 'bottom'
  const align = options.align ?? 'start'
  const sideOffset = options.sideOffset ?? 6
  const padding = options.padding ?? 8
  const rtl = options.direction === 'rtl'

  const spaceBelow = viewport.height - anchor.bottom - sideOffset - padding
  const spaceAbove = anchor.top - sideOffset - padding

  let side: FloatingSide = preferredSide
  if (preferredSide === 'bottom' && floating.height > spaceBelow && spaceAbove > spaceBelow) {
    side = 'top'
  } else if (preferredSide === 'top' && floating.height > spaceAbove && spaceBelow > spaceAbove) {
    side = 'bottom'
  }

  const availableHeight = Math.max(80, Math.floor(side === 'bottom' ? spaceBelow : spaceAbove))
  const effectiveHeight = Math.min(floating.height, availableHeight)

  const rawTop =
    side === 'bottom'
      ? anchor.bottom + sideOffset
      : anchor.top - sideOffset - effectiveHeight

  const top = Math.max(padding, Math.min(viewport.height - effectiveHeight - padding, rawTop))

  const rawLeft =
    align === 'center'
      ? anchor.left + anchor.width / 2 - floating.width / 2
      : rtl
        ? anchor.right - floating.width
        : anchor.left
  const left = Math.max(padding, Math.min(viewport.width - floating.width - padding, rawLeft))

  const transformOrigin =
    side === 'bottom'
      ? align === 'center'
        ? 'top center'
        : rtl
          ? 'top right'
          : 'top left'
      : align === 'center'
        ? 'bottom center'
        : rtl
          ? 'bottom right'
          : 'bottom left'

  return {
    top: Math.round(top),
    left: Math.round(left),
    side,
    maxHeight: availableHeight,
    transformOrigin,
  }
}

/* ---------- Motion math: cubic-bezier easing & spring integration ---------- */

function bezierAxis(t: number, p1: number, p2: number): number {
  const a = 1 - 3 * p2 + 3 * p1
  const b = 3 * p2 - 6 * p1
  const c = 3 * p1
  return ((a * t + b) * t + c) * t
}

function bezierSlope(t: number, p1: number, p2: number): number {
  const a = 1 - 3 * p2 + 3 * p1
  const b = 3 * p2 - 6 * p1
  const c = 3 * p1
  return (3 * a * t + 2 * b) * t + c
}

/**
 * CSS cubic-bezier(x1, y1, x2, y2) as a JS easing function.
 * x1/x2 are clamped to [0, 1]; y values may overshoot for spring-like curves.
 * Uses Newton-Raphson with a bisection fallback for browser-grade precision.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const cx1 = Math.max(0, Math.min(1, Number.isFinite(x1) ? x1 : 0))
  const cx2 = Math.max(0, Math.min(1, Number.isFinite(x2) ? x2 : 1))
  const cy1 = Number.isFinite(y1) ? y1 : 0
  const cy2 = Number.isFinite(y2) ? y2 : 1
  if (cx1 === cy1 && cx2 === cy2) return x => Math.max(0, Math.min(1, x))

  const sampleCurveX = (t: number) => bezierAxis(t, cx1, cx2)
  const sampleCurveY = (t: number) => bezierAxis(t, cy1, cy2)
  const sampleDerivativeX = (t: number) => bezierSlope(t, cx1, cx2)

  return (x: number) => {
    if (!Number.isFinite(x)) return x > 0 ? 1 : 0
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 8; i += 1) {
      const currentX = sampleCurveX(t) - x
      if (Math.abs(currentX) < 1e-6) return sampleCurveY(t)
      const slope = sampleDerivativeX(t)
      if (Math.abs(slope) < 1e-6) break
      t -= currentX / slope
    }
    let low = 0
    let high = 1
    t = x
    for (let i = 0; i < 20; i += 1) {
      const currentX = sampleCurveX(t)
      if (Math.abs(currentX - x) < 1e-6) break
      if (currentX < x) low = t
      else high = t
      t = (low + high) / 2
    }
    return sampleCurveY(t)
  }
}

export const easings = {
  standard: cubicBezier(0.2, 0, 0, 1),
  enter: cubicBezier(0.16, 1, 0.3, 1),
  exit: cubicBezier(0.4, 0, 1, 1),
  spring: cubicBezier(0.22, 1.2, 0.36, 1),
} as const

export type SpringConfig = {
  stiffness?: number
  damping?: number
  mass?: number
  restDelta?: number
  restSpeed?: number
}

export type SpringState = {
  position: number
  velocity: number
}

/**
 * Advances a damped harmonic oscillator by dtSeconds with fixed sub-stepping so
 * frame-time spikes cannot destabilise the integration. Deterministic and pure.
 */
export function stepSpring(
  state: SpringState,
  target: number,
  dtSeconds: number,
  config: SpringConfig = {},
): SpringState {
  const stiffness = config.stiffness ?? 220
  const damping = config.damping ?? 24
  const mass = Math.max(0.01, config.mass ?? 1)
  const restDelta = config.restDelta ?? 0.001
  const restSpeed = config.restSpeed ?? 0.001
  const dt = Math.max(0, Math.min(0.064, Number.isFinite(dtSeconds) ? dtSeconds : 0.016))
  if (dt === 0) return state
  if (Math.abs(state.position - target) < restDelta && Math.abs(state.velocity) < restSpeed) {
    return { position: target, velocity: 0 }
  }
  const steps = Math.max(1, Math.ceil(dt / 0.008))
  const h = dt / steps
  let position = state.position
  let velocity = state.velocity
  for (let i = 0; i < steps; i += 1) {
    const force = -stiffness * (position - target) - damping * velocity
    velocity += (force / mass) * h
    position += velocity * h
  }
  if (Math.abs(position - target) < restDelta && Math.abs(velocity) < restSpeed) {
    return { position: target, velocity: 0 }
  }
  return { position, velocity }
}

export * from './dock-layout.js'

export * from './window-manager.js'
