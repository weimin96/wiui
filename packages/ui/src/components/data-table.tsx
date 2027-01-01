import { virtualRange } from './virtualizer.js'
import { useLocale, useText } from './locale.js'
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
export {
  countActiveFilterRules,
  createFilterGroup,
  evaluateFilterGroup,
  evaluateFilterRule,
  filterRowsByGroup,
  isFilterGroup,
  type FilterCombinator,
  type FilterGroup,
  type FilterOperator,
  type FilterRule,
  type FilterValue,
} from '@weimin96/wiui-interaction'

export type SortDirection = 'asc' | 'desc'

export type SortEntry = {
  columnId: string
  direction: SortDirection
}

export type SortState = SortEntry | null

export type SelectionScope = 'page' | 'cross-page' | 'all'

export type SelectionState = {
  scope: SelectionScope
  selectedKeys: string[]
}

export type DataTableAlignment = 'start' | 'center' | 'end'

export type DataTableColumn<T> = {
  id: string
  header: string
  width?: number
  minWidth?: number
  /** Logical alignment of the body cells (start/end follow the writing direction). */
  align?: DataTableAlignment
  /** Logical header alignment; defaults to the body alignment. */
  headerAlign?: DataTableAlignment
  sortable?: boolean
  /** Override the table-level resize setting for this column. */
  resizable?: boolean
  /** Pin this column to the left or right edge during horizontal scroll. */
  pinned?: 'left' | 'right'
  sortValue?: (row: T) => string | number
  cell: (row: T) => ReactNode
}

export type DataTableProps<T> = {
  rows: T[]
  columns: DataTableColumn<T>[]
  getRowKey: (row: T) => string
  /** Render all supplied (filtered/sorted) rows and hide page navigation when false. */
  pagination?: boolean
  page?: number
  /** Page size. Non-finite or <= 0 falls back to 10; positive fractions are floored to >= 1. */
  pageSize?: number
  totalCount?: number
  /** Disable client-side slicing when `rows` already contains only the current server page. */
  manualPagination?: boolean
  /** Disable client-side sorting when `rows` is already sorted on the server. */
  manualSorting?: boolean
  /** Disable client-side filtering when `rows` is already filtered on the server. */
  manualFiltering?: boolean
  onPageChange?: (page: number) => void
  sort?: SortState
  onSortChange?: (sort: SortState) => void
  /** Enable multi-column priority sorting via Shift+Click on sortable headers (or controlled `sorts`). */
  multiSort?: boolean
  /** Controlled multi-column sort priority list; takes precedence over `sort` when provided. */
  sorts?: SortEntry[]
  onSortsChange?: (sorts: SortEntry[]) => void
  filterQuery?: string
  filterPredicate?: (row: T, query: string) => boolean
  /** Disable built-in row selection and its column when false. */
  selectable?: boolean
  selection?: SelectionState
  onSelectionChange?: (next: SelectionState) => void
  /** Allow user resizing of columns; column.resizable can override this. Defaults to true. */
  resizable?: boolean
  columnWidths?: Record<string, number>
  onColumnWidthsChange?: (widths: Record<string, number>) => void
  /** Controlled hidden column IDs. */
  hiddenColumnIds?: string[]
  onHiddenColumnIdsChange?: (ids: string[]) => void
  /** Show a built-in column visibility toggle menu. */
  showColumnToggle?: boolean
  /** Render expanded detail content beneath a row. */
  renderExpandedRow?: (row: T) => ReactNode
  /** Hide the expand-control column; use controlled expandedRowKeys with custom controls. */
  showExpandControl?: boolean
  expandedRowKeys?: string[]
  onExpandedRowKeysChange?: (keys: string[]) => void
  /** Window large pages: render only visible rows plus overscan inside a scroll viewport. */
  virtualized?: boolean
  /** Virtualized viewport max height in px (default 420). */
  maxHeight?: number
  /** Fixed row height used by row virtualization in px (default 44). */
  rowHeight?: number
  /** Extra rows rendered above/below the viewport when virtualized (default 4). */
  overscan?: number
  /** Render an incremental-load button in the footer (server cursor / infinite list protocol). */
  onLoadMore?: () => void
  /** Whether more rows can be loaded when `onLoadMore` is provided. */
  hasMore?: boolean
  /** Loading state for incremental row loading. */
  loadingMore?: boolean
  /** Show skeleton placeholder rows while data is loading. */
  loading?: boolean
  /** Show inline error state with optional retry button. */
  error?: string | null
  onRetry?: () => void
  emptyText?: string
  ariaLabel?: string
  className?: string
}

const DEFAULT_PAGE_SIZE = 10

