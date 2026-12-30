import type { ComponentPropsWithRef, CSSProperties } from 'react'
import { cn } from './cn.js'

export type TextureCardProps = ComponentPropsWithRef<'div'> & {
  /** Slight lift and ring highlight on pointer hover. */
  interactive?: boolean
  /** Grain layer opacity from 0 to 1. */
  grain?: number
}

export function TextureCard({
  interactive = false,
  grain = 0.5,
  className,
  style,
  children,
  ...props
}: TextureCardProps) {
  return (
    <div
      {...props}
      data-wii-texture-card=""
      data-interactive={interactive ? '' : undefined}
      className={cn('wii-texture-card', className)}
      style={
        {
          '--wii-texture-opacity': `${Math.max(0, Math.min(1, grain))}`,
          ...style,
        } as CSSProperties
      }
    >
      <div className="wii-texture-card-content">{children}</div>
    </div>
  )
}
