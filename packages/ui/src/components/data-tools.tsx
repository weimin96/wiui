import { useEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { Button } from './button.js'
import { assignRef, cn } from './cn.js'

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
}

export function LogViewer({ entries, height = 240, className }: LogViewerProps) {
  const [levelFilter, setLevelFilter] = useState<'all' | LogLevel>('all')
  const [query, setQuery] = useState('')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter(e => {
      if (levelFilter !== 'all' && e.level !== levelFilter) return false
      if (!q) return true
      return `${e.timestamp} ${e.source ?? ''} ${e.message}`.toLowerCase().includes(q)
    })
  }, [entries, levelFilter, query])

  return (
    <div data-wii-log-viewer="" className={cn('wii-log-viewer', className)}>
      <div className="wii-log-toolbar">
        <div className="wii-log-levels" role="group" aria-label="日志级别筛选">
          {(['all', 'info', 'warn', 'error'] as const).map(lvl => (
            <Button
              key={lvl}
              size="xs"
              variant={levelFilter === lvl ? 'primary' : 'outline'}
              onClick={() => setLevelFilter(lvl)}
            >
              {lvl.toUpperCase()}
            </Button>
          ))}
        </div>
        <input
          type="search"
          aria-label="搜索日志"
          placeholder="筛选日志内容..."
          value={query}
          className="wii-input"
          onChange={e => setQuery(e.target.value)}
        />
      </div>
      <div role="log" aria-live="polite" className="wii-log-list" style={{ maxHeight: `${height}px` }}>
        {visible.map(entry => (
          <div key={entry.id} className="wii-log-line" data-level={entry.level}>
            <span className="wii-log-ts">{entry.timestamp}</span>
            <span className="wii-log-badge">{entry.level.toUpperCase()}</span>
            {entry.source && <span className="wii-log-source">[{entry.source}]</span>}
            <span className="wii-log-msg">{entry.message}</span>
          </div>
        ))}
        {visible.length === 0 && <div className="wii-log-empty">无匹配日志</div>}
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
  label = '选择文件',
  onFilesSelected,
  disabled = false,
  className,
}: FilePickerProps) {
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
        aria-label={label}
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
        {label}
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
  return (
    <section aria-label={`文件预览 ${name}`} data-wii-file-preview="" className={cn('wii-file-preview', className)}>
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
  sourceTitle = '可选项',
  targetTitle = '已选项',
  className,
}: TransferListProps) {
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
        <div className="wii-transfer-title">{sourceTitle} ({sourceItems.length})</div>
        <ul className="wii-transfer-items" aria-label={sourceTitle}>
          {sourceItems.map(item => (
            <li key={item.id}>
              <label className="wii-transfer-item">
                <input
                  type="checkbox"
                  disabled={item.disabled}
                  checked={checkedSource.has(item.id)}
                  onChange={() => toggle(setCheckedSource, item.id)}
                />
                <span>{item.label}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <div className="wii-transfer-controls">
        <Button size="xs" variant="outline" disabled={checkedSource.size === 0} onClick={moveRight} aria-label="移入已选项">
          →
        </Button>
        <Button size="xs" variant="outline" disabled={checkedTarget.size === 0} onClick={moveLeft} aria-label="移回可选项">
          ←
        </Button>
      </div>

      <div className="wii-transfer-pane">
        <div className="wii-transfer-title">{targetTitle} ({targetItems.length})</div>
        <ul className="wii-transfer-items" aria-label={targetTitle}>
          {targetItems.map(item => (
            <li key={item.id}>
              <label className="wii-transfer-item">
                <input
                  type="checkbox"
                  disabled={item.disabled}
                  checked={checkedTarget.has(item.id)}
                  onChange={() => toggle(setCheckedTarget, item.id)}
                />
                <span>{item.label}</span>
              </label>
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
  placeholder = '筛选条件...',
  chips = [],
  onRemoveChip,
  onClearAll,
  actions,
  className,
}: FilterBarProps) {
  return (
    <div data-wii-filter-bar="" className={cn('wii-filter-bar', className)}>
      <div className="wii-filter-bar-row">
        {onQueryChange && (
          <input
            type="search"
            aria-label="条件搜索"
            placeholder={placeholder}
            value={query}
            className="wii-input wii-filter-search"
            onChange={e => onQueryChange(e.target.value)}
          />
        )}
        {actions && <div className="wii-filter-actions">{actions}</div>}
      </div>
      {chips.length > 0 && (
        <div className="wii-filter-chips">
          <div className="wii-filter-chips-list" role="list" aria-label="已启用筛选条件">
            {chips.map(chip => (
              <span key={chip.id} role="listitem" className="wii-tag" data-tone="primary">
                <span>
                  {chip.label}: {chip.value}
                </span>
                {onRemoveChip && (
                  <button
                    type="button"
                    aria-label={`移除筛选 ${chip.label}`}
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
              清空筛选
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
