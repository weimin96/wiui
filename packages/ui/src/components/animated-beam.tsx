import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type RefObject,
} from 'react'
import { cn } from './cn.js'

export type AnimatedBeamProps = {
  /** Positioned container that wraps both endpoints. */
  containerRef: RefObject<HTMLElement | null>
  fromRef: RefObject<HTMLElement | null>
  toRef: RefObject<HTMLElement | null>
  /** Perpendicular bend as a fraction of the endpoint distance. */
  curvature?: number
  durationMs?: number
  delayMs?: number
  reverse?: boolean
  strokeWidth?: number
  pathColor?: string
  gradientFrom?: string
  gradientTo?: string
  className?: string
}

export function AnimatedBeam({
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  durationMs = 4200,
  delayMs = 0,
  reverse = false,
  strokeWidth = 2.5,
  pathColor,
  gradientFrom,
  gradientTo,
  className,
}: AnimatedBeamProps) {
  const rawId = useId()
  const gradientId = `wii-beam-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const svgRef = useRef<SVGSVGElement | null>(null)
  const basePathRef = useRef<SVGPathElement | null>(null)
  const animatedPathRef = useRef<SVGPathElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const svg = svgRef.current
    const basePath = basePathRef.current
    const animatedPath = animatedPathRef.current
    if (!container || !svg || !basePath || !animatedPath) return

    const update = () => {
      const fromEl = fromRef.current
      const toEl = toRef.current
      if (!fromEl || !toEl) return
      const containerRect = container.getBoundingClientRect()
      const fromRect = fromEl.getBoundingClientRect()
      const toRect = toEl.getBoundingClientRect()
      const x1 = fromRect.left + fromRect.width / 2 - containerRect.left
      const y1 = fromRect.top + fromRect.height / 2 - containerRect.top
      const x2 = toRect.left + toRect.width / 2 - containerRect.left
      const y2 = toRect.top + toRect.height / 2 - containerRect.top
      const dx = x2 - x1
      const dy = y2 - y1
      const distance = Math.hypot(dx, dy)
      let cx = (x1 + x2) / 2
      let cy = (y1 + y2) / 2
      if (curvature !== 0 && distance > 0) {
        cx += (-dy / distance) * curvature * distance
        cy += (dx / distance) * curvature * distance
      }
      const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`
      basePath.setAttribute('d', d)
      animatedPath.setAttribute('d', d)
      const measured =
        typeof animatedPath.getTotalLength === 'function'
          ? animatedPath.getTotalLength()
          : distance * 1.15
      const length = Number.isFinite(measured) && measured > 20 ? measured : Math.max(80, distance)
      const segment = Math.max(36, Math.round(length * 0.24))
      svg.style.setProperty('--wii-beam-length', `${length.toFixed(1)}px`)
      svg.style.setProperty('--wii-beam-segment', `${segment}px`)
      animatedPath.style.strokeDasharray = `${segment} ${Math.max(segment + 1, length).toFixed(1)}`
    }

    update()
    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update)
      observer.observe(container)
      if (fromRef.current) observer.observe(fromRef.current)
      if (toRef.current) observer.observe(toRef.current)
    }
    window.addEventListener('resize', update)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [containerRef, fromRef, toRef, curvature])

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      data-wii-animated-beam=""
      data-reverse={reverse ? '' : undefined}
      className={cn('wii-animated-beam', className)}
      style={
        {
          '--wii-beam-duration': `${Math.max(700, durationMs)}ms`,
          '--wii-beam-delay': `-${Math.max(0, delayMs)}ms`,
        } as CSSProperties
      }
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style={{ stopColor: gradientFrom ?? 'var(--wii-primary)' }} />
          <stop offset="100%" style={{ stopColor: gradientTo ?? 'var(--wii-info)' }} />
        </linearGradient>
      </defs>
      <path
        ref={basePathRef}
        className="wii-animated-beam-base"
        fill="none"
        strokeWidth={1.5}
        style={{ stroke: pathColor ?? 'var(--wii-border-strong)' }}
      />
      <path
        ref={animatedPathRef}
        className="wii-animated-beam-path"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  )
}
