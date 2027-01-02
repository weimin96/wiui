import {
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type JSX,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  buildGridPastePlan,
  containsGridRect,
  createUndoRedoHistory,
  formatGridTSV,
  nextGridPos,
  normalizeGridRect,
  parseGridTSV,
  type GridPos,
  type GridRect,
} from '@weimin96/wiui-interaction'
export {
  createGridDataSource,
  type GridDataSource,
  type GridDataSourceOptions,
  type GridDataSourcePage,
  type GridDataSourceRequest,
  type GridDataSourceStats,
} from '@weimin96/wiui-interaction'
import { Button } from './button.js'
import { Checkbox } from './checkbox.js'
import { cn } from './cn.js'
import { Input } from './input.js'
import { isImeComposing, isPrimaryPointerDown } from './interaction-helpers.js'
import { useLocale, useText } from './locale.js'
import { NativeSelect } from './native-select.js'
import { scrollOffsetToIndex, virtualRange } from './virtualizer.js'

export type DataGridCellValue = string | number | boolean

/** 网格数据行，使用唯一 id 作为行身份，其余键存放与列 id 对应的单元格值。 */
export type DataGridRow = { id: string; [key: string]: DataGridCellValue | undefined }

export type DataGridColumn = {
  /** 列唯一标识，对应 DataGridRow 上的字段名。 */
  id: string
  /** 表头显示文案（由宿主提供或本地化）。 */
  header: string
  /** 列宽像素值，默认 140；同时受 minWidth 下限约束。 */
  width?: number
  /** 列最小宽度像素值，防止宽度小于该下限。 */
  minWidth?: number
  /** 固定列到横向滚动容器左侧或右侧。 */
  pinned?: 'left' | 'right'
  /** 是否支持点击表头排序（按住 Shift 支持多列优先级排序），默认 false。 */
  sortable?: boolean
  /** 是否允许编辑该列单元格，默认 false（只读）。 */
  editable?: boolean
  /** 编辑器与值类型：文本、数字、布尔或下拉选择，默认 text。 */
  type?: 'text' | 'number' | 'boolean' | 'select'
  /** type 为 select 时的可选项列表，value 为写入值、label 为显示文案。 */
  options?: Array<{ value: string; label: string }>
  /** 清空选区（Delete/Backspace/Clear）时写入的默认值，未设置时写入空字符串。 */
  defaultValue?: DataGridCellValue
  /** 提交或粘贴前校验回调，返回非空错误字符串表示拒绝写入。 */
  validate?: (value: DataGridCellValue, row: DataGridRow) => string | undefined
}

export type DataGridSortSpec = {
  columnId: string
  direction: 'asc' | 'desc'
}

export type DataGridSelection = {
  rowStart: number
  rowEnd: number
  colStart: number
  colEnd: number
}

export type DataGridChangeMeta = {
  /** 变更来源：单元格编辑 edit、批量粘贴 paste、清空 clear、撤销 undo 或重做 redo。 */
  source: 'edit' | 'paste' | 'clear' | 'undo' | 'redo'
  /** 本次事务实际发生值变化的单元格前后值列表（不含未变化单元格）。 */
  cells: Array<{ rowId: string; columnId: string; before: DataGridCellValue; after: DataGridCellValue }>
}

export type DataGridEditConflict = {
  rowId: string
  columnId: string
  originalValue: DataGridCellValue
  currentValue: DataGridCellValue
  draftValue: DataGridCellValue
}

export type DataGridProps = {
  /** 受控行数据数组；所有修改通过 onRowsChange 交由宿主提交，组件不直接改写传入对象。 */
  rows: DataGridRow[]
  /** 列定义数组，决定表头、编辑器类型、列宽与可编辑性。 */
  columns: DataGridColumn[]
  /** 单元格值提交回调，一次原子事务（编辑、粘贴、清空、撤销或重做）只调用一次。 */
  onRowsChange: (nextRows: DataGridRow[], meta: DataGridChangeMeta) => void
  /** 网格视口最大高度，单位 px，默认 360；固定行高虚拟化按此高度计算可见切片。 */
  height?: number
  /** 固定行高（同时作为表头高度），单位 px，默认 36。 */
  rowHeight?: number
  /** 可选动态行高回调；提供后启用前缀和 + 二分查找的可变行高虚拟化。 */
  getRowHeight?: (row: DataGridRow, rowIndex: number) => number
  /** 虚拟化视口上下额外预渲染的行数，默认 5。 */
  overscan?: number
  /** 列虚拟化时视口左右额外预渲染的列数，默认 3；列数大于 12 时自动启用横向虚拟化。 */
  columnOverscan?: number
  /** 网格容器的无障碍名称，默认使用本地化文案 text('dataGridLabel')。 */
  ariaLabel?: string
  /** 受控多列排序规则，按数组顺序决定优先级。 */
  sortSpecs?: DataGridSortSpec[]
  /** 非受控初始多列排序规则。 */
  defaultSortSpecs?: DataGridSortSpec[]
  /** 排序规则变化回调（普通点击切换主排序，Shift+点击追加/切换多列优先级排序）。 */
  onSortSpecsChange?: (specs: DataGridSortSpec[]) => void
  /** 为 true 时跳过客户端本地排序，交由服务端数据源处理。 */
  manualSorting?: boolean
  /** 提供子节点读取器以开启树形行展开能力。 */
  getSubRows?: (row: DataGridRow) => DataGridRow[] | undefined
  /** 受控已展开行 ID 列表。 */
  expandedRowIds?: string[]
  /** 非受控初始已展开行 ID 列表。 */
  defaultExpandedRowIds?: string[]
  /** 树形行展开/折叠变化回调。 */
  onExpandedRowIdsChange?: (ids: string[]) => void
  /** 选区矩形变化时的回调，参数为 0-based 闭区间行列范围；网格无行列时为 null。 */
  onSelectionChange?: (selection: DataGridSelection | null) => void
  /** 编辑期间同一单元格被外部并发修改时的冲突处理回调；返回 'cancel' 放弃本次提交，否则继续覆盖。 */
  onEditConflict?: (conflict: DataGridEditConflict) => 'overwrite' | 'cancel' | void
  /** 附加到组件根容器的自定义 CSS 类名。 */
  className?: string
}

type GridSelectionState = {
  active: GridPos
  anchor: GridPos
  focus: GridPos
}

type EditState = {
  sessionId: number
  rowId: string
  columnId: string
  originalValue: DataGridCellValue
  draft: string
  error: string | null
}

type GridPatchEntry = {
  rowId: string
  columnId: string
  value: DataGridCellValue
  expected: DataGridCellValue
}

type GridPatch = GridPatchEntry[]

const DEFAULT_HEIGHT = 360
const DEFAULT_ROW_HEIGHT = 36
const DEFAULT_OVERSCAN = 5
const DEFAULT_COL_OVERSCAN = 3
const DEFAULT_COL_WIDTH = 140
const DEFAULT_VIEWPORT_WIDTH = 960
const COL_VIRTUALIZE_THRESHOLD = 12

function computeVisibleColumnIndices(
  colOffsets: number[],
  colWidths: number[],
  scrollLeft: number,
  viewportWidth: number,
  overscan: number,
  pinnedIndices: number[],
): number[] {
  const count = colOffsets.length
  if (count === 0) return []
  const viewEnd = scrollLeft + Math.max(1, viewportWidth)

  let lo = 0
  let hi = count - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    const endX = (colOffsets[mid] ?? 0) + (colWidths[mid] ?? DEFAULT_COL_WIDTH)
    if (endX <= scrollLeft) lo = mid + 1
    else hi = mid
  }
  const start = Math.max(0, lo - overscan)

  let end = lo
  while (end < count && (colOffsets[end] ?? 0) < viewEnd) {
    end += 1
  }
  const stop = Math.min(count, end + overscan)

  const out: number[] = []
  const seen = new Set<number>()
  for (let i = start; i < stop; i += 1) {
    out.push(i)
    seen.add(i)
  }
  for (const idx of pinnedIndices) {
    if (idx >= 0 && idx < count && !seen.has(idx)) {
      seen.add(idx)
      out.push(idx)
    }
  }
  out.sort((a, b) => a - b)
  return out
}

