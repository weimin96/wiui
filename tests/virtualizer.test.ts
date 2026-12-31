import { expect, it } from 'vitest'
import { virtualRange } from '../packages/ui/src/components/virtualizer.js'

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
