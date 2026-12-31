import { useState, type CSSProperties, type ReactNode } from 'react'
import { cn } from './cn.js'

export type FlipCardProps = {
  front: ReactNode
  back: ReactNode
  flipped?: boolean
  defaultFlipped?: boolean
  onFlippedChange?: (flipped: boolean) => void
  trigger?: 'click' | 'hover'
  height?: number | string
  label?: string
  disabled?: boolean
  className?: string
}

export function FlipCard({
  front,
  back,
  flipped: controlledFlipped,
  defaultFlipped = false,
  onFlippedChange,
  trigger = 'click',
  height = 220,
  label,
  disabled = false,
  className,
}: FlipCardProps) {
  const [innerFlipped, setInnerFlipped] = useState(defaultFlipped)
  const flipped = controlledFlipped !== undefined ? controlledFlipped : innerFlipped

  const setFlipped = (next: boolean) => {
    if (disabled || next === flipped) return
    if (controlledFlipped === undefined) setInnerFlipped(next)
    onFlippedChange?.(next)
  }

  return (
    <button
      type="button"
      data-wii-flip-card=""
      data-trigger={trigger}
      className={cn('wii-flip-card', className)}
      aria-pressed={flipped}
      disabled={disabled}
      style={
        {
          '--wii-flip-height': typeof height === 'number' ? `${height}px` : height,
        } as CSSProperties
      }
      onClick={() => setFlipped(!flipped)}
      onPointerEnter={() => {
        if (trigger === 'hover') setFlipped(true)
      }}
      onPointerLeave={() => {
        if (trigger === 'hover') setFlipped(false)
      }}
    >
      {label ? <span className="wii-sr-only">{label}</span> : null}
      <span className="wii-flip-card-inner">
        <span className="wii-flip-card-face wii-flip-card-front" aria-hidden={flipped ? true : undefined}>
          {front}
        </span>
        <span className="wii-flip-card-face wii-flip-card-back" aria-hidden={!flipped ? true : undefined}>
          {back}
        </span>
      </span>
    </button>
  )
}
