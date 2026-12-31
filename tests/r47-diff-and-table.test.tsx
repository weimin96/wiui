import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { DataTable, DiffViewer, UIProvider, clampValidPage, type DataTableColumn } from '../packages/ui/src/index.js'
import { computeLineDiff, type DiffLine } from '../packages/ui/src/components/diff-viewer.js'

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function referenceLcsLength(a: string[], b: string[]): number {
  const m = a.length
  const n = b.length
  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1))
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
    }
  }
  return dp[0]![0]!
}

function assertScriptInvariants(lines: DiffLine[], before: string, after: string) {
  const expectedA = before === '' ? [] : before.split('\n')
  const expectedB = after === '' ? [] : after.split('\n')
  const fromBefore = lines.filter(l => l.type !== 'add').map(l => l.text)
  const fromAfter = lines.filter(l => l.type !== 'remove').map(l => l.text)
  expect(fromBefore).toEqual(expectedA)
  expect(fromAfter).toEqual(expectedB)

  const oldNumbers = lines.filter(l => l.oldLine !== undefined).map(l => l.oldLine!)
  const newNumbers = lines.filter(l => l.newLine !== undefined).map(l => l.newLine!)
  expect(oldNumbers).toEqual(Array.from({ length: expectedA.length }, (_, i) => i + 1))
  expect(newNumbers).toEqual(Array.from({ length: expectedB.length }, (_, i) => i + 1))

  for (const l of lines) {
    if (l.type === 'context') {
      expect(l.oldLine).toBeTypeOf('number')
      expect(l.newLine).toBeTypeOf('number')
    } else if (l.type === 'remove') {
      expect(l.oldLine).toBeTypeOf('number')
      expect(l.newLine).toBeUndefined()
    } else {
      expect(l.newLine).toBeTypeOf('number')
      expect(l.oldLine).toBeUndefined()
    }
  }
  return {
    added: lines.filter(l => l.type === 'add').length,
    removed: lines.filter(l => l.type === 'remove').length,
  }
}

