import { useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'

export type SemanticTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'

export type BadgeProps = ComponentPropsWithRef<'span'> & {
  tone?: SemanticTone
}

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      {...props}
      data-wii-badge=""
      data-tone={tone}
      className={cn('wii-badge', className)}
    />
  )
}

export type TagProps = ComponentPropsWithRef<'span'> & {
  tone?: SemanticTone
  removable?: boolean
  removeLabel?: string
  onRemove?: () => void
}

export function Tag({
  tone = 'neutral',
  removable = false,
  removeLabel = '移除标签',
  onRemove,
  className,
  children,
  ...props
}: TagProps) {
  return (
    <span
      {...props}
      data-wii-tag=""
      data-tone={tone}
      className={cn('wii-tag', className)}
    >
      <span className="wii-tag-label">{children}</span>
      {removable && (
        <button
          type="button"
          className="wii-tag-remove"
          aria-label={removeLabel}
          onClick={() => onRemove?.()}
        >
          ×
        </button>
      )}
    </span>
  )
}

export type AvatarProps = {
  src?: string
  alt: string
  fallback?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function Avatar({ src, alt, fallback, size = 'md', className }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const showImage = Boolean(src) && !imgFailed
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
      role="img"
      aria-label={alt}
      data-wii-avatar=""
      data-size={size}
      className={cn('wii-avatar', className)}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          className="wii-avatar-img"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="wii-avatar-fallback" aria-hidden="true">
          {initials}
        </span>
      )}
    </span>
  )
}
