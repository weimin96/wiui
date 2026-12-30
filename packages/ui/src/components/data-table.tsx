import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'

export type SortDirection = 'asc' | 'desc'

export type SortState = {
  columnId: string
  direction: SortDirection
} | null

export type SelectionScope = 'page' | 'all'

export type SelectionState = {
  scope: SelectionScope
  selectedKeys: string[]
}

export type DataTableColumn<T> = {
  id: string
  header: string
  width?: number
  sortable?: boolean
  sortValue?: (row: T) => string | number
  cell: (row: T) => ReactNode
}

export type DataTableProps<T> = {
  rows: T[]
  columns: DataTableColumn<T>[]
  getRowKey: (row: T) => string
  page?: number
  pageSize?: number
  totalCount?: number
  onPageChange?: (page: number) => void
  sort?: SortState
  onSortChange?: (sort: SortState) => void
  filterQuery?: string
  filterPredicate?: (row: T, query: string) => boolean
  selection?: SelectionState
  onSelectionChange?: (next: SelectionState) => void
  columnWidths?: Record<string, number>
  onColumnWidthsChange?: (widths: Record<string, number>) => void
  emptyText?: string
  ariaLabel?: string
  className?: string
}

export function clampValidPage(page: number, totalItems: number, pageSize: number): number {
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)))
  return Math.max(1, Math.min(totalPages, page))
}

