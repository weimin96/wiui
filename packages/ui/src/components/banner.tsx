import { useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'
import { useLocale } from './locale.js'

export type BannerTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export type BannerProps = Omit<ComponentPropsWithRef<'div'>, 'title'> & {
  tone?: BannerTone
  title?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  dismissible?: boolean
  onDismiss?: () => void
  sticky?: boolean
}

export function Banner({
  tone = 'info',
  title,
  icon,
  action,
  dismissible = false,
  onDismiss,
  sticky = false,
  className,
  children,
  ...props
}: BannerProps) {
  const [dismissed, setDismissed] = useState(false)
  const { messages } = useLocale()

  if (dismissed) return null

  return (
    <div
      {...props}
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      data-wii-banner=""
      data-tone={tone}
      data-sticky={sticky ? '' : undefined}
      className={cn('wii-banner', className)}
    >
      {icon && <span className="wii-banner-icon" aria-hidden="true">{icon}</span>}
      <div className="wii-banner-body">
        {title && <strong className="wii-banner-title">{title}</strong>}
        {children && <div className="wii-banner-content">{children}</div>}
      </div>
      {action && <div className="wii-banner-action">{action}</div>}
      {dismissible && (
        <button
          type="button"
          className="wii-banner-dismiss"
          aria-label={messages.close}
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
