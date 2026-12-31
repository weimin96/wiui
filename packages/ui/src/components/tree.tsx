import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { cn } from './cn.js'
import { useLocale, useText } from './locale.js'
import { Input } from './input.js'

export type TreeNode = {
  id: string
  label: string
  kind?: 'folder' | 'file'
  hasChildren?: boolean
  children?: TreeNode[]
}

type FlatRow = {
  node: TreeNode
  level: number
  parentId: string | null
  isBranch: boolean
}

function flattenTree(
  nodes: TreeNode[],
  expanded: Set<string>,
  loadedChildren: Record<string, TreeNode[]>,
  level = 1,
  parentId: string | null = null,
): FlatRow[] {
  const rows: FlatRow[] = []
  for (const node of nodes) {
    const children = loadedChildren[node.id] ?? node.children
    const isBranch = Boolean(node.hasChildren || (children && children.length > 0) || node.kind === 'folder')
    rows.push({ node, level, parentId, isBranch })
    if (isBranch && expanded.has(node.id) && children && children.length > 0) {
      rows.push(...flattenTree(children, expanded, loadedChildren, level + 1, node.id))
    }
  }
  return rows
}

export type TreeProps = {
  nodes: TreeNode[]
  selectedId?: string
  onSelect?: (node: TreeNode) => void
  onLoadChildren?: (nodeId: string) => Promise<TreeNode[]>
  onSearch?: (query: string) => Promise<TreeNode[]>
  searchable?: boolean
  height?: number
  itemHeight?: number
  ariaLabel?: string
  className?: string
}

