import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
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
  const triggerId = useId()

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
        id={triggerId}
        type="button"
        className="wii-morph-card-trigger"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="wii-morph-card-head">
          <strong className="wii-morph-card-title">{title}</strong>
          <span className="wii-morph-toggle" aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none">
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        {summary && <div className="wii-morph-card-summary">{summary}</div>}
      </button>
      {/* Smooth CSS Grid row-height interpolation (0fr <-> 1fr) */}
      <div
        id={panelId}
        aria-hidden={!expanded}
        aria-labelledby={triggerId}
        inert={!expanded ? true : undefined}
        className="wii-morph-card-collapse"
        data-expanded={expanded ? 'true' : 'false'}
      >
        <div className="wii-morph-card-collapse-inner">
          <div className="wii-morph-card-detail">{detail}</div>
        </div>
      </div>
    </article>
  )
}

/* ---------- AnimatedNumber ---------- */
export type AnimatedNumberProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  value: number
  durationMs?: number
  format?: (n: number) => string
  /** Intl.NumberFormat locale; ignored when a custom format function is provided. */
  locale?: string | string[]
  /** Intl.NumberFormat options for currency, percent, compact and grouping formats. */
  options?: Intl.NumberFormatOptions
  prefix?: string
  suffix?: string
}

type NumberAnimationState = {
  text: string
  previous: string | null
  direction: 1 | -1
  seq: number
  value: number
}

export function AnimatedNumber({
  value,
  durationMs = 420,
  format,
  locale,
  options,
  prefix = '',
  suffix = '',
  className,
  ...props
}: AnimatedNumberProps) {
  const { motion } = useUIOptions()
  const reduced =
    motion === 'reduced' ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  const formatted = format
    ? format(value)
    : new Intl.NumberFormat(locale, options).format(value)
  const [state, setState] = useState<NumberAnimationState>(() => ({
    text: formatted,
    previous: null,
    direction: 1,
    seq: 0,
    value,
  }))

  useEffect(() => {
    if (typeof requestAnimationFrame === 'undefined') return
    const raf = requestAnimationFrame(() => {
      setState(prev => {
        if (prev.text === formatted) {
          if (reduced && prev.previous !== null) return { ...prev, previous: null }
          return prev
        }
        const direction: 1 | -1 = value >= prev.value ? 1 : -1
        if (reduced || durationMs <= 0) {
          return { text: formatted, previous: null, direction, seq: prev.seq, value }
        }
        return {
          text: formatted,
          previous: prev.text,
          direction,
          seq: prev.seq + 1,
          value,
        }
      })
    })
    return () => cancelAnimationFrame(raf)
  }, [formatted, value, durationMs, reduced])

  useEffect(() => {
    if (state.previous === null) return
    const timer = setTimeout(
      () => {
        setState(prev => (prev.previous === null ? prev : { ...prev, previous: null }))
      },
      Math.max(0, durationMs) + 90,
    )
    return () => clearTimeout(timer)
  }, [state.seq, state.previous, durationMs])

  const fullText = `${prefix}${state.text}${suffix}`

  if (state.previous === null || reduced) {
    return (
      <span
        {...props}
        data-wii-animated-number=""
        className={cn('wii-animated-number', className)}
        aria-label={fullText}
      >
        {prefix}
        {state.text}
        {suffix}
      </span>
    )
  }

  const previousText = state.previous
  const chars = Array.from(state.text).map((char, index) => {
    const offsetFromRight = state.text.length - 1 - index
    const prevIndex = previousText.length - 1 - offsetFromRight
    const previousChar = prevIndex >= 0 ? (previousText[prevIndex] ?? '') : ''
    if (previousChar === char) {
      return (
        <span key={`static-${index}`} className="wii-num-char">
          {char}
        </span>
      )
    }
    return (
      <span
        key={`${state.seq}-${index}`}
        className="wii-num-cell"
        data-dir={state.direction > 0 ? 'up' : 'down'}
        data-kind={/[0-9]/.test(char) ? 'digit' : 'symbol'}
        style={{ '--wii-num-duration': `${Math.max(0, durationMs)}ms` } as CSSProperties}
      >
        {previousChar !== '' && <span className="wii-num-old">{previousChar}</span>}
        <span className="wii-num-new">{char}</span>
      </span>
    )
  })

  return (
    <span
      {...props}
      data-wii-animated-number=""
      data-animating=""
      className={cn('wii-animated-number', className)}
      aria-label={fullText}
    >
      <span className="wii-sr-only">{fullText}</span>
      <span className="wii-num-visual" aria-hidden="true">
        {prefix}
        {chars}
        {suffix}
      </span>
    </span>
  )
}

/* ---------- Spotlight (rAF-throttled CSS vars, zero React re-renders on pointermove) ---------- */
export type SpotlightProps = ComponentPropsWithRef<'div'> & {
  children: ReactNode
  /** Radius of the spotlight glow in CSS pixels. */
  size?: number
  /** Peak glow opacity as a fraction (0–1). */
  intensity?: number
}

