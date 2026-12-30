import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, type ButtonProps } from './button.js'
import { cn } from './cn.js'

export type AsyncButtonState = 'idle' | 'pending' | 'success' | 'error'

export type AsyncButtonProps = Omit<ButtonProps, 'onClick' | 'loading'> & {
  action: () => Promise<void> | void
  pendingLabel?: string
  successLabel?: string
  retryLabel?: string
  successDuration?: number
  onSuccess?: () => void
  onError?: (error: unknown) => void
  showStateIcon?: boolean
}

type StateCell = {
  state: AsyncButtonState
  content: ReactNode
}

function StateIcon({ state }: { state: AsyncButtonState }) {
  if (state === 'idle') return null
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
  successLabel = '已完成',
  retryLabel = '重试',
  successDuration = 1600,
  variant = 'primary',
  size,
  disabled = false,
  className,
  children,
  onSuccess,
  onError,
  showStateIcon = true,
  spinnerDelay = 120,
  ...props
}: AsyncButtonProps) {
  const [state, setState] = useState<AsyncButtonState>('idle')
  const [showSpinner, setShowSpinner] = useState(false)
  const inFlightRef = useRef(false)
  const mountedRef = useRef(true)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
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

  const handleClick = async () => {
    if (disabled || inFlightRef.current) return
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    inFlightRef.current = true
    setShowSpinner(false)
    setState('pending')
    try {
      await action()
      if (!mountedRef.current) return
      setState('success')
      onSuccess?.()
      if (successDuration > 0 && Number.isFinite(successDuration)) {
        timerRef.current = setTimeout(() => {
          if (mountedRef.current) setState('idle')
        }, successDuration)
      }
    } catch (err) {
      if (!mountedRef.current) return
      setState('error')
      onError?.(err)
    } finally {
      inFlightRef.current = false
    }
  }

  const cells: StateCell[] = [
    { state: 'idle', content: children },
    ...(pendingLabel ? [{ state: 'pending' as const, content: pendingLabel }] : []),
    { state: 'success', content: successLabel },
    { state: 'error', content: retryLabel },
  ]

  const pending = state === 'pending'
  const announcement =
    state === 'pending'
      ? typeof (pendingLabel ?? children) === 'string'
        ? (pendingLabel ?? children)
        : '正在处理'
      : state === 'success'
        ? typeof successLabel === 'string'
          ? successLabel
          : '已完成'
        : state === 'error'
          ? `操作失败，可${retryLabel}`
          : ''

  return (
    <>
      <Button
        {...props}
        size={size}
        variant={state === 'error' ? 'danger' : variant}
        disabled={disabled}
        spinnerDelay={spinnerDelay}
        aria-busy={pending || undefined}
        aria-disabled={pending || disabled || undefined}
        data-wii-async-button=""
        data-async-state={state}
        data-async-icon={showStateIcon ? '' : undefined}
        className={cn('wii-async-button', className)}
        onClick={handleClick}
      >
        <span className="wii-async-stack">
          {cells.map(cell => {
            const active = state === cell.state
            const showIcon =
              showStateIcon &&
              cell.state !== 'idle' &&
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
