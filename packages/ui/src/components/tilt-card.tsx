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

export type TiltCardProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode
  /** Maximum rotation in degrees on each axis. */
  maxTilt?: number
  scaleOnHover?: number
  perspective?: number
  glare?: boolean
  disabled?: boolean
}

type TiltValues = { rx: number; ry: number; gx: number; gy: number; scale: number }

const REST: TiltValues = { rx: 0, ry: 0, gx: 50, gy: 50, scale: 1 }

export function TiltCard({
  children,
  maxTilt = 10,
  scaleOnHover = 1.03,
  perspective = 900,
  glare = true,
  disabled = false,
  className,
  style,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  onPointerCancel,
  ...props
}: TiltCardProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const reduced = useReducedMotion()

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const apply = (values: TiltValues) => {
    const host = hostRef.current
    if (!host) return
    host.style.setProperty('--wii-tilt-rx', `${values.rx.toFixed(2)}deg`)
    host.style.setProperty('--wii-tilt-ry', `${values.ry.toFixed(2)}deg`)
    host.style.setProperty('--wii-tilt-gx', `${values.gx.toFixed(1)}%`)
    host.style.setProperty('--wii-tilt-gy', `${values.gy.toFixed(1)}%`)
    host.style.setProperty('--wii-tilt-scale', `${values.scale.toFixed(3)}`)
  }

  const queue = (values: TiltValues) => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      apply(values)
    })
  }

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || reduced || event.pointerType === 'touch') return
    const host = hostRef.current
    if (!host) return
    const rect = host.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1))
    const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1))
    queue({
      rx: -ny * maxTilt,
      ry: nx * maxTilt,
      gx: (nx + 1) * 50,
      gy: (ny + 1) * 50,
      scale: scaleOnHover,
    })
  }

  const reset = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    apply(REST)
  }

  return (
    <div
      {...props}
      ref={node => {
        hostRef.current = node
      }}
      data-wii-tilt-card=""
      data-glare={glare ? '' : undefined}
      className={cn('wii-tilt-card', className)}
      style={
        {
          '--wii-tilt-perspective': `${Math.max(200, perspective)}px`,
          ...style,
        } as CSSProperties
      }
      onPointerEnter={event => {
        onPointerEnter?.(event)
        handleMove(event)
      }}
      onPointerMove={event => {
        onPointerMove?.(event)
        handleMove(event)
      }}
      onPointerLeave={event => {
        onPointerLeave?.(event)
        reset()
      }}
      onPointerCancel={event => {
        onPointerCancel?.(event)
        reset()
      }}
    >
      <div className="wii-tilt-card-inner">
        {children}
        {glare && <span className="wii-tilt-card-glare" aria-hidden="true" />}
      </div>
    </div>
  )
}
