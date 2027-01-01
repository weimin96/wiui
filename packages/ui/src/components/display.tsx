import { Children, isValidElement, useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type SemanticTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'

export type BadgeProps = ComponentPropsWithRef<'span'> & {
  tone?: SemanticTone
  variant?: 'subtle' | 'solid' | 'outline' | 'plain'
  size?: 'sm' | 'md'
  dot?: boolean
}

export function Badge({
  tone = 'neutral',
  variant = 'subtle',
  size = 'md',
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      {...props}
      data-wii-badge=""
      data-tone={tone}
      data-variant={variant}
      data-size={size}
      className={cn('wii-badge', className)}
    >
      {dot && <span className="wii-badge-dot" aria-hidden="true" />}
      {children}
    </span>
  )
}

export type TagProps = ComponentPropsWithRef<'span'> & {
  tone?: SemanticTone
  icon?: ReactNode
  selected?: boolean
  onSelect?: (selected: boolean) => void
  disabled?: boolean
  removable?: boolean
  removeLabel?: string
  onRemove?: () => void
}

export function Tag({
  tone = 'neutral',
  icon,
  selected,
  onSelect,
  disabled = false,
  removable = false,
  removeLabel,
  onRemove,
  className,
  children,
  ...props
}: TagProps) {
  const text = useText()
  const resolvedRemoveLabel = removeLabel ?? text('removeTag')
  const selectable = selected !== undefined || Boolean(onSelect)
  return (
    <span
      {...props}
      data-wii-tag=""
      data-tone={tone}
      data-selected={selected ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-tag', className)}
    >
      {selectable ? (
        <button
          type="button"
          className="wii-tag-select"
          aria-pressed={Boolean(selected)}
          disabled={disabled}
          onClick={() => onSelect?.(!selected)}
        >
          {icon && <span className="wii-tag-icon" aria-hidden="true">{icon}</span>}
          <span className="wii-tag-label">{children}</span>
        </button>
      ) : (
        <>
          {icon && <span className="wii-tag-icon" aria-hidden="true">{icon}</span>}
          <span className="wii-tag-label">{children}</span>
        </>
      )}
      {removable && (
        <button
          type="button"
          className="wii-tag-remove"
          aria-label={resolvedRemoveLabel}
          disabled={disabled}
          onClick={() => onRemove?.()}
        >
          ×
        </button>
      )}
    </span>
  )
}

export type AvatarStatus = 'online' | 'offline' | 'busy' | 'away'

export type AvatarProps = {
  src?: string
  alt: string
  /** Treat a repeated icon beside an existing text label as decorative. */
  decorative?: boolean
  fallback?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  shape?: 'circle' | 'rounded'
  status?: AvatarStatus
  className?: string
}

export function Avatar({
  src,
  alt,
  decorative = false,
  fallback,
  size = 'md',
  shape = 'circle',
  status,
  className,
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(src) && failedSrc !== src
  const initials =
    fallback ??
    alt
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(s => s[0] ?? '')
      .join('')
      .toUpperCase()

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : alt}
      aria-hidden={decorative || undefined}
      data-wii-avatar=""
      data-size={size}
      data-shape={shape}
      className={cn('wii-avatar', className)}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          className="wii-avatar-img"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <span className="wii-avatar-fallback" aria-hidden="true">
          {initials}
        </span>
      )}
      {status && (
        <span
          className="wii-avatar-status"
          data-status={status}
          aria-hidden="true"
        />
      )}
    </span>
  )
}

export type AvatarGroupProps = ComponentPropsWithRef<'div'> & {
  max?: number
  size?: 'sm' | 'md' | 'lg'
}

export function AvatarGroup({
  max,
  size = 'md',
  className,
  children,
  ...props
}: AvatarGroupProps) {
  const text = useText()
  const items = Children.toArray(children).filter(isValidElement)
  const visible = max !== undefined && items.length > max ? items.slice(0, max) : items
  const overflow = max !== undefined && items.length > max ? items.length - max : 0

  return (
    <div
      {...props}
      role="group"
      data-wii-avatar-group=""
      data-size={size}
      className={cn('wii-avatar-group', className)}
    >
      {visible}
      {overflow > 0 && (
        <span className="wii-avatar wii-avatar-overflow" data-size={size} aria-label={text('morePeople', overflow)}>
          <span className="wii-avatar-fallback" aria-hidden="true">+{overflow}</span>
        </span>
      )}
    </div>
  )
}
