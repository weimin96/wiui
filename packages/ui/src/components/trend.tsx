import type { ComponentPropsWithRef } from 'react'
import { cn } from './cn.js'
import { Sparkline } from './sparkline.js'

export type TrendDirection = 'up' | 'down' | 'flat' | 'auto'

export type TrendProps = ComponentPropsWithRef<'div'> & {
  label: string
  value: string | number
  /** Numeric percentage or absolute delta. */
  delta?: number
  deltaSuffix?: string
  direction?: TrendDirection
  /** When true, downward movement is styled as positive (e.g. latency or error rate). */
  invertColors?: boolean
  /** Optional series rendered as an inline Sparkline. */
  series?: readonly number[]
}

export function Trend({
  label,
  value,
  delta,
  deltaSuffix = '%',
  direction = 'auto',
  invertColors = false,
  series,
  className,
  ...props
}: TrendProps) {
  const resolvedDirection: 'up' | 'down' | 'flat' =
    direction !== 'auto'
      ? direction
      : delta === undefined || delta === 0
        ? 'flat'
        : delta > 0
          ? 'up'
          : 'down'

  const tone =
    resolvedDirection === 'flat'
      ? 'neutral'
      : (resolvedDirection === 'up') !== invertColors
        ? 'positive'
        : 'negative'

  const arrow = resolvedDirection === 'up' ? '▲' : resolvedDirection === 'down' ? '▼' : '•'

  return (
    <div
      {...props}
      data-wii-trend=""
      data-direction={resolvedDirection}
      data-tone={tone}
      className={cn('wii-trend', className)}
    >
      <div className="wii-trend-main">
        <span className="wii-trend-label">{label}</span>
        <div className="wii-trend-value-row">
          <strong className="wii-trend-value">{value}</strong>
          {delta !== undefined && (
            <span className="wii-trend-delta" data-tone={tone}>
              <span aria-hidden="true">{arrow}</span>
              {delta > 0 ? '+' : ''}
              {delta}
              {deltaSuffix}
            </span>
          )}
        </div>
      </div>
      {series && series.length > 0 && (
        <Sparkline
          data={series}
          width={84}
          height={28}
          tone={tone === 'neutral' ? 'primary' : tone}
          ariaLabel={`${label} trend`}
        />
      )}
    </div>
  )
}
