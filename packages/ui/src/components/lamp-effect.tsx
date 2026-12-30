import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react'
import { cn } from './cn.js'

export type LampEffectTone = 'primary' | 'warm'

export type LampEffectProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode
  /** Turn the lamp on; toggling to true replays the entrance. */
  active?: boolean
  tone?: LampEffectTone
  durationMs?: number
  align?: 'center' | 'left'
}

export function LampEffect({
  children,
  active = true,
  tone = 'primary',
  durationMs = 1000,
  align = 'center',
  className,
  style,
  ...props
}: LampEffectProps) {
  return (
    <div
      {...props}
      data-wii-lamp=""
      data-active={active ? '' : undefined}
      data-tone={tone}
      data-align={align}
      className={cn('wii-lamp', className)}
      style={{ '--wii-lamp-duration': `${Math.max(200, durationMs)}ms`, ...style } as CSSProperties}
    >
      <div className="wii-lamp-stage" aria-hidden="true">
        <span className="wii-lamp-cone" />
        <span className="wii-lamp-beam" />
      </div>
      <div className="wii-lamp-content">{children}</div>
    </div>
  )
}