describe('R47: DiffViewer scalable minimal line diff', () => {
  it.each([400, 401, 1000, 10000])('computes exact +1/-1 and continuous line numbers for %i lines changing only line 2', (size) => {
    const beforeLines = Array.from({ length: size }, (_, i) => `const value_${i} = ${i}`)
    const afterLines = [...beforeLines]
    afterLines[1] = 'const value_1 = "updated"'

    const result = computeLineDiff(beforeLines.join('\n'), afterLines.join('\n'))
    const { added, removed } = assertScriptInvariants(result, beforeLines.join('\n'), afterLines.join('\n'))
    expect(added).toBe(1)
    expect(removed).toBe(1)
    expect(result[0]).toEqual({ type: 'context', oldLine: 1, newLine: 1, text: 'const value_0 = 0' })
    expect(result[result.length - 1]).toEqual({
      type: 'context',
      oldLine: size,
      newLine: size,
      text: `const value_${size - 1} = ${size - 1}`,
    })
    expect(result.slice(1, 3)).toEqual([
      { type: 'remove', oldLine: 2, text: 'const value_1 = 1' },
      { type: 'add', newLine: 2, text: 'const value_1 = "updated"' },
    ])
  })

  it('renders +1/-1 stats and DOM line numbers across the old 400-line guard boundary with tabIndex=0 region', () => {
    const size = 401
    const beforeLines = Array.from({ length: size }, (_, i) => `line ${i}`)
    const afterLines = [...beforeLines]
    afterLines[1] = 'line 1 changed'
    const { container } = render(
      <UIProvider>
        <DiffViewer before={beforeLines.join('\n')} after={afterLines.join('\n')} fileName="large.ts" />
      </UIProvider>,
    )

    expect(screen.getByText('+1')).toBeInTheDocument()
    expect(screen.getByText('-1')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-diff="add"]')).toHaveLength(1)
    expect(container.querySelectorAll('[data-diff="remove"]')).toHaveLength(1)
    expect(container.querySelectorAll('[data-diff="context"]')).toHaveLength(size - 1)

    const region = container.querySelector<HTMLElement>('.wii-diff-body')!
    expect(region).toHaveAttribute('role', 'region')
    expect(region).toHaveAttribute('tabindex', '0')
    expect(region.tabIndex).toBe(0)

    const domRows = container.querySelectorAll('.wii-diff-line')
    expect(domRows).toHaveLength(size + 1)
    const lnPair = (row: Element) => Array.from(row.querySelectorAll('.wii-diff-ln')).map(el => el.textContent)
    expect(lnPair(domRows[0]!)).toEqual(['1', '1'])
    expect(lnPair(domRows[1]!)).toEqual(['2', ''])
    expect(lnPair(domRows[2]!)).toEqual(['', '2'])
    expect(lnPair(domRows[3]!)).toEqual(['3', '3'])
    expect(lnPair(domRows[domRows.length - 1]!)).toEqual([String(size), String(size)])
  })

  it('handles prefix/suffix trimming boundaries, overlap, empty and repeated-line inputs', () => {
    const cases: Array<[string, string, number, number]> = [
      ['', '', 0, 0],
      ['', 'only', 1, 0],
      ['only', '', 0, 1],
      ['a\nb', 'a\nb\na\nb', 2, 0],
      ['a\nb\nc', 'a\nb\nc\na\nb\nc', 3, 0],
      ['p\nmid1\nmid2\ns', 'p\nnew\ns', 1, 2],
      ['same\n}', 'same\n}', 0, 0],
      ['}\n}\n}\nx\n}\n}\n}', '}\n}\n}\ny\n}\n}\n}', 1, 1],
      ['a\n', 'a', 0, 1],
      ['a', 'a\n', 1, 0],
    ]
    for (const [before, after, expAdd, expRem] of cases) {
      const result = computeLineDiff(before, after)
      const { added, removed } = assertScriptInvariants(result, before, after)
      expect({ added, removed }).toEqual({ added: expAdd, removed: expRem })
    }
  })

  it('matches LCS minimal edit distance and exact round-trip across random seeds with repeated lines', () => {
    for (const seed of [1, 7, 42, 99, 2024, 2026, 31337, 65535]) {
      const rand = mulberry32(seed)
      for (let iter = 0; iter < 25; iter++) {
        const alphabet = Array.from({ length: 1 + Math.floor(rand() * 7) }, (_, i) => `tok-${i}`)
        const build = () => {
          const len = Math.floor(rand() * 90)
          return Array.from({ length: len }, () => alphabet[Math.floor(rand() * alphabet.length)]!).join('\n')
        }
        const before = build()
        // Derive after by mutating before so realistic local edits and shuffles both appear
        const base = before === '' ? [] : before.split('\n')
        const mutated = [...base]
        for (let e = 0; e < 1 + Math.floor(rand() * 12); e++) {
          const idx = Math.floor(rand() * (mutated.length + 1))
          if (rand() < 0.4 && idx < mutated.length) mutated.splice(idx, 1)
          else mutated.splice(idx, 0, rand() < 0.5 ? alphabet[Math.floor(rand() * alphabet.length)]! : `ins-${seed}-${iter}-${e}`)
        }
        const after = iter % 3 === 0 ? build() : mutated.join('\n')

        const result = computeLineDiff(before, after)
        const { added, removed } = assertScriptInvariants(result, before, after)
        const expectedA = before === '' ? [] : before.split('\n')
        const expectedB = after === '' ? [] : after.split('\n')
        const lcs = referenceLcsLength(expectedA, expectedB)
        const minimalEdits = expectedA.length + expectedB.length - 2 * lcs
        expect(added + removed, `seed=${seed} iter=${iter}`).toBe(minimalEdits)
      }
    }
  })

  it('uses anchor decomposition under budget pressure for 5,000-line rewrites without false stats', () => {
    // Completely disjoint rewrite: LCS = 0 -> exact +5000 / -5000
    const beforeDisjoint = Array.from({ length: 5000 }, (_, i) => `before-${i}`)
    const afterDisjoint = Array.from({ length: 5000 }, (_, i) => `after-${i}`)
    const t0 = performance.now()
    const disjointDiff = computeLineDiff(beforeDisjoint.join('\n'), afterDisjoint.join('\n'))
    const disjointMs = performance.now() - t0
    const disjointStats = assertScriptInvariants(disjointDiff, beforeDisjoint.join('\n'), afterDisjoint.join('\n'))
    expect(disjointStats).toEqual({ added: 5000, removed: 5000 })
    expect(disjointMs).toBeLessThan(1000)

    // Large shift/insertion with surviving unique lines: anchors must preserve all 5,000 context lines (+2,500 / -0)
    const base = Array.from({ length: 5000 }, (_, i) => `unique-line-${i}`)
    const inserted = Array.from({ length: 2500 }, (_, i) => `inserted-${i}`)
    const afterShift = [...base.slice(0, 100), ...inserted, ...base.slice(100)]
    const shiftedDiff = computeLineDiff(base.join('\n'), afterShift.join('\n'))
    const shiftedStats = assertScriptInvariants(shiftedDiff, base.join('\n'), afterShift.join('\n'))
    expect(shiftedStats).toEqual({ added: 2500, removed: 0 })

    // Heavily repeated 5-token alphabet rewrite: round-trip exact and bounded runtime
    const repeatA = Array.from({ length: 5000 }, (_, i) => `tok${(i * 7) % 5}`)
    const repeatB = Array.from({ length: 5000 }, (_, i) => `tok${(i * 13 + 2) % 5}`)
    const t1 = performance.now()
    const repeatDiff = computeLineDiff(repeatA.join('\n'), repeatB.join('\n'))
    const repeatMs = performance.now() - t1
    assertScriptInvariants(repeatDiff, repeatA.join('\n'), repeatB.join('\n'))
    expect(repeatMs).toBeLessThan(1500)
  })

  it('computes 10,000-line single-line edit well within performance budget and memoizes across unrelated rerenders', () => {
    const before = Array.from({ length: 10000 }, (_, i) => `row ${i}`).join('\n')
    const afterLines = before.split('\n')
    afterLines[1] = 'row 1 modified'
    const after = afterLines.join('\n')

    const t0 = performance.now()
    const result = computeLineDiff(before, after)
    const elapsed = performance.now() - t0
    const stats = assertScriptInvariants(result, before, after)
    expect(stats).toEqual({ added: 1, removed: 1 })
    expect(elapsed).toBeLessThan(1000)

    const { container, rerender } = render(
      <UIProvider>
        <DiffViewer before={before} after={after} className="first" />
      </UIProvider>,
    )
    expect(screen.getByText('+1')).toBeInTheDocument()
    rerender(
      <UIProvider>
        <DiffViewer before={before} after={after} className="second" />
      </UIProvider>,
    )
    expect(container.querySelector('[data-wii-diff-viewer]')).toHaveClass('second')
    expect(screen.getByText('+1')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-diff="add"]')).toHaveLength(1)
    expect(container.querySelectorAll('[data-diff="remove"]')).toHaveLength(1)
  }, 20000)
})

