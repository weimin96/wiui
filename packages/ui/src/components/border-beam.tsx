import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react'
import { cn } from './cn.js'

export type BorderBeamProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode
  /** Beam length as a fraction of the perimeter (0.1–0.9). */
  size?: number
  durationMs?: number
  delayMs?: number
  reverse?: boolean
  colorFrom?: string
  colorTo?: string
  /** Pause the beam without unmounting it. */
  paused?: boolean
}

export function BorderBeam({
  children,
  size = 0.28,
  durationMs = 6000,
  delayMs = 0,
  reverse = false,
  colorFrom,
  colorTo,
  paused = false,
  className,
  style,
  ...props
}: BorderBeamProps) {
  const fraction = Math.max(0.08, Math.min(0.9, size))
  return (
    <div
      {...props}
      data-wii-border-beam=""
      data-reverse={reverse ? '' : undefined}
      data-paused={paused ? '' : undefined}
      className={cn('wii-border-beam', className)}
      style={
        {
          '--wii-beam-arc': `${Math.round(fraction * 360)}deg`,
          '--wii-beam-duration': `${Math.max(600, durationMs)}ms`,
          '--wii-beam-delay': `-${Math.max(0, delayMs)}ms`,
          '--wii-beam-from': colorFrom,
          '--wii-beam-to': colorTo,
          ...style,
        } as CSSProperties
      }
    >
      {children}
      <span className="wii-border-beam-ring" aria-hidden="true" />
    </div>
  )
}
