import type { HTMLAttributes } from 'react'
import { cn } from './cn.js'

export interface ChartTooltipRow {
  id: string
  label: string
  value: string | number
  color?: string
}

export interface ChartTooltipProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  rows: ChartTooltipRow[]
  footer?: string
}

export function ChartTooltip({ title, rows, footer, className, ...rest }: ChartTooltipProps) {
  return (
    <div className={cn('wii-chart-tooltip', className)} role="status" aria-live="polite" {...rest}>
      {title && <div className="wii-chart-tooltip-title">{title}</div>}
      <ul className="wii-chart-tooltip-list">
        {rows.map(row => (
          <li key={row.id} className="wii-chart-tooltip-row">
            <span
              className="wii-chart-tooltip-dot"
              style={{ backgroundColor: row.color ?? 'var(--wii-primary)' }}
              aria-hidden="true"
            />
            <span className="wii-chart-tooltip-label">{row.label}</span>
            <strong className="wii-chart-tooltip-value">{row.value}</strong>
          </li>
        ))}
      </ul>
      {footer && <div className="wii-chart-tooltip-footer">{footer}</div>}
    </div>
  )
}