type Row = { id: string; label: string }

const columns: DataTableColumn<Row>[] = [
  { id: 'label', header: '名称', cell: r => r.label },
]

function makeRows(count: number): Row[] {
  return Array.from({ length: count }, (_, i) => ({ id: `r${i + 1}`, label: `行 ${i + 1}` }))
}

function renderedDataRowKeys(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll<HTMLElement>('tbody tr[data-row-key]')).map(el => el.dataset.rowKey!)
}

describe('R47: DataTable pagination parameter normalization', () => {
  it('normalizes pageSize 0, negative, NaN, ±Infinity to default 10 consistently across slicing, footer and pager', () => {
    const rows = makeRows(25)
    for (const badSize of [0, -5, NaN, Infinity, -Infinity]) {
      const onPageChange = vi.fn()
      const { container, unmount } = render(
        <UIProvider>
          <DataTable
            rows={rows}
            columns={columns}
            getRowKey={r => r.id}
            pageSize={badSize}
            onPageChange={onPageChange}
          />
        </UIProvider>,
      )
      expect(renderedDataRowKeys(container)).toHaveLength(10)
      expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 1 / 3 页 · 共 25 条')

      fireEvent.click(screen.getByRole('button', { name: '下一页' }))
      expect(onPageChange).toHaveBeenLastCalledWith(2)
      expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 2 / 3 页 · 共 25 条')
      expect(renderedDataRowKeys(container)).toEqual(rows.slice(10, 20).map(r => r.id))
      unmount()
    }
  })

  it('keeps controlled page slicing consistent with safePageSize when pageSize=0', () => {
    const rows = makeRows(25)
    const { container } = render(
      <UIProvider>
        <DataTable rows={rows} columns={columns} getRowKey={r => r.id} page={2} pageSize={0} />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toEqual(rows.slice(10, 20).map(r => r.id))
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 2 / 3 页 · 共 25 条')
    expect(screen.queryByText('没有匹配的数据')).not.toBeInTheDocument()
  })

  it('floors positive fractional pageSize to at least 1 and uses it for skeleton rows', () => {
    const rows = makeRows(10)
    const { container, rerender } = render(
      <UIProvider>
        <DataTable rows={rows} columns={columns} getRowKey={r => r.id} pageSize={3.9} />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toHaveLength(3)
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 1 / 4 页 · 共 10 条')

    rerender(
      <UIProvider>
        <DataTable rows={rows} columns={columns} getRowKey={r => r.id} pageSize={0.5} />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toHaveLength(1)
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 1 / 10 页 · 共 10 条')

    for (const [size, expectedSkeletons] of [[0, 5], [-2, 5], [NaN, 5], [2.5, 2], [0.5, 1]] as const) {
      rerender(
        <UIProvider>
          <DataTable rows={rows} columns={columns} getRowKey={r => r.id} pageSize={size} loading />
        </UIProvider>,
      )
      expect(container.querySelectorAll('.wii-table-skeleton-row')).toHaveLength(expectedSkeletons)
    }
  })

  it('handles 500 and 10,000 row pagination boundaries including out-of-range pages and pageSize=500/0', () => {
    const rows500 = makeRows(500)
    const { container, rerender } = render(
      <UIProvider>
        <DataTable rows={rows500} columns={columns} getRowKey={r => r.id} page={50} pageSize={10} />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toHaveLength(10)
    expect(renderedDataRowKeys(container)[0]).toBe('r491')
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 50 / 50 页 · 共 500 条')

    rerender(
      <UIProvider>
        <DataTable rows={rows500} columns={columns} getRowKey={r => r.id} page={999} pageSize={0} />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toHaveLength(10)
    expect(renderedDataRowKeys(container)[0]).toBe('r491')
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 50 / 50 页 · 共 500 条')

    const rows10k = makeRows(10000)
    rerender(
      <UIProvider>
        <DataTable rows={rows10k} columns={columns} getRowKey={r => r.id} page={20} pageSize={500} />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toHaveLength(500)
    expect(renderedDataRowKeys(container)[0]).toBe('r9501')
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 20 / 20 页 · 共 10000 条')

    rerender(
      <UIProvider>
        <DataTable rows={rows10k} columns={columns} getRowKey={r => r.id} page={1} pageSize={-10} />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toHaveLength(10)
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 1 / 1000 页 · 共 10000 条')
  })

  it('normalizes invalid totalCount (negative, NaN, Infinity) without empty-table or pager contradictions', () => {
    const rows = makeRows(25)
    for (const badTotal of [-10, NaN, Infinity]) {
      const { container, unmount } = render(
        <UIProvider>
          <DataTable rows={rows} columns={columns} getRowKey={r => r.id} totalCount={badTotal} pageSize={10} />
        </UIProvider>,
      )
      expect(renderedDataRowKeys(container)).toHaveLength(10)
      expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 1 / 3 页 · 共 25 条')
      expect(screen.queryByText('没有匹配的数据')).not.toBeInTheDocument()
      unmount()
    }

    const { container } = render(
      <UIProvider>
        <DataTable rows={[]} columns={columns} getRowKey={r => r.id} totalCount={0} pageSize={10} manualPagination />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toHaveLength(0)
    expect(screen.getByText('没有匹配的数据')).toBeInTheDocument()
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 1 / 1 页 · 共 0 条')
    expect(screen.queryByRole('button', { name: '下一页' })).not.toBeInTheDocument()
  })

  it('clamps invalid controlled page values (NaN, Infinity, negative, fraction, overflow) and normalizes clampValidPage', () => {
    const rows = makeRows(25)
    const cases: Array<[number, number, string]> = [
      [NaN, 1, '第 1 / 3 页 · 共 25 条'],
      [Infinity, 1, '第 1 / 3 页 · 共 25 条'],
      [-5, 1, '第 1 / 3 页 · 共 25 条'],
      [2.7, 2, '第 2 / 3 页 · 共 25 条'],
      [999, 3, '第 3 / 3 页 · 共 25 条'],
    ]
    for (const [page, expectedStartIndex, info] of cases) {
      const { container, unmount } = render(
        <UIProvider>
          <DataTable rows={rows} columns={columns} getRowKey={r => r.id} page={page} pageSize={10} />
        </UIProvider>,
      )
      const keys = renderedDataRowKeys(container)
      expect(keys.length).toBeGreaterThan(0)
      expect(keys[0]).toBe(rows[expectedStartIndex === 1 ? 0 : (expectedStartIndex - 1) * 10]?.id)
      expect(screen.getByTestId('datatable-page-info')).toHaveTextContent(info)
      unmount()
    }

    expect(clampValidPage(NaN, 50, 10)).toBe(1)
    expect(clampValidPage(2, 50, NaN)).toBe(2)
    expect(clampValidPage(2, 50, 0)).toBe(2)
    expect(clampValidPage(99, 50, -5)).toBe(5)
    expect(clampValidPage(2.9, 50.9, 10)).toBe(2)
    expect(clampValidPage(5, NaN, 10)).toBe(1)
    expect(clampValidPage(5, -10, 10)).toBe(1)
  })

  it('keeps manualPagination server mode consistent for invalid pageSize and totalCount and normal inputs', () => {
    const onPageChange = vi.fn()
    const serverRows = makeRows(10)
    const { container, rerender } = render(
      <UIProvider>
        <DataTable
          manualPagination
          rows={serverRows}
          columns={columns}
          getRowKey={r => r.id}
          page={2}
          pageSize={0}
          totalCount={45}
          onPageChange={onPageChange}
        />
      </UIProvider>,
    )
    // All 10 server rows rendered without slicing, pager math uses safePageSize=10 -> 5 pages.
    expect(renderedDataRowKeys(container)).toEqual(serverRows.map(r => r.id))
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 2 / 5 页 · 共 45 条')
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    expect(onPageChange).toHaveBeenCalledWith(3)

    const messyRows = makeRows(5)
    rerender(
      <UIProvider>
        <DataTable
          manualPagination
          rows={messyRows}
          columns={columns}
          getRowKey={r => r.id}
          page={NaN}
          pageSize={-3}
          totalCount={NaN}
        />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toEqual(messyRows.map(r => r.id))
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 1 / 1 页 · 共 5 条')
    expect(screen.queryByRole('button', { name: '下一页' })).not.toBeInTheDocument()

    rerender(
      <UIProvider>
        <DataTable
          manualPagination
          rows={serverRows.slice(0, 2)}
          columns={columns}
          getRowKey={r => r.id}
          page={2}
          pageSize={2}
          totalCount={4}
        />
      </UIProvider>,
    )
    expect(renderedDataRowKeys(container)).toHaveLength(2)
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 2 / 2 页 · 共 4 条')
  })
})
