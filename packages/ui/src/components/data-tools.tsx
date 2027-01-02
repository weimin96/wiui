import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react'
import { Button } from './button.js'
import { Checkbox } from './checkbox.js'
import { assignRef, cn } from './cn.js'
import { Badge } from './display.js'
import { Empty } from './feedback.js'
import { useText } from './locale.js'
import { SearchInput } from './search-input.js'
import { useVirtualWindow } from './use-virtual-window.js'

/* ---------- Table (lightweight semantic table) ---------- */
export type TableProps = ComponentPropsWithRef<'table'> & {
  /** Mirror the horizontal scrollbar above the table when content overflows. */
  topScrollbar?: boolean
}

function TableRoot({ className, topScrollbar = true, ref, children, ...props }: TableProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const topRef = useRef<HTMLDivElement | null>(null)
  const [overflow, setOverflow] = useState(false)
  const [contentWidth, setContentWidth] = useState(0)

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap || !topScrollbar) return
    let alive = true
    const measure = () => {
      if (!alive) return
      const nextOverflow = wrap.scrollWidth > wrap.clientWidth + 1
      setOverflow(prev => (prev === nextOverflow ? prev : nextOverflow))
      setContentWidth(prev => (prev === wrap.scrollWidth ? prev : wrap.scrollWidth))
    }
    const raf = requestAnimationFrame(measure)
    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(wrap)
      const table = wrap.firstElementChild
      if (table) observer.observe(table)
    }
    window.addEventListener('resize', measure)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [topScrollbar])

  useEffect(() => {
    if (!overflow) return
    const top = topRef.current
    const wrap = wrapRef.current
    if (top && wrap) top.scrollLeft = wrap.scrollLeft
  }, [overflow])

  const syncTopFromWrap = () => {
    const top = topRef.current
    const wrap = wrapRef.current
    if (top && wrap && Math.abs(top.scrollLeft - wrap.scrollLeft) > 0.5) {
      top.scrollLeft = wrap.scrollLeft
    }
  }

  const syncWrapFromTop = () => {
    const top = topRef.current
    const wrap = wrapRef.current
    if (top && wrap && Math.abs(wrap.scrollLeft - top.scrollLeft) > 0.5) {
      wrap.scrollLeft = top.scrollLeft
    }
  }

  return (
    <div className="wii-table-shell" data-wii-table-shell="">
      {topScrollbar && overflow && (
        <div
          ref={topRef}
          className="wii-table-top-scroll"
          data-wii-table-top-scroll=""
          aria-hidden="true"
          onScroll={syncWrapFromTop}
        >
          <div className="wii-table-top-scroll-inner" style={{ width: `${contentWidth}px` }} />
        </div>
      )}
      <div
        ref={wrapRef}
        className="wii-table-wrap"
        data-wii-table=""
        onScroll={syncTopFromWrap}
      >
        <table {...props} ref={node => assignRef(ref, node)} className={cn('wii-simple-table', className)}>
          {children}
        </table>
      </div>
    </div>
  )
}

function TableHeader(props: ComponentPropsWithRef<'thead'>) {
  return <thead {...props} />
}

function TableBody(props: ComponentPropsWithRef<'tbody'>) {
  return <tbody {...props} />
}

function TableRow(props: ComponentPropsWithRef<'tr'>) {
  return <tr {...props} />
}

function TableHead(props: ComponentPropsWithRef<'th'>) {
  return <th {...props} />
}

function TableCell(props: ComponentPropsWithRef<'td'>) {
  return <td {...props} />
}

export const Table = {
  Root: TableRoot,
  Header: TableHeader,
  Body: TableBody,
  Row: TableRow,
  Head: TableHead,
  Cell: TableCell,
}

/* ---------- Timeline ---------- */
export type TimelineItem = {
  id: string
  title: ReactNode
  time?: ReactNode
  description?: ReactNode
  tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger'
}

export type TimelineProps = ComponentPropsWithRef<'ol'> & {
  items: TimelineItem[]
}