export function Tree({
  nodes,
  selectedId,
  onSelect,
  onLoadChildren,
  onSearch,
  searchable = false,
  height = 260,
  itemHeight = 32,
  ariaLabel,
  className,
}: TreeProps) {
  const text = useText()
  const { dir } = useLocale()
  const resolvedAriaLabel = ariaLabel ?? text('treeLabel')
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [loadedChildren, setLoadedChildren] = useState<Record<string, TreeNode[]>>({})
  const [loadingIds, setLoadingIds] = useState<Set<string>>(() => new Set())
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [scrollTop, setScrollTop] = useState(0)

  // Stale-query protection for async search
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<TreeNode[] | null>(null)
  const querySeqRef = useRef(0)

  const handleSearchChange = async (value: string) => {
    setSearchQuery(value)
    const seq = ++querySeqRef.current
    if (!value.trim()) {
      setSearchResults(null)
      return
    }
    if (onSearch) {
      const res = await onSearch(value)
      if (seq === querySeqRef.current) {
        setSearchResults(res)
      }
    }
  }

  const activeNodes = searchResults ?? nodes
  const flatRows = useMemo(
    () => flattenTree(activeNodes, expanded, loadedChildren),
    [activeNodes, expanded, loadedChildren],
  )

  const toggleExpand = useCallback(
    async (row: FlatRow) => {
      if (!row.isBranch) return
      const id = row.node.id
      if (expanded.has(id)) {
        setExpanded(prev => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
        return
      }
      setExpanded(prev => new Set(prev).add(id))
      const existingChildren = loadedChildren[id] ?? row.node.children
      if ((!existingChildren || existingChildren.length === 0) && row.node.hasChildren && onLoadChildren) {
        setLoadingIds(prev => new Set(prev).add(id))
        try {
          const fetched = await onLoadChildren(id)
          setLoadedChildren(prev => ({ ...prev, [id]: fetched }))
        } finally {
          setLoadingIds(prev => {
            const next = new Set(prev)
            next.delete(id)
            return next
          })
        }
      }
    },
    [expanded, loadedChildren, onLoadChildren],
  )

  const activeRowIndex = useMemo(() => {
    if (flatRows.length === 0) return -1
    const idx = focusedId ? flatRows.findIndex(r => r.node.id === focusedId) : 0
    return idx === -1 ? 0 : idx
  }, [flatRows, focusedId])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (flatRows.length === 0 || activeRowIndex === -1) return
    const current = flatRows[activeRowIndex]!
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const next = flatRows[Math.min(flatRows.length - 1, activeRowIndex + 1)]
      if (next) setFocusedId(next.node.id)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      const prev = flatRows[Math.max(0, activeRowIndex - 1)]
      if (prev) setFocusedId(prev.node.id)
    } else if (event.key === (dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')) {
      event.preventDefault()
      if (current.isBranch && !expanded.has(current.node.id)) {
        void toggleExpand(current)
      } else if (activeRowIndex + 1 < flatRows.length && flatRows[activeRowIndex + 1]!.parentId === current.node.id) {
        setFocusedId(flatRows[activeRowIndex + 1]!.node.id)
      }
    } else if (event.key === (dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft')) {
      event.preventDefault()
      if (current.isBranch && expanded.has(current.node.id)) {
        void toggleExpand(current)
      } else if (current.parentId) {
        setFocusedId(current.parentId)
      }
    } else if (event.key === 'Home') {
      event.preventDefault()
      setFocusedId(flatRows[0]!.node.id)
    } else if (event.key === 'End') {
      event.preventDefault()
      setFocusedId(flatRows[flatRows.length - 1]!.node.id)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect?.(current.node)
    }
  }

  const totalHeight = flatRows.length * itemHeight
  const visibleCount = Math.ceil(height / Math.max(1, itemHeight))
  const start = Math.max(0, Math.floor(scrollTop / Math.max(1, itemHeight)) - 4)
  const end = Math.min(flatRows.length, start + visibleCount + 8)
  const visibleRows = flatRows.slice(start, end)

  return (
    <div className={cn('wii-tree-wrap', className)}>
      {searchable && (
        <Input
          type="search"
          aria-label={text('searchDirectory')}
          placeholder={text('searchDirectoryPlaceholder')}
          value={searchQuery}
          onChange={e => void handleSearchChange(e.target.value)}
        />
      )}
      <div
        role="tree"
        tabIndex={0}
        aria-label={resolvedAriaLabel}
        data-wii-tree=""
        className="wii-tree"
        style={{ height: `${height}px` }}
        onScroll={e => setScrollTop(e.currentTarget.scrollTop)}
        onKeyDown={handleKeyDown}
      >
        <div style={{ position: 'relative', height: `${totalHeight}px`, width: '100%' }}>
          {visibleRows.map((row, offset) => {
            const index = start + offset
            const isExpanded = expanded.has(row.node.id)
            const isSelected = selectedId === row.node.id
            const isFocused = index === activeRowIndex
            const isLoading = loadingIds.has(row.node.id)
            return (
              <div
                key={row.node.id}
                role="treeitem"
                aria-level={row.level}
                aria-expanded={row.isBranch ? isExpanded : undefined}
                aria-selected={isSelected}
                data-wii-tree-item=""
                data-selected={isSelected ? '' : undefined}
                data-focused={isFocused ? '' : undefined}
                className="wii-tree-item"
                style={{
                  position: 'absolute',
                  top: `${index * itemHeight}px`,
                  left: 0,
                  right: 0,
                  height: `${itemHeight}px`,
                  paddingInlineStart: `${(row.level - 1) * 16 + 8}px`,
                }}
                onClick={() => {
                  setFocusedId(row.node.id)
                  onSelect?.(row.node)
                }}
              >
                {row.isBranch ? (
                  <button
                    type="button"
                    className="wii-tree-toggle"
                    aria-label={isExpanded ? text('collapseNode', row.node.label) : text('expandNode', row.node.label)}
                    onClick={e => {
                      e.stopPropagation()
                      void toggleExpand(row)
                    }}
                  >
                    {isLoading ? '…' : isExpanded ? '▾' : '▸'}
                  </button>
                ) : (
                  <span className="wii-tree-leaf-spacer" aria-hidden="true" />
                )}
                <span className="wii-tree-label">{row.node.label}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export type FileTreeProps = TreeProps

export function FileTree({ ariaLabel, ...props }: FileTreeProps) {
  const text = useText()
  return <Tree {...props} ariaLabel={ariaLabel ?? text('fileTreeLabel')} />
}
