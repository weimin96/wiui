/**
 * Pure immutable WindowManager for floating panels.
 * Coordinates `x`/`y` are relative to the bounds container's content box.
 */

export type WindowRect = {
  x: number
  y: number
  width: number
  height: number
}

export type WindowManagerItem = {
  id: string
  panelId: string
  rect: WindowRect
  open: boolean
}

export type WindowManagerState = {
  windows: WindowManagerItem[]
}

const DEFAULT_WIDTH = 320
const DEFAULT_HEIGHT = 220
const CASCADE_STEP = 28
const CASCADE_MARGIN = 16
const MIN_WIDTH = 80
const MIN_HEIGHT = 80

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

function isValidRect(raw: unknown): raw is WindowRect {
  if (!raw || typeof raw !== 'object') return false
  const r = raw as Partial<WindowRect>
  return (
    typeof r.x === 'number' &&
    Number.isFinite(r.x) &&
    typeof r.y === 'number' &&
    Number.isFinite(r.y) &&
    typeof r.width === 'number' &&
    Number.isFinite(r.width) &&
    r.width > 0 &&
    typeof r.height === 'number' &&
    Number.isFinite(r.height) &&
    r.height > 0
  )
}

function sanitizeBounds(bounds?: { width: number; height: number }): { width: number; height: number } | null {
  if (!bounds || typeof bounds !== 'object') return null
  if (!Number.isFinite(bounds.width) || !Number.isFinite(bounds.height)) return null
  if (bounds.width <= 0 || bounds.height <= 0) return null
  return { width: bounds.width, height: bounds.height }
}

function clampToPairBounds(rect: WindowRect, bounds: { width: number; height: number }): WindowRect {
  const maxX = Math.max(0, bounds.width - rect.width)
  const maxY = Math.max(0, bounds.height - Math.min(40, rect.height))
  return {
    width: rect.width,
    height: rect.height,
    x: Math.min(maxX, Math.max(0, rect.x)),
    y: Math.min(maxY, Math.max(0, rect.y)),
  }
}

function normalizeManagedRect(
  rect: Partial<WindowRect> | undefined,
  fallback: WindowRect,
  bounds?: { width: number; height: number },
): WindowRect {
  const width =
    rect && typeof rect.width === 'number' && Number.isFinite(rect.width)
      ? Math.max(MIN_WIDTH, rect.width)
      : fallback.width
  const height =
    rect && typeof rect.height === 'number' && Number.isFinite(rect.height)
      ? Math.max(MIN_HEIGHT, rect.height)
      : fallback.height
  const x = rect && typeof rect.x === 'number' && Number.isFinite(rect.x) ? rect.x : fallback.x
  const y = rect && typeof rect.y === 'number' && Number.isFinite(rect.y) ? rect.y : fallback.y
  const next: WindowRect = { x, y, width, height }
  return bounds ? clampToPairBounds(next, bounds) : next
}

function defaultRectForIndex(index: number, bounds?: { width: number; height: number }): WindowRect {
  const width = bounds ? Math.min(DEFAULT_WIDTH, Math.max(1, bounds.width)) : DEFAULT_WIDTH
  const height = bounds ? Math.min(DEFAULT_HEIGHT, Math.max(1, bounds.height)) : DEFAULT_HEIGHT
  const maxX = bounds ? Math.max(0, bounds.width - width) : Number.POSITIVE_INFINITY
  const maxY = bounds ? Math.max(0, bounds.height - height) : Number.POSITIVE_INFINITY
  return {
    x: Math.min(maxX, CASCADE_MARGIN + index * CASCADE_STEP),
    y: Math.min(maxY, CASCADE_MARGIN + index * CASCADE_STEP),
    width,
    height,
  }
}

/** Creates a state with validated rects (finite positive width/height) and unique ids. */
export function createWindowManagerState(items?: WindowManagerItem[]): WindowManagerState {
  if (!Array.isArray(items)) return { windows: [] }
  const windows: WindowManagerItem[] = []
  const seenIds = new Set<string>()
  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    if (!isNonEmptyString(item.id) || !isNonEmptyString(item.panelId) || seenIds.has(item.id)) continue
    if (!isValidRect(item.rect)) continue
    seenIds.add(item.id)
    windows.push({
      id: item.id,
      panelId: item.panelId,
      rect: { ...item.rect },
      open: typeof item.open === 'boolean' ? item.open : true,
    })
  }
  return { windows }
}

/**
 * Opens (or re-opens/updates) a floating window keyed by `item.id`.
 * New windows without a valid `rect` cascade with 28px offsets from a default 320x220 size,
 * adapted and clamped to `bounds` so they never overflow the bottom/right edge.
 */
