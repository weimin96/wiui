import { useState, type ComponentPropsWithRef } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Badge } from './display.js'

export type ToolCallTreeStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'

export type ToolCallTreeNode = {
  id: string
  name: string
  status: ToolCallTreeStatus
  durationMs?: number
  summary?: string
  parallel?: boolean
  output?: string
  error?: string
  children?: ToolCallTreeNode[]
}

export type ToolCallTreeProps = ComponentPropsWithRef<'section'> & {
  title?: string
  nodes: ToolCallTreeNode[]
  defaultExpandedIds?: string[]
  onCancelNode?: (nodeId: string) => void
  onSelectNode?: (nodeId: string) => void
}

function collectAllIds(nodes: ToolCallTreeNode[]): string[] {
  const ids: string[] = []
  const visit = (list: ToolCallTreeNode[]) => {
    for (const node of list) {
      ids.push(node.id)
      if (node.children?.length) visit(node.children)
    }
  }
  visit(nodes)
  return ids
}

function countStatuses(nodes: ToolCallTreeNode[]): { total: number; running: number; failed: number } {
  let total = 0
  let running = 0
  let failed = 0
  const visit = (list: ToolCallTreeNode[]) => {
    for (const n of list) {
      total += 1
      if (n.status === 'running') running += 1
      if (n.status === 'failed') failed += 1
      if (n.children?.length) visit(n.children)
    }
  }
  visit(nodes)
  return { total, running, failed }
}

export function ToolCallTree({
  title = 'Tool Call Tree',
  nodes,
  defaultExpandedIds,
  onCancelNode,
  onSelectNode,
  className,
  ...props
}: ToolCallTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(defaultExpandedIds ?? collectAllIds(nodes)),
  )

  const stats = countStatuses(nodes)

  const toggle = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const expandAll = () => setExpanded(new Set(collectAllIds(nodes)))
  const collapseAll = () => setExpanded(new Set())

  const renderNodes = (list: ToolCallTreeNode[], depth: number) => (
    <ul role={depth === 0 ? 'tree' : 'group'} className="wii-tool-tree-list" data-depth={depth}>
      {list.map(node => {
        const hasChildren = Boolean(node.children && node.children.length > 0)
        const hasDetails = Boolean(node.output || node.error)
        const isExpandable = hasChildren || hasDetails
        const isExpanded = expanded.has(node.id)

        return (
          <li
            key={node.id}
            role="treeitem"
            aria-expanded={isExpandable ? isExpanded : undefined}
            aria-selected={false}
            data-status={node.status}
            data-parallel={node.parallel ? '' : undefined}
            className="wii-tool-tree-item"
          >
            <div className="wii-tool-tree-row">
              {isExpandable ? (
                <button
                  type="button"
                  className="wii-tool-tree-toggle"
                  aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
                  onClick={() => toggle(node.id)}
                >
                  {isExpanded ? '▾' : '▸'}
                </button>
              ) : (
                <span className="wii-tool-tree-spacer" aria-hidden="true" />
              )}

              <button
                type="button"
                className="wii-tool-tree-node-btn"
                onClick={() => onSelectNode?.(node.id)}
              >
                <span className="wii-tool-tree-name">{node.name}</span>
                {node.parallel && <span className="wii-tool-tree-parallel">parallel</span>}
                {node.summary && <span className="wii-tool-tree-summary">{node.summary}</span>}
              </button>

              <span className="wii-tool-tree-meta">
                <Badge
                  size="sm"
                  tone={node.status === 'completed' ? 'success' : node.status === 'failed' ? 'danger' : node.status === 'running' ? 'primary' : 'neutral'}
                  className="wii-status-pill"
                  data-status={node.status}
                >
                  {node.status}
                </Badge>
                {node.durationMs !== undefined && <span>{node.durationMs}ms</span>}
                {node.status === 'running' && onCancelNode && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => onCancelNode(node.id)}
                  >
                    Cancel
                  </Button>
                )}
              </span>
            </div>

            {isExpanded && node.error && (
              <p role="alert" className="wii-tool-tree-error">
                {node.error}
              </p>
            )}
            {isExpanded && node.output && (
              <pre className="wii-tool-tree-output">{node.output}</pre>
            )}
            {isExpanded && hasChildren && renderNodes(node.children!, depth + 1)}
          </li>
        )
      })}
    </ul>
  )

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-tool-call-tree=""
      className={cn('wii-tool-tree', className)}
    >
      <header className="wii-tool-tree-head">
        <div className="wii-tool-tree-title-row">
          <strong>{title}</strong>
          <span className="wii-tool-tree-stats">
            {stats.total} calls
            {stats.running > 0 ? ` · ${stats.running} running` : ''}
            {stats.failed > 0 ? ` · ${stats.failed} failed` : ''}
          </span>
        </div>
        <div className="wii-tool-tree-controls">
          <Button type="button" size="xs" variant="ghost" onClick={expandAll}>
            Expand all
          </Button>
          <Button type="button" size="xs" variant="ghost" onClick={collapseAll}>
            Collapse all
          </Button>
        </div>
      </header>
      <div className="wii-tool-tree-body">{renderNodes(nodes, 0)}</div>
    </section>
  )
}