function colWidthPx(col: DataGridColumn): number {
  const w = col.width !== undefined && Number.isFinite(col.width) && col.width > 0 ? col.width : DEFAULT_COL_WIDTH
  const minW = col.minWidth !== undefined && Number.isFinite(col.minWidth) && col.minWidth > 0 ? col.minWidth : 0
  return Math.max(minW, w)
}

function cellDisplayValue(value: DataGridCellValue | undefined): string {
  return value === undefined ? '' : String(value)
}

/**
 * Pure controlled-rows transaction builder:
 * - Only affected row objects are shallow-cloned; untouched rows keep their original reference.
 * - Only actual changes (current ?? '' !== after) are included in meta cells and undo/redo patches.
 */
function compareGridCellValues(a: DataGridCellValue | undefined, b: DataGridCellValue | undefined): number {
  if (a === b) return 0
  if (a === undefined) return 1
  if (b === undefined) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)
  return String(a).localeCompare(String(b), undefined, { numeric: true })
}

function sortGridRowList(list: DataGridRow[], specs: DataGridSortSpec[]): DataGridRow[] {
  if (specs.length === 0 || list.length <= 1) return list
  return [...list].sort((ra, rb) => {
    for (const spec of specs) {
      const cmp = compareGridCellValues(ra[spec.columnId], rb[spec.columnId])
      if (cmp !== 0) return spec.direction === 'asc' ? cmp : -cmp
    }
    return 0
  })
}

type TreeRowMeta = {
  depth: number
  hasChildren: boolean
  expanded: boolean
}

function applyCellEditsToSourceRows(
  sourceRows: DataGridRow[],
  cells: DataGridChangeMeta['cells'],
  getSubRows?: (row: DataGridRow) => DataGridRow[] | undefined,
): DataGridRow[] {
  const editsByRow = new Map<string, Array<{ columnId: string; after: DataGridCellValue }>>()
  for (const c of cells) {
    const list = editsByRow.get(c.rowId) ?? []
    list.push({ columnId: c.columnId, after: c.after })
    editsByRow.set(c.rowId, list)
  }
  const updateList = (list: DataGridRow[]): DataGridRow[] =>
    list.map(row => {
      const rowEdits = editsByRow.get(row.id)
      const sub = getSubRows?.(row)
      const nextSub = sub ? updateList(sub) : undefined
      if (!rowEdits && (!nextSub || nextSub === sub)) return row
      const nextRow: DataGridRow = { ...row }
      if (rowEdits) {
        for (const e of rowEdits) nextRow[e.columnId] = e.after
      }
      if (nextSub && 'children' in row && Array.isArray((row as Record<string, unknown>).children)) {
        ;(nextRow as Record<string, unknown>).children = nextSub
      }
      return nextRow
    })
  return updateList(sourceRows)
}

function buildGridTransaction(
  rows: DataGridRow[],
  columns: DataGridColumn[],
  writes: Array<{ row: number; col: number; value: DataGridCellValue }>,
): { nextRows: DataGridRow[]; cells: DataGridChangeMeta['cells']; before: GridPatch; after: GridPatch } {
  const byRow = new Map<number, Map<string, DataGridCellValue>>()
  for (const write of writes) {
    if (write.row < 0 || write.row >= rows.length || write.col < 0 || write.col >= columns.length) continue
    const col = columns[write.col]
    if (!col) continue
    let colMap = byRow.get(write.row)
    if (!colMap) {
      colMap = new Map()
      byRow.set(write.row, colMap)
    }
    colMap.set(col.id, write.value)
  }

  const cells: DataGridChangeMeta['cells'] = []
  const before: GridPatch = []
  const after: GridPatch = []

  const nextRows = rows.map((row, rowIndex) => {
    const colMap = byRow.get(rowIndex)
    if (!colMap || colMap.size === 0) return row
    let nextRow: DataGridRow | null = null
    for (const [columnId, value] of colMap) {
      const prev = row[columnId] ?? ''
      if (prev === value) continue
      if (!nextRow) nextRow = { ...row }
      nextRow[columnId] = value
      cells.push({ rowId: row.id, columnId, before: prev, after: value })
      before.push({ rowId: row.id, columnId, value: prev, expected: value })
      after.push({ rowId: row.id, columnId, value, expected: prev })
    }
    return nextRow ?? row
  })

  return { nextRows, cells, before, after }
}

async function writeGridClipboard(value: string): Promise<void> {
  let clipboardError: unknown = null
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value)
      return
    } catch (error) {
      clipboardError = error
    }
  }
  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea')
    textarea.value = value
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.appendChild(textarea)
    textarea.select()
    let ok: boolean
    try {
      ok = Boolean(document.execCommand?.('copy'))
    } catch {
      ok = false
    }
    document.body.removeChild(textarea)
    if (ok) return
  }
  throw clipboardError ?? new Error('Clipboard API unavailable')
}

type DataGridRowViewProps = {
  row: DataGridRow
  rowIndex: number
  columns: DataGridColumn[]
  visibleColIndices: number[] | null
  colOffsets: number[]
  colWidths: number[]
  pinnedLeftOffsets: Map<number, number>
  pinnedRightOffsets: Map<number, number>
  scrollLeft: number
  viewportWidth: number
  rowTop: number
  rowHeight: number
  gridTemplateColumns: string
  totalColWidth: number
  baseId: string
  active: GridPos
  rect: GridRect | null
  editRow: number
  editCol: number
  editHasError: boolean
  treeMeta?: TreeRowMeta
  onToggleExpand?: (rowId: string) => void
  renderEditor: (col: DataGridColumn, rowIndex: number) => ReactNode
  onCellPointerDown: (row: number, col: number, event: ReactPointerEvent<HTMLDivElement>) => void
  onCellPointerEnter: (row: number, col: number) => void
}