export function openFloatingWindow(
  state: WindowManagerState,
  item: { id: string; panelId: string; rect?: WindowRect },
  bounds?: { width: number; height: number },
): WindowManagerState {
  const currentWindows = Array.isArray(state?.windows) ? state.windows : []
  const safeBounds = sanitizeBounds(bounds)
  const validRect = item?.rect && isValidRect(item.rect) ? item.rect : undefined

  const existingIndex = currentWindows.findIndex(w => w.id === item?.id)
  if (existingIndex !== -1) {
    const windows = currentWindows.map((w, i) => {
      if (i !== existingIndex) return { ...w, rect: { ...w.rect } }
      const nextRect = normalizeManagedRect(validRect ?? w.rect, w.rect, safeBounds ?? undefined)
      return {
        ...w,
        panelId: isNonEmptyString(item.panelId) ? item.panelId : w.panelId,
        rect: nextRect,
        open: true,
      }
    })
    return { windows }
  }

  const panelId = isNonEmptyString(item?.panelId) ? item.panelId : item?.id
  if (!isNonEmptyString(item?.id) || !isNonEmptyString(panelId)) {
    return { windows: currentWindows.map(w => ({ ...w, rect: { ...w.rect } })) }
  }
  const rect = validRect
    ? normalizeManagedRect(validRect, validRect, safeBounds ?? undefined)
    : defaultRectForIndex(currentWindows.length, safeBounds ?? undefined)

  return {
    windows: [
      ...currentWindows.map(w => ({ ...w, rect: { ...w.rect } })),
      { id: item.id, panelId, rect, open: true },
    ],
  }
}

/** Removes the window with `id` from `windows` (idempotent). */
export function closeFloatingWindow(state: WindowManagerState, id: string): WindowManagerState {
  const currentWindows = Array.isArray(state?.windows) ? state.windows : []
  return { windows: currentWindows.filter(w => w.id !== id).map(w => ({ ...w, rect: { ...w.rect } })) }
}

/**
 * Updates a window's rect. Width/height are finite and at least 80px. With `bounds`, clamps
 * `x` to `[0, max(0, bounds.width - width)]` and `y` to
 * `[0, max(0, bounds.height - min(40, height))]` so the title bar stays reachable.
 */
export function setFloatingWindowRect(
  state: WindowManagerState,
  id: string,
  rect: WindowRect,
  bounds?: { width: number; height: number },
): WindowManagerState {
  const currentWindows = Array.isArray(state?.windows) ? state.windows : []
  const safeBounds = sanitizeBounds(bounds)
  return {
    windows: currentWindows.map(w => {
      if (w.id !== id) return { ...w, rect: { ...w.rect } }
      const fallback: WindowRect = { ...w.rect, width: Math.max(MIN_WIDTH, w.rect.width), height: Math.max(MIN_HEIGHT, w.rect.height) }
      return { ...w, rect: normalizeManagedRect(rect, fallback, safeBounds ?? undefined) }
    }),
  }
}

/**
 * Cascades windows with a 28px offset step and modulo wrap around the available range so
 * many windows never march off the visible area. Window sizes use 320x220 adapted to small bounds.
 */
export function cascadeFloatingWindows(
  state: WindowManagerState,
  bounds: { width: number; height: number },
): WindowManagerState {
  const currentWindows = Array.isArray(state?.windows) ? state.windows : []
  const safeBounds = sanitizeBounds(bounds) ?? { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT }
  const width = Math.min(DEFAULT_WIDTH, safeBounds.width)
  const height = Math.min(DEFAULT_HEIGHT, safeBounds.height)
  const maxX = Math.max(0, safeBounds.width - width)
  const maxY = Math.max(0, safeBounds.height - height)
  const wrapX = Math.max(1, Math.floor(maxX) + 1)
  const wrapY = Math.max(1, Math.floor(maxY) + 1)

  return {
    windows: currentWindows.map((w, i) => ({
      ...w,
      rect: {
        x: (i * CASCADE_STEP) % wrapX,
        y: (i * CASCADE_STEP) % wrapY,
        width,
        height,
      },
    })),
  }
}

/**
 * Tiles all windows into a non-overlapping grid covering `bounds`. Default column count is
 * `max(1, ceil(sqrt(n)))` and row count `ceil(n / columns)`. Adjacent cell edges share exact
 * fractional positions so the last column/row absorbs any floating-point remainder.
 */
export function tileFloatingWindows(
  state: WindowManagerState,
  bounds: { width: number; height: number },
  columns?: number,
): WindowManagerState {
  const currentWindows = Array.isArray(state?.windows) ? state.windows : []
  const n = currentWindows.length
  if (n === 0) return { windows: [] }

  const safeBounds = sanitizeBounds(bounds) ?? { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT }
  const cols =
    typeof columns === 'number' && Number.isFinite(columns) && columns >= 1
      ? Math.floor(columns)
      : Math.max(1, Math.ceil(Math.sqrt(n)))
  const rows = Math.ceil(n / cols)

  return {
    windows: currentWindows.map((w, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const left = (col / cols) * safeBounds.width
      const right = col + 1 === cols ? safeBounds.width : ((col + 1) / cols) * safeBounds.width
      const top = (row / rows) * safeBounds.height
      const bottom = row + 1 === rows ? safeBounds.height : ((row + 1) / rows) * safeBounds.height
      return {
        ...w,
        rect: {
          x: left,
          y: top,
          width: right - left,
          height: bottom - top,
        },
      }
    }),
  }
}
