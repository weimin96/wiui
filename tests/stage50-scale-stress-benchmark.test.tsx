import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createSharedValidationSchema,
  DataGrid,
  type DataGridColumn,
  type DataGridRow,
} from '@weimin96/wiui'
import { advanceMarkdownStreamState } from '../packages/ui/src/components/streaming-markdown'

describe('Stage 50 — Large-scale stress benchmarks (100k×200 DataGrid, 50KB StreamingMarkdown, 200-field Form)', () => {
  it('mounts and scrolls a 100,000-row × 200-column DataGrid with bounded DOM (< 400 cells)', () => {
    const columns: DataGridColumn[] = Array.from({ length: 200 }, (_, c) => ({
      id: `c${c}`,
      header: `Col ${c}`,
      width: 110,
      pinned: c === 0 ? 'left' : c === 199 ? 'right' : undefined,
    }))
    // Lightweight shared row prototype for 100,000 logical rows (20M logical cells)
    const rows: DataGridRow[] = Array.from({ length: 100_000 }, (_, r) => ({
      id: `r-${r}`,
      c0: `Row ${r}`,
      c1: r,
      c95: `Mid ${r}`,
      c199: `End ${r}`,
    }))

    const t0 = performance.now()
    const { container } = render(
      <DataGrid rows={rows} columns={columns} height={360} rowHeight={36} onRowsChange={() => {}} />,
    )
    const mountMs = performance.now() - t0
    expect(mountMs).toBeLessThan(1500)

    const initialCells = container.querySelectorAll('[role="gridcell"]').length
    expect(initialCells).toBeGreaterThan(0)
    expect(initialCells).toBeLessThan(400)

    // Deep vertical + horizontal scroll jump
    const grid = container.querySelector('[role="grid"]') as HTMLElement
    const tScroll = performance.now()
    grid.scrollTop = 1_800_000 // row ~50,000
    grid.scrollLeft = 10_000 // col ~90
    fireEvent.scroll(grid)
    const scrollMs = performance.now() - tScroll

    expect(scrollMs).toBeLessThan(200)
    const afterCells = container.querySelectorAll('[role="gridcell"]').length
    expect(afterCells).toBeGreaterThan(0)
    expect(afterCells).toBeLessThan(400)
  })

  it('parses a 50KB+ StreamingMarkdown document across 100 incremental chunks in O(delta) time', () => {
    const chunkBlock =
      '## Section Heading\n\nHere is a paragraph with **bold**, `inline code`, and [a link](https://example.com).\n\n```ts\nexport const value = 42\n```\n\n'
    // 100 chunks * ~150 bytes * 4 = ~60KB
    const chunks = Array.from({ length: 100 }, (_, i) => `### Chunk ${i}\n\n${chunkBlock.repeat(4)}`)

    let fullContent = ''
    let state = advanceMarkdownStreamState(null, '')
    let totalScannedChars = 0

    const t0 = performance.now()
    for (const chunk of chunks) {
      fullContent += chunk
      state = advanceMarkdownStreamState(state, fullContent)
      totalScannedChars += state.lastScannedChars
    }
    const elapsedMs = performance.now() - t0

    expect(fullContent.length).toBeGreaterThan(45_000)
    // True O(delta): total scanned characters across all 100 appends equals content length (linear, not O(n^2))
    expect(totalScannedChars).toBeLessThanOrEqual(fullContent.length)
    expect(elapsedMs).toBeLessThan(250)
    expect(state.completedBlocks.length).toBeGreaterThan(200)
  })

  it('validates a 200-field dynamic form record in under 20ms', () => {
    const rules: Record<string, { required: boolean; minLength: number }> = {}
    const record: Record<string, string> = {}
    for (let i = 0; i < 200; i += 1) {
      rules[`field_${i}`] = { required: true, minLength: 2 }
      record[`field_${i}`] = i % 20 === 0 ? 'x' : `value_${i}`
    }
    const schema = createSharedValidationSchema(rules)
    const t0 = performance.now()
    const errors = schema.validateRecord(record)
    const elapsedMs = performance.now() - t0

    expect(Object.keys(errors)).toHaveLength(10)
    expect(elapsedMs).toBeLessThan(20)
  })
})
