import type { HTMLAttributes } from 'react'
import { cn } from './cn.js'

export interface ChartLegendItem {
  id: string
  label: string
  color?: string
  value?: string
  hidden?: boolean
}

export interface ChartLegendProps extends HTMLAttributes<HTMLDivElement> {
  items: ChartLegendItem[]
  orientation?: 'horizontal' | 'vertical'
  onToggleSeries?: (id: string, hidden: boolean) => void
}

export function ChartLegend({
  items,
  orientation = 'horizontal',
  onToggleSeries,
  className,
  ...rest
}: ChartLegendProps) {
  return (
    <div
      className={cn('wii-chart-legend', className)}
      data-orientation={orientation}
      role="group"
      aria-label="Chart Legend"
      {...rest}
    >
      {items.map(item => {
        const hidden = Boolean(item.hidden)
        return (
          <button
            key={item.id}
            type="button"
            className="wii-chart-legend-item"
            data-hidden={hidden ? '' : undefined}
            aria-pressed={!hidden}
            onClick={() => onToggleSeries?.(item.id, !hidden)}
          >
            <span
              className="wii-chart-legend-swatch"
              style={{ backgroundColor: item.color ?? 'var(--wii-primary)' }}
              aria-hidden="true"
            />
            <span className="wii-chart-legend-label">{item.label}</span>
            {item.value !== undefined && <span className="wii-chart-legend-value">{item.value}</span>}
          </button>
        )
      })}
    </div>
  )
}
