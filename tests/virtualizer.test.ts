import { expect, it } from 'vitest'
import { virtualRange } from '../packages/ui/src/components/virtualizer.js'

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
