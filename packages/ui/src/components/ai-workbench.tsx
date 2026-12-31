import { useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { useLocale, useText } from './locale.js'
import type { AICitation, AIToolStatus } from './ai-protocol.js'

/* ---------- ReasoningPanel ---------- */
export type ReasoningPanelProps = {
  summary?: string
  content: string
  defaultOpen?: boolean
  durationMs?: number
  className?: string
}

export function ReasoningPanel({
  summary,
  content,
  defaultOpen = false,
  durationMs,
  className,
}: ReasoningPanelProps) {
  const text = useText()
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()
  return (
    <section data-wii-reasoning-panel="" className={cn('wii-reasoning-panel', className)}>
      <button
        type="button"
        className="wii-reasoning-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
      >
        <span>{summary ?? text('reasoningSummary')}</span>
        <span className="wii-reasoning-meta">
          {durationMs !== undefined ? `${(durationMs / 1000).toFixed(1)}s ` : ''}
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open && (
        <div id={panelId} className="wii-reasoning-body">
          {content}
        </div>
      )}
    </section>
  )
}

/* ---------- ToolResult ---------- */
export type ToolResultProps = {
  name: string
  status: AIToolStatus
  output?: string
  error?: string
  durationMs?: number
  className?: string
}

export function ToolResult({
  name,
  status,
  output,
  error,
  durationMs,
  className,
}: ToolResultProps) {
  const text = useText()
  return (
    <section
      aria-label={text('toolResult', name)}
      data-wii-tool-result=""
      data-status={status}
      className={cn('wii-tool-result', className)}
    >
      <div className="wii-tool-result-head">
        <strong>{name}</strong>
        <span className="wii-status-pill" data-status={status}>
          {status}
          {durationMs !== undefined ? ` · ${durationMs}ms` : ''}
        </span>
      </div>
      {error && (
        <p role="alert" className="wii-form-error">
          {error}
        </p>
      )}
      {output && <pre className="wii-tool-result-output">{output}</pre>}
    </section>
  )
}

/* ---------- TaskProgress ---------- */
export type TaskProgressProps = {
  title: string
  completed: number
  total: number
  status?: 'running' | 'completed' | 'failed' | 'paused'
  onCancel?: () => void
  onRetry?: () => void
  className?: string
}

export function TaskProgress({
  title,
  completed,
  total,
  status = 'running',
  onCancel,
  onRetry,
  className,
}: TaskProgressProps) {
  const text = useText()
  const safeTotal = Math.max(1, total)
  const pct = Math.max(0, Math.min(100, Math.round((completed / safeTotal) * 100)))
  return (
    <section aria-label={title} data-wii-task-progress="" data-status={status} className={cn('wii-task-progress', className)}>
      <div className="wii-task-progress-head">
        <strong>{title}</strong>
        <span className="wii-task-progress-count">
          {completed} / {total} ({pct}%)
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={title}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="wii-progress-track"
      >
        <div className="wii-progress-bar" style={{ width: `${pct}%` }} />
      </div>
      {(onCancel || onRetry) && (
        <div className="wii-task-progress-actions">
          {status === 'running' && onCancel && (
            <Button size="xs" variant="outline" onClick={onCancel}>
              {text('cancelTask')}
            </Button>
          )}
          {status === 'failed' && onRetry && (
            <Button size="xs" variant="primary" onClick={onRetry}>
              {text('retryTask')}
            </Button>
          )}
        </div>
      )}
    </section>
  )
}

/* ---------- SourcePreview ---------- */
export type SourcePreviewProps = {
  citation: AICitation
  onOpen?: (citation: AICitation) => void
  className?: string
}

export function SourcePreview({ citation, onOpen, className }: SourcePreviewProps) {
  const text = useText()
  return (
    <article data-wii-source-preview="" className={cn('wii-source-preview', className)}>
      <div className="wii-source-preview-head">
        <div>
          <strong>{citation.title}</strong>
          <div className="wii-source-preview-meta">{citation.source}</div>
        </div>
        {onOpen && (
          <Button size="xs" variant="outline" onClick={() => onOpen(citation)}>
            {text('viewSources')}
          </Button>
        )}
      </div>
      {citation.excerpt && <blockquote className="wii-source-preview-excerpt">{citation.excerpt}</blockquote>}
    </article>
  )
}

/* ---------- FileAttachment ---------- */
export type FileAttachmentProps = {
  name: string
  sizeLabel?: string
  status?: 'uploading' | 'ready' | 'failed'
  error?: string
  onRemove?: () => void
  onRetry?: () => void
  className?: string
}

