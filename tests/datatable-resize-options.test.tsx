import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DataTable, UIProvider, type DataTableColumn } from '@weimin96/wiui'

type Row = { id: string; name: string; value: number }
const rows: Row[] = [{ id: 'a', name: 'Alpha', value: 2 }, { id: 'b', name: 'Beta', value: 1 }]
const columns: DataTableColumn<Row>[] = [
  { id: 'name', header: '名称', width: 120, pinned: 'left', sortable: true, sortValue: r => r.name, cell: r => r.name },
  { id: 'value', header: '数值', width: 100, pinned: 'left', sortable: true, sortValue: r => r.value, cell: r => r.value },
]
const rowKey = (row: Row) => row.id
const common = { rows, columns, getRowKey: rowKey, selectable: false, pagination: false }

it('renders no resize controls for a fixed table but preserves sorting, controlled widths, and pinned column offsets', () => {
  const onColumnWidthsChange = vi.fn()
  render(<UIProvider><DataTable {...common} resizable={false} columnWidths={{ name: 140 }} onColumnWidthsChange={onColumnWidthsChange} /></UIProvider>)
  const table = screen.getByRole('table')
  const headers = within(table).getAllByRole('columnheader')
  expect(headers).toHaveLength(2)
  expect(headers[0]).toHaveStyle({ width: '140px', minWidth: '140px', insetInlineStart: '0px' })
  expect(headers[1]).toHaveStyle({ insetInlineStart: '140px' })
  expect(table.querySelector('.wii-table-resize-btn')).toBeNull()
  expect(within(table).getAllByRole('button')).toHaveLength(2)
  fireEvent.click(within(table).getByRole('button', { name: '数值' }))
  expect(headers[1]).toHaveAttribute('aria-sort', 'ascending')
  expect(table.querySelector('tbody tr')?.textContent).toContain('Beta')
  expect(onColumnWidthsChange).not.toHaveBeenCalled()
})

it('inherits default resize behavior, permits explicit per-column override, and ignores disabled columns', () => {
  const onColumnWidthsChange = vi.fn()
  const { rerender } = render(<UIProvider><DataTable {...common} onColumnWidthsChange={onColumnWidthsChange} /></UIProvider>)
  const table = screen.getByRole('table')
  expect(table.querySelectorAll('.wii-table-resize-btn')).toHaveLength(2)
  rerender(<UIProvider><DataTable {...common} columns={columns.map((col, i) => ({ ...col, resizable: i === 0 }))} onColumnWidthsChange={onColumnWidthsChange} /></UIProvider>)
  const knob = within(table).getByRole('button', { name: '加宽 名称 列' })
  expect(table.querySelectorAll('.wii-table-resize-btn')).toHaveLength(1)
  fireEvent.keyDown(knob, { key: 'ArrowRight' })
  expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 136 })
  rerender(<UIProvider><DataTable {...common} resizable={false} columns={columns.map((col, i) => i === 1 ? { ...col, resizable: true } : col)} onColumnWidthsChange={onColumnWidthsChange} /></UIProvider>)
  expect(table.querySelectorAll('.wii-table-resize-btn')).toHaveLength(1)
  expect(within(table).queryByRole('button', { name: '加宽 名称 列' })).toBeNull()
  fireEvent.keyDown(within(table).getByRole('button', { name: '加宽 数值 列' }), { key: 'ArrowLeft' })
  expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 136, value: 84 })
})

it('cancels a live pointer session when its column becomes non-resizable or is unmounted', () => {
  const onColumnWidthsChange = vi.fn()
  const { rerender, unmount } = render(<UIProvider><DataTable {...common} onColumnWidthsChange={onColumnWidthsChange} /></UIProvider>)
  const handle = screen.getByRole('button', { name: '加宽 名称 列' })
  fireEvent.pointerDown(handle, { button: 0, pointerId: 5, clientX: 100 })
  fireEvent.pointerMove(window, { pointerId: 5, clientX: 130 })
  expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 150 })
  onColumnWidthsChange.mockClear()
  rerender(<UIProvider><DataTable {...common} resizable={false} onColumnWidthsChange={onColumnWidthsChange} /></UIProvider>)
  fireEvent.pointerMove(window, { pointerId: 5, clientX: 160 })
  expect(onColumnWidthsChange).not.toHaveBeenCalled()
  rerender(<UIProvider><DataTable {...common} onColumnWidthsChange={onColumnWidthsChange} /></UIProvider>)
  fireEvent.pointerDown(screen.getByRole('button', { name: '加宽 名称 列' }), { button: 0, pointerId: 7, clientX: 120 })
  fireEvent.pointerCancel(window, { pointerId: 7 })
  fireEvent.pointerMove(window, { pointerId: 7, clientX: 160 })
  expect(onColumnWidthsChange).not.toHaveBeenCalled()
  fireEvent.pointerDown(screen.getByRole('button', { name: '加宽 名称 列' }), { button: 0, pointerId: 8, clientX: 120 })
  unmount()
  fireEvent.pointerMove(window, { pointerId: 8, clientX: 160 })
  expect(onColumnWidthsChange).not.toHaveBeenCalled()
})