/**
 * Normalization rule for pageSize:
 * - non-finite (NaN, ±Infinity) or non-positive (<= 0): fall back to DEFAULT_PAGE_SIZE (10)
 * - finite positive: Math.max(1, Math.floor(pageSize)) so slicing and totalPages always agree
 */
function normalizePageSize(pageSize: number): number {
  if (!Number.isFinite(pageSize) || pageSize <= 0) return DEFAULT_PAGE_SIZE
  return Math.max(1, Math.floor(pageSize))
}

/** Invalid totalCount (NaN, ±Infinity, < 0) falls back to the local row count so footer and rows stay consistent. */
function normalizeTotalCount(totalCount: number | undefined, fallback: number): number {
  if (totalCount === undefined || !Number.isFinite(totalCount) || totalCount < 0) return fallback
  return Math.floor(totalCount)
}

export function clampValidPage(page: number, totalItems: number, pageSize: number): number {
  const safePageSize = normalizePageSize(pageSize)
  const safeTotal = Number.isFinite(totalItems) && totalItems > 0 ? Math.floor(totalItems) : 0
  const safePage = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1
  const totalPages = Math.max(1, Math.ceil(safeTotal / safePageSize))
  return Math.max(1, Math.min(totalPages, safePage))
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
  pagination = true,
  page: controlledPage,
  pageSize = 10,
  totalCount,
  manualPagination,
  manualSorting = false,
  manualFiltering = false,
  onPageChange,
  sort: controlledSort,
  onSortChange,
  multiSort = false,
  sorts: controlledSorts,
  onSortsChange,
  filterQuery = '',
  filterPredicate,
  selectable = true,
  selection: controlledSelection,
  onSelectionChange,
  resizable = true,
  columnWidths: controlledWidths,
  onColumnWidthsChange,
  hiddenColumnIds: controlledHiddenIds,
  onHiddenColumnIdsChange,
  showColumnToggle = false,
  renderExpandedRow,
  showExpandControl = true,
  expandedRowKeys: controlledExpandedKeys,
  onExpandedRowKeysChange,
  virtualized = false,
  maxHeight = 420,
  rowHeight = 44,
  overscan = 4,
  onLoadMore,
  hasMore = false,
  loadingMore = false,
  loading = false,
  error = null,
  onRetry,
  emptyText: customEmptyText,
  ariaLabel: customAriaLabel,
  className,
}: DataTableProps<T>) {
  const text = useText()
  const emptyText = customEmptyText ?? text('noMatches')
  const ariaLabel = customAriaLabel ?? text('table')
  const { messages, locale, dir } = useLocale()
  const [uncontrolledPage, setUncontrolledPage] = useState(1)
  const [uncontrolledSort, setUncontrolledSort] = useState<SortState>(null)
  const [uncontrolledSorts, setUncontrolledSorts] = useState<SortEntry[]>([])
  const [uncontrolledSelection, setUncontrolledSelection] = useState<SelectionState>({
    scope: 'page',
    selectedKeys: [],
  })
  const [uncontrolledWidths, setUncontrolledWidths] = useState<Record<string, number>>({})
  const [uncontrolledHiddenIds, setUncontrolledHiddenIds] = useState<string[]>([])
  const [uncontrolledExpandedKeys, setUncontrolledExpandedKeys] = useState<string[]>([])
  const [columnMenuOpen, setColumnMenuOpen] = useState(false)
  const [virtualScroll, setVirtualScroll] = useState<{ key: string; top: number }>({ key: '', top: 0 })
  const lastSelectedKeyRef = useRef<string | null>(null)
  const skipShiftChangeRef = useRef(false)
  const activeResize = useRef<{ columnId: string; stop: () => void } | null>(null)

  const sort = controlledSort !== undefined ? controlledSort : uncontrolledSort
  const effectiveSorts: SortEntry[] = useMemo(() => {
    if (controlledSorts !== undefined) return controlledSorts
    if (multiSort && controlledSort === undefined && uncontrolledSorts.length > 0) return uncontrolledSorts
    return sort ? [sort] : []
  }, [controlledSorts, multiSort, controlledSort, uncontrolledSorts, sort])
  const selection = controlledSelection !== undefined ? controlledSelection : uncontrolledSelection
  const widths = controlledWidths !== undefined ? controlledWidths : uncontrolledWidths
  const hiddenIds = controlledHiddenIds !== undefined ? controlledHiddenIds : uncontrolledHiddenIds
  const expandedKeys = controlledExpandedKeys !== undefined ? controlledExpandedKeys : uncontrolledExpandedKeys

  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds])
  const expandedSet = useMemo(() => new Set(expandedKeys), [expandedKeys])
  const visibleColumns = useMemo(
    () => columns.filter(col => !hiddenSet.has(col.id)),
    [columns, hiddenSet],
  )

  // A live pointer drag belongs to an enabled, visible column, not to a
  // stale event handler after a controlled configuration change or unmount.
  useLayoutEffect(() => {
    const current = activeResize.current
    if (current && !visibleColumns.some(col => col.id === current.columnId && (col.resizable ?? resizable))) {
      current.stop()
    }
  }, [visibleColumns, resizable])
  useLayoutEffect(() => () => activeResize.current?.stop(), [])

  const setSort = useCallback(
    (next: SortState) => {
      if (controlledSort === undefined) setUncontrolledSort(next)
      if (controlledSorts === undefined) setUncontrolledSorts(next ? [next] : [])
      onSortChange?.(next)
      onSortsChange?.(next ? [next] : [])
    },
    [controlledSort, controlledSorts, onSortChange, onSortsChange],
  )

  const setSorts = useCallback(
    (next: SortEntry[]) => {
      if (controlledSorts === undefined) setUncontrolledSorts(next)
      const primary = next[0] ?? null
      if (controlledSort === undefined) setUncontrolledSort(primary)
      onSortsChange?.(next)
      onSortChange?.(primary)
    },
    [controlledSorts, controlledSort, onSortsChange, onSortChange],
  )

  const setSelection = useCallback(
    (next: SelectionState) => {
      if (controlledSelection === undefined) setUncontrolledSelection(next)
      onSelectionChange?.(next)
    },
    [controlledSelection, onSelectionChange],
  )

  const setWidths = useCallback(
    (next: Record<string, number>) => {
      if (controlledWidths === undefined) setUncontrolledWidths(next)
      onColumnWidthsChange?.(next)
    },
    [controlledWidths, onColumnWidthsChange],
  )

  const toggleColumnVisibility = (colId: string) => {
    const next = hiddenSet.has(colId)
      ? hiddenIds.filter(id => id !== colId)
      : visibleColumns.length > 1
        ? [...hiddenIds, colId]
        : hiddenIds
    if (controlledHiddenIds === undefined) setUncontrolledHiddenIds(next)
    onHiddenColumnIdsChange?.(next)
  }

  const toggleRowExpanded = (key: string) => {
    const next = expandedSet.has(key)
      ? expandedKeys.filter(k => k !== key)
      : [...expandedKeys, key]
    if (controlledExpandedKeys === undefined) setUncontrolledExpandedKeys(next)
    onExpandedRowKeysChange?.(next)
  }

  const filteredRows = useMemo(() => {
    if (manualFiltering) return rows
    const q = filterQuery.trim()
    if (!q || !filterPredicate) return rows
    return rows.filter(row => filterPredicate(row, q))
  }, [rows, filterQuery, filterPredicate, manualFiltering])

  const sortedRows = useMemo(() => {
    if (manualSorting || effectiveSorts.length === 0) return filteredRows
    const activeSpecs = effectiveSorts
      .map(entry => {
        const col = columns.find(c => c.id === entry.columnId)
        return col?.sortValue ? { getter: col.sortValue, direction: entry.direction } : null
      })
      .filter((s): s is { getter: (row: T) => string | number; direction: SortDirection } => s !== null)
    if (activeSpecs.length === 0) return filteredRows
    return [...filteredRows].sort((a, b) => {
      for (const spec of activeSpecs) {
        const va = spec.getter(a)
        const vb = spec.getter(b)
        const cmp = typeof va === 'number' && typeof vb === 'number'
          ? va - vb
          : String(va).localeCompare(String(vb), locale)
        if (cmp !== 0) return spec.direction === 'asc' ? cmp : -cmp
      }
      return 0
    })
  }, [filteredRows, effectiveSorts, columns, manualSorting, locale])

  const safePageSize = normalizePageSize(pageSize)
  const effectiveTotal = normalizeTotalCount(totalCount, sortedRows.length)
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / safePageSize))
  const rawPage = controlledPage !== undefined ? controlledPage : uncontrolledPage
  const currentPage = pagination ? clampValidPage(rawPage, effectiveTotal, safePageSize) : 1

  const isServerPaginated =
    manualPagination === true ||
    (pagination && manualPagination === undefined &&
      totalCount !== undefined &&
      effectiveTotal > rows.length &&
      rows.length <= safePageSize)

  const setPage = useCallback(
    (next: number) => {
      const clamped = clampValidPage(next, effectiveTotal, safePageSize)
      if (controlledPage === undefined) setUncontrolledPage(clamped)
      onPageChange?.(clamped)
    },
    [controlledPage, effectiveTotal, safePageSize, onPageChange],
  )

  const pageRows = useMemo(() => {
    if (!pagination || isServerPaginated) return sortedRows
    const start = (currentPage - 1) * safePageSize
    return sortedRows.slice(start, start + safePageSize)
  }, [sortedRows, currentPage, safePageSize, isServerPaginated, pagination])

  const { visibleSelectedKeys: effectiveSelectedKeys, hiddenSelectedKeys } = useMemo(
    () => {
      if (!selectable) return { visibleSelectedKeys: [], hiddenSelectedKeys: [] }
      // A server page cannot establish whether off-page IDs have been filtered out.
      if (isServerPaginated) return { visibleSelectedKeys: selection.selectedKeys, hiddenSelectedKeys: [] }
      return resolveEffectiveSelection(rows, getRowKey, selection.selectedKeys,
        manualFiltering ? '' : filterQuery, filterPredicate)
    },
    [selectable, isServerPaginated, manualFiltering, rows, getRowKey, selection.selectedKeys, filterQuery, filterPredicate],
  )
  const selectedSet = useMemo(() => new Set(effectiveSelectedKeys), [effectiveSelectedKeys])

  const pageKeys = useMemo(() => pageRows.map(getRowKey), [pageRows, getRowKey])
  const pageKeySet = useMemo(() => new Set(pageKeys), [pageKeys])
  const allPageSelected = pageKeys.length > 0 && pageKeys.every(k => selectedSet.has(k))
  const somePageSelected = effectiveSelectedKeys.some(k => pageKeySet.has(k))
  const hasSelectionOutsidePage = effectiveSelectedKeys.some(k => !pageKeySet.has(k))
  const effectiveScope: SelectionScope =
    selection.scope === 'all' ? 'all' : hasSelectionOutsidePage ? 'cross-page' : 'page'

  const toggleSort = (col: DataTableColumn<T>, additive = false) => {
    if (!col.sortable) return
    if ((multiSort || controlledSorts !== undefined) && additive) {
      const idx = effectiveSorts.findIndex(s => s.columnId === col.id)
      if (idx === -1) {
        setSorts([...effectiveSorts, { columnId: col.id, direction: 'asc' }])
      } else {
        const current = effectiveSorts[idx]!
        if (current.direction === 'asc') {
          setSorts(effectiveSorts.map((s, i) => (i === idx ? { ...s, direction: 'desc' } : s)))
        } else {
          setSorts(effectiveSorts.filter((_, i) => i !== idx))
        }
      }
      return
    }
    const currentPrimary = effectiveSorts.length === 1 ? effectiveSorts[0] : null
    if (!currentPrimary || currentPrimary.columnId !== col.id) {
      setSort({ columnId: col.id, direction: 'asc' })
    } else if (currentPrimary.direction === 'asc') {
      setSort({ columnId: col.id, direction: 'desc' })
    } else {
      setSort(null)
    }
  }

  const selectRange = (anchorKey: string, targetKey: string) => {
    const anchorIdx = pageKeys.indexOf(anchorKey)
    const targetIdx = pageKeys.indexOf(targetKey)
    if (anchorIdx === -1 || targetIdx === -1) return
    const start = Math.min(anchorIdx, targetIdx)
    const end = Math.max(anchorIdx, targetIdx)
    const next = new Set(effectiveSelectedKeys)
    for (const k of pageKeys.slice(start, end + 1)) next.add(k)
    const nextKeys = Array.from(next)
    const spansPages = nextKeys.some(k => !pageKeySet.has(k))
    setSelection({ scope: spansPages ? 'cross-page' : 'page', selectedKeys: nextKeys })
    lastSelectedKeyRef.current = targetKey
  }

  const toggleRow = (key: string) => {
    lastSelectedKeyRef.current = key
    const next = new Set(effectiveSelectedKeys)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    const nextKeys = Array.from(next)
    const spansPages = nextKeys.some(k => !pageKeySet.has(k))
    setSelection({ scope: spansPages ? 'cross-page' : 'page', selectedKeys: nextKeys })
  }

  const togglePageSelection = () => {
    if (allPageSelected) {
      const remaining = effectiveSelectedKeys.filter(k => !pageKeySet.has(k))
      const spansPages = remaining.some(k => !pageKeySet.has(k))
      setSelection({ scope: spansPages ? 'cross-page' : 'page', selectedKeys: remaining })
    } else {
      const merged = Array.from(new Set([...effectiveSelectedKeys, ...pageKeys]))
      const spansPages = merged.some(k => !pageKeySet.has(k))
      setSelection({ scope: spansPages ? 'cross-page' : 'page', selectedKeys: merged })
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

  const widenColumn = (colId: string, defaultWidth = 160, delta = 24) => {
    const col = visibleColumns.find(c => c.id === colId)
    if (!col || !(col.resizable ?? resizable)) return
    const minW = col.minWidth ?? 72
    const next = { ...widths, [colId]: Math.max(minW, (widths[colId] ?? defaultWidth) + delta) }
    setWidths(next)
  }

  const startResizeDrag = (event: ReactPointerEvent<HTMLButtonElement>, col: DataTableColumn<T>) => {
    if (event.button !== 0 || !(col.resizable ?? resizable)) return
    const ownerWindow = event.currentTarget.ownerDocument.defaultView
    if (!ownerWindow) return
    activeResize.current?.stop()
    const pointerId = event.pointerId
    const startX = event.clientX
    const startW = widths[col.id] ?? col.width ?? 160
    const minW = col.minWidth ?? 72
    let moved = false

    const onMove = (moveEvt: PointerEvent) => {
      if (moveEvt.pointerId !== pointerId) return
      const dx = (moveEvt.clientX - startX) * (dir === 'rtl' ? -1 : 1)
      if (Math.abs(dx) > 3) moved = true
      if (!moved) return
      setWidths({ ...widths, [col.id]: Math.max(minW, Math.round(startW + dx)) })
    }
    const stop = () => {
      ownerWindow.removeEventListener('pointermove', onMove)
      ownerWindow.removeEventListener('pointerup', onUp)
      ownerWindow.removeEventListener('pointercancel', onUp)
      if (activeResize.current?.stop === stop) activeResize.current = null
    }
    const onUp = (upEvt: PointerEvent) => {
      if (upEvt.pointerId === pointerId) stop()
    }
    activeResize.current = { columnId: col.id, stop }
    ownerWindow.addEventListener('pointermove', onMove)
    ownerWindow.addEventListener('pointerup', onUp)
    ownerWindow.addEventListener('pointercancel', onUp)
  }

  const scrollRef = useRef<HTMLDivElement>(null)
  const [geometry, setGeometry] = useState<{ viewport: number; cells: number[] }>()
  const hasPins = visibleColumns.some(col => col.pinned)
  const hasExpandColumn = Boolean(renderExpandedRow && showExpandControl)
  useLayoutEffect(() => {
    const viewport = scrollRef.current
    if (!hasPins || !viewport || typeof ResizeObserver === 'undefined') return
    const cells = Array.from(viewport.querySelectorAll<HTMLElement>(':scope > table > thead > tr > th'))
    const measure = () => {
      const sizes = cells.map(cell => cell.getBoundingClientRect().width)
      const width = viewport.clientWidth
      if (!width) return
      setGeometry(prev => prev?.viewport === width && prev.cells.length === sizes.length &&
        prev.cells.every((size, i) => size === sizes[i]) ? prev : { viewport: width, cells: sizes })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    cells.forEach(cell => observer.observe(cell))
    measure()
    return () => observer.disconnect()
  }, [visibleColumns, hasPins, hasExpandColumn, selectable])

  const hasLeftPinned = visibleColumns.some(col => col.pinned === 'left')
  const pinOffsets = useMemo(() => {
    const left: Record<string, number> = {}
    const right: Record<string, number> = {}
    const first = (selectable ? 1 : 0) + (hasExpandColumn ? 1 : 0)
    const cells = geometry?.cells.length === first + visibleColumns.length ? geometry.cells : undefined
    const check = selectable ? cells?.[0] || 40 : 0
    let accLeft = hasLeftPinned ? check + (hasExpandColumn ? cells?.[selectable ? 1 : 0] || 34 : 0) : 0
    for (const [i, col] of visibleColumns.entries()) {
      if (col.pinned === 'left') {
        left[col.id] = accLeft
        accLeft += cells?.[first + i] || widths[col.id] || col.width || 140
      }
    }
    let accRight = 0
    for (let i = visibleColumns.length - 1; i >= 0; i -= 1) {
      const col = visibleColumns[i]!
      if (col.pinned === 'right') {
        right[col.id] = accRight
        accRight += cells?.[first + i] || widths[col.id] || col.width || 140
      }
    }
    const overflow = geometry && accLeft + accRight >= geometry.viewport
    return { left, right, check, overflow }
  }, [visibleColumns, widths, hasExpandColumn, geometry, hasLeftPinned, selectable])

  const colSpanTotal = Math.max(1, visibleColumns.length + (selectable ? 1 : 0) + (hasExpandColumn ? 1 : 0))

  const virtualActive = virtualized && !renderExpandedRow && !loading && !error && pageRows.length > 0
  const clampedRowHeight = Number.isFinite(rowHeight) ? Math.max(24, Math.floor(rowHeight)) : 44
  const virtualViewport = Number.isFinite(maxHeight) ? Math.max(120, maxHeight) : 420
  const virtualScrollKey = `${currentPage}|${safePageSize}|${sort?.columnId ?? ''}|${sort?.direction ?? ''}|${filterQuery}`
  const maxRenderScrollTop = virtualActive
    ? Math.max(0, pageRows.length * clampedRowHeight - virtualViewport)
    : pageRows.length === 0 || !virtualized
      ? 0
      : undefined
  if (
    maxRenderScrollTop !== undefined &&
    virtualScroll.key === virtualScrollKey &&
    virtualScroll.top > maxRenderScrollTop
  ) {
    // React's adjust-state-on-prop-change pattern: data shrinks/empties reset the stored
    // offset in the same render, so a later expansion cannot resurrect a pre-shrink scrollTop.
    setVirtualScroll({ key: virtualScrollKey, top: maxRenderScrollTop })
  }
  const virtualScrollTop =
    virtualScroll.key === virtualScrollKey
      ? maxRenderScrollTop !== undefined
        ? Math.min(virtualScroll.top, maxRenderScrollTop)
        : virtualScroll.top
      : 0
  const { startIndex: virtualStart, endIndex: virtualEnd } = virtualActive
    ? virtualRange(pageRows.length, clampedRowHeight, virtualViewport, virtualScrollTop, overscan)
    : { startIndex: 0, endIndex: pageRows.length }
  const renderedRows = virtualActive ? pageRows.slice(virtualStart, virtualEnd) : pageRows
  const topSpacer = virtualActive ? virtualStart * clampedRowHeight : 0
  const bottomSpacer = virtualActive ? Math.max(0, (pageRows.length - virtualEnd) * clampedRowHeight) : 0

  useEffect(() => {
    const el = scrollRef.current
    if (!el || maxRenderScrollTop === undefined) return
    const maxScrollTop = virtualActive ? Math.max(0, el.scrollHeight - el.clientHeight) : 0
    if (el.scrollTop > maxScrollTop) el.scrollTop = maxScrollTop
  }, [virtualScrollKey, virtualActive, pageRows.length, clampedRowHeight, virtualViewport, maxRenderScrollTop])

  return (
    <div className={cn('wii-datatable', className)} data-wii-datatable="" data-loading={loading ? '' : undefined}>
      {showColumnToggle && (
        <div className="wii-datatable-toolbar">
          <div className="wii-datatable-col-toggle">
            <Button
              size="xs"
              variant="outline"
              aria-expanded={columnMenuOpen}
              onClick={() => setColumnMenuOpen(v => !v)}
            >
              {text('columns')} ({visibleColumns.length}/{columns.length})
            </Button>
            {columnMenuOpen && (
              <div className="wii-datatable-col-menu" role="group" aria-label={text('toggleColumns')}>
                {columns.map(col => {
                  const visible = !hiddenSet.has(col.id)
                  return (
                    <label key={col.id} className="wii-datatable-col-item">
                      <input
                        type="checkbox"
                        checked={visible}
                        disabled={visible && visibleColumns.length <= 1}
                        onChange={() => toggleColumnVisibility(col.id)}
                      />
                      <span>{col.header}</span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {(effectiveSelectedKeys.length > 0 || hiddenSelectedKeys.length > 0) && (
        <div className="wii-datatable-selection-bar" role="status" aria-live="polite">
          <span data-testid="datatable-selection-summary">
            {text('selected', effectiveSelectedKeys.length,
              text(effectiveScope === 'all' ? 'allFiltered' : effectiveScope === 'cross-page' ? 'crossPage' : 'currentPage'))}
            {hiddenSelectedKeys.length > 0 && ' · ' + text('hidden', hiddenSelectedKeys.length)}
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
                {text('clearHidden')} ({hiddenSelectedKeys.length})
              </button>
            )}
            {allPageSelected &&
              !isServerPaginated && selection.scope !== 'all' &&
              sortedRows.length > pageKeys.length && (
                <button
                  type="button"
                  className="wii-button"
                  data-variant="outline"
                  data-size="xs"
                  onClick={selectAllFiltered}
                >
                  {text('selectAll', sortedRows.length)}
                </button>
              )}
            <button
              type="button"
              className="wii-button"
              data-variant="ghost"
              data-size="xs"
              onClick={clearSelection}
            >
              {text('clearSelection')}
            </button>
          </div>
        </div>
      )}

      <div
        ref={scrollRef}
        className="wii-datatable-scroll"
        data-unpinned={pinOffsets.overflow || undefined}
        data-virtualized={virtualActive ? '' : undefined}
        style={virtualActive ? { maxHeight: `${virtualViewport}px`, overflowY: 'auto', ['--wii-row-height' as string]: `${clampedRowHeight}px` } : undefined}
        onScroll={virtualActive ? event => setVirtualScroll({ key: virtualScrollKey, top: event.currentTarget.scrollTop }) : undefined}
      >
        <table
          className="wii-table"
          aria-label={ariaLabel}
          aria-busy={loading || loadingMore || undefined}
          aria-rowcount={virtualActive ? pageRows.length + 1 : undefined}
        >
          <thead>
            <tr aria-rowindex={virtualActive ? 1 : undefined}>
              {selectable && <th
                className="wii-table-check-col"
                data-pinned={hasLeftPinned ? 'left' : undefined}
                style={hasLeftPinned ? { insetInlineStart: 0, width: '40px', minWidth: '40px' } : undefined}
              >
                <input
                  type="checkbox"
                  aria-label={text('selectPage')}
                  checked={allPageSelected}
                  ref={el => {
                    if (el) el.indeterminate = !allPageSelected && somePageSelected
                  }}
                  onChange={togglePageSelection}
                />
              </th>}
              {hasExpandColumn && (
                <th
                  className="wii-table-expand-col"
                  aria-label={messages.expand}
                  data-pinned={hasLeftPinned ? 'left' : undefined}
                  style={hasLeftPinned ? { insetInlineStart: pinOffsets.check, width: '34px', minWidth: '34px' } : undefined}
                />
              )}
              {visibleColumns.map(col => {
                const sortIdx = effectiveSorts.findIndex(s => s.columnId === col.id)
                const sortEntry = sortIdx >= 0 ? (effectiveSorts[sortIdx] ?? null) : null
                const isSorted = sortEntry !== null
                const ariaSort = sortEntry
                  ? sortEntry.direction === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none'
                const width = widths[col.id] ?? col.width
                const pinStyle =
                  col.pinned === 'left'
                    ? { insetInlineStart: `${pinOffsets.left[col.id] ?? 0}px` }
                    : col.pinned === 'right'
                      ? { insetInlineEnd: `${pinOffsets.right[col.id] ?? 0}px` }
                      : undefined
                return (
                  <th
                    key={col.id}
                    aria-sort={col.sortable ? ariaSort : undefined}
                    data-pinned={col.pinned}
                    data-header-align={col.headerAlign ?? col.align}
                    style={{
                      ...(width ? { width: `${width}px`, minWidth: `${width}px` } : {}),
                      ...pinStyle,
                    }}
                  >
                    <div className="wii-table-th-inner">
                      {col.sortable ? (
                        <button
                          type="button"
                          className="wii-table-sort-btn"
                          onClick={e => toggleSort(col, e.shiftKey)}
                        >
                          {col.header}
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"
                            strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" aria-hidden="true">
                            {(!sortEntry || sortEntry.direction === 'asc') && <path d="m5 6 3-3 3 3" />}
                            {(!sortEntry || sortEntry.direction === 'desc') && <path d="m5 10 3 3 3-3" />}
                          </svg>
                          {isSorted && effectiveSorts.length > 1 && (
                            <span className="wii-table-sort-order" data-sort-order={sortIdx + 1}>
                              {sortIdx + 1}
                            </span>
                          )}
                        </button>
                      ) : (
                        <span>{col.header}</span>
                      )}
                      {(col.resizable ?? resizable) && <button
                        type="button"
                        className="wii-table-resize-btn"
                        aria-label={text('widen', col.header)}
                        title={text('resizeColumn')}
                        onPointerDown={event => startResizeDrag(event, col)}
                        onKeyDown={event => {
                          if (event.key === 'ArrowRight') {
                            event.preventDefault()
                            widenColumn(col.id, col.width, 16)
                          } else if (event.key === 'ArrowLeft') {
                            event.preventDefault()
                            widenColumn(col.id, col.width, -16)
                          }
                        }}
                        onClick={() => widenColumn(col.id, col.width)}
                      >
                        ↔
                      </button>}
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {loading && (
              Array.from({ length: Math.min(safePageSize, 5) }, (_, idx) => (
                <tr key={`skeleton-${idx}`} className="wii-table-skeleton-row" aria-hidden="true">
                  <td colSpan={colSpanTotal}>
                    <span className="wii-table-skeleton-bar" />
                  </td>
                </tr>
              ))
            )}
            {!loading && error && (
              <tr>
                <td colSpan={colSpanTotal} className="wii-table-error-cell">
                  <div role="alert" className="wii-table-error-inner">
                    <span>{error}</span>
                    {onRetry && (
                      <Button size="xs" variant="outline" onClick={onRetry}>
                        {text('retryLoad')}
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            )}
            {topSpacer > 0 && (
              <tr aria-hidden="true" className="wii-table-spacer-row" data-spacer="top">
                <td colSpan={colSpanTotal} style={{ height: `${topSpacer}px`, padding: 0, border: 0 }} />
              </tr>
            )}
            {!loading && !error && renderedRows.map((row, renderedIndex) => {
              const rowIndex = virtualActive ? virtualStart + renderedIndex : renderedIndex
              const key = getRowKey(row)
              const checked = selectedSet.has(key)
              const expanded = expandedSet.has(key)
              return (
                <Fragment key={key}>
                  <tr
                    data-row-key={key}
                    data-row-index={rowIndex}
                    aria-rowindex={virtualActive ? rowIndex + 2 : undefined}
                    data-selected={checked ? '' : undefined}
                    data-expanded={expanded ? '' : undefined}
                    style={virtualActive ? { height: `${clampedRowHeight}px` } : undefined}
                  >
                    {selectable && <td
                      className="wii-table-check-col"
                      data-pinned={hasLeftPinned ? 'left' : undefined}
                      style={hasLeftPinned ? { insetInlineStart: 0 } : undefined}
                    >
                      <input
                        type="checkbox"
                        aria-label={text('selectRow', key)}
                        checked={checked}
                        onClick={event => {
                          if (event.shiftKey && lastSelectedKeyRef.current) {
                            event.preventDefault()
                            skipShiftChangeRef.current = true
                            selectRange(lastSelectedKeyRef.current, key)
                          } else {
                            skipShiftChangeRef.current = false
                          }
                        }}
                        onChange={() => {
                          if (skipShiftChangeRef.current) {
                            skipShiftChangeRef.current = false
                            return
                          }
                          toggleRow(key)
                        }}
                      />
                    </td>}
                    {hasExpandColumn && (
                      <td
                        className="wii-table-expand-col"
                        data-pinned={hasLeftPinned ? 'left' : undefined}
                        style={hasLeftPinned ? { insetInlineStart: pinOffsets.check } : undefined}
                      >
                        <button
                          type="button"
                          className="wii-table-expand-btn"
                          aria-expanded={expanded}
                          aria-label={text(expanded ? 'collapseRow' : 'expandRow', key)}
                          onClick={() => toggleRowExpanded(key)}
                        >
                          {expanded ? '▾' : '▸'}
                        </button>
                      </td>
                    )}
                    {visibleColumns.map(col => {
                      const pinStyle =
                        col.pinned === 'left'
                          ? { insetInlineStart: `${pinOffsets.left[col.id] ?? 0}px` }
                          : col.pinned === 'right'
                            ? { insetInlineEnd: `${pinOffsets.right[col.id] ?? 0}px` }
                            : undefined
                      return (
                        <td key={col.id} data-pinned={col.pinned} data-cell-align={col.align} style={pinStyle}>
                          {col.align ? <div className="wii-table-cell-align">{col.cell(row)}</div> : col.cell(row)}
                        </td>
                      )
                    })}
                  </tr>
                  {renderExpandedRow && expanded && (
                    <tr className="wii-table-expanded-row" data-expanded-for={key}>
                      <td colSpan={colSpanTotal}>{renderExpandedRow(row)}</td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
            {bottomSpacer > 0 && (
              <tr aria-hidden="true" className="wii-table-spacer-row" data-spacer="bottom">
                <td colSpan={colSpanTotal} style={{ height: `${bottomSpacer}px`, padding: 0, border: 0 }} />
              </tr>
            )}
            {!loading && !error && pageRows.length === 0 && (
              <tr>
                <td colSpan={colSpanTotal} className="wii-table-empty">
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {(pagination || (onLoadMore && hasMore)) && <div className="wii-datatable-footer">
        {pagination && <span data-testid="datatable-page-info">
          {text('pageSummary', currentPage, totalPages, effectiveTotal)}
        </span>}
        {pagination && totalPages > 1 && (
          <div className="wii-datatable-pager">
            <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
              {messages.previousPage}
            </Button>
            <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>
              {messages.nextPage}
            </Button>
          </div>
        )}
        {onLoadMore && hasMore && (
          <Button
            variant="outline"
            size="sm"
            loading={loadingMore}
            disabled={loadingMore}
            onClick={() => onLoadMore()}
          >
            {loadingMore ? text('loading') : text('loadMore')}
          </Button>
        )}
      </div>}
    </div>
  )
}