function DataGridRowView({
  row,
  rowIndex: r,
  columns,
  visibleColIndices,
  colOffsets,
  colWidths,
  pinnedLeftOffsets,
  pinnedRightOffsets,
  scrollLeft,
  viewportWidth,
  rowTop,
  rowHeight,
  gridTemplateColumns,
  totalColWidth,
  baseId,
  active,
  rect,
  editRow,
  editCol,
  editHasError,
  treeMeta,
  onToggleExpand,
  renderEditor,
  onCellPointerDown,
  onCellPointerEnter,
}: DataGridRowViewProps): JSX.Element {
  const virtualCols = visibleColIndices !== null
  const renderCell = (col: DataGridColumn, c: number) => {
    const isActive = active.row === r && active.col === c
    const inSelection = containsGridRect(rect, r, c)
    const isEditingCell = editRow === r && editCol === c
    const hasError = isEditingCell && editHasError
    const pinSide = col.pinned
    const pinLeft = pinSide === 'left' ? pinnedLeftOffsets.get(c) : undefined
    const pinRight = pinSide === 'right' ? pinnedRightOffsets.get(c) : undefined
    const colW = colWidths[c] ?? DEFAULT_COL_WIDTH
    const cellStyle =
      virtualCols && pinSide === 'left' && pinLeft !== undefined
        ? {
            position: 'absolute' as const,
            top: 0,
            bottom: 0,
            insetInlineStart: scrollLeft + pinLeft,
            width: colW,
            zIndex: isActive ? 4 : 3,
          }
        : virtualCols && pinSide === 'right' && pinRight !== undefined
          ? {
              position: 'absolute' as const,
              top: 0,
              bottom: 0,
              insetInlineStart: scrollLeft + Math.max(0, viewportWidth - pinRight - colW),
              width: colW,
              zIndex: isActive ? 4 : 3,
            }
          : pinSide === 'left' && pinLeft !== undefined
            ? {
                position: 'sticky' as const,
                insetInlineStart: pinLeft,
                width: colW,
                zIndex: isActive ? 3 : 2,
              }
            : pinSide === 'right' && pinRight !== undefined
              ? {
                  position: 'sticky' as const,
                  insetInlineEnd: pinRight,
                  width: colW,
                  zIndex: isActive ? 3 : 2,
                }
              : virtualCols
                ? {
                    position: 'absolute' as const,
                    top: 0,
                    bottom: 0,
                    insetInlineStart: colOffsets[c] ?? 0,
                    width: colW,
                    zIndex: 1,
                  }
                : undefined
    return (
      <div
        key={col.id}
        role="gridcell"
        id={`${baseId}-cell-${r}-${c}`}
        aria-colindex={c + 1}
        aria-selected={inSelection ? true : undefined}
        data-row-index={r}
        data-col-index={c}
        data-pinned={pinSide}
        data-pinned-zone={pinSide ?? 'center'}
        data-active={isActive ? '' : undefined}
        data-invalid={hasError ? '' : undefined}
        tabIndex={-1}
        className="wii-data-grid-cell"
        style={cellStyle}
        onPointerDown={event => onCellPointerDown(r, c, event)}
        onPointerEnter={() => onCellPointerEnter(r, c)}
      >
        {isEditingCell ? (
          renderEditor(col, r)
        ) : c === 0 && treeMeta ? (
          <span
            className="wii-data-grid-value"
            data-tree-depth={treeMeta.depth}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              paddingInlineStart: treeMeta.depth * 16,
            }}
          >
            {treeMeta.hasChildren ? (
              <button
                type="button"
                data-tree-toggle=""
                aria-expanded={treeMeta.expanded}
                aria-label={treeMeta.expanded ? 'Collapse row' : 'Expand row'}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: '0 2px',
                  cursor: 'pointer',
                  color: 'inherit',
                  fontSize: 11,
                  lineHeight: 1,
                }}
                onPointerDown={e => e.stopPropagation()}
                onClick={e => {
                  e.stopPropagation()
                  onToggleExpand?.(row.id)
                }}
              >
                {treeMeta.expanded ? '▾' : '▸'}
              </button>
            ) : (
              <span aria-hidden="true" style={{ display: 'inline-block', width: 12 }} />
            )}
            <span>{cellDisplayValue(row[col.id])}</span>
          </span>
        ) : (
          <span className="wii-data-grid-value">{cellDisplayValue(row[col.id])}</span>
        )}
      </div>
    )
  }

  return (
    <div
      role="row"
      aria-rowindex={r + 1}
      data-row-index={r}
      className="wii-data-grid-row"
      style={
        virtualCols
          ? {
              position: 'absolute',
              top: rowTop,
              insetInlineStart: 0,
              height: rowHeight,
              width: totalColWidth,
              minWidth: totalColWidth,
            }
          : {
              position: 'absolute',
              top: rowTop,
              left: 0,
              height: rowHeight,
              display: 'grid',
              gridTemplateColumns,
              minWidth: totalColWidth,
            }
      }
    >
      {virtualCols
        ? visibleColIndices.map(c => {
            const col = columns[c]
            return col ? renderCell(col, c) : null
          })
        : columns.map((col, c) => renderCell(col, c))}
    </div>
  )
}

/**
 * 可编辑数据网格（DataGrid）。
 *
 * 交互与键盘约定：
 * - 固定行高窗口化虚拟渲染（复用 virtualRange），外层 `role="grid"` 容器获得焦点并通过 `aria-activedescendant` 指向激活单元格；
 *   切换激活单元格与滚动偏移在同一事件处理器内同步更新，保证激活行始终在当前渲染切片内。
 * - 单击定位选区；按住指针拖动、`Shift + 方向键` 扩展矩形选区；`Ctrl/Cmd + A` 全选；`Delete/Backspace` 清空选区内可编辑列（写 defaultValue ?? ''）。
 * - `Enter` / `F2` 编辑当前单元格；不可编辑列上按 `Enter` 下移一行（夹取边界），按 `F2` 不动；布尔列非编辑态按 `Space` 直接切换 true/false。
 * - 非修饰键单字符（排除 Ctrl/Cmd/Alt 与输入法组合态）以该字符作为初始草稿进入编辑。
 * - 编辑器内 `Enter` 提交并下移一行（`Shift+Enter` 上移），`Tab` 提交并右移一列（`Shift+Tab` 左移），`Escape` 取消草稿且不触发 onRowsChange。
 *   校验失败（含 number 空草稿或非有限数字、列 validate 返回错误）不写入并保持编辑态，显示 `role="alert"` 可见错误与 `aria-invalid`。
 *   `onBlur` 尝试提交一次（由 sessionId ref 守卫只结算一次）；失焦时校验失败则回滚取消并在底部状态区显示原因。
 * - `Ctrl/Cmd + C` 复制选区 TSV 到剪贴板（Clipboard API 失败回退隐藏 textarea + execCommand），`Ctrl/Cmd + V` 从当前选区左上角原子批量粘贴。
 *   粘贴 number 仅接受非空有限数字，boolean 严格仅接受 `true/false/1/0`（不区分大小写），其余布尔输入整批拒绝；
 *   只要一个目标格只读、越界后为空或校验失败即整批不写入，并在状态区显示 `dataGridPasteRejected`。
 * - `Ctrl/Cmd + Z` 撤销、`Ctrl/Cmd + Shift + Z` 或 `Ctrl + Y` 重做，一次批量粘贴或清空对应一次撤销/重做，已删除的行在撤销时跳过不复活。
 */
