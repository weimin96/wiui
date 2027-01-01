import type { HTMLAttributes } from 'react'
import { cn } from './cn.js'

export interface CanvasToolItem {
  id: string
  label: string
  shortcut?: string
  disabled?: boolean
}

export interface CanvasToolbarProps extends HTMLAttributes<HTMLDivElement> {
  tools: CanvasToolItem[]
  activeToolId?: string
  zoomPercent?: number
  snapToGrid?: boolean
  onSelectTool?: (toolId: string) => void
  onZoomIn?: () => void
  onZoomOut?: () => void
  onFitView?: () => void
  onToggleSnap?: (next: boolean) => void
}

export function CanvasToolbar({
  tools,
  activeToolId,
  zoomPercent = 100,
  snapToGrid = true,
  onSelectTool,
  onZoomIn,
  onZoomOut,
  onFitView,
  onToggleSnap,
  className,
  ...rest
}: CanvasToolbarProps) {
  return (
    <div className={cn('wii-canvas-toolbar', className)} role="toolbar" aria-label="Canvas Toolbar" {...rest}>
      <div className="wii-canvas-toolbar-group">
        {tools.map(tool => {
          const active = tool.id === activeToolId
          return (
            <button
              key={tool.id}
              type="button"
              className="wii-canvas-toolbar-btn"
              data-active={active ? '' : undefined}
              aria-pressed={active}
              disabled={tool.disabled}
              title={tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
              onClick={() => onSelectTool?.(tool.id)}
            >
              {tool.label}
            </button>
          )
        })}
      </div>
      <div className="wii-canvas-toolbar-sep" aria-hidden="true" />
      <div className="wii-canvas-toolbar-group">
        {onZoomOut && (
          <button type="button" className="wii-canvas-toolbar-btn" aria-label="Zoom out" onClick={onZoomOut}>
            −
          </button>
        )}
        <span className="wii-canvas-toolbar-zoom">{Math.round(zoomPercent)}%</span>
        {onZoomIn && (
          <button type="button" className="wii-canvas-toolbar-btn" aria-label="Zoom in" onClick={onZoomIn}>
            +
          </button>
        )}
        {onFitView && (
          <button type="button" className="wii-canvas-toolbar-btn" onClick={onFitView}>
            Fit
          </button>
        )}
        {onToggleSnap && (
          <button
            type="button"
            className="wii-canvas-toolbar-btn"
            data-active={snapToGrid ? '' : undefined}
            aria-pressed={snapToGrid}
            onClick={() => onToggleSnap(!snapToGrid)}
          >
            Snap
          </button>
        )}
      </div>
    </div>
  )
}
