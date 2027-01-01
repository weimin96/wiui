import { useMemo, type HTMLAttributes } from 'react'
import { cn } from './cn.js'

export interface NodeEditorNode {
  id: string
  title: string
  subtitle?: string
  x: number
  y: number
  inputs?: string[]
  outputs?: string[]
}

export interface NodeEditorEdge {
  id: string
  fromNode: string
  fromPort?: string
  toNode: string
  toPort?: string
}

export interface NodeEditorProps extends HTMLAttributes<HTMLDivElement> {
  nodes: NodeEditorNode[]
  edges: NodeEditorEdge[]
  selectedNodeId?: string
  width?: number
  height?: number
  onSelectNode?: (nodeId: string) => void
  onMoveNode?: (nodeId: string, pos: { x: number; y: number }) => void
}

export function NodeEditor({
  nodes,
  edges,
  selectedNodeId,
  width = 640,
  height = 320,
  onSelectNode,
  onMoveNode,
  className,
  ...rest
}: NodeEditorProps) {
  const nodeMap = useMemo(() => new Map(nodes.map(n => [n.id, n])), [nodes])

  return (
    <section className={cn('wii-node-editor', className)} aria-label="Node Editor" {...rest}>
      <svg className="wii-node-editor-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Node graph canvas">
        {edges.map(edge => {
          const from = nodeMap.get(edge.fromNode)
          const to = nodeMap.get(edge.toNode)
          if (!from || !to) return null
          const x1 = from.x + 152
          const y1 = from.y + 32
          const x2 = to.x
          const y2 = to.y + 32
          const mx = (x1 + x2) / 2
          return (
            <path
              key={edge.id}
              className="wii-node-editor-edge"
              d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
              fill="none"
            />
          )
        })}
        {nodes.map(node => {
          const selected = node.id === selectedNodeId
          return (
            <g
              key={node.id}
              className="wii-node-editor-node"
              data-selected={selected ? '' : undefined}
              transform={`translate(${node.x}, ${node.y})`}
              role="button"
              tabIndex={0}
              aria-label={node.title}
              onClick={() => onSelectNode?.(node.id)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectNode?.(node.id)
                } else if (onMoveNode && e.key === 'ArrowRight') {
                  e.preventDefault()
                  onMoveNode(node.id, { x: node.x + 16, y: node.y })
                } else if (onMoveNode && e.key === 'ArrowLeft') {
                  e.preventDefault()
                  onMoveNode(node.id, { x: Math.max(0, node.x - 16), y: node.y })
                } else if (onMoveNode && e.key === 'ArrowDown') {
                  e.preventDefault()
                  onMoveNode(node.id, { x: node.x, y: node.y + 16 })
                } else if (onMoveNode && e.key === 'ArrowUp') {
                  e.preventDefault()
                  onMoveNode(node.id, { x: node.x, y: Math.max(0, node.y - 16) })
                }
              }}
            >
              <rect width={152} height={64} rx={8} />
              <text x={12} y={24} className="wii-node-editor-title">
                {node.title}
              </text>
              {node.subtitle && (
                <text x={12} y={44} className="wii-node-editor-sub">
                  {node.subtitle}
                </text>
              )}
              <circle cx={0} cy={32} r={4} className="wii-node-editor-port" />
              <circle cx={152} cy={32} r={4} className="wii-node-editor-port" />
            </g>
          )
        })}
      </svg>
    </section>
  )
}