export function Timeline({ items, className, ...props }: TimelineProps) {
  return (
    <ol {...props} data-wii-timeline="" className={cn('wii-timeline', className)}>
      {items.map(item => (
        <li key={item.id} className="wii-timeline-item" data-tone={item.tone ?? 'neutral'}>
          <span className="wii-timeline-dot" aria-hidden="true" />
          <div className="wii-timeline-content">
            <div className="wii-timeline-head">
              <strong>{item.title}</strong>
              {item.time && <span className="wii-timeline-time">{item.time}</span>}
            </div>
            {item.description && <p className="wii-timeline-desc">{item.description}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

/* ---------- LogViewer ---------- */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export type LogEntry = {
  id: string
  timestamp: string
  level: LogLevel
  message: string
  source?: string
}

export type LogViewerProps = {
  entries: LogEntry[]
  height?: number
  className?: string
  /** 虚拟滚动模式：默认 'auto' 在筛选后日志条数超过 80 时自动启用，true 强制启用，false 强制关闭。 */
  virtualized?: boolean | 'auto'
  /** 未测量日志行的估算高度（像素），默认 24；换行后的实际行高由 ResizeObserver 测量后更新。 */
  itemHeight?: number
  /** 日志滚动区的无障碍名称；未传时使用当前语言的默认日志列表名称（中文为“日志列表”）。 */
  'aria-label'?: string
}

export function LogViewer({
  entries,
  height = 240,
  className,
  virtualized = 'auto',
  itemHeight = 24,
  'aria-label': ariaLabel,
}: LogViewerProps) {
  const text = useText()
  const [levelFilter, setLevelFilter] = useState<'all' | LogLevel>('all')
  const [query, setQuery] = useState('')
  const [atBottom, setAtBottom] = useState(true)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter(e => {
      if (levelFilter !== 'all' && e.level !== levelFilter) return false
      if (!q) return true
      return `${e.timestamp} ${e.source ?? ''} ${e.message}`.toLowerCase().includes(q)
    })
  }, [entries, levelFilter, query])

  const virtualEnabled = virtualized === true || (virtualized === 'auto' && visible.length > 80)
  const logKeys = useMemo(() => visible.map(entry => entry.id), [visible])
  const win = useVirtualWindow({
    enabled: virtualEnabled,
    keys: logKeys,
    itemHeight,
    viewportHeight: height,
    gap: 4,
    dynamicHeight: true,
  })
  const { containerRef, totalHeight, startIndex, endIndex, offsets, handleScroll, scrollToOffset } = win

  useLayoutEffect(() => {
    if (!virtualEnabled || !atBottom) return
    const el = containerRef.current
    if (!el) return
    el.scrollTop = Math.max(0, el.scrollHeight - el.clientHeight)
    handleScroll()
  }, [virtualEnabled, atBottom, totalHeight, visible.length, containerRef, handleScroll])

  const resetFilterPosition = () => {
    scrollToOffset(0)
    setAtBottom(false)
  }

  const renderLine = (entry: LogEntry, index?: number) => (
    <div
      key={entry.id}
      ref={index !== undefined ? node => win.registerItem(entry.id, node) : undefined}
      className="wii-log-line"
      data-level={entry.level}
      data-index={index}
      data-log-id={index !== undefined ? entry.id : undefined}
      style={
        index !== undefined
          ? { position: 'absolute', left: 0, right: 0, top: `${offsets[index] ?? 0}px` }
          : undefined
      }
    >
      <span className="wii-log-ts">{entry.timestamp}</span>
      <Badge
        size="sm"
        tone={entry.level === 'error' ? 'danger' : entry.level === 'warn' ? 'warning' : 'neutral'}
        className="wii-log-badge"
      >
        {entry.level.toUpperCase()}
      </Badge>
      {entry.source && <span className="wii-log-source">[{entry.source}]</span>}
      <span className="wii-log-msg">{entry.message}</span>
    </div>
  )

  return (
    <div data-wii-log-viewer="" className={cn('wii-log-viewer', className)}>
      <div className="wii-log-toolbar">
        <div className="wii-log-levels" role="group" aria-label={text('logLevelFilter')}>
          {(['all', 'info', 'warn', 'error'] as const).map(lvl => (
            <Button
              key={lvl}
              size="xs"
              variant={levelFilter === lvl ? 'primary' : 'outline'}
              onClick={() => {
                setLevelFilter(lvl)
                resetFilterPosition()
              }}
            >
              {lvl.toUpperCase()}
            </Button>
          ))}
        </div>
        <SearchInput
          size="sm"
          aria-label={text('searchLogs')}
          placeholder={text('filterLogsPlaceholder')}
          value={query}
          onValueChange={next => {
            setQuery(next)
            resetFilterPosition()
          }}
        />
      </div>
      <div
        ref={containerRef}
        role="log"
        aria-live={virtualEnabled && !atBottom ? 'off' : 'polite'}
        aria-label={ariaLabel ?? text('logList')}
        className="wii-log-list"
        data-virtualized={virtualEnabled ? '' : undefined}
        tabIndex={virtualEnabled ? 0 : undefined}
        style={virtualEnabled ? { maxHeight: `${height}px`, display: 'block' } : { maxHeight: `${height}px` }}
        onScroll={
          virtualEnabled
            ? () => {
                const el = containerRef.current
                if (el) {
                  const nextAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 24
                  setAtBottom(prev => (prev === nextAtBottom ? prev : nextAtBottom))
                }
                handleScroll()
              }
            : undefined
        }
      >
        {virtualEnabled ? (
          <div data-virtual-window-body="" style={{ position: 'relative', height: `${totalHeight}px` }}>
            {visible.slice(startIndex, endIndex).map((entry, offset) => renderLine(entry, startIndex + offset))}
          </div>
        ) : (
          visible.map(entry => renderLine(entry))
        )}
        {visible.length === 0 && (
          <Empty title={text('noMatchingLogs')} variant="filtered" className="wii-log-empty" />
        )}
      </div>
    </div>
  )
}

/* ---------- FilePicker ---------- */
export type FilePickerProps = {
  accept?: string
  multiple?: boolean
  label?: string
  onFilesSelected: (files: File[]) => void
  disabled?: boolean
  className?: string
}

export function FilePicker({
  accept,
  multiple = false,
  label,
  onFilesSelected,
  disabled = false,
  className,
}: FilePickerProps) {
  const text = useText()
  const resolvedLabel = label ?? text('chooseFile')
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [selectedNames, setSelectedNames] = useState<string[]>([])

  return (
    <div data-wii-file-picker="" className={cn('wii-file-picker', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        aria-label={resolvedLabel}
        className="wii-sr-only"
        onChange={e => {
          const files = Array.from(e.target.files ?? [])
          setSelectedNames(files.map(f => f.name))
          if (files.length > 0) onFilesSelected(files)
        }}
      />
      <Button
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        {resolvedLabel}
      </Button>
      {selectedNames.length > 0 && (
        <span className="wii-file-picker-summary">{selectedNames.join(', ')}</span>
      )}
    </div>
  )
}

/* ---------- FilePreview ---------- */
export type FilePreviewProps = {
  name: string
  mimeType?: string
  sizeBytes?: number
  previewText?: string
  imageUrl?: string
  actions?: ReactNode
  className?: string
}

function formatBytes(bytes?: number): string {
  if (bytes === undefined) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function FilePreview({
  name,
  mimeType,
  sizeBytes,
  previewText,
  imageUrl,
  actions,
  className,
}: FilePreviewProps) {
  const text = useText()
  return (
    <section aria-label={text('filePreview', name)} data-wii-file-preview="" className={cn('wii-file-preview', className)}>
      <div className="wii-file-preview-head">
        <div>
          <strong>{name}</strong>
          <div className="wii-file-preview-meta">
            {[mimeType, formatBytes(sizeBytes)].filter(Boolean).join(' · ')}
          </div>
        </div>
        {actions && <div className="wii-file-preview-actions">{actions}</div>}
      </div>
      {imageUrl && <img src={imageUrl} alt={name} className="wii-file-preview-img" />}
      {previewText !== undefined && <pre className="wii-file-preview-code">{previewText}</pre>}
    </section>
  )
}

/* ---------- TransferList ---------- */
export type TransferItem = {
  id: string
  label: string
  disabled?: boolean
}

export type TransferListProps = {
  items: TransferItem[]
  targetIds?: string[]
  defaultTargetIds?: string[]
  onTargetIdsChange?: (next: string[]) => void
  sourceTitle?: string
  targetTitle?: string
  className?: string
}

export function TransferList({
  items,
  targetIds: controlledTargets,
  defaultTargetIds = [],
  onTargetIdsChange,
  sourceTitle,
  targetTitle,
  className,
}: TransferListProps) {
  const text = useText()
  const resolvedSourceTitle = sourceTitle ?? text('availableItems')
  const resolvedTargetTitle = targetTitle ?? text('selectedItems')
  const [uncontrolled, setUncontrolled] = useState<string[]>(defaultTargetIds)
  const isControlled = controlledTargets !== undefined
  const targetIds = isControlled ? controlledTargets : uncontrolled
  const targetSet = useMemo(() => new Set(targetIds), [targetIds])

  const [checkedSource, setCheckedSource] = useState<Set<string>>(new Set())
  const [checkedTarget, setCheckedTarget] = useState<Set<string>>(new Set())

  const sourceItems = items.filter(i => !targetSet.has(i.id))
  const targetItems = items.filter(i => targetSet.has(i.id))

  const updateTargets = (next: string[]) => {
    if (!isControlled) setUncontrolled(next)
    onTargetIdsChange?.(next)
  }

  const moveRight = () => {
    if (checkedSource.size === 0) return
    const next = [...targetIds, ...Array.from(checkedSource).filter(id => !targetSet.has(id))]
    setCheckedSource(new Set())
    updateTargets(next)
  }

  const moveLeft = () => {
    if (checkedTarget.size === 0) return
    const next = targetIds.filter(id => !checkedTarget.has(id))
    setCheckedTarget(new Set())
    updateTargets(next)
  }

  const toggle = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) => {
    setter(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div data-wii-transfer-list="" className={cn('wii-transfer-list', className)}>
      <div className="wii-transfer-pane">
        <div className="wii-transfer-title">{resolvedSourceTitle} ({sourceItems.length})</div>
        <ul className="wii-transfer-items" aria-label={resolvedSourceTitle}>
          {sourceItems.map(item => (
            <li key={item.id}>
              <Checkbox
                size="sm"
                block
                className="wii-transfer-item"
                label={item.label}
                disabled={item.disabled}
                checked={checkedSource.has(item.id)}
                onCheckedChange={() => toggle(setCheckedSource, item.id)}
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="wii-transfer-controls">
        <Button size="xs" variant="outline" disabled={checkedSource.size === 0} onClick={moveRight} aria-label={text('moveToSelected')}>
          →
        </Button>
        <Button size="xs" variant="outline" disabled={checkedTarget.size === 0} onClick={moveLeft} aria-label={text('moveBackToAvailable')}>
          ←
        </Button>
      </div>

      <div className="wii-transfer-pane">
        <div className="wii-transfer-title">{resolvedTargetTitle} ({targetItems.length})</div>
        <ul className="wii-transfer-items" aria-label={resolvedTargetTitle}>
          {targetItems.map(item => (
            <li key={item.id}>
              <Checkbox
                size="sm"
                block
                className="wii-transfer-item"
                label={item.label}
                disabled={item.disabled}
                checked={checkedTarget.has(item.id)}
                onCheckedChange={() => toggle(setCheckedTarget, item.id)}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/* ---------- FilterBar ---------- */
export type FilterChip = {
  id: string
  label: string
  value: string
}

export type FilterBarProps = {
  query?: string
  onQueryChange?: (q: string) => void
  placeholder?: string
  chips?: FilterChip[]
  onRemoveChip?: (id: string) => void
  onClearAll?: () => void
  actions?: ReactNode
  className?: string
}

export function FilterBar({
  query = '',
  onQueryChange,
  placeholder,
  chips = [],
  onRemoveChip,
  onClearAll,
  actions,
  className,
}: FilterBarProps) {
  const text = useText()
  const resolvedPlaceholder = placeholder ?? text('filterPlaceholder')
  return (
    <div data-wii-filter-bar="" className={cn('wii-filter-bar', className)}>
      <div className="wii-filter-bar-row">
        {onQueryChange && (
          <SearchInput
            size="sm"
            aria-label={text('filterSearch')}
            placeholder={resolvedPlaceholder}
            value={query}
            className="wii-filter-search"
            onValueChange={onQueryChange}
          />
        )}
        {actions && <div className="wii-filter-actions">{actions}</div>}
      </div>
      {chips.length > 0 && (
        <div className="wii-filter-chips">
          <div className="wii-filter-chips-list" role="list" aria-label={text('activeFilters')}>
            {chips.map(chip => (
              <span key={chip.id} role="listitem" className="wii-tag" data-tone="primary">
                <span>
                  {chip.label}: {chip.value}
                </span>
                {onRemoveChip && (
                  <button
                    type="button"
                    aria-label={text('removeFilter', chip.label)}
                    className="wii-tag-remove"
                    onClick={() => onRemoveChip(chip.id)}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
          {onClearAll && (
            <Button size="xs" variant="ghost" onClick={onClearAll}>
              {text('clearFilters')}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
