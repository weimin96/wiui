import {
  useId,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type LogoLoopProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  items: ReactNode[]
  label?: string
  /** Seconds for one full loop. */
  loopDuration?: number
  reverse?: boolean
  pauseOnHover?: boolean
  gap?: number
  fade?: boolean
}

export function LogoLoop({
  items,
  label,
  loopDuration = 28,
  reverse = false,
  pauseOnHover = true,
  gap = 40,
  fade = true,
  className,
  style,
  ...props
}: LogoLoopProps) {
  const text = useText()
  const resolvedLabel = label ?? text('logoList')
  const itemKey = useId()
  if (items.length === 0) return null
  const renderGroup = (clone: boolean) => (
    <ul
      className="wii-logo-loop-group"
      aria-hidden={clone ? 'true' : undefined}
      inert={clone ? true : undefined}
      aria-label={clone ? undefined : resolvedLabel}
    >
      {items.map((item, index) => (
        <li key={`${itemKey}-${index}`} className="wii-logo-loop-item">
          {item}
        </li>
      ))}
    </ul>
  )
  return (
    <div
      tabIndex={0}
      {...props}
      data-wii-logo-loop=""
      data-pause-on-hover={pauseOnHover ? '' : undefined}
      data-reverse={reverse ? '' : undefined}
      data-fade={fade ? '' : undefined}
      className={cn('wii-logo-loop', className)}
      style={
        {
          '--wii-logo-loop-duration': `${Math.max(4, loopDuration)}s`,
          '--wii-logo-loop-gap': `${Math.max(0, gap)}px`,
          ...style,
        } as CSSProperties
      }
    >
      <div className="wii-logo-loop-track">
        {renderGroup(false)}
        {renderGroup(true)}
      </div>
    </div>
  )
}
