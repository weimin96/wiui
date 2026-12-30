import {
  useEffect,
  useRef,
  type ComponentPropsWithRef,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useReducedMotion } from './reduced-motion.js'

export type GlareHoverProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode
  /** Glare highlight opacity as a percentage (0–100). */
  glareOpacity?: number
  /** Glare radius as a percentage of the element. */
  glareSize?: number
  disabled?: boolean
}

export function GlareHover({
  children,
  glareOpacity = 30,
  glareSize = 55,
  disabled = false,
  className,
  style,
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  ...props
}: GlareHoverProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const reduced = useReducedMotion()

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const updateGlare = (event: PointerEvent<HTMLDivElement>) => {
    const host = hostRef.current
    if (!host) return
    const rect = host.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100))
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100))
    if (rafRef.current !== null) return
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      host.style.setProperty('--wii-glare-x', `${x.toFixed(1)}%`)
      host.style.setProperty('--wii-glare-y', `${y.toFixed(1)}%`)
    })
  }

  return (
    <div
      {...props}
      ref={node => {
        hostRef.current = node
      }}
      data-wii-glare-hover=""
      data-interactive={disabled ? undefined : ''}
      className={cn('wii-glare-hover', className)}
      style={
        {
          '--wii-glare-opacity': `${Math.max(0, Math.min(100, glareOpacity))}%`,
          '--wii-glare-size': `${Math.max(10, Math.min(100, glareSize))}%`,
          ...style,
        } as CSSProperties
      }
      onPointerEnter={event => {
        onPointerEnter?.(event)
        if (!disabled && !reduced) updateGlare(event)
      }}
      onPointerMove={event => {
        onPointerMove?.(event)
        if (!disabled && !reduced && event.pointerType !== 'touch') updateGlare(event)
      }}
      onPointerLeave={onPointerLeave}
    >
      {children}
    </div>
  )
}
