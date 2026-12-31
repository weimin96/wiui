/** Offsets include the total height sentinel. The viewport is [top, bottom). */
export function virtualRange(
  count: number,
  itemHeight: number,
  height: number,
  scrollTop: number,
  overscan: number,
  offsets?: readonly number[] | null,
) {
  if (!count) return { visibleStart: 0, visibleEnd: -1, startIndex: 0, endIndex: 0 }
  const total = offsets?.[count] ?? count * itemHeight
  const top = Math.max(0, Math.min(scrollTop, total - height))
  const bottom = Math.min(total, top + height)
  const pad = Math.max(0, Math.floor(overscan))

  function firstBoundary(value: number, strict: boolean) {
    if (!offsets) return strict ? Math.floor(value / itemHeight) + 1 : Math.ceil(value / itemHeight)
    let lo = 1
    let hi = count
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (strict ? offsets[mid]! <= value : offsets[mid]! < value) lo = mid + 1
      else hi = mid
    }
    return lo
  }

  const visibleStart = firstBoundary(top, true) - 1
  const visibleEnd = firstBoundary(bottom, false) - 1
  return {
    visibleStart,
    visibleEnd,
    startIndex: Math.max(0, visibleStart - pad),
    endIndex: Math.min(count, visibleEnd + 1 + pad),
  }
}
