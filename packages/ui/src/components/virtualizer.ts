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
  const safeItemHeight = Number.isFinite(itemHeight) && itemHeight > 0 ? itemHeight : 40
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
