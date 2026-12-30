import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useReducedMotion } from './reduced-motion.js'

export type ClickSparkProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode
  sparkCount?: number
  durationMs?: number
  radius?: number
  color?: string
  disabled?: boolean
}

type Spark = { id: number; x: number; y: number; dx: number; dy: number; rotation: number }

export function ClickSpark({
  children,
  sparkCount = 8,
  durationMs = 420,
  radius = 22,
  color,
  disabled = false,
  className,
  style,
  onPointerDown,
  ...props
}: ClickSparkProps) {
  const reduced = useReducedMotion()
  const hostRef = useRef<HTMLDivElement | null>(null)
  const seqRef = useRef(0)
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set())
  const [sparks, setSparks] = useState<Spark[]>([])

  useEffect(
    () => () => {
      for (const timer of timersRef.current) clearTimeout(timer)
      timersRef.current.clear()
    },
    [],
  )

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event)
    if (disabled || reduced || event.button !== 0) return
    if (event.pointerType === 'touch' && !event.isPrimary) return
    const host = hostRef.current
    if (!host) return
    const rect = host.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const count = Math.max(3, Math.min(16, Math.round(sparkCount)))
    const batch: Spark[] = Array.from({ length: count }, (_, index) => {
      const angle = (Math.PI * 2 * index) / count + (Math.random() - 0.5) * 0.36
      const distance = radius * (0.72 + Math.random() * 0.4)
      return {
        id: seqRef.current + 1 + index,
        x,
        y,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        rotation: (angle * 180) / Math.PI + 90,
      }
    })
    seqRef.current += count
    setSparks(prev => [...prev.slice(-count * 2), ...batch])
    const ids = new Set(batch.map(spark => spark.id))
    const timer = setTimeout(() => {
      timersRef.current.delete(timer)
      setSparks(prev => prev.filter(spark => !ids.has(spark.id)))
    }, Math.max(60, durationMs) + 60)
    timersRef.current.add(timer)
  }

  return (
    <div
      {...props}
      ref={node => {
        hostRef.current = node
      }}
      data-wii-click-spark=""
      className={cn('wii-click-spark-host', className)}
      style={
        {
          '--wii-spark-color': color,
          '--wii-spark-duration': `${Math.max(60, durationMs)}ms`,
          ...style,
        } as CSSProperties
      }
      onPointerDown={handlePointerDown}
    >
      {children}
      <span className="wii-click-spark-layer" aria-hidden="true">
        {sparks.map(spark => (
          <span
            key={spark.id}
            className="wii-click-spark"
            style={
              {
                left: `${spark.x}px`,
                top: `${spark.y}px`,
                '--wii-spark-dx': `${spark.dx}px`,
                '--wii-spark-dy': `${spark.dy}px`,
                '--wii-spark-rot': `${spark.rotation}deg`,
              } as CSSProperties
            }
          />
        ))}
      </span>
    </div>
  )
}