export function DataGrid({
  rows: sourceRows,
  columns,
  onRowsChange,
  height = DEFAULT_HEIGHT,
  rowHeight = DEFAULT_ROW_HEIGHT,
  getRowHeight,
  overscan = DEFAULT_OVERSCAN,
  columnOverscan = DEFAULT_COL_OVERSCAN,
  ariaLabel,
  sortSpecs: controlledSortSpecs,
  defaultSortSpecs,
  onSortSpecsChange,
  manualSorting = false,
  getSubRows,
  expandedRowIds: controlledExpandedIds,
  defaultExpandedRowIds,
  onExpandedRowIdsChange,
  onSelectionChange,
  onEditConflict,
  className,
}: DataGridProps): JSX.Element {
  const text = useText()
  const { dir } = useLocale()
  const baseId = `wii-dg-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  const [uncontrolledSortSpecs, setUncontrolledSortSpecs] = useState<DataGridSortSpec[]>(
    () => defaultSortSpecs ?? [],
  )
  const activeSortSpecs = controlledSortSpecs ?? uncontrolledSortSpecs
  const updateSortSpecs = (next: DataGridSortSpec[]) => {
    if (controlledSortSpecs === undefined) setUncontrolledSortSpecs(next)
    onSortSpecsChange?.(next)
  }
  const handleToggleSort = (columnId: string, additive: boolean) => {
    const existingIdx = activeSortSpecs.findIndex(s => s.columnId === columnId)
    if (additive) {
      if (existingIdx === -1) {
        updateSortSpecs([...activeSortSpecs, { columnId, direction: 'asc' }])
      } else if (activeSortSpecs[existingIdx]!.direction === 'asc') {
        updateSortSpecs(
          activeSortSpecs.map((s, i) => (i === existingIdx ? { ...s, direction: 'desc' } : s)),
        )
      } else {
        updateSortSpecs(activeSortSpecs.filter((_, i) => i !== existingIdx))
      }
      return
    }
    if (existingIdx === -1) {
      updateSortSpecs([{ columnId, direction: 'asc' }])
    } else if (activeSortSpecs[existingIdx]!.direction === 'asc') {
      updateSortSpecs([{ columnId, direction: 'desc' }])
    } else {
      updateSortSpecs([])
    }
  }

  const [uncontrolledExpandedIds, setUncontrolledExpandedIds] = useState<string[]>(
    () => defaultExpandedRowIds ?? [],
  )
  const activeExpandedIds = controlledExpandedIds ?? uncontrolledExpandedIds
  const expandedSet = useMemo(() => new Set(activeExpandedIds), [activeExpandedIds])
  const handleToggleExpand = (rowId: string) => {
    const next = expandedSet.has(rowId)
      ? activeExpandedIds.filter(id => id !== rowId)
      : [...activeExpandedIds, rowId]
    if (controlledExpandedIds === undefined) setUncontrolledExpandedIds(next)
    onExpandedRowIdsChange?.(next)
  }

  const { rows, treeMetaById } = useMemo(() => {
    const applySort = !manualSorting && activeSortSpecs.length > 0
    if (!getSubRows) {
      return {
        rows: applySort ? sortGridRowList(sourceRows, activeSortSpecs) : sourceRows,
        treeMetaById: null as Map<string, TreeRowMeta> | null,
      }
    }
    const flat: DataGridRow[] = []
    const meta = new Map<string, TreeRowMeta>()
    const visit = (list: DataGridRow[], depth: number) => {
      const ordered = applySort ? sortGridRowList(list, activeSortSpecs) : list
      for (const row of ordered) {
        const sub = getSubRows(row)
        const hasChildren = Boolean(sub && sub.length > 0)
        const expanded = hasChildren && expandedSet.has(row.id)
        flat.push(row)
        meta.set(row.id, { depth, hasChildren, expanded })
        if (expanded && sub) visit(sub, depth + 1)
      }
    }
    visit(sourceRows, 0)
    return { rows: flat, treeMetaById: meta }
  }, [sourceRows, manualSorting, activeSortSpecs, getSubRows, expandedSet])

  const safeHeight = Number.isFinite(height) && height > 0 ? height : DEFAULT_HEIGHT
  const safeRowH = Number.isFinite(rowHeight) && rowHeight > 0 ? rowHeight : DEFAULT_ROW_HEIGHT
  const safeOverscan = Number.isFinite(overscan) && overscan >= 0 ? Math.floor(overscan) : DEFAULT_OVERSCAN
  const safeColOverscan =
    Number.isFinite(columnOverscan) && columnOverscan >= 0 ? Math.floor(columnOverscan) : DEFAULT_COL_OVERSCAN

  const rowCount = rows.length
  const colCount = columns.length
  const maxRow = Math.max(0, rowCount - 1)
  const maxCol = Math.max(0, colCount - 1)

  const [scrollTop, setScrollTop] = useState(0)
  const [scrollLeft, setScrollLeft] = useState(0)
  const [viewportWidth, setViewportWidth] = useState(DEFAULT_VIEWPORT_WIDTH)
  const [sel, setSel] = useState<GridSelectionState>({
    active: { row: 0, col: 0 },
    anchor: { row: 0, col: 0 },
    focus: { row: 0, col: 0 },
  })
  const [edit, setEdit] = useState<EditState | null>(null)
  const [liveStatus, setLiveStatus] = useState('')
  const [history] = useState(() => createUndoRedoHistory<GridPatch>())
  const [, bumpHistoryVersion] = useState(0)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const editorRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null)
  const draggingRef = useRef(false)
  const editSeqRef = useRef(0)
  const settledSessionRef = useRef<number | null>(null)
  const selectAllOnFocusRef = useRef(true)

  const clampPos = (p: GridPos): GridPos => ({
    row: Math.min(maxRow, Math.max(0, Math.trunc(p.row) || 0)),
    col: Math.min(maxCol, Math.max(0, Math.trunc(p.col) || 0)),
  })

  const active = clampPos(sel.active)
  const anchor = clampPos(sel.anchor)
  const focus = clampPos(sel.focus)
  const rect: GridRect | null =
    rowCount > 0 && colCount > 0 ? normalizeGridRect(anchor, focus) : null
  const selectedCount = rect
    ? (rect.rowEnd - rect.rowStart + 1) * (rect.colEnd - rect.colStart + 1)
    : 0

  const rowOffsets = useMemo(() => {
    if (!getRowHeight) return null
    const offsets = new Array<number>(rowCount + 1)
    offsets[0] = 0
    for (let i = 0; i < rowCount; i += 1) {
      const h = getRowHeight(rows[i]!, i)
      offsets[i + 1] = offsets[i]! + (Number.isFinite(h) && h > 0 ? h : safeRowH)
    }
    return offsets
  }, [getRowHeight, rows, rowCount, safeRowH])

  const totalBodyHeight = rowOffsets ? (rowOffsets[rowCount] ?? 0) : rowCount * safeRowH
  const getRowTopAt = (idx: number): number => (rowOffsets ? (rowOffsets[idx] ?? 0) : idx * safeRowH)
  const getRowHeightAt = (idx: number): number =>
    rowOffsets ? Math.max(1, (rowOffsets[idx + 1] ?? 0) - (rowOffsets[idx] ?? 0)) : safeRowH

  const range = useMemo(() => {
    if (!rowOffsets) {
      return virtualRange(rowCount, safeRowH, safeHeight, scrollTop, safeOverscan)
    }
    if (rowCount === 0) return { startIndex: 0, endIndex: 0 }
    let lo = 0
    let hi = rowCount
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if ((rowOffsets[mid + 1] ?? 0) <= scrollTop) lo = mid + 1
      else hi = mid
    }
    const rawStart = lo
    const viewBottom = scrollTop + safeHeight
    lo = rawStart
    hi = rowCount
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if ((rowOffsets[mid] ?? 0) < viewBottom) lo = mid + 1
      else hi = mid
    }
    const rawEnd = lo
    return {
      startIndex: Math.max(0, rawStart - safeOverscan),
      endIndex: Math.min(rowCount, rawEnd + safeOverscan),
    }
  }, [rowOffsets, rowCount, safeRowH, safeHeight, scrollTop, safeOverscan])
  const activeInSlice =
    rowCount > 0 &&
    colCount > 0 &&
    active.row >= range.startIndex &&
    active.row < range.endIndex &&
    active.col >= 0 &&
    active.col < colCount
  const activeDescendantId = activeInSlice
    ? `${baseId}-cell-${active.row}-${active.col}`
    : undefined

  const colWidths: number[] = []
  const colOffsets: number[] = []
  const pinnedLeftOffsets = new Map<number, number>()
  const pinnedRightOffsets = new Map<number, number>()
  const alwaysVisibleCols: number[] = []
  let totalColWidth = 0
  let leftAcc = 0
  for (let i = 0; i < columns.length; i += 1) {
    colOffsets.push(totalColWidth)
    const col = columns[i]!
    const w = colWidthPx(col)
    colWidths.push(w)
    totalColWidth += w
    if (col.pinned === 'left') {
      pinnedLeftOffsets.set(i, leftAcc)
      leftAcc += w
      alwaysVisibleCols.push(i)
    }
  }
  let rightAcc = 0
  for (let i = columns.length - 1; i >= 0; i -= 1) {
    const col = columns[i]!
    if (col.pinned === 'right') {
      pinnedRightOffsets.set(i, rightAcc)
      rightAcc += colWidths[i] ?? DEFAULT_COL_WIDTH
      alwaysVisibleCols.push(i)
    }
  }
  const virtualizeCols = colCount > COL_VIRTUALIZE_THRESHOLD
  const gridTemplateColumns = virtualizeCols ? '' : colWidths.map(w => `${w}px`).join(' ')
  const canUndo = history.canUndo()
  const canRedo = history.canRedo()

  const editRowIndex = edit ? rows.findIndex(r => r.id === edit.rowId) : -1
  const editColIndex = edit ? columns.findIndex(c => c.id === edit.columnId) : -1
  const editTargetRow = editRowIndex >= 0 ? rows[editRowIndex] : undefined
  const editTargetCol = editColIndex >= 0 ? columns[editColIndex] : undefined
  const isEditTargetValid =
    Boolean(edit) &&
    editTargetRow !== undefined &&
    editTargetCol !== undefined &&
    editTargetCol.editable === true
  const activeEdit = isEditTargetValid ? edit : null

  // R1: Permanently terminate an edit session once its target row/column disappears or becomes read-only
  // so re-inserting a row with the same ID can never resurrect stale draft content.
  useEffect(() => {
    if (!edit || isEditTargetValid) return
    const deadSessionId = edit.sessionId
    queueMicrotask(() => {
      setEdit(prev => (prev && prev.sessionId === deadSessionId ? null : prev))
    })
  }, [edit, isEditTargetValid])

  const visibleColIndices = virtualizeCols
    ? computeVisibleColumnIndices(
        colOffsets,
        colWidths,
        scrollLeft,
        viewportWidth,
        safeColOverscan,
        isEditTargetValid ? [...alwaysVisibleCols, active.col, editColIndex] : [...alwaysVisibleCols, active.col],
      )
    : null

  useEffect(() => {
    const el = scrollRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const updateWidth = (w: number) => {
      if (w > 0) setViewportWidth(w)
    }
    updateWidth(el.clientWidth)
    const observer = new ResizeObserver(entries => {
      const entry = entries[0]
      if (entry) updateWidth(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const handleWindowPointerUp = () => {
      draggingRef.current = false
    }
    window.addEventListener('pointerup', handleWindowPointerUp)
    return () => {
      window.removeEventListener('pointerup', handleWindowPointerUp)
      draggingRef.current = false
    }
  }, [])

  const editSessionKey = activeEdit ? activeEdit.sessionId : 0
  useEffect(() => {
    if (editSessionKey === 0) return
    const el = editorRef.current
    if (!el) return
    el.focus()
    if (el instanceof HTMLInputElement && el.type !== 'checkbox' && el.type !== 'number') {
      if (selectAllOnFocusRef.current) {
        el.select()
      } else {
        const len = el.value.length
        el.setSelectionRange(len, len)
      }
    }
  }, [editSessionKey])

  const focusGrid = () => {
    scrollRef.current?.focus({ preventScroll: true })
  }

  /** Scrolls a row into the rendered virtual window below the sticky header and commits active/selection together. */
  const moveSelection = (next: GridSelectionState, scroll: boolean) => {
    if (rowCount === 0 || colCount === 0) {
      onSelectionChange?.(null)
      setSel(next)
      return
    }
    if (scroll) {
      const container = scrollRef.current
      const currentTop = container ? container.scrollTop : scrollTop
      const viewportH = Math.max(safeRowH, (container && container.clientHeight > 0 ? container.clientHeight : safeHeight) - safeRowH)
      let rawTarget: number
      if (rowOffsets) {
        const rTop = getRowTopAt(next.active.row)
        const rBottom = rTop + getRowHeightAt(next.active.row)
        if (rTop < currentTop) rawTarget = rTop
        else if (rBottom > currentTop + viewportH) rawTarget = rBottom - viewportH
        else rawTarget = currentTop
      } else {
        rawTarget = scrollOffsetToIndex(next.active.row, safeRowH, viewportH, currentTop, 'auto')
      }
      const maxScroll = Math.max(0, totalBodyHeight + safeRowH - safeHeight)
      const targetTop = Math.min(maxScroll, Math.max(0, rawTarget))
      if (container) container.scrollTop = targetTop
      setScrollTop(targetTop)

      if (virtualizeCols) {
        const colLeft = colOffsets[next.active.col] ?? 0
        const colW = colWidths[next.active.col] ?? DEFAULT_COL_WIDTH
        const viewW = container && container.clientWidth > 0 ? container.clientWidth : viewportWidth
        const curLeft = container ? Math.abs(container.scrollLeft) : scrollLeft
        let targetLeft = curLeft
        if (colLeft < curLeft) targetLeft = colLeft
        else if (colLeft + colW > curLeft + viewW) targetLeft = Math.max(0, colLeft + colW - viewW)
        if (targetLeft !== curLeft) {
          if (container) container.scrollLeft = dir === 'rtl' ? -targetLeft : targetLeft
          setScrollLeft(targetLeft)
        }
      }
    }
    const nextRect = normalizeGridRect(next.anchor, next.focus)
    onSelectionChange?.(nextRect)
    setSel(next)
  }

  const commitWrites = (
    writes: Array<{ row: number; col: number; value: DataGridCellValue }>,
    source: DataGridChangeMeta['source'],
  ): boolean => {
    const tx = buildGridTransaction(rows, columns, writes)
    if (tx.cells.length === 0) return false
    history.push({ label: source, before: tx.before, after: tx.after })
    bumpHistoryVersion(n => n + 1)
    const outRows =
      sourceRows === rows
        ? tx.nextRows
        : applyCellEditsToSourceRows(sourceRows, tx.cells, getSubRows)
    onRowsChange(outRows, { source, cells: tx.cells })
    return true
  }

  const applyHistoryStep = (direction: 'undo' | 'redo') => {
    const entry = direction === 'undo' ? history.undo() : history.redo()
    bumpHistoryVersion(n => n + 1)
    if (!entry) return
    const rowIndexById = new Map<string, number>()
    rows.forEach((row, idx) => {
      if (!rowIndexById.has(row.id)) rowIndexById.set(row.id, idx)
    })
    const colIndexById = new Map<string, number>()
    columns.forEach((col, idx) => {
      if (!colIndexById.has(col.id)) colIndexById.set(col.id, idx)
    })

    const safeWrites: Array<{ row: number; col: number; value: DataGridCellValue }> = []
    let skipped = 0
    for (const item of entry.patch) {
      const rIdx = rowIndexById.get(item.rowId)
      const cIdx = colIndexById.get(item.columnId)
      if (rIdx === undefined || cIdx === undefined) {
        skipped += 1
        onEditConflict?.({
          rowId: item.rowId,
          columnId: item.columnId,
          originalValue: item.expected,
          currentValue: '',
          draftValue: item.value,
        })
        continue
      }
      const row = rows[rIdx]!
      const col = columns[cIdx]!
      const currentVal = row[col.id] ?? ''
      if (col.editable !== true || !Object.is(currentVal, item.expected)) {
        skipped += 1
        onEditConflict?.({
          rowId: item.rowId,
          columnId: item.columnId,
          originalValue: item.expected,
          currentValue: currentVal,
          draftValue: item.value,
        })
        continue
      }
      const err = col.validate?.(item.value, row)
      if (err && err.length > 0) {
        skipped += 1
        continue
      }
      safeWrites.push({ row: rIdx, col: cIdx, value: item.value })
    }

    const tx = buildGridTransaction(rows, columns, safeWrites)
    if (tx.cells.length > 0) {
      const outRows =
        sourceRows === rows
          ? tx.nextRows
          : applyCellEditsToSourceRows(sourceRows, tx.cells, getSubRows)
      onRowsChange(outRows, { source: direction, cells: tx.cells })
    }
    setLiveStatus(
      skipped > 0 && tx.cells.length === 0
        ? text('statusDenied')
        : direction === 'undo'
          ? text('undo')
          : text('redo'),
    )
  }

  const clearSelection = () => {
    if (!rect || activeEdit) return
    const writes: Array<{ row: number; col: number; value: DataGridCellValue }> = []
    let rejectedReason: string | null = null
    for (let r = rect.rowStart; r <= rect.rowEnd; r += 1) {
      const row = rows[r]
      if (!row) continue
      for (let c = rect.colStart; c <= rect.colEnd; c += 1) {
        const col = columns[c]
        if (!col || col.editable !== true) continue
        const nextVal = col.defaultValue ?? ''
        const err = col.validate?.(nextVal, row)
        if (err && err.length > 0) {
          if (!rejectedReason) rejectedReason = err
          continue
        }
        writes.push({ row: r, col: c, value: nextVal })
      }
    }
    if (commitWrites(writes, 'clear')) {
      setLiveStatus(rejectedReason ?? text('dataGridClear'))
    } else if (rejectedReason) {
      setLiveStatus(rejectedReason)
    }
  }

  const buildSelectionTSV = (): string => {
    if (!rect) return ''
    const matrix: Array<Array<string | number | boolean | undefined>> = []
    for (let r = rect.rowStart; r <= rect.rowEnd; r += 1) {
      const row = rows[r]
      if (!row) continue
      const line: Array<string | number | boolean | undefined> = []
      for (let c = rect.colStart; c <= rect.colEnd; c += 1) {
        const col = columns[c]
        if (!col) continue
        line.push(row[col.id])
      }
      matrix.push(line)
    }
    return formatGridTSV(matrix)
  }

  const handleCopy = async () => {
    const tsv = buildSelectionTSV()
    try {
      await writeGridClipboard(tsv)
      setLiveStatus(text('copied'))
    } catch {
      setLiveStatus(text('dataGridCopyFailed'))
    }
  }

  /**
   * Parses one clipboard raw string into a typed cell value for paste.
   * Strict rules: number must be non-empty finite Number; boolean accepts only true/false/1/0 (case-insensitive).
   */
  const convertPasteRaw = (
    col: DataGridColumn,
    raw: string,
  ): { ok: true; value: DataGridCellValue } | { ok: false; message: string } => {
    if (col.type === 'number') {
      const trimmed = raw.trim()
      if (trimmed === '' || !Number.isFinite(Number(trimmed))) {
        return { ok: false, message: text('dataGridInvalidNumber') }
      }
      return { ok: true, value: Number(trimmed) }
    }
    if (col.type === 'boolean') {
      const normalized = raw.trim().toLowerCase()
      if (normalized === 'true' || normalized === '1') return { ok: true, value: true }
      if (normalized === 'false' || normalized === '0') return { ok: true, value: false }
      return { ok: false, message: text('invalidInput') }
    }
    return { ok: true, value: raw }
  }

  const handlePasteText = (plainText: string) => {
    const matrix = parseGridTSV(plainText)
    const start = rect ? { row: rect.rowStart, col: rect.colStart } : active
    const plan = buildGridPastePlan(
      matrix,
      start,
      rowCount,
      colCount,
      (_r, c) => columns[c]?.editable === true,
      (r, c, raw) => {
        const col = columns[c]
        const row = rows[r]
        if (!col || !row || col.editable !== true) return undefined
        const converted = convertPasteRaw(col, raw)
        if (!converted.ok) return converted.message
        const customError = col.validate?.(converted.value, row)
        return customError && customError.length > 0 ? customError : undefined
      },
    )

    if (!plan.ok) {
      const reason =
        plan.code === 'empty'
          ? text('empty')
          : plan.code === 'outside'
            ? text('rangeFallback')
            : plan.code === 'readonly'
              ? text('statusDenied')
              : plan.message && plan.message.length > 0
                ? plan.message
                : text('invalidInput')
      setLiveStatus(text('dataGridPasteRejected', reason))
      return
    }

    const writes: Array<{ row: number; col: number; value: DataGridCellValue }> = []
    for (const cell of plan.cells) {
      const col = columns[cell.col]
      if (!col) continue
      const converted = convertPasteRaw(col, cell.raw)
      if (!converted.ok) {
        // Already validated above; defensive skip only for unreachable type drift.
        setLiveStatus(text('dataGridPasteRejected', converted.message))
        return
      }
      writes.push({ row: cell.row, col: cell.col, value: converted.value })
    }

    commitWrites(writes, 'paste')
    setLiveStatus(text('dataGridPasted', plan.cells.length))
  }

  const parseEditorDraft = (
    col: DataGridColumn,
    row: DataGridRow,
    draft: string,
  ): { ok: true; value: DataGridCellValue } | { ok: false; error: string } => {
    let value: DataGridCellValue
    if (col.type === 'number') {
      // Empty string also fails here: jsdom number inputs sanitize non-numeric input (e.g. 'abc') to ''.
      const trimmed = draft.trim()
      if (trimmed === '' || !Number.isFinite(Number(trimmed))) {
        return { ok: false, error: text('dataGridInvalidNumber') }
      }
      value = Number(trimmed)
    } else if (col.type === 'boolean') {
      value = draft === 'true'
    } else {
      value = draft
    }
    const customError = col.validate?.(value, row)
    if (customError && customError.length > 0) {
      return { ok: false, error: customError }
    }
    return { ok: true, value }
  }

  const startEdit = (pos: GridPos, initialDraft: string, selectAll: boolean) => {
    const col = columns[pos.col]
    const row = rows[pos.row]
    if (!col || !row || col.editable !== true) return
    editSeqRef.current += 1
    selectAllOnFocusRef.current = selectAll
    settledSessionRef.current = null
    setEdit({
      sessionId: editSeqRef.current,
      rowId: row.id,
      columnId: col.id,
      originalValue: row[col.id] ?? '',
      draft: initialDraft,
      error: null,
    })
    setLiveStatus('')

    // Ensure the editing row belongs to the virtual slice without resetting selection.
    const container = scrollRef.current
    const currentTop = container ? container.scrollTop : scrollTop
    const viewportH = Math.max(safeRowH, (container && container.clientHeight > 0 ? container.clientHeight : safeHeight) - safeRowH)
    const rawTarget = scrollOffsetToIndex(pos.row, safeRowH, viewportH, currentTop, 'auto')
    const maxScroll = Math.max(0, rowCount * safeRowH + safeRowH - safeHeight)
    const targetTop = Math.min(maxScroll, Math.max(0, rawTarget))
    if (container) container.scrollTop = targetTop
    setScrollTop(targetTop)
  }

  const startEditAtActive = (draftOverride?: string, selectAll = true) => {
    const col = columns[active.col]
    const row = rows[active.row]
    if (!col || !row || col.editable !== true) return
    const current = row[col.id]
    const initialDraft =
      draftOverride !== undefined
        ? draftOverride
        : col.type === 'boolean'
          ? current === true
            ? 'true'
            : 'false'
          : current !== undefined
            ? String(current)
            : col.defaultValue !== undefined
              ? String(col.defaultValue)
              : ''
    startEdit(active, initialDraft, selectAll)
  }

  const finishEdit = (
    move: 'none' | 'down' | 'up' | 'left' | 'right',
    onInvalid: 'stay' | 'cancel',
  ): boolean => {
    if (!edit) return false
    if (settledSessionRef.current === edit.sessionId) return false
    const targetRowIndex = rows.findIndex(r => r.id === edit.rowId)
    const targetColIndex = columns.findIndex(c => c.id === edit.columnId)
    const col = targetColIndex >= 0 ? columns[targetColIndex] : undefined
    const row = targetRowIndex >= 0 ? rows[targetRowIndex] : undefined

    const commitSuccess = (value: DataGridCellValue) => {
      settledSessionRef.current = edit.sessionId
      setEdit(null)
      setLiveStatus('')
      commitWrites([{ row: targetRowIndex, col: targetColIndex, value }], 'edit')
      focusGrid()
      if (move !== 'none') {
        const key =
          move === 'down' ? 'ArrowDown' : move === 'up' ? 'ArrowUp' : move === 'left' ? 'ArrowLeft' : 'ArrowRight'
        const next = nextGridPos({ row: targetRowIndex, col: targetColIndex }, key, rowCount, colCount)
        if (rowCount > 0 && colCount > 0) {
          moveSelection({ active: next, anchor: next, focus: next }, true)
        }
      }
    }

    if (!col || !row || col.editable !== true) {
      settledSessionRef.current = edit.sessionId
      setEdit(null)
      focusGrid()
      return false
    }

    const parsed = parseEditorDraft(col, row, edit.draft)
    if (!parsed.ok) {
      if (onInvalid === 'cancel') {
        settledSessionRef.current = edit.sessionId
        setEdit(null)
        setLiveStatus(parsed.error)
        focusGrid()
        return false
      }
      setEdit({ ...edit, error: parsed.error })
      setLiveStatus('')
      return false
    }

    const currentValue = row[col.id] ?? ''
    if (currentValue !== edit.originalValue && onEditConflict) {
      const resolution = onEditConflict({
        rowId: row.id,
        columnId: col.id,
        originalValue: edit.originalValue,
        currentValue,
        draftValue: parsed.value,
      })
      if (resolution === 'cancel') {
        settledSessionRef.current = edit.sessionId
        setEdit(null)
        focusGrid()
        return false
      }
    }

    commitSuccess(parsed.value)
    return true
  }

  const handleEditorKeyDown = (event: ReactKeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    event.stopPropagation()
    if (isImeComposing(event)) return
    if (!edit) return

    if (event.key === 'Enter') {
      event.preventDefault()
      finishEdit(event.shiftKey ? 'up' : 'down', 'stay')
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      finishEdit(event.shiftKey ? 'left' : 'right', 'stay')
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      settledSessionRef.current = edit.sessionId
      setEdit(null)
      setLiveStatus('')
      focusGrid()
    }
  }

  const handleEditorBlur = () => {
    finishEdit('none', 'cancel')
  }

  const handleGridKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (activeEdit || isImeComposing(event)) return
    const mod = event.ctrlKey || event.metaKey
    const lowerKey = event.key.length === 1 ? event.key.toLowerCase() : event.key

    if (mod && lowerKey === 'a') {
      event.preventDefault()
      if (rowCount === 0 || colCount === 0) return
      moveSelection(
        { active, anchor: { row: 0, col: 0 }, focus: { row: maxRow, col: maxCol } },
        false,
      )
      return
    }

    if (mod && lowerKey === 'z') {
      event.preventDefault()
      if (event.shiftKey) applyHistoryStep('redo')
      else applyHistoryStep('undo')
      return
    }

    if (event.ctrlKey && !event.metaKey && lowerKey === 'y') {
      event.preventDefault()
      applyHistoryStep('redo')
      return
    }

    if (mod && lowerKey === 'c') {
      event.preventDefault()
      void handleCopy()
      return
    }

    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'Home' ||
      event.key === 'End' ||
      event.key === 'PageUp' ||
      event.key === 'PageDown'
    ) {
      event.preventDefault()
      if (rowCount === 0 || colCount === 0) return
      const next = nextGridPos(active, event.key, rowCount, colCount, { ctrlKey: mod })
      const nextAnchor = event.shiftKey ? anchor : next
      focusGrid()
      moveSelection({ active: next, anchor: nextAnchor, focus: next }, true)
      return
    }

    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      clearSelection()
      return
    }

    if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault()
      if (rowCount === 0 || colCount === 0) return
      const col = columns[active.col]
      if (col?.editable === true) {
        startEditAtActive(undefined, true)
      } else if (event.key === 'Enter') {
        const next = nextGridPos(active, 'ArrowDown', rowCount, colCount)
        focusGrid()
        moveSelection({ active: next, anchor: next, focus: next }, true)
      }
      return
    }

    if (event.key === ' ' && !mod && !event.altKey) {
      const col = columns[active.col]
      const row = rows[active.row]
      if (col?.editable === true && col.type === 'boolean' && row && rowCount > 0 && colCount > 0) {
        event.preventDefault()
        const nextVal = !(row[col.id] === true)
        const err = col.validate?.(nextVal, row)
        if (err && err.length > 0) {
          setLiveStatus(err)
          return
        }
        commitWrites([{ row: active.row, col: active.col, value: nextVal }], 'edit')
        return
      }
    }

    if (!mod && !event.altKey && event.key.length === 1) {
      const col = columns[active.col]
      if (col?.editable === true && rowCount > 0 && colCount > 0) {
        event.preventDefault()
        startEditAtActive(event.key, false)
      }
    }
  }

  const handlePasteEvent = (event: ReactClipboardEvent<HTMLDivElement>) => {
    if (activeEdit) return
    const plain = event.clipboardData?.getData('text/plain')
    if (plain !== undefined) {
      event.preventDefault()
      handlePasteText(plain)
    }
  }

  const handleCellPointerDown = (r: number, c: number, event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isPrimaryPointerDown(event)) return
    if (activeEdit && editRowIndex === r && editColIndex === c) return
    draggingRef.current = true
    const pos = { row: r, col: c }
    focusGrid()
    moveSelection({ active: pos, anchor: pos, focus: pos }, false)
  }

  const handleCellPointerEnter = (r: number, c: number) => {
    if (!draggingRef.current || activeEdit) return
    if (rowCount === 0 || colCount === 0) return
    const nextFocus = clampPos({ row: r, col: c })
    moveSelection({ active: nextFocus, anchor, focus: nextFocus }, false)
  }

  const renderEditor = (col: DataGridColumn, r: number) => {
    if (!edit) return null
    const editorLabel = text('dataGridEditNamed', r + 1, col.header)
    const ariaInvalid = edit.error ? true : undefined

    if (col.type === 'select') {
      const options = col.options ?? []
      const hasDraftOption = options.some(opt => opt.value === edit.draft)
      return (
        <NativeSelect
          size="sm"
          ref={node => {
            editorRef.current = node
          }}
          className="wii-data-grid-editor"
          value={edit.draft}
          aria-label={editorLabel}
          invalid={ariaInvalid}
          onChange={event => {
            const nextDraft = event.currentTarget.value
            setEdit(prev => (prev ? { ...prev, draft: nextDraft, error: null } : prev))
          }}
          onKeyDown={handleEditorKeyDown}
          onBlur={handleEditorBlur}
        >
          {!hasDraftOption && <option value={edit.draft}>{edit.draft}</option>}
          {options.map(opt => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </NativeSelect>
      )
    }

    if (col.type === 'boolean') {
      return (
        <Checkbox
          size="sm"
          ref={node => {
            editorRef.current = node
          }}
          className="wii-data-grid-editor"
          checked={edit.draft === 'true'}
          aria-label={editorLabel}
          invalid={ariaInvalid}
          onChange={event => {
            const nextDraft = event.currentTarget.checked ? 'true' : 'false'
            setEdit(prev => (prev ? { ...prev, draft: nextDraft, error: null } : prev))
          }}
          onKeyDown={handleEditorKeyDown}
          onBlur={handleEditorBlur}
        />
      )
    }

    return (
      <Input
        size="sm"
        ref={node => {
          editorRef.current = node
        }}
        type={col.type === 'number' ? 'number' : 'text'}
        className="wii-data-grid-editor"
        value={edit.draft}
        aria-label={editorLabel}
        invalid={ariaInvalid}
        onChange={event => {
          const nextDraft = event.currentTarget.value
          setEdit(prev => (prev ? { ...prev, draft: nextDraft, error: null } : prev))
        }}
        onKeyDown={handleEditorKeyDown}
        onBlur={handleEditorBlur}
      />
    )
  }

  return (
    <div className={cn('wii-data-grid', className)}>
      <div className="wii-data-grid-toolbar">
        <Button type="button" variant="ghost" size="xs" data-grid-undo="" disabled={!canUndo} onClick={() => applyHistoryStep('undo')}>
          {text('undo')}
        </Button>
        <Button type="button" variant="ghost" size="xs" data-grid-redo="" disabled={!canRedo} onClick={() => applyHistoryStep('redo')}>
          {text('redo')}
        </Button>
        <Button type="button" variant="ghost" size="xs" data-grid-clear="" onClick={clearSelection}>
          {text('dataGridClear')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          data-grid-copy=""
          aria-label={text('copy')}
          title={text('copy')}
          onClick={() => {
            void handleCopy()
          }}
        >
          {text('copy')}
        </Button>
        <span className="wii-data-grid-selected-count">{text('dataGridSelected', selectedCount)}</span>
      </div>

      <div
        ref={scrollRef}
        role="grid"
        data-wii-data-grid=""
        aria-label={ariaLabel ?? text('dataGridLabel')}
        aria-rowcount={rowCount}
        aria-colcount={colCount}
        aria-multiselectable="true"
        aria-activedescendant={activeDescendantId}
        tabIndex={0}
        className="wii-data-grid-scroll"
        style={{ maxHeight: `${safeHeight}px`, overflow: 'auto', position: 'relative' }}
        onScroll={event => {
          setScrollTop(event.currentTarget.scrollTop)
          if (virtualizeCols) setScrollLeft(Math.abs(event.currentTarget.scrollLeft))
        }}
        onKeyDown={handleGridKeyDown}
        onPaste={handlePasteEvent}
      >
        <div
          role="row"
          className="wii-data-grid-header"
          style={
            virtualizeCols
              ? {
                  position: 'sticky',
                  top: 0,
                  width: totalColWidth,
                  minWidth: totalColWidth,
                  height: safeRowH,
                }
              : {
                  position: 'sticky',
                  top: 0,
                  display: 'grid',
                  gridTemplateColumns,
                  minWidth: totalColWidth,
                  height: safeRowH,
                }
          }
        >
          {virtualizeCols && visibleColIndices
            ? visibleColIndices.map(index => {
                const col = columns[index]
                if (!col) return null
                const pinLeft = col.pinned === 'left' ? pinnedLeftOffsets.get(index) : undefined
                const pinRight = col.pinned === 'right' ? pinnedRightOffsets.get(index) : undefined
                const colW = colWidths[index] ?? DEFAULT_COL_WIDTH
                const hdrStyle =
                  col.pinned === 'left' && pinLeft !== undefined
                    ? {
                        position: 'absolute' as const,
                        top: 0,
                        bottom: 0,
                        insetInlineStart: scrollLeft + pinLeft,
                        width: colW,
                        zIndex: 4,
                      }
                    : col.pinned === 'right' && pinRight !== undefined
                      ? {
                          position: 'absolute' as const,
                          top: 0,
                          bottom: 0,
                          insetInlineStart: scrollLeft + Math.max(0, viewportWidth - pinRight - colW),
                          width: colW,
                          zIndex: 4,
                        }
                      : {
                          position: 'absolute' as const,
                          top: 0,
                          bottom: 0,
                          insetInlineStart: colOffsets[index] ?? 0,
                          width: colW,
                          zIndex: 1,
                        }
                const sortIdx = col.sortable
                  ? activeSortSpecs.findIndex(s => s.columnId === col.id)
                  : -1
                const sortSpec = sortIdx >= 0 ? activeSortSpecs[sortIdx] : undefined
                return (
                  <div
                    key={col.id}
                    role="columnheader"
                    aria-colindex={index + 1}
                    aria-sort={
                      col.sortable
                        ? sortSpec
                          ? sortSpec.direction === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                        : undefined
                    }
                    data-pinned={col.pinned}
                    data-pinned-zone={col.pinned ?? 'center'}
                    data-sortable={col.sortable ? '' : undefined}
                    data-sort-dir={sortSpec?.direction}
                    className="wii-data-grid-header-cell"
                    style={col.sortable ? { ...hdrStyle, cursor: 'pointer' } : hdrStyle}
                    onClick={col.sortable ? e => handleToggleSort(col.id, e.shiftKey) : undefined}
                  >
                    <span>{col.header}</span>
                    {sortSpec ? (
                      <span data-sort-indicator="" style={{ marginInlineStart: 4, fontSize: 11 }}>
                        {sortSpec.direction === 'asc' ? '↑' : '↓'}
                        {activeSortSpecs.length > 1 ? sortIdx + 1 : ''}
                      </span>
                    ) : null}
                  </div>
                )
              })
            : columns.map((col, index) => {
                const pinLeft = col.pinned === 'left' ? pinnedLeftOffsets.get(index) : undefined
                const pinRight = col.pinned === 'right' ? pinnedRightOffsets.get(index) : undefined
                const hdrStyle =
                  col.pinned === 'left' && pinLeft !== undefined
                    ? { position: 'sticky' as const, insetInlineStart: pinLeft, zIndex: 3 }
                    : col.pinned === 'right' && pinRight !== undefined
                      ? { position: 'sticky' as const, insetInlineEnd: pinRight, zIndex: 3 }
                      : undefined
                const sortIdx = col.sortable
                  ? activeSortSpecs.findIndex(s => s.columnId === col.id)
                  : -1
                const sortSpec = sortIdx >= 0 ? activeSortSpecs[sortIdx] : undefined
                return (
                  <div
                    key={col.id}
                    role="columnheader"
                    aria-colindex={index + 1}
                    aria-sort={
                      col.sortable
                        ? sortSpec
                          ? sortSpec.direction === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                        : undefined
                    }
                    data-pinned={col.pinned}
                    data-pinned-zone={col.pinned ?? 'center'}
                    data-sortable={col.sortable ? '' : undefined}
                    data-sort-dir={sortSpec?.direction}
                    className="wii-data-grid-header-cell"
                    style={col.sortable ? { ...hdrStyle, cursor: 'pointer' } : hdrStyle}
                    onClick={col.sortable ? e => handleToggleSort(col.id, e.shiftKey) : undefined}
                  >
                    <span>{col.header}</span>
                    {sortSpec ? (
                      <span data-sort-indicator="" style={{ marginInlineStart: 4, fontSize: 11 }}>
                        {sortSpec.direction === 'asc' ? '↑' : '↓'}
                        {activeSortSpecs.length > 1 ? sortIdx + 1 : ''}
                      </span>
                    ) : null}
                  </div>
                )
              })}
        </div>

        <div
          className="wii-data-grid-body"
          style={{ position: 'relative', height: `${totalBodyHeight}px`, minWidth: totalColWidth }}
        >
          {Array.from(
            { length: Math.max(0, range.endIndex - range.startIndex) },
            (_, offset) => range.startIndex + offset,
          ).map(r => {
            const row = rows[r]
            if (!row) return null
            return (
              <DataGridRowView
                key={row.id}
                row={row}
                rowIndex={r}
                columns={columns}
                visibleColIndices={visibleColIndices}
                colOffsets={colOffsets}
                colWidths={colWidths}
                pinnedLeftOffsets={pinnedLeftOffsets}
                pinnedRightOffsets={pinnedRightOffsets}
                scrollLeft={scrollLeft}
                viewportWidth={viewportWidth}
                rowTop={getRowTopAt(r)}
                rowHeight={getRowHeightAt(r)}
                gridTemplateColumns={gridTemplateColumns}
                totalColWidth={totalColWidth}
                baseId={baseId}
                active={active}
                rect={rect}
                editRow={isEditTargetValid ? editRowIndex : -1}
                editCol={isEditTargetValid ? editColIndex : -1}
                editHasError={Boolean(edit?.error)}
                treeMeta={treeMetaById?.get(row.id)}
                onToggleExpand={treeMetaById ? handleToggleExpand : undefined}
                renderEditor={renderEditor}
                onCellPointerDown={handleCellPointerDown}
                onCellPointerEnter={handleCellPointerEnter}
              />
            )
          })}
        </div>
      </div>

      {rowCount === 0 && <div className="wii-data-grid-empty">{text('empty')}</div>}

      {activeEdit?.error ? (
        <div className="wii-data-grid-error" role="alert">
          {activeEdit.error}
        </div>
      ) : null}
      <div className="wii-data-grid-status" role="status" aria-live="polite">
        {liveStatus}
      </div>
    </div>
  )
}
