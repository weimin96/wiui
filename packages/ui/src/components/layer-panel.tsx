import { useMemo, useState, type ComponentPropsWithRef } from 'react'
import { cn } from './cn.js'
import { Empty } from './feedback.js'
import { SearchInput } from './search-input.js'

export type LayerPanelItem = {
  id: string
  name: string
  type?: 'group' | 'vector' | 'text' | 'image' | 'data'
  visible?: boolean
  locked?: boolean
  opacity?: number
  children?: LayerPanelItem[]
}

export type LayerPanelProps = ComponentPropsWithRef<'section'> & {
  title?: string
  layers: LayerPanelItem[]
  selectedId?: string
  onSelect?: (id: string) => void
  onToggleVisible?: (id: string, nextVisible: boolean) => void
  onToggleLocked?: (id: string, nextLocked: boolean) => void
  searchable?: boolean
}

function filterLayers(items: LayerPanelItem[], query: string): LayerPanelItem[] {
  if (!query) return items
  const out: LayerPanelItem[] = []
  for (const item of items) {
    const kids = item.children ? filterLayers(item.children, query) : []
    if (item.name.toLowerCase().includes(query) || kids.length > 0) {
      out.push(kids.length > 0 ? { ...item, children: kids } : item)
    }
  }
  return out
}

export function LayerPanel({
  title = 'Layers',
  layers,
  selectedId,
  onSelect,
  onToggleVisible,
  onToggleLocked,
  searchable = true,
  className,
  ...props
}: LayerPanelProps) {
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())

  const filtered = useMemo(
    () => filterLayers(layers, query.trim().toLowerCase()),
    [layers, query],
  )

  const toggleCollapse = (id: string) => {
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const renderTree = (items: LayerPanelItem[], depth: number) => (
    <ul role={depth === 0 ? 'tree' : 'group'} className="wii-layer-panel-list" data-depth={depth}>
      {items.map(item => {
        const hasChildren = Boolean(item.children && item.children.length > 0)
        const isCollapsed = collapsed.has(item.id) && !query.trim()
        const isVisible = item.visible !== false
        const isLocked = item.locked === true
        const isSelected = selectedId === item.id

        return (
          <li
            key={item.id}
            role="treeitem"
            aria-selected={isSelected}
            aria-expanded={hasChildren ? !isCollapsed : undefined}
            data-hidden={!isVisible ? '' : undefined}
            data-locked={isLocked ? '' : undefined}
            className="wii-layer-panel-item"
          >
            <div className="wii-layer-panel-row" data-selected={isSelected ? '' : undefined}>
              {hasChildren ? (
                <button
                  type="button"
                  className="wii-layer-panel-toggle"
                  aria-label={isCollapsed ? `Expand ${item.name}` : `Collapse ${item.name}`}
                  onClick={() => toggleCollapse(item.id)}
                >
                  {isCollapsed ? '▸' : '▾'}
                </button>
              ) : (
                <span className="wii-layer-panel-spacer" aria-hidden="true" />
              )}

              <button
                type="button"
                className="wii-layer-panel-select"
                onClick={() => onSelect?.(item.id)}
              >
                <span className="wii-layer-panel-name">{item.name}</span>
                {item.opacity !== undefined && (
                  <span className="wii-layer-panel-opacity">{Math.round(item.opacity * 100)}%</span>
                )}
              </button>

              <div className="wii-layer-panel-controls">
                {onToggleVisible && (
                  <button
                    type="button"
                    className="wii-layer-panel-icon-btn"
                    aria-label={isVisible ? `Hide ${item.name}` : `Show ${item.name}`}
                    aria-pressed={isVisible}
                    onClick={() => onToggleVisible(item.id, !isVisible)}
                  >
                    {isVisible ? 'V' : 'H'}
                  </button>
                )}
                {onToggleLocked && (
                  <button
                    type="button"
                    className="wii-layer-panel-icon-btn"
                    aria-label={isLocked ? `Unlock ${item.name}` : `Lock ${item.name}`}
                    aria-pressed={isLocked}
                    onClick={() => onToggleLocked(item.id, !isLocked)}
                  >
                    {isLocked ? 'L' : 'U'}
                  </button>
                )}
              </div>
            </div>
            {hasChildren && !isCollapsed && renderTree(item.children!, depth + 1)}
          </li>
        )
      })}
    </ul>
  )

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-layer-panel=""
      className={cn('wii-layer-panel', className)}
    >
      <header className="wii-layer-panel-head">
        <strong>{title}</strong>
        {searchable && (
          <SearchInput
            size="sm"
            value={query}
            placeholder="Filter layers..."
            aria-label="Filter layers"
            className="wii-layer-panel-search"
            onValueChange={setQuery}
          />
        )}
      </header>
      <div className="wii-layer-panel-body">
        {filtered.length > 0 ? renderTree(filtered, 0) : <Empty title="No layers" className="wii-layer-panel-empty" />}
      </div>
    </section>
  )
}
