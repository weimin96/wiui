import type { CSSProperties, ReactNode } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type ProgressRingTone = 'primary' | 'success' | 'warning' | 'danger'

export type ProgressRingProps = {
  /** Current progress value; optional when indeterminate. */
  value?: number
  max?: number
  size?: number
  thickness?: number
  label?: string
  showValue?: boolean
  tone?: ProgressRingTone
  indeterminate?: boolean
  className?: string
  children?: ReactNode
}

export function ProgressRing({
  value = 0,
  max = 100,
  size = 56,
  thickness = 6,
  label,
  showValue = true,
  tone = 'primary',
  indeterminate = false,
  className,
  children,
}: ProgressRingProps) {
  const text = useText()
  const resolvedLabel = label ?? text('progressLabel')
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100
  const safeSize = Math.max(24, Number.isFinite(size) ? size : 56)
  const safeThickness = Math.max(2, Number.isFinite(thickness) ? thickness : 6)
  const clamped = Math.max(0, Math.min(safeMax, Number.isFinite(value) ? value : 0))
  const ratio = indeterminate ? 0 : clamped / safeMax
  const percent = Math.round(ratio * 100)
  const stroke = safeThickness * (48 / safeSize)
  const radius = (48 - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dashArray = indeterminate
    ? `${(circumference * 0.26).toFixed(2)} ${circumference.toFixed(2)}`
    : `${(circumference * ratio).toFixed(2)} ${circumference.toFixed(2)}`

  return (
    <div
      role="progressbar"
      aria-label={resolvedLabel}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={indeterminate ? undefined : clamped}
      aria-valuetext={indeterminate ? text('statusInProgress') : undefined}
      data-wii-progress-ring=""
      data-tone={tone}
      data-indeterminate={indeterminate ? '' : undefined}
      className={cn('wii-progress-ring', className)}
      style={{ '--wii-ring-size': `${safeSize}px` } as CSSProperties}
    >
      <svg
        className="wii-progress-ring-svg"
        viewBox="0 0 48 48"
        width={safeSize}
        height={safeSize}
        aria-hidden="true"
        focusable="false"
      >
        <circle
          className="wii-progress-ring-track"
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className="wii-progress-ring-value"
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={dashArray}
          transform="rotate(-90 24 24)"
        />
      </svg>
      {(children !== undefined || showValue) && (
        <span className="wii-progress-ring-center" aria-hidden="true">
          {children ?? (indeterminate ? '' : `${percent}%`)}
        </span>
      )}
    </div>
  )
}