export function FileAttachment({
  name,
  sizeLabel,
  status = 'ready',
  error,
  onRemove,
  onRetry,
  className,
}: FileAttachmentProps) {
  const text = useText()
  return (
    <div data-wii-file-attachment="" data-status={status} className={cn('wii-file-attachment', className)}>
      <div className="wii-file-attachment-info">
        <span className="wii-file-attachment-name">{name}</span>
        {sizeLabel && <span className="wii-file-attachment-size">{sizeLabel}</span>}
        {error && <span className="wii-form-error">{error}</span>}
      </div>
      <div className="wii-file-attachment-actions">
        {status === 'failed' && onRetry && (
          <Button size="xs" variant="outline" onClick={onRetry}>
            {text('retry')}
          </Button>
        )}
        {onRemove && (
          <Button size="xs" variant="ghost" aria-label={text('removeAttachmentName', name)} onClick={onRemove}>
            ×
          </Button>
        )}
      </div>
    </div>
  )
}

/* ---------- TokenUsage ---------- */
export type TokenUsageProps = {
  promptTokens: number
  completionTokens: number
  limit?: number
  className?: string
}

export function TokenUsage({
  promptTokens,
  completionTokens,
  limit,
  className,
}: TokenUsageProps) {
  const text = useText()
  const { formatNumber } = useLocale()
  const total = promptTokens + completionTokens
  const pct = limit ? Math.min(100, Math.round((total / Math.max(1, limit)) * 100)) : undefined
  return (
    <div data-wii-token-usage="" className={cn('wii-token-usage', className)}>
      <div className="wii-token-usage-row">
        <span>{text('tokenInput', formatNumber(promptTokens))}</span>
        <span>{text('tokenOutput', formatNumber(completionTokens))}</span>
        <strong>{text('tokenTotal', formatNumber(total))}</strong>
        {limit !== undefined && <span>/ {formatNumber(limit)} ({pct}%)</span>}
      </div>
      {pct !== undefined && (
        <div
          role="progressbar"
          aria-label={text('tokenQuota')}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="wii-progress-track"
        >
          <div className="wii-progress-bar" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  )
}

/* ---------- CodeBlock ---------- */
export type CodeBlockProps = {
  code: string
  language?: string
  filename?: string
  showLineNumbers?: boolean
  /** 1-indexed line numbers to visually highlight. */
  highlightLines?: number[]
  /** Allow collapsing long code blocks while keeping the header & copy action accessible. */
  collapsible?: boolean
  defaultCollapsed?: boolean
  onCopy?: (code: string) => void
  onCopyError?: (error: unknown) => void
  className?: string
}

export function CodeBlock({
  code,
  language = 'text',
  filename,
  showLineNumbers = true,
  highlightLines,
  collapsible = false,
  defaultCollapsed = false,
  onCopy,
  onCopyError,
  className,
}: CodeBlockProps) {
  const text = useText()
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [wrap, setWrap] = useState(false)
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const lines = code.split('\n')
  const highlightSet = new Set(highlightLines ?? [])

  const handleCopy = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      const err = new Error('Clipboard API unavailable')
      setCopyStatus('failed')
      onCopyError?.(err)
      return
    }
    try {
      await navigator.clipboard.writeText(code)
      onCopy?.(code)
      setCopyStatus('copied')
      setTimeout(() => setCopyStatus('idle'), 1200)
    } catch (err) {
      setCopyStatus('failed')
      onCopyError?.(err)
    }
  }

  return (
    <section
      aria-label={text('codeBlockName', filename ?? language)}
      data-wii-code-block=""
      data-collapsed={collapsed ? '' : undefined}
      className={cn('wii-code-block', className)}
    >
      <div className="wii-code-header">
        <span className="wii-code-meta">{filename ? `${filename} (${language})` : language}</span>
        <div className="wii-code-actions">
          {collapsible && (
            <Button size="xs" variant="ghost" aria-expanded={!collapsed} onClick={() => setCollapsed(v => !v)}>
              {collapsed ? text('expandLines', lines.length) : text('collapse')}
            </Button>
          )}
          {!collapsed && (
            <Button size="xs" variant="ghost" onClick={() => setWrap(v => !v)}>
              {wrap ? text('wrapOff') : text('wrapOn')}
            </Button>
          )}
          <Button
            size="xs"
            variant={copyStatus === 'failed' ? 'danger' : 'outline'}
            data-copy-status={copyStatus}
            onClick={handleCopy}
          >
            {copyStatus === 'copied' ? text('copied') : copyStatus === 'failed' ? text('copyFailed') : text('copyCode')}
          </Button>
        </div>
      </div>
      {!collapsed && (
        <pre className={cn('wii-code-pre', wrap && 'wii-code-wrap')}>
          <code>
            {lines.map((line, i) => {
              const lineNumber = i + 1
              const highlighted = highlightSet.has(lineNumber)
              return (
                <span key={i} className="wii-code-line" data-highlighted={highlighted ? '' : undefined}>
                  {showLineNumbers && (
                    <span className="wii-code-ln" aria-hidden="true">
                      {lineNumber}
                    </span>
                  )}
                  <span>{line || ' '}</span>
                </span>
              )
            })}
          </code>
        </pre>
      )}
    </section>
  )
}

