import { useId, type ComponentPropsWithRef } from 'react'
import { cn } from './cn.js'

export type SparklineVariant = 'line' | 'area' | 'bar'
export type SparklineTone = 'primary' | 'positive' | 'negative' | 'auto'

export type SparklineProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  /** Ordered numeric series to plot. */
  data: readonly number[]
  width?: number
  height?: number
  variant?: SparklineVariant
  /** Color tone: 'auto' uses positive when last >= first, negative otherwise. Default 'auto'. */
  tone?: SparklineTone
  /** Display percentage delta from first to last point. */
  showDelta?: boolean
  ariaLabel?: string
}

export function Sparkline({
  data,
  width = 120,
  height = 32,
  variant = 'area',
  tone = 'auto',
  showDelta = false,
  ariaLabel = 'Trend sparkline',
  className,
  ...props
}: SparklineProps) {
  const gradId = `wii-spark-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const safeData = data.filter(n => Number.isFinite(n))
  const first = safeData[0] ?? 0
  const last = safeData[safeData.length - 1] ?? 0
  const delta = first !== 0 ? ((last - first) / Math.abs(first)) * 100 : 0
  const resolvedTone =
    tone === 'auto' ? (last >= first ? 'positive' : 'negative') : tone

  const strokeVar =
    resolvedTone === 'positive'
      ? 'var(--wii-data-positive, #14794e)'
      : resolvedTone === 'negative'
        ? 'var(--wii-data-negative, #b93b2f)'
        : 'var(--wii-chart-1, #0b7f63)'

  const pad = 2
  const innerW = Math.max(1, width - pad * 2)
  const innerH = Math.max(1, height - pad * 2)
  const min = safeData.length > 0 ? Math.min(...safeData) : 0
  const max = safeData.length > 0 ? Math.max(...safeData) : 0
  const span = max - min || 1

  const points = safeData.map((val, i) => {
    const x = safeData.length === 1 ? pad + innerW / 2 : pad + (i / (safeData.length - 1)) * innerW
    const y = pad + innerH - ((val - min) / span) * innerH
    return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), val }
  })

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`)
    .join(' ')
  const areaPath =
    points.length > 0
      ? `${linePath} L${points[points.length - 1]!.x} ${height - pad} L${points[0]!.x} ${height - pad} Z`
      : ''

  const barStep = safeData.length > 0 ? innerW / safeData.length : innerW
  const barWidth = Math.max(2, barStep * 0.72)

  return (
    <div
      {...props}
      data-wii-sparkline=""
      data-tone={resolvedTone}
      data-variant={variant}
      className={cn('wii-sparkline', className)}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="wii-sparkline-svg"
      >
        {variant === 'area' && (
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeVar} stopOpacity="0.26" />
              <stop offset="100%" stopColor={strokeVar} stopOpacity="0.02" />
            </linearGradient>
          </defs>
        )}

        {variant === 'bar'
          ? points.map((p, idx) => {
              const barH = Math.max(2, height - pad - p.y)
              const x = pad + idx * barStep + (barStep - barWidth) / 2
              return (
                <rect
                  key={idx}
                  x={Number(x.toFixed(2))}
                  y={Number((height - pad - barH).toFixed(2))}
                  width={Number(barWidth.toFixed(2))}
                  height={Number(barH.toFixed(2))}
                  rx={1.5}
                  fill={strokeVar}
                />
              )
            })
          : points.length > 0 && (
              <>
                {variant === 'area' && <path d={areaPath} fill={`url(#${gradId})`} />}
                <path
                  d={linePath}
                  fill="none"
                  stroke={strokeVar}
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
      </svg>

      {showDelta && safeData.length >= 2 && (
        <span className="wii-sparkline-delta" data-tone={resolvedTone}>
          {delta >= 0 ? '+' : ''}
          {delta.toFixed(1)}%
        </span>
      )}
    </div>
  )
}
