import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { Button, type ButtonProps } from './button.js'
import { assignRef, cn } from './cn.js'
import { useText } from './locale.js'
import { useReducedMotion } from './reduced-motion.js'

export type HoldButtonProps = Omit<ButtonProps, 'onClick' | 'loading'> & {
  onConfirm: () => void
  /** Time in milliseconds the user must hold before confirming. */
  holdDurationMs?: number
  children: ReactNode
}

export function HoldButton({
  onConfirm,
  holdDurationMs = 1200,
  children,
  disabled = false,
  className,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  ref,
  ...props
}: HoldButtonProps) {
  const text = useText()
  const reduced = useReducedMotion()
  const hostRef = useRef<HTMLButtonElement | null>(null)
  const holdingRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const startRef = useRef(0)
  const confirmRef = useRef(onConfirm)
  const durationRef = useRef(holdDurationMs)
  const [holding, setHolding] = useState(false)
  const hintId = useId()

  useEffect(() => {
    confirmRef.current = onConfirm
    durationRef.current = Math.max(150, holdDurationMs)
  }, [onConfirm, holdDurationMs])

  const clearRaf = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }

  const cancel = () => {
    holdingRef.current = false
    clearRaf()
    setHolding(false)
    hostRef.current?.style.setProperty('--wii-hold-progress', '0')
  }

  const complete = () => {
    if (!holdingRef.current) return
    holdingRef.current = false
    clearRaf()
    setHolding(false)
    hostRef.current?.style.setProperty('--wii-hold-progress', '0')
    confirmRef.current()
  }

  useEffect(
    () => () => {
      holdingRef.current = false
      clearRaf()
    },
    [],
  )

  const begin = () => {
    if (disabled || holdingRef.current) return
    holdingRef.current = true
    setHolding(true)
    startRef.current = performance.now()
    const tick = (now: number) => {
      if (!holdingRef.current) return
      const duration = durationRef.current
      const ratio = Math.min(1, (now - startRef.current) / duration)
      hostRef.current?.style.setProperty('--wii-hold-progress', ratio.toFixed(3))
      if (ratio >= 1) {
        complete()
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(event)
    if (event.defaultPrevented || (event.pointerType === 'touch' && !event.isPrimary)) return
    if (event.button !== 0) return
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic pointer
    }
    begin()
  }

  const handlePointerEnd = () => {
    if (holdingRef.current) cancel()
  }

  return (
    <>
      <Button
        {...props}
        ref={node => {
          hostRef.current = node
          assignRef(ref, node)
        }}
        type="button"
        disabled={disabled}
        aria-describedby={props['aria-describedby'] ? `${props['aria-describedby']} ${hintId}` : hintId}
        data-wii-hold-button=""
        data-holding={holding ? '' : undefined}
        className={cn('wii-hold-button', className)}
        onPointerDown={handlePointerDown}
        onPointerUp={event => {
          onPointerUp?.(event)
          handlePointerEnd()
        }}
        onPointerLeave={event => {
          onPointerLeave?.(event)
          if (holdingRef.current) cancel()
        }}
        onPointerCancel={event => {
          onPointerCancel?.(event)
          cancel()
        }}
        onLostPointerCapture={() => {
          if (holdingRef.current) cancel()
        }}
        onKeyDown={event => {
          onKeyDown?.(event)
          if (event.defaultPrevented || event.repeat) return
          if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault()
            if (!holdingRef.current) begin()
          }
        }}
        onKeyUp={event => {
          onKeyUp?.(event)
          if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault()
            if (holdingRef.current) cancel()
          }
        }}
        onBlur={event => {
          onBlur?.(event)
          if (holdingRef.current) cancel()
        }}
      >
        <span className="wii-hold-progress" aria-hidden="true" />
        <span className="wii-hold-label">{children}</span>
      </Button>
      <span id={hintId} className="wii-sr-only">
        {text('holdConfirm', Math.max(1, Math.round(holdDurationMs / 1000)))}
        {reduced ? text('releaseToCancel') : ''}
      </span>
    </>
  )
}