/* ---------- ArtifactPanel ---------- */
export type ArtifactPanelProps = {
  title: string
  typeLabel?: string
  version?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}

export function ArtifactPanel({
  title,
  typeLabel,
  version,
  actions,
  children,
  className,
}: ArtifactPanelProps) {
  return (
    <section aria-label={title} data-wii-artifact-panel="" className={cn('wii-artifact-panel', className)}>
      <div className="wii-artifact-header">
        <div>
          <strong>{title}</strong>
          <div className="wii-artifact-meta">
            {[typeLabel, version].filter(Boolean).join(' · ')}
          </div>
        </div>
        {actions && <div className="wii-artifact-actions">{actions}</div>}
      </div>
      <div className="wii-artifact-body">{children}</div>
    </section>
  )
}

/* ---------- ConversationList ---------- */
export type ConversationItem = {
  id: string
  title: string
  updatedAt?: string
  unreadCount?: number
  preview?: string
}

export type ConversationListProps = {
  items: ConversationItem[]
  activeId?: string
  onSelect: (id: string) => void
  onDelete?: (id: string) => void
  searchable?: boolean
  searchPlaceholder?: string
  emptyText?: string
  onSearchChange?: (query: string) => void
  className?: string
}

export function ConversationList({
  items,
  activeId,
  onSelect,
  onDelete,
  searchable = true,
  searchPlaceholder,
  emptyText,
  onSearchChange,
  className,
}: ConversationListProps) {
  const text = useText()
  const [query, setQuery] = useState('')
  const listRef = useRef<HTMLDivElement | null>(null)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(item =>
      [item.title, item.preview ?? '', item.updatedAt ?? ''].some(value =>
        value.toLowerCase().includes(q),
      ),
    )
  }, [items, query])

  const moveFocus = (current: HTMLButtonElement, delta: number) => {
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('.wii-conversation-btn') ?? [],
    )
    const index = buttons.indexOf(current)
    if (index === -1 || buttons.length === 0) return
    const next = buttons[Math.max(0, Math.min(buttons.length - 1, index + delta))]
    next?.focus()
  }

  return (
    <nav
      aria-label={text('conversationList')}
      data-wii-conversation-list=""
      className={cn('wii-conversation-list', className)}
    >
      {searchable && (
        <div className="wii-conversation-search">
          <input
            type="search"
            value={query}
            placeholder={searchPlaceholder ?? text('searchConversationsPlaceholder')}
            aria-label={text('searchConversations')}
            className="wii-conversation-search-input"
            onChange={event => {
              setQuery(event.target.value)
              onSearchChange?.(event.target.value)
            }}
          />
        </div>
      )}
      <div ref={listRef} className="wii-conversation-rows">
        {filtered.map(item => {
          const active = item.id === activeId
          return (
            <div key={item.id} className="wii-conversation-row" data-active={active ? '' : undefined}>
              <button
                type="button"
                className="wii-conversation-btn"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelect(item.id)}
                onKeyDown={event => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault()
                    moveFocus(event.currentTarget, 1)
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault()
                    moveFocus(event.currentTarget, -1)
                  } else if (event.key === 'Home') {
                    event.preventDefault()
                    moveFocus(event.currentTarget, -Infinity)
                  } else if (event.key === 'End') {
                    event.preventDefault()
                    moveFocus(event.currentTarget, Infinity)
                  }
                }}
              >
                <span className="wii-conversation-main">
                  <span className="wii-conversation-title">{item.title}</span>
                  {item.preview && <span className="wii-conversation-preview">{item.preview}</span>}
                </span>
                {item.updatedAt && <span className="wii-conversation-time">{item.updatedAt}</span>}
              </button>
              {item.unreadCount !== undefined && item.unreadCount > 0 && (
                <span className="wii-badge" data-tone="primary">
                  {item.unreadCount}
                </span>
              )}
              {onDelete && (
                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={text('deleteConversation', item.title)}
                  onClick={() => onDelete(item.id)}
                >
                  ×
                </Button>
              )}
            </div>
          )
        })}
        {filtered.length === 0 && (
          <div className="wii-log-empty">
            {items.length === 0 ? text('noConversations') : (emptyText ?? text('noMatchingConversations'))}
          </div>
        )}
      </div>
    </nav>
  )
}
