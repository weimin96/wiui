import { useMemo, type HTMLAttributes } from 'react'
import { cn } from './cn.js'

export type AgentGraphStatus = 'idle' | 'running' | 'completed' | 'failed' | 'blocked'

export interface AgentGraphNode {
  id: string
  label: string
  role?: string
  status: AgentGraphStatus
  x?: number
  y?: number
}

export interface AgentGraphEdge {
  id: string
  from: string
  to: string
  label?: string
}

export interface AgentGraphProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  nodes: AgentGraphNode[]
  edges: AgentGraphEdge[]
  selectedNodeId?: string
  onSelectNode?: (node: AgentGraphNode) => void
}

export function AgentGraph({
  title = 'Agent Task Graph',
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
  className,
  ...rest
}: AgentGraphProps) {
  const positioned = useMemo(() => {
    return nodes.map((node, index) => ({
      ...node,
      px: node.x ?? 24 + (index % 3) * 190,
      py: node.y ?? 24 + Math.floor(index / 3) * 100,
    }))
  }, [nodes])

  const nodeById = useMemo(() => new Map(positioned.map(n => [n.id, n])), [positioned])

  const viewWidth = Math.max(420, ...positioned.map(n => n.px + 180))
  const viewHeight = Math.max(180, ...positioned.map(n => n.py + 88))

  return (
    <section className={cn('wii-agent-graph', className)} aria-label={title} {...rest}>
      <header className="wii-agent-graph-head">
        <strong>{title}</strong>
        <span className="wii-agent-graph-meta">
          {nodes.length} agents · {edges.length} links
        </span>
      </header>
      <div className="wii-agent-graph-canvas">
        <svg
          className="wii-agent-graph-svg"
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          role="img"
          aria-label={title}
        >
          {edges.map(edge => {
            const from = nodeById.get(edge.from)
            const to = nodeById.get(edge.to)
            if (!from || !to) return null
            const x1 = from.px + 150
            const y1 = from.py + 28
            const x2 = to.px
            const y2 = to.py + 28
            const mx = (x1 + x2) / 2
            return (
              <g key={edge.id} className="wii-agent-graph-edge">
                <path d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`} fill="none" />
                {edge.label && (
                  <text x={mx} y={(y1 + y2) / 2 - 6} textAnchor="middle" className="wii-agent-graph-edge-label">
                    {edge.label}
                  </text>
                )}
              </g>
            )
          })}
          {positioned.map(node => {
            const selected = node.id === selectedNodeId
            return (
              <g
                key={node.id}
                className="wii-agent-graph-node"
                data-status={node.status}
                data-selected={selected ? '' : undefined}
                transform={`translate(${node.px}, ${node.py})`}
                role="button"
                tabIndex={0}
                aria-label={`${node.label} (${node.status})`}
                onClick={() => onSelectNode?.(node)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectNode?.(node)
                  }
                }}
              >
                <rect width={150} height={56} rx={8} />
                <text x={12} y={24} className="wii-agent-graph-node-label">
                  {node.label}
                </text>
                <text x={12} y={42} className="wii-agent-graph-node-role">
                  {node.role ?? node.status}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}
