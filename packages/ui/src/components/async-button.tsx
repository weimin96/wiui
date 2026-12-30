import { useEffect, useRef, useState } from 'react'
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
}

export function AsyncButton({
  action,
  pendingLabel,
  successLabel = '已完成',
  retryLabel = '重试',
  successDuration = 1600,
  spinnerDelay = 120,
  variant = 'primary',
  disabled = false,
  className,
  children,
  onSuccess,
  onError,
  ...props
}: AsyncButtonProps) {
  const [state, setState] = useState<AsyncButtonState>('idle')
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

  const handleClick = async () => {
    if (disabled || inFlightRef.current) return
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    inFlightRef.current = true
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

  const label =
    state === 'pending' && pendingLabel
      ? pendingLabel
      : state === 'success'
        ? successLabel
        : state === 'error'
          ? retryLabel
          : children

  const resolvedVariant = state === 'error' ? 'danger' : variant

  return (
    <Button
      {...props}
      variant={resolvedVariant}
      disabled={disabled}
      loading={state === 'pending'}
      spinnerDelay={spinnerDelay}
      data-wii-async-button=""
      data-async-state={state}
      className={cn('wii-async-button', className)}
      onClick={handleClick}
    >
      {label}
    </Button>
  )
}
