import { virtualRange } from './virtualizer.js'
import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { cn } from './cn.js'
import { useLocale, useText } from './locale.js'
import { SearchInput } from './search-input.js'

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
  posInSet: number
  setSize: number
}

function flattenTree(
  nodes: TreeNode[],
  expanded: Set<string>,
  loadedChildren: Record<string, TreeNode[]>,
  level = 1,
  parentId: string | null = null,
): FlatRow[] {
  const rows: FlatRow[] = []
  nodes.forEach((node, index) => {
    const children = loadedChildren[node.id] ?? node.children
    const isBranch = Boolean(node.hasChildren || (children && children.length > 0) || node.kind === 'folder')
    rows.push({
      node,
      level,
      parentId,
      isBranch,
      posInSet: index + 1,
      setSize: nodes.length,
    })
    if (isBranch && expanded.has(node.id) && children && children.length > 0) {
      rows.push(...flattenTree(children, expanded, loadedChildren, level + 1, node.id))
    }
  })
  return rows
}

function filterTreeLocally(nodes: TreeNode[], query: string): TreeNode[] {
  const q = query.trim().toLowerCase()
  if (!q) return nodes
  const result: TreeNode[] = []
  for (const node of nodes) {
    const selfMatch = node.label.toLowerCase().includes(q)
    const filteredChildren = node.children ? filterTreeLocally(node.children, q) : []
    if (selfMatch || filteredChildren.length > 0) {
      result.push({
        ...node,
        children: selfMatch && node.children ? node.children : filteredChildren,
        hasChildren: node.hasChildren || (selfMatch && (node.children?.length ?? 0) > 0) || filteredChildren.length > 0,
      })
    }
  }
  return result
}

function collectBranchIds(nodes: TreeNode[], acc = new Set<string>()): Set<string> {
  for (const node of nodes) {
    if (node.children && node.children.length > 0) {
      acc.add(node.id)
      collectBranchIds(node.children, acc)
    }
  }
  return acc
}

