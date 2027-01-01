import { useState, type HTMLAttributes } from 'react'
import { cn } from './cn.js'

export interface MiniChartDatum {
  label: string
  value: number
}

export interface MiniChartProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  data: MiniChartDatum[]
  variant?: 'bar' | 'line'
  unit?: string
  height?: number
}

export function MiniChart({
  title = 'Mini Chart',
  data,
  variant = 'bar',
  unit = '',
  height = 120,
  className,
  ...rest
}: MiniChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const maxVal = Math.max(1, ...data.map(d => d.value))
  const width = Math.max(200, data.length * 40)
  const plotHeight = Math.max(40, height - 28)

  const hovered = hoverIdx !== null ? data[hoverIdx] : undefined

  return (
    <section className={cn('wii-mini-chart', className)} aria-label={title} {...rest}>
      <header className="wii-mini-chart-head">
        <strong className="wii-mini-chart-title">{title}</strong>
        <span className="wii-mini-chart-tooltip" aria-live="polite">
          {hovered ? `${hovered.label}: ${hovered.value}${unit}` : `${data.length} pts`}
        </span>
      </header>
      {data.length === 0 ? (
        <div className="wii-mini-chart-empty">No chart data</div>
      ) : (
        <svg className="wii-mini-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
          {variant === 'bar' ? (
            data.map((d, i) => {
              const barW = Math.max(12, width / data.length - 12)
              const x = i * (width / data.length) + 6
              const h = (d.value / maxVal) * plotHeight
              const y = plotHeight - h + 6
              return (
                <g
                  key={d.label}
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                >
                  <rect
                    className="wii-mini-chart-bar"
                    data-active={hoverIdx === i ? '' : undefined}
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(2, h)}
                    rx={3}
                  />
                  <text x={x + barW / 2} y={height - 4} textAnchor="middle" className="wii-mini-chart-axis">
                    {d.label}
                  </text>
                </g>
              )
            })
          ) : (
            <>
              <polyline
                className="wii-mini-chart-line"
                fill="none"
                points={data
                  .map((d, i) => {
                    const x = i * (width / Math.max(1, data.length - 1))
                    const y = plotHeight - (d.value / maxVal) * plotHeight + 6
                    return `${x},${y}`
                  })
                  .join(' ')}
              />
              {data.map((d, i) => {
                const x = i * (width / Math.max(1, data.length - 1))
                const y = plotHeight - (d.value / maxVal) * plotHeight + 6
                return (
                  <g
                    key={d.label}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                  >
                    <circle cx={x} cy={y} r={4} className="wii-mini-chart-dot" />
                    <text x={x} y={height - 4} textAnchor="middle" className="wii-mini-chart-axis">
                      {d.label}
                    </text>
                  </g>
                )
              })}
            </>
          )}
        </svg>
      )}
    </section>
  )
}
