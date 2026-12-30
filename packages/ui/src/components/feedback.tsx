import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cn } from './cn.js'

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger'

export type AlertProps = ComponentPropsWithRef<'div'> & {
  variant?: AlertVariant
  title?: ReactNode
  action?: ReactNode
}

export function Alert({
  variant = 'info',
  title,
  action,
  className,
  children,
  ...props
}: AlertProps) {
  const isUrgent = variant === 'danger'
  return (
    <div
      {...props}
      role={isUrgent ? 'alert' : 'status'}
      data-wii-alert=""
      data-variant={variant}
      className={cn('wii-alert', className)}
    >
      <div className="wii-alert-body">
        {title && <strong className="wii-alert-title">{title}</strong>}
        {children && <div className="wii-alert-content">{children}</div>}
      </div>
      {action && <div className="wii-alert-action">{action}</div>}
    </div>
  )
}

export type ProgressProps = {
  value?: number
  max?: number
  label?: string
  showValue?: boolean
  className?: string
}

export function Progress({
  value,
  max = 100,
  label = '进度',
  showValue = false,
  className,
}: ProgressProps) {
  const indeterminate = value === undefined
  const safeMax = Math.max(1, max)
  const clamped = indeterminate ? 0 : Math.max(0, Math.min(safeMax, value))
  const pct = Math.round((clamped / safeMax) * 100)

  return (
    <div className={cn('wii-progress-wrap', className)} data-wii-progress="">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={indeterminate ? undefined : clamped}
        className="wii-progress-track"
        data-indeterminate={indeterminate ? '' : undefined}
      >
        <div
          className="wii-progress-fill"
          style={indeterminate ? undefined : { width: `${pct}%` }}
        />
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

export function Spinner({ size = 'md', label = '加载中', className }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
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
}

export function Skeleton({
  width = '100%',
  height = 16,
  circle = false,
  className,
  style,
  ...props
}: SkeletonProps) {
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
  title: string
  description?: string
  variant?: 'initial' | 'filtered' | 'error'
  action?: ReactNode
  className?: string
}

export function Empty({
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
      <strong className="wii-empty-title">{title}</strong>
      {description && <p className="wii-empty-description">{description}</p>}
      {action && <div className="wii-empty-action">{action}</div>}
    </div>
  )
}
