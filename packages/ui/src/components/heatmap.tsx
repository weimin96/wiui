import { useState, type ComponentPropsWithRef } from 'react'
import { cn } from './cn.js'

export type HeatmapCellSelection = {
  rowIndex: number
  colIndex: number
  rowLabel: string
  colLabel: string
  value: number
}

export type HeatmapProps = ComponentPropsWithRef<'section'> & {
  title?: string
  rows: string[]
  columns: string[]
  values: number[][]
  min?: number
  max?: number
  emptyText?: string
  onCellSelect?: (cell: HeatmapCellSelection) => void
}

export function Heatmap({
  title = 'Heatmap',
  rows,
  columns,
  values,
  min: propMin,
  max: propMax,
  emptyText = 'No heatmap data',
  onCellSelect,
  className,
  ...props
}: HeatmapProps) {
  const [selected, setSelected] = useState<HeatmapCellSelection | null>(null)

  const flat = values.flat().filter(n => Number.isFinite(n))
  const min = propMin ?? (flat.length > 0 ? Math.min(...flat) : 0)
  const max = propMax ?? (flat.length > 0 ? Math.max(...flat) : 1)
  const span = max - min || 1

  const isEmpty = rows.length === 0 || columns.length === 0 || flat.length === 0

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-heatmap=""
      className={cn('wii-heatmap', className)}
    >
      <header className="wii-heatmap-head">
        <strong>{title}</strong>
        {selected && (
          <span className="wii-heatmap-selected" role="status">
            {selected.rowLabel} / {selected.colLabel}: {selected.value}
          </span>
        )}
      </header>

      {isEmpty ? (
        <div className="wii-heatmap-empty">{emptyText}</div>
      ) : (
        <div
          className="wii-heatmap-grid"
          role="grid"
          aria-label={title}
          style={{ gridTemplateColumns: `minmax(64px, auto) repeat(${columns.length}, minmax(28px, 1fr))` }}
        >
          <div role="row" className="wii-heatmap-row-group" style={{ display: 'contents' }}>
            <div className="wii-heatmap-corner" role="columnheader" aria-label="Row" />
            {columns.map(col => (
              <div key={col} role="columnheader" className="wii-heatmap-col-label">
                {col}
              </div>
            ))}
          </div>
          {rows.map((rowLabel, rIdx) => (
            <div key={rowLabel} role="row" className="wii-heatmap-row-group" style={{ display: 'contents' }}>
              <div role="rowheader" className="wii-heatmap-row-label">
                {rowLabel}
              </div>
              {columns.map((colLabel, cIdx) => {
                const raw = values[rIdx]?.[cIdx] ?? 0
                const ratio = Math.max(0, Math.min(1, (raw - min) / span))
                const highIntensity = ratio >= 0.5
                const pct = highIntensity
                  ? Math.round(92 + (ratio - 0.5) * 16)
                  : Math.round(8 + ratio * 36)
                const isSelected = selected?.rowIndex === rIdx && selected?.colIndex === cIdx
                return (
                  <button
                    key={`${rIdx}-${cIdx}`}
                    type="button"
                    role="gridcell"
                    aria-label={`${rowLabel} ${colLabel}: ${raw}`}
                    aria-selected={isSelected}
                    className="wii-heatmap-cell"
                    data-selected={isSelected ? '' : undefined}
                    style={{
                      background: highIntensity
                        ? `color-mix(in srgb, var(--wii-primary-active, #085c47) ${pct}%, var(--wii-surface-sunken, #f1f2ef))`
                        : `color-mix(in srgb, var(--wii-chart-1, #0b7f63) ${pct}%, var(--wii-surface-sunken, #f1f2ef))`,
                      color: highIntensity ? 'var(--wii-on-primary, #ffffff)' : 'var(--wii-text)',
                    }}
                    onClick={() => {
                      const info: HeatmapCellSelection = {
                        rowIndex: rIdx,
                        colIndex: cIdx,
                        rowLabel,
                        colLabel,
                        value: raw,
                      }
                      setSelected(info)
                      onCellSelect?.(info)
                    }}
                  >
                    {raw}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
