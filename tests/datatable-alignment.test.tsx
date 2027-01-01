import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DataTable, UIProvider } from '@weimin96/wiui'

it('uses logical column alignment, optionally overrides header alignment and keeps other columns unwrapped', () => {
  const onSort = vi.fn()
  const row = { id: 'r', name: 'Example' }
  render(<UIProvider dir="rtl">
    <DataTable rows={[row]} getRowKey={r => r.id} pagination={false} selectable={false} onSortChange={onSort}
      columns={[
        { id: 'default', header: 'Original', cell: r => r.id },
        { id: 'name', header: 'Name', align: 'end', headerAlign: 'center', sortable: true, cell: r => r.name },
        { id: 'action', header: 'Actions', align: 'center', resizable: false, cell: () => <button>Open</button> },
      ]} />
  </UIProvider>)
  const [original, name, actions] = screen.getAllByRole('columnheader')
  expect(original).not.toHaveAttribute('data-header-align')
  expect(name).toHaveAttribute('data-header-align', 'center')
  expect(actions).toHaveAttribute('data-header-align', 'center')
  const [originalCell, nameCell, actionCell] = screen.getAllByRole('cell')
  expect(originalCell).not.toHaveAttribute('data-cell-align')
  expect(originalCell!.querySelector('.wii-table-cell-align')).toBeNull()
  expect(nameCell).toHaveAttribute('data-cell-align', 'end')
  expect(actionCell).toHaveAttribute('data-cell-align', 'center')
  expect(within(actionCell!).getByRole('button', { name: 'Open' })).toBeVisible()
  fireEvent.click(within(name!).getByRole('button', { name: 'Name' }))
  expect(onSort).toHaveBeenCalled()
  expect(name!.querySelector('.wii-table-resize-btn')).toBeTruthy()
  expect(actions!.querySelector('.wii-table-resize-btn')).toBeNull()
})
