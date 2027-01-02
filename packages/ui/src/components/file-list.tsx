import { cloneElement, useEffect, useId, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type ReactElement, type ReactNode } from 'react'
import { Button } from './button.js'
import { Checkbox } from './checkbox.js'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { Tooltip } from './tooltip.js'

export type FileListRow = {
  /** 由宿主提供跨页面稳定且唯一的键。 */
  key: string
  name: string
  kind: 'file' | 'folder'
  /** 可选的装饰性文件格式图标，默认只区分文件与文件夹。 */
  icon?: ReactNode
  /** 宿主已格式化的大小。 */
  size?: string
  /** 宿主已格式化的修改时间。 */
  modified?: string
  /** 同时禁用选择与打开。 */
  disabled?: boolean
  disabledReason?: string
  /** 只禁止勾选，不禁止进入目录。 */
  selectionDisabled?: boolean
  selectionDisabledReason?: string
  /** 只禁止打开，不禁止勾选。 */
  openDisabled?: boolean
  openDisabledReason?: string
  /** 默认仅文件夹能打开；显式启用可打开文件。 */
  openable?: boolean
}

export type FileListColumn<T extends FileListRow = FileListRow> = {
  key: string
  label: string
  /** CSS 列宽，如百分比或长度；宽度不足时保持横向滚动。 */
  width?: CSSProperties['width']
  align?: 'start' | 'center' | 'end'
  /** 渲染宿主元信息，不触发打开或选择。 */
  render: (row: T) => ReactNode
}

export type FileListProps<T extends FileListRow = FileListRow> = Omit<ComponentPropsWithRef<'div'>, 'children' | 'onSelect'> & {
  /** 当前页数据；不排序、递归、访问文件系统或内部分页。 */
  rows: readonly T[]
  selectedKeys?: readonly string[]
  /** 受控选择；仅变更当前操作的键，保留其他页面的选择。 */
  onSelectionChange?: (keys: string[]) => void
  /** 独立打开文件夹或显式 openable 的文件。 */
  onOpen?: (row: T) => void
  density?: 'default' | 'compact'
  /** 自定义元信息列，替换默认大小、修改时间列。 */
  columns?: readonly FileListColumn<T>[]
  showSize?: boolean
  showModified?: boolean
  showHeader?: boolean
  nameColumnLabel?: string
  /** 可覆盖本地化复选框名称。 */
  getSelectionLabel?: (row: T) => string
  empty?: ReactNode
}

function DefaultFileIcon({ folder }: { folder: boolean }) {
  return <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none">
    {folder ? <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
      : <><path d="M6 3h8l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M14 3v5h4" /></>}
  </svg>
}

// Closed reasons stay available to AT; opening the tooltip changes its
// description target instead of appending the same words a second time.
function ReasonTarget({ child, reasonId, ...triggerProps }: {
  child: ReactElement<Record<string, unknown>>
  reasonId?: string
} & Record<string, unknown>) {
  return cloneElement(child, { ...triggerProps, 'aria-describedby': triggerProps['aria-describedby'] ?? reasonId })
}

/** Only show the full name when the actual text overflows. The tooltip is
 * anchored to the name's native action, not a second nested focus target. */
function FileName({ row, selectable, checkboxId, open, selectionDisabled, openBlocked, reason }: {
  row: FileListRow
  selectable: boolean
  checkboxId: string
  open?: () => void
  selectionDisabled: boolean
  openBlocked: boolean
  reason?: string
}) {
  const nameRef = useRef<HTMLElement>(null)
  const reasonId = useId()
  const [truncated, setTruncated] = useState(false)
  useEffect(() => {
    const el = nameRef.current
    if (!el) return
    const update = () => setTruncated(el.scrollWidth > el.clientWidth + 1)
    update()
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update)
    observer?.observe(el)
    let active = true
    void el.ownerDocument.fonts?.ready.then(() => { if (active) update() })
    return () => { active = false; observer?.disconnect() }
  }, [row.name])

  const content = <>
    <span className="wii-file-list-icon" aria-hidden="true" data-kind={row.kind}>{row.icon ?? <DefaultFileIcon folder={row.kind === 'folder'} />}</span>
    <bdi ref={nameRef} className="wii-file-list-name-text">{row.name}</bdi>
  </>
  const action = open
    ? <Button variant="ghost" size="xs" align="start" fullWidth className="wii-file-list-name" onClick={open}
        disabled={openBlocked && !reason && !truncated} softDisabled={openBlocked && (!!reason || truncated)} aria-describedby={reason ? reasonId : undefined}
        aria-label={row.name}>{content}</Button>
    : <label htmlFor={selectable && !selectionDisabled ? checkboxId : undefined} className="wii-file-list-name"
        tabIndex={truncated || reason ? 0 : undefined} aria-describedby={reason ? reasonId : undefined}>{content}</label>
  return <Tooltip.Root disabled={!truncated && !reason}>
    <Tooltip.Trigger><ReasonTarget child={action} reasonId={reason ? reasonId : undefined} /></Tooltip.Trigger>
    <Tooltip.Content>{reason ? <>{truncated && <><span aria-hidden="true">{row.name}</span><br /></>}{reason}</> : row.name}</Tooltip.Content>
    {reason && <span hidden id={reasonId}>{reason}</span>}
  </Tooltip.Root>
}

