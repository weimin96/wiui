import { expect, it } from 'vitest'
import {
  buildItemOffsets,
  clampScrollOffset,
  findIndexAtOffset,
  scrollOffsetToIndex,
  virtualRange,
} from '../packages/ui/src/components/virtualizer.js'

it('builds gapped variable offsets, scrolls to index with all alignments and finds offset index', () => {
  // 3 items heights 20, 40, 30 with gap 5 -> tops 0, 25, 70, bottom 100
  const sizes = [20, 40, 30]
  const offsets = buildItemOffsets(3, 20, i => sizes[i], 5)
  expect(offsets).toEqual([0, 25, 70, 100])
  expect(buildItemOffsets(0, 20)).toEqual([0])
  expect(clampScrollOffset(500, 100, 40)).toBe(60)
  expect(clampScrollOffset(Number.NaN, 100, 40)).toBe(0)

  // Fixed height: item 5 (top 100, bottom 120) in viewport height 40
  expect(scrollOffsetToIndex(5, 20, 40, 0, 'auto')).toBe(80)
  expect(scrollOffsetToIndex(0, 20, 40, 200, 'auto')).toBe(0)
  expect(scrollOffsetToIndex(5, 20, 40, 100, 'auto')).toBe(100) // already visible -> unchanged
  expect(scrollOffsetToIndex(5, 20, 40, 0, 'center')).toBe(90)
  expect(scrollOffsetToIndex(5, 20, 40, 0, 'start')).toBe(100)
  expect(scrollOffsetToIndex(2, 20, 40, 100, 'end', offsets)).toBe(60)

  expect(findIndexAtOffset(offsets, 0, 3)).toBe(0)
  expect(findIndexAtOffset(offsets, 24.9, 3)).toBe(0)
  expect(findIndexAtOffset(offsets, 25, 3)).toBe(1)
  expect(findIndexAtOffset(offsets, 500, 3)).toBe(2)
  expect(findIndexAtOffset([], 10, 0)).toBe(-1)
})

it('normalizes non-finite and degenerate window inputs to bounded finite indices', () => {
  const badInputs: Array<[number, number, number, number, number]> = [
    [Number.NaN, 20, 40, 100, 2],
    [100, Number.NaN, 40, 100, 2],
    [100, 20, Number.NaN, Number.NaN, 2],
    [100, -5, -20, Infinity, Number.POSITIVE_INFINITY],
    [-10, 20, 40, -Infinity, -5],
  ]
  for (const [count, itemHeight, height, scrollTop, overscan] of badInputs) {
    for (const offsets of [null, [0, 30, 60, 90, 120]]) {
      const range = virtualRange(count, itemHeight, height, scrollTop, overscan, offsets)
      for (const key of ['visibleStart', 'visibleEnd', 'startIndex', 'endIndex'] as const) {
        expect(Number.isFinite(range[key]), `${key} must be finite`).toBe(true)
        expect(Number.isInteger(range[key])).toBe(true)
      }
      expect(range.startIndex).toBeGreaterThanOrEqual(0)
      expect(range.endIndex).toBeGreaterThanOrEqual(range.startIndex)
      expect(range.startIndex).toBeLessThanOrEqual(range.endIndex)
    }
  }
  expect(virtualRange(0, 20, 40, 100, 2)).toEqual({ visibleStart: 0, visibleEnd: -1, startIndex: 0, endIndex: 0 })
})


it('includes fractional rows, excludes exact bottom boundaries and clamps both overscan edges', () => {
  for (const offsets of [null, [0, 20, 40, 60, 80, 100]]) {
    expect(virtualRange(5, 20, 40, 20, 1, offsets))
      .toEqual({ visibleStart: 1, visibleEnd: 2, startIndex: 0, endIndex: 4 })
    expect(virtualRange(5, 20, 40, 20.5, 0, offsets))
      .toEqual({ visibleStart: 1, visibleEnd: 3, startIndex: 1, endIndex: 4 })
    expect(virtualRange(5, 20, 40, 4000, 2, offsets))
      .toEqual({ visibleStart: 3, visibleEnd: 4, startIndex: 1, endIndex: 5 })
  }
})

it('matches a linear intersection scan after variable row growth, shrink and data replacement', () => {
  for (const heights of [[], [25], [10, 25, 180, 16, 30], [10, 25, 8, 16, 30]]) {
    const offsets = [0]
    for (const size of heights) offsets.push(offsets.at(-1)! + size)
    for (let y = -10; y <= 300; y += 2.5) {
      const top = Math.max(0, Math.min(y, offsets.at(-1)! - 37))
      const visible = heights.flatMap((_, i) => offsets[i]! < top + 37 && offsets[i + 1]! > top ? [i] : [])
      const range = virtualRange(heights.length, 20, 37, y, 0, offsets)
      expect([range.visibleStart, range.visibleEnd]).toEqual([visible[0] ?? 0, visible.at(-1) ?? -1])
    }
  }
})
