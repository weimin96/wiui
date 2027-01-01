import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { DataGrid, UIProvider, type DataGridColumn, type DataGridEditConflict, type DataGridRow } from '@weimin96/wiui'

describe('Stage 36: DataGrid R1–R5 Integrity, Validation, RTL & Pinned Column Virtualization', () => {
  it('R1: permanently terminates edit session when row is deleted so re-inserting same ID never resurrects stale draft and Delete works on remaining rows', async () => {
    const onRowsChange = vi.fn()
    const cols: DataGridColumn[] = [{ id: 'name', header: 'Name', editable: true }]
    const initialRows: DataGridRow[] = [
      { id: 'A', name: 'alpha' },
      { id: 'B', name: 'beta' },
    ]
    const { rerender } = render(<DataGrid rows={initialRows} columns={cols} onRowsChange={onRowsChange} />)

    const grid = screen.getByRole('grid')
    fireEvent.keyDown(grid, { key: 'Enter' })
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'new A' } })

    // External update removes row A
    await act(async () => {
      rerender(<DataGrid rows={[{ id: 'B', name: 'beta' }]} columns={cols} onRowsChange={onRowsChange} />)
    })

    // Delete on remaining row B must work immediately (not blocked by dead edit session)
    fireEvent.keyDown(grid, { key: 'Delete' })
    expect(onRowsChange).toHaveBeenCalledWith(
      [{ id: 'B', name: '' }],
      expect.objectContaining({ source: 'clear' }),
    )
    onRowsChange.mockClear()

    // External update re-inserts row A with latest value 'external'
    await act(async () => {
      rerender(
        <DataGrid
          rows={[
            { id: 'A', name: 'external' },
            { id: 'B', name: '' },
          ]}
          columns={cols}
          onRowsChange={onRowsChange}
        />,
      )
    })

    // Old draft editor must NOT resurrect
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByText('external')).toBeTruthy()
  })

  it('R2: Undo blocks overwriting externally modified cells and read-only columns and emits onEditConflict', () => {
    const conflicts: DataGridEditConflict[] = []
    const changes: Array<{ source: string; cells: unknown[] }> = []

    function Harness({
      externalRows,
      editable,
    }: {
      externalRows?: DataGridRow[]
      editable: boolean
    }) {
      const [rows, setRows] = useState<DataGridRow[]>([{ id: 'A', name: 'alpha' }])
      const effectiveRows = externalRows ?? rows
      return (
        <DataGrid
          rows={effectiveRows}
          columns={[{ id: 'name', header: 'Name', editable }]}
          onEditConflict={c => {
            conflicts.push(c)
          }}
          onRowsChange={(next, meta) => {
            setRows(next)
            changes.push({ source: meta.source, cells: meta.cells })
          }}
        />
      )
    }

    const { rerender } = render(<Harness editable />)
    const grid = screen.getByRole('grid')
    fireEvent.keyDown(grid, { key: 'Enter' })
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'alpha-new' } })
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    expect(changes).toHaveLength(1)

    // External update changes A to 'external' AND makes column read-only
    rerender(<Harness externalRows={[{ id: 'A', name: 'external' }]} editable={false} />)
    fireEvent.click(screen.getByRole('button', { name: /撤销|Undo/i }))

    expect(changes).toHaveLength(1) // undo MUST NOT overwrite external/read-only value
    expect(conflicts.length).toBeGreaterThanOrEqual(1)
    expect(conflicts[0]?.currentValue).toBe('external')
    expect(conflicts[0]?.draftValue).toBe('alpha')
  })

  it('R3: Space boolean toggle and Delete clear both enforce column.validate', () => {
    const onRowsChange = vi.fn()
    const cols: DataGridColumn[] = [
      { id: 'approved', header: 'Approved', type: 'boolean', editable: true, validate: () => 'Read-only policy' },
      { id: 'title', header: 'Title', editable: true, validate: v => (v ? undefined : 'Required') },
    ]
    const rows: DataGridRow[] = [{ id: '1', approved: false, title: 'Doc' }]
    render(<DataGrid rows={rows} columns={cols} onRowsChange={onRowsChange} />)

    const grid = screen.getByRole('grid')
    fireEvent.keyDown(grid, { key: ' ' })
    expect(onRowsChange).not.toHaveBeenCalled()

    fireEvent.keyDown(grid, { key: 'ArrowRight' })
    fireEvent.keyDown(grid, { key: 'Delete' })
    expect(onRowsChange).not.toHaveBeenCalled()
  })

  it('R4 & R5: RTL column virtualization uses logical scroll + insetInlineStart and pinned left/right columns do not overlap', () => {
    const cols: DataGridColumn[] = Array.from({ length: 30 }, (_, i) => ({
      id: `c${i}`,
      header: `Col ${i}`,
      width: 100,
      pinned: i === 0 ? 'left' : i === 29 ? 'right' : undefined,
    }))
    const rows: DataGridRow[] = [
      Object.fromEntries([['id', 'r1'], ...cols.map(c => [c.id, c.id])]),
    ]

    render(
      <UIProvider dir="rtl">
        <DataGrid rows={rows} columns={cols} onRowsChange={() => undefined} />
      </UIProvider>,
    )

    const grid = screen.getByRole('grid')
    const headers = screen.getAllByRole('columnheader')
    const firstHeader = headers.find(h => h.textContent === 'Col 0')
    const lastHeader = headers.find(h => h.textContent === 'Col 29')
    expect(firstHeader).toBeTruthy()
    expect(lastHeader).toBeTruthy()
    // Col 0 and Col 29 must NOT share the same insetInlineStart (no overlap at 0px)
    expect(firstHeader!.style.insetInlineStart).toBe('0px')
    expect(lastHeader!.style.insetInlineStart).not.toBe('0px')

    // Simulate RTL negative scrollLeft (-1000) -> logical scroll 1000 should render columns around index 10
    Object.defineProperty(grid, 'scrollLeft', { value: -1000, configurable: true })
    fireEvent.scroll(grid)
    expect(screen.getByText('Col 10')).toBeTruthy()
  })
})
