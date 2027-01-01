import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  createGridDataSource,
  DataGrid,
  UIProvider,
  type DataGridColumn,
  type DataGridRow,
} from '../packages/ui/src/index.js'

describe('Stage 12: Server-side GridDataSource (cache & in-flight deduplication)', () => {
  it('deduplicates concurrent block requests, serves cached hits, and invalidates by query', async () => {
    const fetchRange = vi.fn(async ({ startRow, endRow }: { startRow: number; endRow: number }) => {
      await new Promise(resolve => setTimeout(resolve, 10))
      const rows = Array.from({ length: endRow - startRow }, (_, i) => ({
        id: `row-${startRow + i}`,
        value: startRow + i,
      }))
      return { rows, totalCount: 500 }
    })

    const ds = createGridDataSource({ fetchRange, blockSize: 50 })

    // Two concurrent requests for the same block -> only 1 fetch!
    const [p1, p2] = await Promise.all([
      ds.getRange(0, 20, { filter: 'a' }),
      ds.getRange(10, 30, { filter: 'a' }),
    ])
    expect(fetchRange).toHaveBeenCalledTimes(1)
    expect(p1.rows).toHaveLength(20)
    expect(p2.rows[0]?.id).toBe('row-10')
    expect(ds.getStats().inflightDeduped).toBe(1)

    // Repeat request -> served from cache!
    const p3 = await ds.getRange(0, 10, { filter: 'a' })
    expect(fetchRange).toHaveBeenCalledTimes(1)
    expect(p3.rows[0]?.id).toBe('row-0')
    expect(ds.getStats().cacheHits).toBe(1)

    // Invalidate query -> refetches on next call
    ds.invalidate({ filter: 'a' })
    await ds.getRange(0, 10, { filter: 'a' })
    expect(fetchRange).toHaveBeenCalledTimes(2)
  })
})

describe('Stage 12: DataGrid left/right pinned columns with 2D virtualization', () => {
  it('keeps left and right pinned columns mounted with sticky offsets across 100 columns', () => {
    const columns: DataGridColumn[] = Array.from({ length: 100 }, (_, i) => ({
      id: `c${i}`,
      header: `Col ${i}`,
      width: 110,
      pinned: i === 0 ? 'left' : i === 99 ? 'right' : undefined,
    }))
    const rows: DataGridRow[] = [
      { id: 'r0', c0: 'LEFT-PIN', c50: 'MID', c99: 'RIGHT-PIN' },
    ]

    const { container } = render(
      <UIProvider>
        <DataGrid rows={rows} columns={columns} onRowsChange={() => {}} height={240} />
      </UIProvider>,
    )

    // Both left and right pinned columns are present immediately even on 100-col virtualized grid
    expect(screen.getByText('LEFT-PIN')).toBeInTheDocument()
    expect(screen.getByText('RIGHT-PIN')).toBeInTheDocument()
    expect(container.querySelector('[role="gridcell"][data-pinned="left"]')).not.toBeNull()
    expect(container.querySelector('[role="gridcell"][data-pinned="right"]')).not.toBeNull()

    // Jumping to End still preserves LEFT-PIN
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'End' })
    expect(screen.getByText('LEFT-PIN')).toBeInTheDocument()
    expect(screen.getByText('RIGHT-PIN')).toBeInTheDocument()
  })
})
