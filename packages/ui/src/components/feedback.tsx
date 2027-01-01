import { useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger'

export type AlertProps = ComponentPropsWithRef<'div'> & {
  variant?: AlertVariant
  title?: ReactNode
  action?: ReactNode
  /** Show semantic icon by default; pass false to hide or a custom ReactNode. */
  icon?: ReactNode | boolean
  /** Allow dismissing the alert. */
  dismissible?: boolean
  dismissLabel?: string
  onDismiss?: () => void
}

function AlertGlyph({ variant }: { variant: AlertVariant }) {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {variant === 'success' && (
        <>
          <circle cx="9" cy="9" r="6.8" />
          <path d="m6.2 9.2 2 2 3.8-4.2" />
        </>
      )}
      {variant === 'warning' && (
        <>
          <path d="M9 2.6 16 15H2L9 2.6Z" />
          <path d="M9 7v3.6M9 12.8h.01" />
        </>
      )}
      {variant === 'danger' && (
        <>
          <circle cx="9" cy="9" r="6.8" />
          <path d="M9 5.8v4M9 12.2h.01" />
        </>
      )}
      {variant === 'info' && (
        <>
          <circle cx="9" cy="9" r="6.8" />
          <path d="M9 8.2v4.2M9 5.8h.01" />
        </>
      )}
    </svg>
  )
}

export function Alert({
  variant = 'info',
  title,
  action,
  icon = true,
  dismissible = false,
  dismissLabel,
  onDismiss,
  className,
  children,
  ...props
}: AlertProps) {
  const text = useText()
  const resolvedDismissLabel = dismissLabel ?? text('dismissAlert')
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null
  const isUrgent = variant === 'danger'
  return (
    <div
      {...props}
      role={isUrgent ? 'alert' : 'status'}
      data-wii-alert=""
      data-variant={variant}
      className={cn('wii-alert', className)}
    >
      {icon !== false && (
        <span className="wii-alert-icon" aria-hidden="true">
          {icon === true ? <AlertGlyph variant={variant} /> : icon}
        </span>
      )}
      <div className="wii-alert-body">
        {title && <strong className="wii-alert-title">{title}</strong>}
        {children && <div className="wii-alert-content">{children}</div>}
      </div>
      {action && <div className="wii-alert-action">{action}</div>}
      {dismissible && (
        <button
          type="button"
          className="wii-alert-dismiss"
          aria-label={resolvedDismissLabel}
          onClick={() => {
            setDismissed(true)
            onDismiss?.()
          }}
        >
          ×
        </button>
      )}
    </div>
  )
}

export type ProgressTone = 'primary' | 'success' | 'warning' | 'danger'

export type ProgressSegment = {
  value: number
  tone?: ProgressTone
  label?: string
}

export type ProgressProps = {
  value?: number
  max?: number
  tone?: ProgressTone
  /** Track thickness and radius in CSS pixels; invalid values use the preset. */
  thickness?: number
  radius?: number
  striped?: boolean
  segments?: ProgressSegment[]
  label?: string
  showValue?: boolean
  className?: string
}

export function Progress({
  value,
  max = 100,
  tone = 'primary',
  thickness,
  radius,
  striped = false,
  segments,
  label,
  showValue = false,
  className,
}: ProgressProps) {
  const text = useText()
  const resolvedLabel = label ?? text('progressLabel')
  const height = thickness !== undefined && Number.isFinite(thickness) && thickness > 0 ? thickness : undefined
  const borderRadius = radius !== undefined && Number.isFinite(radius) && radius >= 0 ? radius : undefined
  const safeMax = Math.max(1, max)
  const hasSegments = Boolean(segments && segments.length > 0)
  const segmentTotal = hasSegments
    ? segments!.reduce((sum, seg) => sum + Math.max(0, seg.value), 0)
    : 0
  const indeterminate = !hasSegments && value === undefined
  const clamped = indeterminate
    ? 0
    : Math.max(0, Math.min(safeMax, hasSegments ? segmentTotal : (value ?? 0)))
  const pct = Math.round((clamped / safeMax) * 100)

  return (
    <div
      className={cn('wii-progress-wrap', className)}
      data-wii-progress=""
      data-tone={tone}
      data-striped={striped ? '' : undefined}
    >
      <div
        role="progressbar"
        aria-label={resolvedLabel}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={indeterminate ? undefined : clamped}
        className="wii-progress-track"
        style={{ height, borderRadius }}
        data-indeterminate={indeterminate ? '' : undefined}
      >
        {hasSegments ? (
          segments!.map((seg, idx) => {
            const segPct = Math.max(0, Math.min(100, (seg.value / safeMax) * 100))
            return (
              <div
                key={seg.label ?? idx}
                className="wii-progress-fill"
                data-tone={seg.tone ?? tone}
                title={seg.label}
                style={{ width: `${segPct}%` }}
              />
            )
          })
        ) : (
          <div
            className="wii-progress-fill"
            data-tone={tone}
            style={{ width: indeterminate ? undefined : `${pct}%`, borderRadius }}
          />
        )}
      </div>
      {showValue && !indeterminate && <span className="wii-progress-value">{pct}%</span>}
    </div>
  )
}

export type SpinnerProps = {
  size?: 'sm' | 'md' | 'lg'
  label?: string
  className?: string
}

export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  const text = useText()
  return (
    <span
      role="status"
      aria-label={label ?? text('spinnerLoading')}
      data-wii-spinner-standalone=""
      data-size={size}
      className={cn('wii-spinner', className)}
    />
  )
}

export type SkeletonProps = ComponentPropsWithRef<'div'> & {
  width?: string | number
  height?: string | number
  circle?: boolean
  /** Render multiple stacked text lines (last line shortened to 70%). */
  lines?: number
  /** Optional loading gate: renders children when false, skeleton when true. */
  loading?: boolean
}

export function Skeleton({
  width = '100%',
  height = 16,
  circle = false,
  lines,
  loading,
  className,
  style,
  children,
  ...props
}: SkeletonProps) {
  if (loading === false) {
    return <>{children}</>
  }

  if (lines && lines > 1) {
    return (
      <div {...props} aria-hidden="true" data-wii-skeleton-group="" className={cn('wii-skeleton-group', className)}>
        {Array.from({ length: lines }, (_, idx) => (
          <div
            key={idx}
            data-wii-skeleton=""
            className="wii-skeleton"
            style={{
              width: idx === lines - 1 ? '70%' : typeof width === 'number' ? `${width}px` : width,
              height: typeof height === 'number' ? `${height}px` : height,
            }}
          />
        ))}
      </div>
    )
  }

  return (
    <div
      {...props}
      aria-hidden="true"
      data-wii-skeleton=""
      data-circle={circle ? '' : undefined}
      className={cn('wii-skeleton', className)}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
        ...style,
      }}
    />
  )
}

export type EmptyProps = {
  /** Optional decorative illustration. Do not put controls inside this slot. */
  icon?: ReactNode
  title: string
  description?: string
  variant?: 'initial' | 'filtered' | 'error'
  action?: ReactNode
  className?: string
}

export function Empty({
  icon,
  title,
  description,
  variant = 'initial',
  action,
  className,
}: EmptyProps) {
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      data-wii-empty=""
      data-variant={variant}
      className={cn('wii-empty', className)}
    >
      {icon != null && typeof icon !== 'boolean' && <span aria-hidden="true" className="wii-empty-icon">{icon}</span>}
      <strong className="wii-empty-title">{title}</strong>
      {description && <p className="wii-empty-description">{description}</p>}
      {action && <div className="wii-empty-action">{action}</div>}
    </div>
  )
}