export function Spotlight({
  className,
  style,
  children,
  size = 240,
  intensity = 0.12,
  onPointerMove,
  onPointerLeave,
  ...props
}: SpotlightProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const pendingRef = useRef<{ x: number; y: number } | null>(null)
  const { motion } = useUIOptions()

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event)
    if (motion === 'reduced' || event.pointerType === 'touch') return
    const el = hostRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    pendingRef.current = {
      x: Math.round(event.clientX - rect.left),
      y: Math.round(event.clientY - rect.top),
    }
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null
        const next = pendingRef.current
        if (!next || !hostRef.current) return
        hostRef.current.style.setProperty('--wii-spot-x', `${next.x}px`)
        hostRef.current.style.setProperty('--wii-spot-y', `${next.y}px`)
      })
    }
  }

  const handleLeave = (event: PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(event)
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    pendingRef.current = null
    hostRef.current?.style.removeProperty('--wii-spot-x')
    hostRef.current?.style.removeProperty('--wii-spot-y')
  }

  return (
    <div
      {...props}
      ref={hostRef}
      data-wii-spotlight=""
      className={cn('wii-spotlight', className)}
      style={
        {
          '--wii-spot-size': `${Math.max(40, size)}px`,
          '--wii-spot-strength': `${Math.round(Math.max(0, Math.min(1, intensity)) * 100)}%`,
          ...style,
        } as CSSProperties
      }
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      {children}
    </div>
  )
}

/* ---------- TextEffect ---------- */
export type TextEffectVariant =
  | 'reveal'
  | 'shimmer'
  | 'highlight'
  | 'split'
  | 'rotating'
  | 'gradient'
  | 'blur'
  | 'scramble'

export type TextEffectProps = ComponentPropsWithRef<'span'> & {
  variant?: TextEffectVariant
  children?: ReactNode
  /** Words cycled by the rotating variant. */
  words?: string[]
  /** Cycle interval for rotating text in milliseconds. */
  intervalMs?: number
  /** Animation duration for blur/scramble variants in milliseconds. */
  durationMs?: number
}

export function TextEffect({
  variant = 'reveal',
  words,
  intervalMs = 2200,
  durationMs = 520,
  className,
  children,
  ...props
}: TextEffectProps) {
  const { motion } = useUIOptions()
  const reduced =
    motion === 'reduced' ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [index, setIndex] = useState(0)
  const wordKey = words?.join('\u0001') ?? ''
  const scrambleRef = useRef<HTMLSpanElement | null>(null)
  const scrambleSource =
    typeof children === 'string' || typeof children === 'number' ? String(children) : ''

  useEffect(() => {
    if (variant !== 'rotating' || !wordKey || reduced) return
    const count = wordKey.split('\u0001').length
    if (count <= 1) return
    const timer = setInterval(() => {
      setIndex(current => (current + 1) % count)
    }, Math.max(400, intervalMs))
    return () => clearInterval(timer)
  }, [variant, wordKey, reduced, intervalMs])

  useEffect(() => {
    if (variant !== 'scramble' || reduced || !scrambleSource) return
    const el = scrambleRef.current
    if (!el) return
    const glyphs = '!<>-_\\/[]{}—=+*^?#01'
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / Math.max(120, durationMs))
      const revealed = Math.floor(progress * scrambleSource.length)
      let output = ''
      for (let i = 0; i < scrambleSource.length; i += 1) {
        const char = scrambleSource[i] ?? ''
        if (i < revealed || char === ' ') output += char
        else output += glyphs[Math.floor(Math.random() * glyphs.length)] ?? char
      }
      el.textContent = output
      if (progress < 1) raf = requestAnimationFrame(tick)
      else el.textContent = scrambleSource
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      el.textContent = scrambleSource
    }
  }, [variant, scrambleSource, durationMs, reduced])

  if (variant === 'rotating' && words && words.length > 0) {
    if (reduced) {
      return (
        <span
          {...props}
          data-wii-text-effect=""
          data-variant="rotating"
          className={cn('wii-text-effect', className)}
        >
          {words[0]}
        </span>
      )
    }
    const activeIndex = index % words.length
    return (
      <span
        {...props}
        data-wii-text-effect=""
        data-variant="rotating"
        className={cn('wii-text-effect', 'wii-text-rotate', className)}
        aria-live="off"
      >
        {words.map((word, wordIndex) => (
          <span
            key={`${wordIndex}-${word}`}
            className="wii-text-rotate-item"
            data-active={wordIndex === activeIndex ? '' : undefined}
            aria-hidden={wordIndex === activeIndex ? undefined : true}
          >
            {word}
          </span>
        ))}
      </span>
    )
  }

  if (variant === 'split' && (typeof children === 'string' || typeof children === 'number')) {
    const text = String(children)
    return (
      <span
        {...props}
        data-wii-text-effect=""
        data-variant="split"
        className={cn('wii-text-effect', 'wii-text-split', className)}
        aria-label={text}
      >
        <span className="wii-sr-only">{text}</span>
        <span className="wii-text-split-track" aria-hidden="true">
          {Array.from(text).map((char, charIndex) => (
            <span
              key={`${charIndex}-${char}`}
              className="wii-text-split-char"
              data-space={char === ' ' ? '' : undefined}
              style={{ '--wii-text-i': charIndex } as CSSProperties}
            >
              {char === ' ' ? '\u00a0' : char}
            </span>
          ))}
        </span>
      </span>
    )
  }

  if (variant === 'scramble' && scrambleSource) {
    return (
      <span
        {...props}
        ref={scrambleRef}
        data-wii-text-effect=""
        data-variant="scramble"
        className={cn('wii-text-effect', 'wii-text-scramble', className)}
        aria-label={scrambleSource}
        aria-live="off"
      >
        {scrambleSource}
      </span>
    )
  }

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