function FileRow<T extends FileListRow>({ row, columns, checked, selectable, onCheck, onOpen, selectionLabel }: {
  row: T
  columns: readonly FileListColumn<T>[]
  checked: boolean
  selectable: boolean
  onCheck: (checked: boolean) => void
  onOpen?: (row: T) => void
  selectionLabel: string
}) {
  const checkboxId = useId()
  const reasonId = useId()
  const canOpen = !!onOpen && (row.openable ?? row.kind === 'folder')
  const selectionDisabled = !!(row.disabled || row.selectionDisabled)
  const openBlocked = !!(row.disabled || row.openDisabled)
  const selectionReason = selectionDisabled ? row.disabledReason ?? row.selectionDisabledReason : undefined
  const openReason = openBlocked ? row.disabledReason ?? row.openDisabledReason : undefined
  const checkbox = <Checkbox id={checkboxId} size="sm" checked={checked} aria-label={selectionLabel}
    disabled={selectionDisabled} aria-describedby={selectionReason ? reasonId : undefined} onCheckedChange={onCheck} />
  return <tr data-wii-file-list-row="" data-kind={row.kind} data-selected={checked ? '' : undefined}>
    {selectable && <td className="wii-file-list-selection">
      {selectionReason ? <Tooltip.Root>
        <Tooltip.Trigger><ReasonTarget child={<span className="wii-file-list-selection-reason" role="group" aria-label={selectionLabel} tabIndex={0}>{checkbox}</span>} reasonId={reasonId} /></Tooltip.Trigger>
        <Tooltip.Content>{selectionReason}</Tooltip.Content>
        <span hidden id={reasonId}>{selectionReason}</span>
      </Tooltip.Root> : checkbox}
    </td>}
    <td className="wii-file-list-name-cell">
      <FileName row={row} selectable={selectable} checkboxId={checkboxId} selectionDisabled={selectionDisabled}
        open={canOpen ? () => { if (!openBlocked) onOpen?.(row) } : undefined} openBlocked={openBlocked}
        reason={canOpen ? openReason : row.disabled ? row.disabledReason : undefined} />
    </td>
    {columns.map(column => <td key={column.key} className="wii-file-list-meta" data-align={column.align ?? 'start'}>{column.render(row)}</td>)}
  </tr>
}

export function FileList<T extends FileListRow>({
  rows, selectedKeys = [], onSelectionChange, onOpen, density = 'default', columns, showSize = true, showModified = true,
  showHeader = false, nameColumnLabel, getSelectionLabel, empty, className, 'aria-label': ariaLabel,
  'aria-labelledby': labelledBy, ...props
}: FileListProps<T>) {
  const text = useText()
  const selectable = onSelectionChange !== undefined
  const selected = new Set(selectedKeys)
  const visibleColumns: readonly FileListColumn<T>[] = columns ?? [
    ...(showSize ? [{ key: 'size', label: text('fileListSize'), width: '22%', align: 'end' as const, render: (row: T) => row.size ?? '—' }] : []),
    ...(showModified ? [{ key: 'modified', label: text('fileListModified'), width: '25%', render: (row: T) => row.modified ?? '—' }] : []),
  ]
  const change = (row: T, checked: boolean) => {
    if (row.disabled || row.selectionDisabled) return
    const next = new Set(selected)
    if (checked) next.add(row.key)
    else next.delete(row.key)
    onSelectionChange?.([...next])
  }
  return <div {...props} className={cn('wii-file-list', className)} data-wii-file-list="" data-density={density}>
    <table className="wii-file-list-table" aria-label={ariaLabel ?? (labelledBy ? undefined : text('fileListLabel'))} aria-labelledby={labelledBy}>
      <colgroup>
        {selectable && <col className="wii-file-list-selection-column" />}
        <col />
        {visibleColumns.map(column => <col key={column.key} style={{ width: column.width ?? '20%' }} />)}
      </colgroup>
      <thead data-visually-hidden={showHeader ? undefined : ''}>
        <tr>
          {selectable && <th scope="col"><span className="wii-sr-only">{text('fileListSelection')}</span></th>}
          <th scope="col"><span>{nameColumnLabel ?? text('fileListName')}</span></th>
          {visibleColumns.map(column => <th scope="col" key={column.key} data-align={column.align ?? 'start'}><span>{column.label}</span></th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(row => <FileRow key={row.key} row={row} columns={visibleColumns} selectable={selectable}
          checked={selected.has(row.key)} onCheck={checked => change(row, checked)} onOpen={onOpen}
          selectionLabel={getSelectionLabel?.(row) ?? text('fileListSelectNamed', row.name)} />)}
        {!rows.length && <tr><td colSpan={1 + visibleColumns.length + Number(selectable)} className="wii-file-list-empty">{empty ?? text('empty')}</td></tr>}
      </tbody>
    </table>
  </div>
}
