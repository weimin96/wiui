import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useUIOptions } from './provider.js'

/* ---------- MorphCard ---------- */
export type MorphCardProps = {
  title: ReactNode
  summary?: ReactNode
  detail: ReactNode
  defaultExpanded?: boolean
  expanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  className?: string
}

export function MorphCard({
  title,
  summary,
  detail,
  defaultExpanded = false,
  expanded: controlledExpanded,
  onExpandedChange,
  className,
}: MorphCardProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultExpanded)
  const isControlled = controlledExpanded !== undefined
  const expanded = isControlled ? controlledExpanded : uncontrolled
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelId = useId()

  const setExpanded = (next: boolean) => {
    if (!isControlled) setUncontrolled(next)
    onExpandedChange?.(next)
  }

  return (
    <article
      data-wii-morph-card=""
      data-expanded={expanded ? 'true' : 'false'}
      className={cn('wii-morph-card', className)}
      onKeyDown={e => {
        if (e.key === 'Escape' && expanded) {
          e.stopPropagation()
          setExpanded(false)
          triggerRef.current?.focus()
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="wii-morph-card-trigger"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="wii-morph-card-head">
          <strong>{title}</strong>
          <span aria-hidden="true">{expanded ? '收起' : '展开'}</span>
        </div>
        {summary && <div className="wii-morph-card-summary">{summary}</div>}
      </button>
      {expanded && (
        <div id={panelId} className="wii-morph-card-detail">
          {detail}
        </div>
      )}
    </article>
  )
}

/* ---------- AnimatedNumber ---------- */
export type AnimatedNumberProps = {
  value: number
  durationMs?: number
  format?: (n: number) => string
  className?: string
}

export function AnimatedNumber({
  value,
  durationMs = 260,
  format = n => Math.round(n).toLocaleString(),
  className,
}: AnimatedNumberProps) {
  const { motion } = useUIOptions()
  const reduced =
    motion === 'reduced' ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  const [display, setDisplay] = useState(value)
  const fromRef = useRef(value)

  useEffect(() => {
    if (reduced || durationMs <= 0 || typeof requestAnimationFrame === 'undefined') {
      fromRef.current = value
      const id = setTimeout(() => setDisplay(value), 0)
      return () => clearTimeout(id)
    }

    const startValue = fromRef.current
    const diff = value - startValue
    if (diff === 0) return

    let raf = 0
    const startTime = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs)
      const eased = 1 - Math.pow(1 - t, 3)
      const cur = startValue + diff * eased
      fromRef.current = cur
      setDisplay(cur)
      if (t < 1) {
        raf = requestAnimationFrame(tick)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, durationMs, reduced])

  return (
    <span
      data-wii-animated-number=""
      className={cn('wii-animated-number', className)}
    >
      {format(reduced ? value : display)}
    </span>
  )
}

/* ---------- Spotlight ---------- */
export type SpotlightProps = ComponentPropsWithRef<'div'> & {
  children: ReactNode
}

export function Spotlight({ className, style, children, onPointerMove, ...props }: SpotlightProps) {
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null)
  const { motion } = useUIOptions()

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event)
    if (motion === 'reduced') return
    const rect = event.currentTarget.getBoundingClientRect()
    setCoords({
      x: Math.round(event.clientX - rect.left),
      y: Math.round(event.clientY - rect.top),
    })
  }

  return (
    <div
      {...props}
      data-wii-spotlight=""
      className={cn('wii-spotlight', className)}
      style={{
        ...(coords
          ? ({
              '--wii-spot-x': `${coords.x}px`,
              '--wii-spot-y': `${coords.y}px`,
            } as Record<string, string>)
          : undefined),
        ...style,
      }}
      onPointerMove={handleMove}
      onPointerLeave={() => setCoords(null)}
    >
      {children}
    </div>
  )
}

/* ---------- TextEffect ---------- */
export type TextEffectVariant = 'reveal' | 'shimmer' | 'highlight'

export type TextEffectProps = ComponentPropsWithRef<'span'> & {
  variant?: TextEffectVariant
  children: ReactNode
}

export function TextEffect({
  variant = 'reveal',
  className,
  children,
  ...props
}: TextEffectProps) {
  return (
    <span
      {...props}
      data-wii-text-effect=""
      data-variant={variant}
      className={cn('wii-text-effect', className)}
    >
      {children}
    </span>
  )
}
