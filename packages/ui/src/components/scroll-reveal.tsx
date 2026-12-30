import {
  useLayoutEffect,
  useRef,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useReducedMotion } from './reduced-motion.js'

export type ScrollRevealDirection = 'up' | 'down' | 'left' | 'right' | 'none'

export type ScrollRevealProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode
  direction?: ScrollRevealDirection
  distance?: number
  durationMs?: number
  delayMs?: number
  threshold?: number
  once?: boolean
  blur?: boolean
}

export function ScrollReveal({
  children,
  direction = 'up',
  distance = 20,
  durationMs = 480,
  delayMs = 0,
  threshold = 0.15,
  once = true,
  blur = false,
  className,
  style,
  ...props
}: ScrollRevealProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return
    if (reduced || typeof IntersectionObserver === 'undefined') {
      host.dataset.revealed = 'true'
      return
    }
    host.dataset.revealed = 'false'
    const observer = new IntersectionObserver(
      entries => {
        const entry = entries[entries.length - 1]
        if (!entry) return
        if (entry.isIntersecting) {
          host.dataset.revealed = 'true'
          if (once) observer.disconnect()
        } else if (!once) {
          host.dataset.revealed = 'false'
        }
      },
      { threshold: Math.max(0, Math.min(1, threshold)) },
    )
    observer.observe(host)
    return () => observer.disconnect()
  }, [reduced, threshold, once])

  return (
    <div
      {...props}
      ref={node => {
        hostRef.current = node
      }}
      data-wii-scroll-reveal=""
      data-direction={direction}
      data-blur={blur ? '' : undefined}
      className={cn('wii-scroll-reveal', className)}
      style={
        {
          '--wii-reveal-distance': `${distance}px`,
          '--wii-reveal-duration': `${durationMs}ms`,
          '--wii-reveal-delay': `${delayMs}ms`,
          ...style,
        } as CSSProperties
      }
    >
      {children}
    </div>
  )
}
