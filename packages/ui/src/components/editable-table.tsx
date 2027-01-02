import { useState, type HTMLAttributes } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Input } from './input.js'
import { NativeSelect } from './native-select.js'

export interface EditableTableColumn<T extends Record<string, string | number | boolean>> {
  key: keyof T & string
  header: string
  type?: 'text' | 'number' | 'select'
  options?: Array<{ value: string; label: string }>
  required?: boolean
  readOnly?: boolean
}

export interface EditableTableRow extends Record<string, string | number | boolean> {
  id: string
}

export interface EditableTableProps<T extends EditableTableRow = EditableTableRow>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  columns: Array<EditableTableColumn<T>>
  rows: T[]
  allowAdd?: boolean
  allowDelete?: boolean
  createRow?: () => T
  onChange?: (rows: T[]) => void
  onSave?: (rows: T[]) => void
}

export function EditableTable<T extends EditableTableRow = EditableTableRow>({
  columns,
  rows,
  allowAdd = true,
  allowDelete = true,
  createRow,
  onChange,
  onSave,
  className,
  ...rest
}: EditableTableProps<T>) {
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(() => new Set())
  const [errors, setErrors] = useState<Record<string, string>>({})

  const updateCell = (rowId: string, key: string, raw: string, type?: 'text' | 'number' | 'select') => {
    const val = type === 'number' ? (raw === '' ? '' : Number(raw)) : raw
    const next = rows.map(row => (row.id === rowId ? { ...row, [key]: val } : row))
    setDirtyIds(prev => new Set(prev).add(rowId))
    onChange?.(next)
  }

  const handleAdd = () => {
    const nextRow =
      createRow?.() ??
      ({
        id: `row-${Date.now()}-${rows.length + 1}`,
        ...Object.fromEntries(columns.map(col => [col.key, col.type === 'number' ? 0 : ''])),
      } as T)
    setDirtyIds(prev => new Set(prev).add(nextRow.id))
    onChange?.([...rows, nextRow])
  }

  const handleDelete = (rowId: string) => {
    setDirtyIds(prev => {
      const next = new Set(prev)
      next.delete(rowId)
      return next
    })
    onChange?.(rows.filter(r => r.id !== rowId))
  }

  const handleSave = () => {
    const nextErrors: Record<string, string> = {}
    for (const row of rows) {
      for (const col of columns) {
        if (col.required) {
          const v = row[col.key]
          if (v === undefined || v === null || String(v).trim() === '') {
            nextErrors[`${row.id}:${col.key}`] = `${col.header} is required`
          }
        }
      }
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      setDirtyIds(new Set())
      onSave?.(rows)
    }
  }

  return (
    <div className={cn('wii-editable-table', className)} {...rest}>
      <div className="wii-editable-table-toolbar">
        <span className="wii-editable-table-meta">
          {rows.length} rows{dirtyIds.size > 0 ? ` · ${dirtyIds.size} modified` : ''}
        </span>
        <div className="wii-editable-table-actions">
          {allowAdd && (
            <Button size="xs" variant="outline" className="wii-editable-table-btn" onClick={handleAdd}>
              + Add Row
            </Button>
          )}
          {onSave && (
            <Button size="xs" variant="primary" className="wii-editable-table-btn wii-editable-table-btn-primary" onClick={handleSave}>
              Save
            </Button>
          )}
        </div>
      </div>
      <div className="wii-editable-table-scroll">
        <table className="wii-editable-table-grid">
          <thead>
            <tr>
              {columns.map(col => (
                <th key={col.key}>
                  {col.header}
                  {col.required ? ' *' : ''}
                </th>
              ))}
              {allowDelete && <th className="wii-editable-table-action-col">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.id} data-dirty={dirtyIds.has(row.id) ? '' : undefined}>
                {columns.map(col => {
                  const err = errors[`${row.id}:${col.key}`]
                  const val = row[col.key] ?? ''
                  return (
                    <td key={col.key}>
                      {col.readOnly ? (
                        <span className="wii-editable-table-readonly">{String(val)}</span>
                      ) : col.type === 'select' ? (
                        <NativeSelect
                          size="sm"
                          aria-label={`${col.header} ${row.id}`}
                          className="wii-editable-table-input"
                          value={String(val)}
                          onChange={e => updateCell(row.id, col.key, e.target.value, 'select')}
                        >
                          {(col.options ?? []).map(opt => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </NativeSelect>
                      ) : (
                        <Input
                          type={col.type === 'number' ? 'number' : 'text'}
                          size="sm"
                          aria-label={`${col.header} ${row.id}`}
                          invalid={Boolean(err)}
                          className="wii-editable-table-input"
                          value={String(val)}
                          onChange={e => updateCell(row.id, col.key, e.target.value, col.type)}
                        />
                      )}
                      {err && <div className="wii-editable-table-error">{err}</div>}
                    </td>
                  )
                })}
                {allowDelete && (
                  <td className="wii-editable-table-action-col">
                    <Button
                      size="xs"
                      variant="ghost"
                      className="wii-editable-table-del"
                      aria-label={`Delete row ${row.id}`}
                      onClick={() => handleDelete(row.id)}
                    >
                      Delete
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
