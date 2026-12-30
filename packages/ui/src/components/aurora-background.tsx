import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cn } from './cn.js'

export type AuroraBackgroundProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children?: ReactNode
  intensity?: 'soft' | 'vivid'
}

export function AuroraBackground({
  children,
  intensity = 'soft',
  className,
  ...props
}: AuroraBackgroundProps) {
  return (
    <div
      {...props}
      data-wii-aurora=""
      data-intensity={intensity}
      className={cn('wii-aurora', className)}
    >
      <span className="wii-aurora-layer wii-aurora-layer-a" aria-hidden="true" />
      <span className="wii-aurora-layer wii-aurora-layer-b" aria-hidden="true" />
      {children !== undefined && <div className="wii-aurora-content">{children}</div>}
    </div>
  )
}
