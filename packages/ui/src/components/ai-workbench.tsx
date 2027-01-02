import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Input } from './input.js'
import { useLocale, useText } from './locale.js'
import { useVirtualWindow } from './use-virtual-window.js'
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
  /** 虚拟滚动模式：默认 'auto' 在筛选后会话数超过 60 时自动启用，true 强制启用，false 强制关闭。 */
  virtualized?: boolean | 'auto'
  /** 虚拟模式下会话滚动区的最大高度（像素），默认 360；仅在虚拟模式下限制高度并启用纵向滚动。 */
  maxHeight?: number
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
  virtualized = 'auto',
  maxHeight = 360,
}: ConversationListProps) {
  const text = useText()
  const [query, setQuery] = useState('')
  const pendingFocusRef = useRef<string | null>(null)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(item =>
      [item.title, item.preview ?? '', item.updatedAt ?? ''].some(value =>
        value.toLowerCase().includes(q),
      ),
    )
  }, [items, query])

  const virtualEnabled = virtualized === true || (virtualized === 'auto' && filtered.length > 60)
  const conversationKeys = useMemo(() => filtered.map(item => item.id), [filtered])
  const win = useVirtualWindow({
    enabled: virtualEnabled,
    keys: conversationKeys,
    itemHeight: 56,
    viewportHeight: maxHeight,
    gap: 2,
    dynamicHeight: true,
  })
  const { containerRef, startIndex, endIndex, offsets, totalHeight, handleScroll, scrollToOffset, scrollToIndex } = win

  const moveFocus = (current: HTMLButtonElement, delta: number) => {
    const buttons = Array.from(
      containerRef.current?.querySelectorAll<HTMLButtonElement>('.wii-conversation-btn') ?? [],
    )
    const index = buttons.indexOf(current)
    if (index === -1 || buttons.length === 0) return
    const next = buttons[Math.max(0, Math.min(buttons.length - 1, index + delta))]
    next?.focus()
  }

  const focusVirtualIndex = (index: number) => {
    const target = filtered[index]
    if (!target) return
    scrollToIndex(index, 'auto')
    const buttons = Array.from(
      containerRef.current?.querySelectorAll<HTMLButtonElement>('.wii-conversation-btn') ?? [],
    )
    for (const button of buttons) {
      if (button.dataset.convId === target.id) {
        pendingFocusRef.current = null
        button.focus()
        return
      }
    }
    pendingFocusRef.current = target.id
  }

  useLayoutEffect(() => {
    const targetId = pendingFocusRef.current
    if (!targetId) return
    if (!conversationKeys.includes(targetId)) {
      pendingFocusRef.current = null
      return
    }
    const buttons = Array.from(
      containerRef.current?.querySelectorAll<HTMLButtonElement>('.wii-conversation-btn') ?? [],
    )
    for (const button of buttons) {
      if (button.dataset.convId === targetId) {
        pendingFocusRef.current = null
        button.focus()
        return
      }
    }
  }, [conversationKeys, startIndex, endIndex, offsets, containerRef])

  const renderRow = (item: ConversationItem, index: number) => {
    const active = item.id === activeId
    return (
      <div
        key={item.id}
        className="wii-conversation-row"
        data-active={active ? '' : undefined}
        data-index={virtualEnabled ? index : undefined}
        ref={virtualEnabled ? node => win.registerItem(item.id, node) : undefined}
        style={
          virtualEnabled
            ? { position: 'absolute', left: 0, right: 0, top: `${offsets[index] ?? 0}px` }
            : undefined
        }
      >
        <button
          type="button"
          className="wii-conversation-btn"
          data-conv-id={virtualEnabled ? item.id : undefined}
          aria-current={active ? 'page' : undefined}
          onClick={() => onSelect(item.id)}
          onKeyDown={event => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              if (virtualEnabled) focusVirtualIndex(Math.min(filtered.length - 1, index + 1))
              else moveFocus(event.currentTarget, 1)
            } else if (event.key === 'ArrowUp') {
              event.preventDefault()
              if (virtualEnabled) focusVirtualIndex(Math.max(0, index - 1))
              else moveFocus(event.currentTarget, -1)
            } else if (event.key === 'Home') {
              event.preventDefault()
              if (virtualEnabled) focusVirtualIndex(0)
              else moveFocus(event.currentTarget, -Infinity)
            } else if (event.key === 'End') {
              event.preventDefault()
              if (virtualEnabled) focusVirtualIndex(filtered.length - 1)
              else moveFocus(event.currentTarget, Infinity)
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
  }

  return (
    <nav
      aria-label={text('conversationList')}
      data-wii-conversation-list=""
      className={cn('wii-conversation-list', className)}
    >
      {searchable && (
        <div className="wii-conversation-search">
          <Input
            type="search"
            size="sm"
            value={query}
            placeholder={searchPlaceholder ?? text('searchConversationsPlaceholder')}
            aria-label={text('searchConversations')}
            className="wii-conversation-search-input"
            onChange={event => {
              setQuery(event.target.value)
              onSearchChange?.(event.target.value)
              pendingFocusRef.current = null
              scrollToOffset(0)
            }}
          />
        </div>
      )}
      <div
        ref={containerRef}
        className="wii-conversation-rows"
        data-virtualized={virtualEnabled ? '' : undefined}
        style={
          virtualEnabled
            ? { maxHeight: `${maxHeight}px`, overflowY: 'auto', display: 'block' }
            : undefined
        }
        onScroll={virtualEnabled ? () => handleScroll() : undefined}
      >
        {virtualEnabled ? (
          <div data-virtual-window-body="" style={{ position: 'relative', height: `${totalHeight}px` }}>
            {filtered
              .slice(startIndex, endIndex)
              .map((item, offset) => renderRow(item, startIndex + offset))}
          </div>
        ) : (
          filtered.map((item, index) => renderRow(item, index))
        )}
        {filtered.length === 0 && (
          <div className="wii-log-empty">
            {items.length === 0 ? text('noConversations') : (emptyText ?? text('noMatchingConversations'))}
          </div>
        )}
      </div>
    </nav>
  )
}
