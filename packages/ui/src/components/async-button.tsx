import { useText } from './locale.js'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, type ButtonProps } from './button.js'
import { cn } from './cn.js'

export type AsyncButtonState = 'idle' | 'confirm' | 'pending' | 'success' | 'error'

export type AsyncButtonHelpers = {
  signal: AbortSignal
  idempotencyKey: string
}

export type AsyncButtonProps = Omit<ButtonProps, 'onClick' | 'loading'> & {
  action: (helpers: AsyncButtonHelpers) => Promise<void> | void
  pendingLabel?: string
  successLabel?: string
  retryLabel?: string
  /** Optional 2-step confirmation label; first click enters confirm state, second click executes. */
  confirmLabel?: string
  /** Auto-cancels confirm state after this many ms (default 3500). */
  confirmTimeoutMs?: number
  /** Optional timeout (ms) before the active async action is aborted and marked failed. */
  timeoutMs?: number
  successDuration?: number
  onSuccess?: () => void
  /** Called if `onSuccess` throws after the action itself already succeeded (prevents false retry). */
  onCallbackError?: (error: unknown) => void
  onError?: (error: unknown) => void
  showStateIcon?: boolean
}

type StateCell = {
  state: AsyncButtonState
  content: ReactNode
}

function makeKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `ab-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function StateIcon({ state }: { state: AsyncButtonState }) {
  if (state === 'idle' || state === 'confirm') return null
  const shared = {
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  return (
    <span className="wii-async-icon" data-state={state} aria-hidden="true">
      {state === 'pending' && (
        <svg {...shared} className="wii-async-spinner">
          <circle cx="8" cy="8" r="5.2" strokeOpacity="0.25" />
          <path d="M13.2 8A5.2 5.2 0 0 0 8 2.8" />
        </svg>
      )}
      {state === 'success' && (
        <svg {...shared} className="wii-async-check">
          <path pathLength="1" d="m3.2 8.4 3.1 3.1 6.5-6.9" />
        </svg>
      )}
      {state === 'error' && (
        <svg {...shared} className="wii-async-error-icon">
          <path d="M8 3.4v5.2" />
          <circle cx="8" cy="12.1" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      )}
    </span>
  )
}

export function AsyncButton({
  action,
  pendingLabel,
  successLabel: customSuccessLabel,
  retryLabel: customRetryLabel,
  confirmLabel,
  confirmTimeoutMs = 3500,
  timeoutMs,
  successDuration = 1600,
  variant = 'primary',
  size,
  disabled = false,
  className,
  children,
  onSuccess,
  onCallbackError,
  onError,
  showStateIcon = true,
  spinnerDelay = 120,
  onBlur,
  onKeyDown,
  ...props
}: AsyncButtonProps) {
  const text = useText()
  const retryLabel = customRetryLabel ?? text('retry')
  const successLabel = customSuccessLabel ?? text('success')
  const [state, setState] = useState<AsyncButtonState>('idle')
  const [showSpinner, setShowSpinner] = useState(false)
  const [lastErrorMsg, setLastErrorMsg] = useState<string | null>(null)
  const inFlightRef = useRef(false)
  const mountedRef = useRef(true)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const idempotencyKeyRef = useRef<string | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      abortRef.current?.abort()
      abortRef.current = null
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  // Spinner reveal is delayed so sub-threshold actions avoid a flash of loading chrome.
  useEffect(() => {
    if (state !== 'pending') return
    if (spinnerDelay <= 0) {
      const id = setTimeout(() => setShowSpinner(true), 0)
      return () => clearTimeout(id)
    }
    const id = setTimeout(() => setShowSpinner(true), spinnerDelay)
    return () => clearTimeout(id)
  }, [state, spinnerDelay])

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const handleClick = async () => {
    if (disabled || inFlightRef.current) return

    if (confirmLabel && state !== 'confirm' && state !== 'error') {
      clearTimer()
      setState('confirm')
      if (confirmTimeoutMs > 0) {
        timerRef.current = setTimeout(() => {
          if (mountedRef.current) setState('idle')
        }, confirmTimeoutMs)
      }
      return
    }

    clearTimer()
    inFlightRef.current = true
    setShowSpinner(false)
    setLastErrorMsg(null)
    setState('pending')

    const controller = new AbortController()
    abortRef.current = controller
    const key = idempotencyKeyRef.current ?? makeKey()
    idempotencyKeyRef.current = key

    let timeoutTimer: ReturnType<typeof setTimeout> | null = null
    const timeoutPromise =
      timeoutMs && timeoutMs > 0
        ? new Promise<never>((_, reject) => {
            timeoutTimer = setTimeout(() => {
              controller.abort()
              reject(new Error(text('timeout')))
            }, timeoutMs)
          })
        : null

    let actionSucceeded = false
    try {
      const runPromise = Promise.resolve(action({ signal: controller.signal, idempotencyKey: key }))
      if (timeoutPromise) {
        await Promise.race([runPromise, timeoutPromise])
      } else {
        await runPromise
      }
      actionSucceeded = true
    } catch (err) {
      if (!mountedRef.current) return
      setLastErrorMsg(err instanceof Error && err.message ? err.message : null)
      setState('error')
      onError?.(err)
    } finally {
      if (timeoutTimer) clearTimeout(timeoutTimer)
      if (abortRef.current === controller) abortRef.current = null
      inFlightRef.current = false
    }

    if (actionSucceeded && mountedRef.current) {
      idempotencyKeyRef.current = null
      setState('success')
      if (successDuration > 0 && Number.isFinite(successDuration)) {
        timerRef.current = setTimeout(() => {
          if (mountedRef.current) setState('idle')
        }, successDuration)
      }
      try {
        await onSuccess?.()
      } catch (cbErr) {
        if (onCallbackError) onCallbackError(cbErr)
        else console.error('AsyncButton onSuccess failed', cbErr)
      }
    }
  }

  const cells: StateCell[] = [
    { state: 'idle', content: children },
    ...(confirmLabel ? [{ state: 'confirm' as const, content: confirmLabel }] : []),
    { state: 'pending', content: pendingLabel ?? children },
    { state: 'success', content: successLabel },
    { state: 'error', content: retryLabel },
  ]

  const pending = state === 'pending'
  const announcement =
    state === 'confirm'
      ? text('confirmAgain', confirmLabel ?? '')
      : state === 'pending'
        ? typeof (pendingLabel ?? children) === 'string'
          ? (pendingLabel ?? children)
          : text('processing')
        : state === 'success'
          ? typeof successLabel === 'string'
            ? successLabel
            : text('success')
          : state === 'error'
            ? text('tryAgain', lastErrorMsg ?? text('actionFailed'), retryLabel)
            : ''

  return (
    <>
      <Button
        {...props}
        size={size}
        variant={state === 'error' || state === 'confirm' ? 'danger' : variant}
        disabled={disabled}
        spinnerDelay={spinnerDelay}
        aria-busy={pending || undefined}
        aria-disabled={pending || disabled || undefined}
        data-wii-async-button=""
        data-async-state={state}
        data-async-icon={showStateIcon ? '' : undefined}
        className={cn('wii-async-button', className)}
        onBlur={event => {
          onBlur?.(event)
          if (state === 'confirm') {
            clearTimer()
            setState('idle')
          }
        }}
        onKeyDown={event => {
          onKeyDown?.(event)
          if (event.key === 'Escape' && state === 'confirm') {
            event.preventDefault()
            clearTimer()
            setState('idle')
          }
        }}
        onClick={handleClick}
      >
        <span className="wii-async-stack">
          {cells.map(cell => {
            const active = state === cell.state
            const showIcon =
              showStateIcon &&
              cell.state !== 'idle' &&
              cell.state !== 'confirm' &&
              !(cell.state === 'pending' && !showSpinner)
            return (
              <span
                key={cell.state}
                className="wii-async-cell"
                data-active={active ? '' : undefined}
                data-state={cell.state}
                aria-hidden={active ? undefined : true}
              >
                {showIcon && <StateIcon state={cell.state} />}
                <span className="wii-async-label">{cell.content}</span>
              </span>
            )
          })}
        </span>
      </Button>
      <span className="wii-sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </>
  )
}
