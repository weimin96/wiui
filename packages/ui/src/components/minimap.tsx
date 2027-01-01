import { useMemo, type HTMLAttributes, type MouseEvent } from 'react'
import { cn } from './cn.js'

export interface MiniMapRect {
  x: number
  y: number
  width: number
  height: number
}

export interface MiniMapNode extends MiniMapRect {
  id: string
  tone?: 'default' | 'primary' | 'warning' | 'danger'
  selected?: boolean
}

export interface MiniMapProps extends HTMLAttributes<HTMLDivElement> {
  nodes: MiniMapNode[]
  viewport: MiniMapRect
  bounds?: MiniMapRect
  width?: number
  height?: number
  label?: string
  onViewportChange?: (next: MiniMapRect) => void
}

export function MiniMap({
  nodes,
  viewport,
  bounds,
  width = 220,
  height = 140,
  label = 'Workspace MiniMap',
  onViewportChange,
  className,
  ...rest
}: MiniMapProps) {
  const computedBounds = useMemo<MiniMapRect>(() => {
    if (bounds) return bounds
    let minX = viewport.x
    let minY = viewport.y
    let maxX = viewport.x + viewport.width
    let maxY = viewport.y + viewport.height
    for (const node of nodes) {
      minX = Math.min(minX, node.x)
      minY = Math.min(minY, node.y)
      maxX = Math.max(maxX, node.x + node.width)
      maxY = Math.max(maxY, node.y + node.height)
    }
    const padX = Math.max(20, (maxX - minX) * 0.08)
    const padY = Math.max(20, (maxY - minY) * 0.08)
    return {
      x: minX - padX,
      y: minY - padY,
      width: Math.max(1, maxX - minX + padX * 2),
      height: Math.max(1, maxY - minY + padY * 2),
    }
  }, [bounds, nodes, viewport])

  const handleClick = (event: MouseEvent<SVGSVGElement>) => {
    if (!onViewportChange) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const relX = (event.clientX - rect.left) / rect.width
    const relY = (event.clientY - rect.top) / rect.height
    const worldX = computedBounds.x + relX * computedBounds.width
    const worldY = computedBounds.y + relY * computedBounds.height
    onViewportChange({
      ...viewport,
      x: Math.round(worldX - viewport.width / 2),
      y: Math.round(worldY - viewport.height / 2),
    })
  }

  return (
    <div className={cn('wii-minimap', className)} role="region" aria-label={label} {...rest}>
      <svg
        className="wii-minimap-svg"
        width={width}
        height={height}
        viewBox={`${computedBounds.x} ${computedBounds.y} ${computedBounds.width} ${computedBounds.height}`}
        onClick={handleClick}
        role="img"
        aria-label={label}
      >
        {nodes.map(node => (
          <rect
            key={node.id}
            className="wii-minimap-node"
            data-tone={node.tone ?? 'default'}
            data-selected={node.selected ? '' : undefined}
            x={node.x}
            y={node.y}
            width={Math.max(4, node.width)}
            height={Math.max(4, node.height)}
            rx={4}
          />
        ))}
        <rect
          className="wii-minimap-viewport"
          x={viewport.x}
          y={viewport.y}
          width={Math.max(4, viewport.width)}
          height={Math.max(4, viewport.height)}
          rx={4}
        />
      </svg>
    </div>
  )
}
