import { useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'

export type TreeGridColumn<T extends TreeGridRow = TreeGridRow> = {
  id: string
  header: string
  cell: (row: T) => ReactNode
}

export type TreeGridRow = {
  id: string
  hasChildren?: boolean
  children?: TreeGridRow[]
  [key: string]: unknown
}

export type TreeGridProps<T extends TreeGridRow = TreeGridRow> = ComponentPropsWithRef<'section'> & {
  title?: string
  rows: T[]
  columns: TreeGridColumn<T>[]
  defaultExpandedIds?: string[]
  selectedId?: string
  onSelectRow?: (row: T) => void
  onLoadChildren?: (row: T) => Promise<void> | void
}

function collectExpandableIds(rows: TreeGridRow[]): string[] {
  const ids: string[] = []
  const visit = (list: TreeGridRow[]) => {
    for (const r of list) {
      if (r.children?.length) {
        ids.push(r.id)
        visit(r.children)
      }
    }
  }
  visit(rows)
  return ids
}

export function TreeGrid<T extends TreeGridRow = TreeGridRow>({
  title = 'Tree Grid',
  rows,
  columns,
  defaultExpandedIds,
  selectedId,
  onSelectRow,
  onLoadChildren,
  className,
  ...props
}: TreeGridProps<T>) {
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(defaultExpandedIds ?? []),
  )

  const toggleRow = (row: T) => {
    const isExpanded = expanded.has(row.id)
    if (!isExpanded && row.hasChildren && (!row.children || row.children.length === 0) && onLoadChildren) {
      void onLoadChildren(row)
    }
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(row.id)) next.delete(row.id)
      else next.add(row.id)
      return next
    })
  }

  const flatRows: Array<{ row: T; depth: number; expandable: boolean; isExpanded: boolean }> = []
  const flatten = (list: TreeGridRow[], depth: number) => {
    for (const item of list) {
      const expandable = Boolean((item.children && item.children.length > 0) || item.hasChildren)
      const isExpanded = expanded.has(item.id)
      flatRows.push({ row: item as T, depth, expandable, isExpanded })
      if (isExpanded && item.children?.length) {
        flatten(item.children, depth + 1)
      }
    }
  }
  flatten(rows, 0)

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-tree-grid=""
      className={cn('wii-tree-grid', className)}
    >
      <header className="wii-tree-grid-head">
        <strong>{title}</strong>
        <div className="wii-tree-grid-controls">
          <Button type="button" size="xs" variant="ghost" onClick={() => setExpanded(new Set(collectExpandableIds(rows)))}>
            Expand all
          </Button>
          <Button type="button" size="xs" variant="ghost" onClick={() => setExpanded(new Set())}>
            Collapse all
          </Button>
        </div>
      </header>

      <div className="wii-tree-grid-scroll">
        <table role="treegrid" aria-label={title} className="wii-tree-grid-table">
          <thead>
            <tr>
              {columns.map(col => (
                <th key={col.id}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {flatRows.map(({ row, depth, expandable, isExpanded }) => {
              const isSelected = selectedId === row.id
              return (
                <tr
                  key={row.id}
                  aria-level={depth + 1}
                  aria-expanded={expandable ? isExpanded : undefined}
                  aria-selected={isSelected}
                  data-selected={isSelected ? '' : undefined}
                  onClick={() => onSelectRow?.(row)}
                >
                  {columns.map((col, colIndex) => (
                    <td key={col.id}>
                      {colIndex === 0 ? (
                        <div className="wii-tree-grid-first-cell" style={{ paddingInlineStart: depth * 18 }}>
                          {expandable ? (
                            <button
                              type="button"
                              className="wii-tree-grid-toggle"
                              aria-label={isExpanded ? `Collapse ${row.id}` : `Expand ${row.id}`}
                              onClick={e => {
                                e.stopPropagation()
                                toggleRow(row)
                              }}
                            >
                              {isExpanded ? '▾' : '▸'}
                            </button>
                          ) : (
                            <span className="wii-tree-grid-spacer" aria-hidden="true" />
                          )}
                          <span>{col.cell(row)}</span>
                        </div>
                      ) : (
                        col.cell(row)
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
