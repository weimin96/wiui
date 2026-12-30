import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react'
import { cn } from './cn.js'

export type OrbitingCirclesProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode
  /** Orbit radius in CSS pixels. */
  radius?: number
  showPath?: boolean
}

export type OrbitingCirclesItemProps = {
  children: ReactNode
  durationMs?: number
  delayMs?: number
  reverse?: boolean
  startAngle?: number
  className?: string
}

function OrbitingCirclesRoot({
  children,
  radius = 120,
  showPath = true,
  className,
  style,
  ...props
}: OrbitingCirclesProps) {
  return (
    <div
      {...props}
      role="group"
      data-wii-orbiting-circles=""
      className={cn('wii-orbiting-circles', className)}
      style={
        {
          '--wii-orbit-radius': `${Math.max(24, radius)}px`,
          ...style,
        } as CSSProperties
      }
    >
      {showPath && <span className="wii-orbiting-path" aria-hidden="true" />}
      {children}
    </div>
  )
}

function OrbitingCirclesItem({
  children,
  durationMs = 18000,
  delayMs = 0,
  reverse = false,
  startAngle = 0,
  className,
}: OrbitingCirclesItemProps) {
  return (
    <div
      data-wii-orbit-item=""
      data-reverse={reverse ? '' : undefined}
      className={cn('wii-orbit-item', className)}
      style={
        {
          '--wii-orbit-start': `${startAngle}deg`,
          '--wii-orbit-duration': `${Math.max(2000, durationMs)}ms`,
          '--wii-orbit-delay': `-${Math.max(0, delayMs)}ms`,
        } as CSSProperties
      }
    >
      <div className="wii-orbit-anchor">
        <div className="wii-orbit-content">{children}</div>
      </div>
    </div>
  )
}

export const OrbitingCircles = {
  Root: OrbitingCirclesRoot,
  Item: OrbitingCirclesItem,
}
