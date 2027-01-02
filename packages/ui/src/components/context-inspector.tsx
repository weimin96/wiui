import { useMemo, useState, type HTMLAttributes } from 'react'
import { Checkbox } from './checkbox.js'
import { cn } from './cn.js'

export type ContextInspectorKind = 'file' | 'memory' | 'tool' | 'citation' | 'system'

export interface ContextInspectorItem {
  id: string
  label: string
  kind: ContextInspectorKind
  tokens: number
  included?: boolean
  source?: string
  pinned?: boolean
}

export interface ContextInspectorProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  items: ContextInspectorItem[]
  tokenLimit?: number
  onToggleInclude?: (id: string, included: boolean) => void
  onSelectItem?: (item: ContextInspectorItem) => void
  onRemoveItem?: (id: string) => void
}

const KIND_FILTERS: Array<'all' | ContextInspectorKind> = ['all', 'file', 'memory', 'tool', 'citation', 'system']

export function ContextInspector({
  title = 'Context Inspector',
  items,
  tokenLimit = 32000,
  onToggleInclude,
  onSelectItem,
  onRemoveItem,
  className,
  ...rest
}: ContextInspectorProps) {
  const [kindFilter, setKindFilter] = useState<'all' | ContextInspectorKind>('all')

  const { includedTokens, includedCount } = useMemo(() => {
    let tokens = 0
    let count = 0
    for (const item of items) {
      if (item.included !== false) {
        tokens += item.tokens
        count += 1
      }
    }
    return { includedTokens: tokens, includedCount: count }
  }, [items])

  const filtered = useMemo(
    () => (kindFilter === 'all' ? items : items.filter(item => item.kind === kindFilter)),
    [items, kindFilter],
  )

  const ratio = tokenLimit > 0 ? Math.min(100, Math.round((includedTokens / tokenLimit) * 100)) : 0
  const overBudget = tokenLimit > 0 && includedTokens > tokenLimit

  return (
    <section
      className={cn('wii-context-inspector', className)}
      data-over-budget={overBudget ? '' : undefined}
      aria-label={title}
      {...rest}
    >
      <header className="wii-context-inspector-head">
        <div className="wii-context-inspector-title-row">
          <strong className="wii-context-inspector-title">{title}</strong>
          <span className="wii-context-inspector-stats">
            {includedCount}/{items.length} active · {includedTokens.toLocaleString()} / {tokenLimit.toLocaleString()} tok
          </span>
        </div>
        <div
          className="wii-context-inspector-bar"
          role="progressbar"
          aria-label="Context token usage"
          aria-valuenow={includedTokens}
          aria-valuemin={0}
          aria-valuemax={tokenLimit}
        >
          <div className="wii-context-inspector-bar-fill" style={{ width: `${ratio}%` }} />
        </div>
        <div className="wii-context-inspector-filters" role="group" aria-label="Filter context kind">
          {KIND_FILTERS.map(kind => (
            <button
              key={kind}
              type="button"
              className="wii-context-inspector-filter"
              data-active={kindFilter === kind ? '' : undefined}
              onClick={() => setKindFilter(kind)}
            >
              {kind}
            </button>
          ))}
        </div>
      </header>
      <ul className="wii-context-inspector-list">
        {filtered.length === 0 ? (
          <li className="wii-context-inspector-empty">No context entries</li>
        ) : (
          filtered.map(item => {
            const included = item.included !== false
            return (
              <li
                key={item.id}
                className="wii-context-inspector-item"
                data-excluded={!included ? '' : undefined}
              >
                {onToggleInclude && (
                  <Checkbox
                    size="sm"
                    className="wii-context-inspector-check"
                    checked={included}
                    aria-label={`Include ${item.label}`}
                    onCheckedChange={checked => onToggleInclude(item.id, checked)}
                  />
                )}
                <button
                  type="button"
                  className="wii-context-inspector-item-btn"
                  onClick={() => onSelectItem?.(item)}
                >
                  <span className="wii-context-inspector-kind">{item.kind}</span>
                  <span className="wii-context-inspector-label">{item.label}</span>
                  {item.source && <span className="wii-context-inspector-source">{item.source}</span>}
                </button>
                <span className="wii-context-inspector-tokens">{item.tokens.toLocaleString()}</span>
                {onRemoveItem && !item.pinned && (
                  <button
                    type="button"
                    className="wii-context-inspector-remove"
                    aria-label={`Remove ${item.label}`}
                    onClick={() => onRemoveItem(item.id)}
                  >
                    ×
                  </button>
                )}
              </li>
            )
          })
        )}
      </ul>
    </section>
  )
}
