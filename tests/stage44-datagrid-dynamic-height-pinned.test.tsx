import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DataGrid, type DataGridColumn, type DataGridRow } from '@weimin96/wiui'

describe('Stage 44 — DataGrid dynamic row height virtualization & pinned zone partitions', () => {
  it('virtualizes variable-height rows with exact prefix-sum offsets and binary search windowing', () => {
    const rows: DataGridRow[] = Array.from({ length: 500 }, (_, i) => ({
      id: `r-${i}`,
      name: `Row ${i}`,
      note: i % 5 === 0 ? 'Tall row' : 'Normal row',
    }))
    const columns: DataGridColumn[] = [
      { id: 'name', header: 'Name', width: 120, pinned: 'left', editable: true },
      { id: 'note', header: 'Note', width: 200, editable: true },
    ]
    const getRowHeight = (_row: DataGridRow, idx: number) => (idx % 5 === 0 ? 72 : 32)
    // Expected total height: 100 tall rows * 72 + 400 normal rows * 32 = 7200 + 12800 = 20000
    const { container } = render(
      <DataGrid
        rows={rows}
        columns={columns}
        height={240}
        overscan={2}
        getRowHeight={getRowHeight}
        onRowsChange={() => {}}
      />,
    )

    const body = container.querySelector('.wii-data-grid-body') as HTMLElement
    expect(body.style.height).toBe('20000px')

    // Row 0 is 72px tall at top 0; Row 1 is 32px tall at top 72
    const row0 = container.querySelector('[role="row"][aria-rowindex="1"]') as HTMLElement
    const row1 = container.querySelector('[role="row"][aria-rowindex="2"]') as HTMLElement
    expect(row0.style.top).toBe('0px')
    expect(row0.style.height).toBe('72px')
    expect(row1.style.top).toBe('72px')
    expect(row1.style.height).toBe('32px')

    // Bounded DOM count (far fewer than 500 rows)
    const renderedRows = container.querySelectorAll('.wii-data-grid-row')
    expect(renderedRows.length).toBeGreaterThan(0)
    expect(renderedRows.length).toBeLessThan(20)

    // Scroll deep to offset 10000px (row 250 = 50*72 + 200*32 = 3600 + 6400 = 10000)
    const grid = container.querySelector('[role="grid"]') as HTMLElement
    grid.scrollTop = 10000
    fireEvent.scroll(grid)

    const row250 = container.querySelector('[role="row"][aria-rowindex="251"]') as HTMLElement
    expect(row250).toBeTruthy()
    expect(row250.style.top).toBe('10000px')
    expect(row250.style.height).toBe('72px')
  })

  it('marks left, center, and right pinned column zones consistently under column virtualization', () => {
    const columns: DataGridColumn[] = Array.from({ length: 24 }, (_, i) => ({
      id: `c${i}`,
      header: `C${i}`,
      width: 100,
      pinned: i === 0 ? 'left' : i === 23 ? 'right' : undefined,
    }))
    const rows: DataGridRow[] = [
      Object.fromEntries([['id', 'r0'], ...columns.map(c => [c.id, c.id])]) as DataGridRow,
    ]
    const { container } = render(
      <DataGrid rows={rows} columns={columns} height={160} onRowsChange={() => {}} />,
    )

    expect(container.querySelector('[role="columnheader"][data-pinned-zone="left"]')).toBeTruthy()
    expect(container.querySelector('[role="columnheader"][data-pinned-zone="right"]')).toBeTruthy()
    expect(container.querySelector('[role="gridcell"][data-pinned-zone="left"]')).toBeTruthy()
    expect(container.querySelector('[role="gridcell"][data-pinned-zone="right"]')).toBeTruthy()
    expect(container.querySelector('[role="gridcell"][data-pinned-zone="center"]')).toBeTruthy()
  })
})
