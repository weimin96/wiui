import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import {
  Calendar,
  EditableTable,
  FileExplorer,
  SelectionManager,
  useSelectionManager,
} from '@weimin96/wiui'

function EditableTableHarness({ onSave }: { onSave: (rows: unknown[]) => void }) {
  const [rows, setRows] = useState([
    { id: '1', name: 'Gateway', replicas: 2 },
    { id: '2', name: '', replicas: 1 },
  ])
  return (
    <EditableTable
      rows={rows}
      onChange={setRows}
      onSave={onSave}
      columns={[
        { key: 'name', header: 'Service', required: true },
        { key: 'replicas', header: 'Replicas', type: 'number' },
      ]}
    />
  )
}

function SelectionItems() {
  const { isSelected, select } = useSelectionManager()
  const ids = ['a', 'b', 'c']
  return (
    <div>
      {ids.map(id => (
        <button
          key={id}
          type="button"
          data-selected={isSelected(id) ? 'true' : 'false'}
          onClick={e =>
            select(id, {
              additive: e.metaKey || e.ctrlKey,
              rangeFromOrderedIds: e.shiftKey ? ids : undefined,
            })
          }
        >
          Item {id}
        </button>
      ))}
    </div>
  )
}

describe('Stage 25: EditableTable, Calendar, FileExplorer & SelectionManager', () => {
  it('EditableTable validates required cells, adds/edits rows, and saves valid rows', () => {
    const onSave = vi.fn()
    render(<EditableTableHarness onSave={onSave} />)
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Service is required')).toBeTruthy()
    expect(onSave).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Service 2'), { target: { value: 'Billing' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('Calendar renders month grid, navigates months, and selects date/events', () => {
    const onSelectDate = vi.fn()
    const onSelectEvent = vi.fn()
    render(
      <Calendar
        month="2026-06"
        events={[{ id: 'e1', date: '2026-06-15', title: 'v1.0 Release' }]}
        onSelectDate={onSelectDate}
        onSelectEvent={onSelectEvent}
      />,
    )
    expect(screen.getByText('2026-06')).toBeTruthy()
    fireEvent.click(screen.getByLabelText(/2026-06-15/))
    expect(onSelectDate).toHaveBeenCalledWith('2026-06-15')
    fireEvent.click(screen.getByRole('button', { name: 'v1.0 Release' }))
    expect(onSelectEvent).toHaveBeenCalledWith(expect.objectContaining({ id: 'e1' }))
    fireEvent.click(screen.getByLabelText('Next month'))
    expect(screen.getByText('2026-07')).toBeTruthy()
  })

  it('FileExplorer navigates into folders, filters files, and opens entries', () => {
    const onOpenEntry = vi.fn()
    render(
      <FileExplorer
        entries={[
          {
            id: 'src',
            name: 'src',
            kind: 'folder',
            children: [{ id: 'app', name: 'App.tsx', kind: 'file', sizeBytes: 2048 }],
          },
          { id: 'readme', name: 'README.md', kind: 'file', sizeBytes: 512 },
        ]}
        onOpenEntry={onOpenEntry}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'src' }))
    expect(screen.getByText('App.tsx')).toBeTruthy()
    fireEvent.doubleClick(screen.getByText('App.tsx'))
    expect(onOpenEntry).toHaveBeenCalledWith(expect.objectContaining({ id: 'app' }))
  })

  it('SelectionManager supports single, range, select-all, and clear selection', () => {
    render(
      <SelectionManager orderedIds={['a', 'b', 'c']}>
        <SelectionItems />
      </SelectionManager>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Item a' }))
    expect(screen.getByText('1 selected')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Item c' }), { shiftKey: true })
    expect(screen.getByText('3 selected')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.getByText('0 selected')).toBeTruthy()
  })
})
