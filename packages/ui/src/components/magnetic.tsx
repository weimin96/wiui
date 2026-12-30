import { useEffect, useRef, type ComponentPropsWithRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { assignRef, cn } from './cn.js'
import { useUIOptions } from './provider.js'

export type MagneticProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode
  /** Fraction of the pointer offset from center applied as translation (0–1). */
  strength?: number
  /** Maximum translation in CSS pixels. */
  maxDistance?: number
  /** Scale applied while the pointer is over the element. */
  scaleOnHover?: number
  disabled?: boolean
}

const DEFAULT_PENDING_SCALE = 1

export function Magnetic({
  children,
  strength = 0.35,
  maxDistance = 24,
  scaleOnHover = 1.02,
  disabled = false,
  className,
  style,
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  onPointerCancel,
  ref,
  ...props
}: MagneticProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const pendingRef = useRef<{ x: number; y: number; scale: number } | null>(null)
  const { motion } = useUIOptions()

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const prefersReduced = () =>
    motion === 'reduced' ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  const applyPending = () => {
    rafRef.current = null
    const host = hostRef.current
    const next = pendingRef.current
    if (!host || !next) return
    host.style.setProperty('--wii-magnetic-x', `${next.x.toFixed(2)}px`)
    host.style.setProperty('--wii-magnetic-y', `${next.y.toFixed(2)}px`)
    host.style.setProperty('--wii-magnetic-scale', `${next.scale}`)
  }

  const reset = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    pendingRef.current = null
    const host = hostRef.current
    if (!host) return
    host.style.setProperty('--wii-magnetic-x', '0px')
    host.style.setProperty('--wii-magnetic-y', '0px')
    host.style.setProperty('--wii-magnetic-scale', '1')
  }

  const handlePointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    onPointerEnter?.(event)
    if (disabled || prefersReduced() || event.pointerType === 'touch') return
    pendingRef.current = { x: 0, y: 0, scale: scaleOnHover }
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(applyPending)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event)
    if (disabled || prefersReduced() || event.pointerType === 'touch') return
    const host = hostRef.current
    if (!host) return
    const rect = host.getBoundingClientRect()
    const rawX = (event.clientX - (rect.left + rect.width / 2)) * strength
    const rawY = (event.clientY - (rect.top + rect.height / 2)) * strength
    const limit = Math.max(0, maxDistance)
    pendingRef.current = {
      x: Math.max(-limit, Math.min(limit, rawX)),
      y: Math.max(-limit, Math.min(limit, rawY)),
      scale: scaleOnHover,
    }
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(applyPending)
  }

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(event)
    reset()
  }

  const handlePointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    onPointerCancel?.(event)
    reset()
  }

  return (
    <div
      {...props}
      ref={node => {
        hostRef.current = node
        assignRef(ref, node)
      }}
      data-wii-magnetic=""
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-magnetic', className)}
      style={
        {
          '--wii-magnetic-x': '0px',
          '--wii-magnetic-y': '0px',
          '--wii-magnetic-scale': DEFAULT_PENDING_SCALE,
          ...style,
        } as CSSProperties
      }
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerCancel}
    >
      {children}
    </div>
  )
}