export function resolveEffectiveSelection<T>(
  rows: T[],
  getRowKey: (row: T) => string,
  selectedKeys: readonly string[],
  filterQuery = '',
  filterPredicate?: (row: T, query: string) => boolean,
): { visibleSelectedKeys: string[]; hiddenSelectedKeys: string[] } {
  const q = filterQuery.trim()
  const visibleRows = q && filterPredicate ? rows.filter(r => filterPredicate(r, q)) : rows
  const visibleSet = new Set(visibleRows.map(getRowKey))
  const visibleSelectedKeys: string[] = []
  const hiddenSelectedKeys: string[] = []
  for (const key of selectedKeys) {
    if (visibleSet.has(key)) visibleSelectedKeys.push(key)
    else hiddenSelectedKeys.push(key)
  }
  return { visibleSelectedKeys, hiddenSelectedKeys }
}

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  page: controlledPage,
  pageSize = 10,
  totalCount,
  onPageChange,
  sort: controlledSort,
  onSortChange,
  filterQuery = '',
  filterPredicate,
  selection: controlledSelection,
  onSelectionChange,
  columnWidths: controlledWidths,
  onColumnWidthsChange,
  emptyText = '没有匹配的数据',
  ariaLabel = '数据表格',
  className,
}: DataTableProps<T>) {
  const [uncontrolledPage, setUncontrolledPage] = useState(1)
  const [uncontrolledSort, setUncontrolledSort] = useState<SortState>(null)
  const [uncontrolledSelection, setUncontrolledSelection] = useState<SelectionState>({
    scope: 'page',
    selectedKeys: [],
  })
  const [uncontrolledWidths, setUncontrolledWidths] = useState<Record<string, number>>({})

  const sort = controlledSort !== undefined ? controlledSort : uncontrolledSort
  const selection = controlledSelection !== undefined ? controlledSelection : uncontrolledSelection
  const widths = controlledWidths !== undefined ? controlledWidths : uncontrolledWidths

  const setSort = useCallback(
    (next: SortState) => {
      if (controlledSort === undefined) setUncontrolledSort(next)
      onSortChange?.(next)
    },
    [controlledSort, onSortChange],
  )

  const setSelection = useCallback(
    (next: SelectionState) => {
      if (controlledSelection === undefined) setUncontrolledSelection(next)
      onSelectionChange?.(next)
    },
    [controlledSelection, onSelectionChange],
  )

  const filteredRows = useMemo(() => {
    const q = filterQuery.trim()
    if (!q || !filterPredicate) return rows
    return rows.filter(row => filterPredicate(row, q))
  }, [rows, filterQuery, filterPredicate])

  const sortedRows = useMemo(() => {
    if (!sort) return filteredRows
    const col = columns.find(c => c.id === sort.columnId)
    if (!col?.sortValue) return filteredRows
    const getter = col.sortValue
    return [...filteredRows].sort((a, b) => {
      const va = getter(a)
      const vb = getter(b)
      const cmp = typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), 'zh-CN')
      return sort.direction === 'asc' ? cmp : -cmp
    })
  }, [filteredRows, sort, columns])

  const effectiveTotal = totalCount ?? sortedRows.length
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / Math.max(1, pageSize)))
  const rawPage = controlledPage !== undefined ? controlledPage : uncontrolledPage
  const currentPage = clampValidPage(rawPage, effectiveTotal, pageSize)

  const setPage = useCallback(
    (next: number) => {
      const clamped = clampValidPage(next, effectiveTotal, pageSize)
      if (controlledPage === undefined) setUncontrolledPage(clamped)
      onPageChange?.(clamped)
    },
    [controlledPage, effectiveTotal, pageSize, onPageChange],
  )

  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return sortedRows.slice(start, start + pageSize)
  }, [sortedRows, currentPage, pageSize])

  // Intersect selected keys with current filtered set so filtering NEVER implicitly expands scope
  const { visibleSelectedKeys: effectiveSelectedKeys, hiddenSelectedKeys } = useMemo(
    () => resolveEffectiveSelection(rows, getRowKey, selection.selectedKeys, filterQuery, filterPredicate),
    [rows, getRowKey, selection.selectedKeys, filterQuery, filterPredicate],
  )
  const selectedSet = useMemo(() => new Set(effectiveSelectedKeys), [effectiveSelectedKeys])

  const pageKeys = useMemo(() => pageRows.map(getRowKey), [pageRows, getRowKey])
  const allPageSelected = pageKeys.length > 0 && pageKeys.every(k => selectedSet.has(k))
  const somePageSelected = pageKeys.some(k => selectedSet.has(k))

  const toggleSort = (col: DataTableColumn<T>) => {
    if (!col.sortable) return
    if (!sort || sort.columnId !== col.id) {
      setSort({ columnId: col.id, direction: 'asc' })
    } else if (sort.direction === 'asc') {
      setSort({ columnId: col.id, direction: 'desc' })
    } else {
      setSort(null)
    }
  }

  const toggleRow = (key: string) => {
    const next = new Set(effectiveSelectedKeys)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setSelection({ scope: 'page', selectedKeys: Array.from(next) })
  }

  const togglePageSelection = () => {
    if (allPageSelected) {
      const remaining = effectiveSelectedKeys.filter(k => !pageKeys.includes(k))
      setSelection({ scope: 'page', selectedKeys: remaining })
    } else {
      const merged = new Set([...effectiveSelectedKeys, ...pageKeys])
      setSelection({ scope: 'page', selectedKeys: Array.from(merged) })
    }
  }

  const selectAllFiltered = () => {
    setSelection({
      scope: 'all',
      selectedKeys: sortedRows.map(getRowKey),
    })
  }

  const clearSelection = () => {
    setSelection({ scope: 'page', selectedKeys: [] })
  }

  const clearHiddenSelection = () => {
    setSelection({ scope: selection.scope, selectedKeys: effectiveSelectedKeys })
  }

  const widenColumn = (colId: string, defaultWidth = 160) => {
    const next = { ...widths, [colId]: (widths[colId] ?? defaultWidth) + 24 }
    if (controlledWidths === undefined) setUncontrolledWidths(next)
    onColumnWidthsChange?.(next)
  }

  return (
    <div className={cn('wii-datatable', className)} data-wii-datatable="">
      {(effectiveSelectedKeys.length > 0 || hiddenSelectedKeys.length > 0) && (
        <div className="wii-datatable-selection-bar" role="status" aria-live="polite">
          <span data-testid="datatable-selection-summary">
            已选择 {effectiveSelectedKeys.length} 项（范围：
            {selection.scope === 'all' ? '当前筛选全量' : '当前页'}）
            {hiddenSelectedKeys.length > 0 && ` · 另有 ${hiddenSelectedKeys.length} 项被筛选隐藏`}
          </span>
          <div className="wii-datatable-selection-actions">
            {hiddenSelectedKeys.length > 0 && (
              <button
                type="button"
                className="wii-button"
                data-variant="outline"
                data-size="xs"
                onClick={clearHiddenSelection}
              >
                清除隐藏选中 ({hiddenSelectedKeys.length})
              </button>
            )}
            {allPageSelected &&
              selection.scope !== 'all' &&
              sortedRows.length > pageKeys.length && (
                <button
                  type="button"
                  className="wii-button"
                  data-variant="outline"
                  data-size="xs"
                  onClick={selectAllFiltered}
                >
                  选择全部 {sortedRows.length} 项
                </button>
              )}
            <button
              type="button"
              className="wii-button"
              data-variant="ghost"
              data-size="xs"
              onClick={clearSelection}
            >
              清空选择
            </button>
          </div>
        </div>
      )}

      <div className="wii-datatable-scroll">
        <table className="wii-table" aria-label={ariaLabel}>
          <thead>
            <tr>
              <th className="wii-table-check-col">
                <input
                  type="checkbox"
                  aria-label="选择当前页"
                  checked={allPageSelected}
                  ref={el => {
                    if (el) el.indeterminate = !allPageSelected && somePageSelected
                  }}
                  onChange={togglePageSelection}
                />
              </th>
              {columns.map(col => {
                const isSorted = sort?.columnId === col.id
                const ariaSort = isSorted
                  ? sort.direction === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none'
                const width = widths[col.id] ?? col.width
                return (
                  <th
                    key={col.id}
                    aria-sort={col.sortable ? ariaSort : undefined}
                    style={width ? { width: `${width}px`, minWidth: `${width}px` } : undefined}
                  >
                    <div className="wii-table-th-inner">
                      {col.sortable ? (
                        <button
                          type="button"
                          className="wii-table-sort-btn"
                          onClick={() => toggleSort(col)}
                        >
                          {col.header}
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"
                            strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" aria-hidden="true">
                            {(!isSorted || sort.direction === 'asc') && <path d="m5 6 3-3 3 3" />}
                            {(!isSorted || sort.direction === 'desc') && <path d="m5 10 3 3 3-3" />}
                          </svg>
                        </button>
                      ) : (
                        <span>{col.header}</span>
                      )}
                      <button
                        type="button"
                        className="wii-table-resize-btn"
                        aria-label={`加宽 ${col.header} 列`}
                        title="加宽列"
                        onClick={() => widenColumn(col.id, col.width)}
                      >
                        ↔
                      </button>
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {pageRows.map(row => {
              const key = getRowKey(row)
              const checked = selectedSet.has(key)
              return (
                <tr key={key} data-row-key={key} data-selected={checked ? '' : undefined}>
                  <td className="wii-table-check-col">
                    <input
                      type="checkbox"
                      aria-label={`选择行 ${key}`}
                      checked={checked}
                      onChange={() => toggleRow(key)}
                    />
                  </td>
                  {columns.map(col => (
                    <td key={col.id}>{col.cell(row)}</td>
                  ))}
                </tr>
              )
            })}
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="wii-table-empty">
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="wii-datatable-footer">
        <span data-testid="datatable-page-info">
          第 {currentPage} / {totalPages} 页 · 共 {effectiveTotal} 条
        </span>
        {totalPages > 1 && (
          <div className="wii-datatable-pager">
            <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
              上一页
            </Button>
            <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>
              下一页
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