export type TreeProps = {
  nodes: TreeNode[]
  selectedId?: string
  onSelect?: (node: TreeNode) => void
  onLoadChildren?: (nodeId: string) => Promise<TreeNode[]>
  onLoadError?: (nodeId: string, error: unknown) => void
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
  onLoadError,
  onSearch,
  searchable = false,
  height: requestedHeight = 260,
  itemHeight = 32,
  ariaLabel,
  className,
}: TreeProps) {
  const text = useText()
  const { dir } = useLocale()
  const baseId = useId()
  const resolvedAriaLabel = ariaLabel ?? text('treeLabel')
  const height = Number.isFinite(requestedHeight) ? Math.max(1, requestedHeight) : 260
  const safeItemHeight = Number.isFinite(itemHeight) ? Math.max(16, Math.floor(itemHeight)) : 32
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [loadedChildren, setLoadedChildren] = useState<Record<string, TreeNode[]>>({})
  const [loadingIds, setLoadingIds] = useState<Set<string>>(() => new Set())
  const [loadErrorIds, setLoadErrorIds] = useState<Set<string>>(() => new Set())
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const treeRef = useRef<HTMLDivElement | null>(null)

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
      try {
        const res = await onSearch(value)
        if (seq === querySeqRef.current) setSearchResults(res)
      } catch {
        if (seq === querySeqRef.current) setSearchResults([])
      }
    } else {
      setSearchResults(null)
    }
  }

  const localFiltering = searchable && Boolean(searchQuery.trim()) && !onSearch
  const activeNodes = useMemo(() => {
    if (searchResults !== null) return searchResults
    if (localFiltering) return filterTreeLocally(nodes, searchQuery)
    return nodes
  }, [searchResults, localFiltering, nodes, searchQuery])

  const effectiveExpanded = useMemo(() => {
    if (!localFiltering) return expanded
    return new Set([...expanded, ...collectBranchIds(activeNodes)])
  }, [localFiltering, expanded, activeNodes])

  const flatRows = useMemo(
    () => flattenTree(activeNodes, effectiveExpanded, loadedChildren),
    [activeNodes, effectiveExpanded, loadedChildren],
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
      if (loadErrorIds.has(id)) {
        setLoadErrorIds(prev => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
      }
      const existingChildren = loadedChildren[id] ?? row.node.children
      if ((!existingChildren || existingChildren.length === 0) && row.node.hasChildren && onLoadChildren) {
        setLoadingIds(prev => new Set(prev).add(id))
        try {
          const fetched = await onLoadChildren(id)
          setLoadedChildren(prev => ({ ...prev, [id]: fetched }))
        } catch (error) {
          setLoadErrorIds(prev => new Set(prev).add(id))
          onLoadError?.(id, error)
        } finally {
          setLoadingIds(prev => {
            const next = new Set(prev)
            next.delete(id)
            return next
          })
        }
      }
    },
    [expanded, loadedChildren, loadErrorIds, onLoadChildren, onLoadError],
  )

  const activeRowIndex = useMemo(() => {
    if (flatRows.length === 0) return -1
    const targetId = focusedId ?? selectedId
    const idx = targetId ? flatRows.findIndex(r => r.node.id === targetId) : 0
    return idx === -1 ? 0 : idx
  }, [flatRows, focusedId, selectedId])

  const focusRow = useCallback(
    (index: number) => {
      const row = flatRows[index]
      if (!row) return
      setFocusedId(row.node.id)
      const viewport = treeRef.current
      if (!viewport) return
      const rowTop = index * safeItemHeight
      const rowBottom = rowTop + safeItemHeight
      let next = viewport.scrollTop
      if (rowTop < next) next = rowTop
      else if (rowBottom > next + height) next = rowBottom - height
      if (next !== viewport.scrollTop) {
        viewport.scrollTop = Math.max(0, next)
        setScrollTop(Math.max(0, next))
      }
    },
    [flatRows, safeItemHeight, height],
  )

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (flatRows.length === 0 || activeRowIndex === -1) return
    const current = flatRows[activeRowIndex]!
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusRow(Math.min(flatRows.length - 1, activeRowIndex + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusRow(Math.max(0, activeRowIndex - 1))
    } else if (event.key === (dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')) {
      event.preventDefault()
      if (current.isBranch && !effectiveExpanded.has(current.node.id)) {
        void toggleExpand(current)
      } else if (activeRowIndex + 1 < flatRows.length && flatRows[activeRowIndex + 1]!.parentId === current.node.id) {
        focusRow(activeRowIndex + 1)
      }
    } else if (event.key === (dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft')) {
      event.preventDefault()
      if (current.isBranch && effectiveExpanded.has(current.node.id) && !localFiltering) {
        void toggleExpand(current)
      } else if (current.parentId) {
        const parentIndex = flatRows.findIndex(r => r.node.id === current.parentId)
        if (parentIndex !== -1) focusRow(parentIndex)
      }
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusRow(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusRow(flatRows.length - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect?.(current.node)
    }
  }

  const totalHeight = flatRows.length * safeItemHeight
  const { startIndex: start, endIndex: end } = virtualRange(flatRows.length, safeItemHeight, height, scrollTop, 4)
  const visibleRows = flatRows.slice(start, end)
  const activeDescendant =
    activeRowIndex >= start && activeRowIndex < end
      ? `${baseId}-node-${activeRowIndex}`
      : undefined

  return (
    <div className={cn('wii-tree-wrap', className)}>
      {searchable && (
        <SearchInput
          size="sm"
          aria-label={text('searchDirectory')}
          placeholder={text('searchDirectoryPlaceholder')}
          value={searchQuery}
          onValueChange={next => void handleSearchChange(next)}
        />
      )}
      <div
        ref={treeRef}
        role="tree"
        tabIndex={0}
        aria-label={resolvedAriaLabel}
        aria-activedescendant={activeDescendant}
        data-wii-tree=""
        data-empty={flatRows.length === 0 ? '' : undefined}
        className="wii-tree"
        style={{ height: `${height}px` }}
        onScroll={e => setScrollTop(e.currentTarget.scrollTop)}
        onKeyDown={handleKeyDown}
      >
        {flatRows.length === 0 ? (
          <div className="wii-tree-empty" role="status">{text('noMatchingNodes')}</div>
        ) : (
          <div style={{ position: 'relative', height: `${totalHeight}px`, width: '100%' }}>
            {visibleRows.map((row, offset) => {
              const index = start + offset
              const isExpanded = effectiveExpanded.has(row.node.id)
              const isSelected = selectedId === row.node.id
              const isFocused = index === activeRowIndex
              const isLoading = loadingIds.has(row.node.id)
              const hasError = loadErrorIds.has(row.node.id)
              return (
                <div
                  key={row.node.id}
                  id={`${baseId}-node-${index}`}
                  role="treeitem"
                  aria-level={row.level}
                  aria-posinset={row.posInSet}
                  aria-setsize={row.setSize}
                  aria-expanded={row.isBranch ? isExpanded : undefined}
                  aria-selected={isSelected}
                  aria-busy={isLoading || undefined}
                  data-wii-tree-item=""
                  data-selected={isSelected ? '' : undefined}
                  data-focused={isFocused ? '' : undefined}
                  className="wii-tree-item"
                  style={{
                    position: 'absolute',
                    top: `${index * safeItemHeight}px`,
                    insetInline: 0,
                    height: `${safeItemHeight}px`,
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
                      aria-busy={isLoading || undefined}
                      aria-label={
                        hasError
                          ? text('retryLoad')
                          : isExpanded
                            ? text('collapseNode', row.node.label)
                            : text('expandNode', row.node.label)
                      }
                      title={hasError ? text('treeLoadFailed') : undefined}
                      onClick={e => {
                        e.stopPropagation()
                        void toggleExpand(row)
                      }}
                    >
                      {isLoading ? (
                        <span className="wii-tree-loading" aria-hidden="true">…</span>
                      ) : (
                        <span className="wii-tree-chevron" aria-hidden="true">
                          {hasError ? '!' : isExpanded ? '▾' : '▸'}
                        </span>
                      )}
                    </button>
                  ) : (
                    <span className="wii-tree-leaf-spacer" aria-hidden="true" />
                  )}
                  <span className="wii-tree-label">{row.node.label}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export type FileTreeProps = TreeProps

export function FileTree({ ariaLabel, ...props }: FileTreeProps) {
  const text = useText()
  return <Tree {...props} ariaLabel={ariaLabel ?? text('fileTreeLabel')} />
}
