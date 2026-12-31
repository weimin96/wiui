export type VirtualAlign = 'start' | 'center' | 'end' | 'auto'

function finitePositive(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
}

/** Offsets include the total height sentinel. The viewport is [top, bottom). */
export function virtualRange(
  count: number,
  itemHeight: number,
  height: number,
  scrollTop: number,
  overscan: number,
  offsets?: readonly number[] | null,
) {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
  if (!safeCount) return { visibleStart: 0, visibleEnd: -1, startIndex: 0, endIndex: 0 }
  const safeItemHeight = finitePositive(itemHeight, 40)
  const safeHeight = Number.isFinite(height) ? Math.max(0, height) : 0
  const rawTotal = offsets?.[safeCount] ?? safeCount * safeItemHeight
  const total = Number.isFinite(rawTotal) && rawTotal >= 0 ? rawTotal : safeCount * safeItemHeight
  const rawTop = Number.isFinite(scrollTop) ? scrollTop : 0
  const top = Math.max(0, Math.min(rawTop, Math.max(0, total - safeHeight)))
  const bottom = Math.min(total, top + safeHeight)
  const pad = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 4

  function firstBoundary(value: number, strict: boolean) {
    if (!offsets) return strict ? Math.floor(value / safeItemHeight) + 1 : Math.ceil(value / safeItemHeight)
    let lo = 1
    let hi = safeCount
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (strict ? offsets[mid]! <= value : offsets[mid]! < value) lo = mid + 1
      else hi = mid
    }
    return lo
  }

  const visibleStart = Math.max(0, Math.min(safeCount - 1, firstBoundary(top, true) - 1))
  const visibleEnd = Math.max(visibleStart, Math.min(safeCount - 1, firstBoundary(bottom, false) - 1))
  return {
    visibleStart,
    visibleEnd,
    startIndex: Math.max(0, visibleStart - pad),
    endIndex: Math.min(safeCount, visibleEnd + 1 + pad),
  }
}

/**
 * Prefix positions of items: offsets[0] = 0, offsets[i] is item i top (gaps before it included),
 * and offsets[count] is total content height (no trailing gap).
 */
export function buildItemOffsets(
  count: number,
  fallbackHeight: number,
  getItemSize?: (index: number) => number | undefined,
  gap = 0,
): number[] {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
  const safeFallback = finitePositive(fallbackHeight, 40)
  const safeGap = Number.isFinite(gap) ? Math.max(0, gap) : 0
  const offsets = new Array<number>(safeCount + 1)
  offsets[0] = 0
  for (let i = 0; i < safeCount; i += 1) {
    const h = finitePositive(getItemSize?.(i), safeFallback)
    offsets[i + 1] = offsets[i]! + h + (i < safeCount - 1 ? safeGap : 0)
  }
  return offsets
}

export function clampScrollOffset(scrollTop: number, totalHeight: number, viewportHeight: number): number {
  const rawTop = Number.isFinite(scrollTop) ? scrollTop : 0
  const rawTotal = Number.isFinite(totalHeight) ? Math.max(0, totalHeight) : 0
  const rawHeight = Number.isFinite(viewportHeight) ? Math.max(0, viewportHeight) : 0
  return Math.max(0, Math.min(rawTop, Math.max(0, rawTotal - rawHeight)))
}

/**
 * Target scrollTop that brings item `index` into view for `align`.
 * Works for both fixed heights (`offsets` omitted) and variable heights (`offsets` from buildItemOffsets).
 */
export function scrollOffsetToIndex(
  index: number,
  itemHeight: number,
  viewportHeight: number,
  currentScrollTop: number,
  align: VirtualAlign = 'auto',
  offsets?: readonly number[] | null,
): number {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0
  const safeItemHeight = finitePositive(itemHeight, 40)
  const safeHeight = Number.isFinite(viewportHeight) ? Math.max(0, viewportHeight) : 0
  const current = Number.isFinite(currentScrollTop) ? Math.max(0, currentScrollTop) : 0
  const rowTop = offsets ? (offsets[safeIndex] ?? safeIndex * safeItemHeight) : safeIndex * safeItemHeight
  const nextTop = offsets
    ? (offsets[safeIndex + 1] ?? rowTop + safeItemHeight)
    : rowTop + safeItemHeight
  const rowBottom = Math.max(rowTop, nextTop)
  const total = offsets ? (offsets[offsets.length - 1] ?? rowBottom) : Number.POSITIVE_INFINITY

  let target = current
  if (align === 'start') target = rowTop
  else if (align === 'end') target = rowBottom - safeHeight
  else if (align === 'center') target = rowTop + (rowBottom - rowTop) / 2 - safeHeight / 2
  else if (rowTop < current) target = rowTop
  else if (rowBottom > current + safeHeight) target = rowBottom - safeHeight

  return Math.round(Number.isFinite(total) ? clampScrollOffset(target, total, safeHeight) : Math.max(0, target))
}

/** Index of the item occupying `scrollTop` in a variable-height offsets array. */
export function findIndexAtOffset(offsets: readonly number[], scrollTop: number, count: number): number {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.min(Math.floor(count), offsets.length - 1)) : 0
  if (safeCount === 0) return -1
  const target = Number.isFinite(scrollTop) ? Math.max(0, scrollTop) : 0
  let lo = 0
  let hi = safeCount - 1
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (offsets[mid]! <= target) lo = mid
    else hi = mid - 1
  }
  return lo
}
