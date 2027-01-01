import { useMemo, type ComponentPropsWithRef } from 'react'
import { cn } from './cn.js'

export type ConversationTreeNode = {
  id: string
  parentId: string | null
  role: 'user' | 'assistant' | 'system'
  label: string
  timestamp?: string
}

export type ConversationTreeProps = ComponentPropsWithRef<'section'> & {
  title?: string
  nodes: ConversationTreeNode[]
  activeNodeId?: string
  onSelectNode?: (id: string) => void
}

function computeActiveAncestors(
  nodes: ConversationTreeNode[],
  activeNodeId?: string,
): Set<string> {
  const byId = new Map(nodes.map(n => [n.id, n]))
  const set = new Set<string>()
  let cur = activeNodeId ? byId.get(activeNodeId) : undefined
  while (cur && !set.has(cur.id)) {
    set.add(cur.id)
    cur = cur.parentId ? byId.get(cur.parentId) : undefined
  }
  return set
}

export function ConversationTree({
  title = 'Conversation Branches',
  nodes,
  activeNodeId,
  onSelectNode,
  className,
  ...props
}: ConversationTreeProps) {
  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, ConversationTreeNode[]>()
    for (const node of nodes) {
      const list = map.get(node.parentId) ?? []
      list.push(node)
      map.set(node.parentId, list)
    }
    return map
  }, [nodes])

  const activePath = useMemo(
    () => computeActiveAncestors(nodes, activeNodeId),
    [nodes, activeNodeId],
  )

  const roots = childrenByParent.get(null) ?? []

  const renderBranch = (list: ConversationTreeNode[], depth: number) => (
    <ul role={depth === 0 ? 'tree' : 'group'} className="wii-conv-tree-list" data-depth={depth}>
      {list.map((node, index) => {
        const kids = childrenByParent.get(node.id) ?? []
        const isActive = node.id === activeNodeId
        const onActivePath = activePath.has(node.id)
        const isFork = list.length > 1

        return (
          <li
            key={node.id}
            role="treeitem"
            aria-selected={isActive}
            data-on-path={onActivePath ? '' : undefined}
            className="wii-conv-tree-item"
          >
            <button
              type="button"
              className="wii-conv-tree-btn"
              data-active={isActive ? '' : undefined}
              data-on-path={onActivePath ? '' : undefined}
              onClick={() => onSelectNode?.(node.id)}
            >
              <span className="wii-conv-tree-role" data-role={node.role}>
                {node.role}
              </span>
              {isFork && <span className="wii-conv-tree-branch-tag">v{index + 1}</span>}
              <span className="wii-conv-tree-label">{node.label}</span>
              {node.timestamp && <span className="wii-conv-tree-time">{node.timestamp}</span>}
            </button>
            {kids.length > 0 && renderBranch(kids, depth + 1)}
          </li>
        )
      })}
    </ul>
  )

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-conversation-tree=""
      className={cn('wii-conv-tree', className)}
    >
      <header className="wii-conv-tree-head">
        <strong>{title}</strong>
        <span className="wii-conv-tree-count">{nodes.length} nodes</span>
      </header>
      <div className="wii-conv-tree-body">
        {roots.length > 0 ? renderBranch(roots, 0) : <div className="wii-conv-tree-empty">No branches</div>}
      </div>
    </section>
  )
}
