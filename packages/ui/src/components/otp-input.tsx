import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
} from 'react'
import { cn } from './cn.js'
import { useLocale, useText } from './locale.js'

export type OTPInputProps = {
  length?: number
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onComplete?: (value: string) => void
  invalid?: boolean
  disabled?: boolean
  autoFocus?: boolean
  label?: string
  className?: string
}

export function OTPInput({
  length = 6,
  value,
  defaultValue = '',
  onValueChange,
  onComplete,
  invalid = false,
  disabled = false,
  autoFocus = false,
  label,
  className,
}: OTPInputProps) {
  const text = useText()
  const { dir } = useLocale()
  const resolvedLabel = label ?? text('verificationCode')
  const safeLength = Math.max(1, Math.min(12, Math.floor(length)))
  const isControlled = value !== undefined
  const [uncontrolled, setUncontrolled] = useState(() =>
    defaultValue.replace(/\D/g, '').slice(0, safeLength),
  )
  const rawValue = isControlled ? value : uncontrolled
  const current = rawValue.replace(/\D/g, '').slice(0, safeLength)
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])

  const focusAt = (index: number) => {
    const target = Math.max(0, Math.min(safeLength - 1, index))
    requestAnimationFrame(() => {
      const input = inputsRef.current[target]
      input?.focus()
      input?.select()
    })
  }

  useEffect(() => {
    if (!autoFocus || disabled) return
    const raf = requestAnimationFrame(() => {
      inputsRef.current[0]?.focus()
    })
    return () => cancelAnimationFrame(raf)
  }, [autoFocus, disabled])

  const commit = (nextRaw: string, focusIndex?: number) => {
    const next = nextRaw.replace(/\D/g, '').slice(0, safeLength)
    if (next === current) {
      if (focusIndex !== undefined) focusAt(focusIndex)
      return
    }
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
    if (next.length === safeLength) {
      onComplete?.(next)
    }
    if (focusIndex !== undefined) focusAt(focusIndex)
  }

  const handleChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const digits = event.target.value.replace(/\D/g, '')
    if (!digits) {
      if (current[index]) {
        commit(current.slice(0, index) + current.slice(index + 1), index)
      }
      return
    }
    if (digits.length === 1) {
      const arr = current.split('')
      arr[index] = digits
      const next = arr.join('')
      commit(next, index < safeLength - 1 ? index + 1 : index)
      return
    }
    const arr = Array.from({ length: safeLength }, (_, idx) => current[idx] ?? '')
    for (let i = 0; i < digits.length && index + i < safeLength; i += 1) {
      arr[index + i] = digits[i] ?? ''
    }
    commit(arr.join(''), Math.min(safeLength - 1, index + digits.length))
  }

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault()
      if (current[index]) {
        commit(current.slice(0, index) + current.slice(index + 1), index)
      } else if (index > 0) {
        commit(current.slice(0, index - 1), index - 1)
      }
      return
    }
    if (event.key === 'Delete') {
      event.preventDefault()
      if (current[index]) {
        commit(current.slice(0, index) + current.slice(index + 1), index)
      }
      return
    }
    const prevKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    const nextKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    if (event.key === prevKey) {
      event.preventDefault()
      focusAt(index - 1)
    } else if (event.key === nextKey) {
      event.preventDefault()
      focusAt(index + 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusAt(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusAt(safeLength - 1)
    }
  }

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    const digits = event.clipboardData.getData('text').replace(/\D/g, '')
    if (!digits) return
    const start = Math.min(index, current.length)
    const arr = Array.from({ length: safeLength }, (_, idx) => current[idx] ?? '')
    let written = 0
    for (let i = 0; i < digits.length && start + i < safeLength; i += 1) {
      arr[start + i] = digits[i] ?? ''
      written += 1
    }
    commit(arr.join(''), Math.min(safeLength - 1, start + Math.max(0, written - 1)))
  }

  const handleFocus = (index: number, event: FocusEvent<HTMLInputElement>) => {
    if (index > current.length) {
      event.currentTarget.blur()
      focusAt(current.length)
      return
    }
    event.currentTarget.select()
  }

  return (
    <div
      role="group"
      aria-label={label}
      aria-invalid={invalid || undefined}
      aria-disabled={disabled || undefined}
      data-wii-otp=""
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-otp', className)}
      style={{ '--wii-otp-length': safeLength } as CSSProperties}
    >
      {Array.from({ length: safeLength }, (_, index) => (
        <input
          key={index}
          ref={node => {
            inputsRef.current[index] = node
          }}
          className="wii-otp-input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          disabled={disabled}
          aria-label={text('otpDigit', resolvedLabel, index + 1)}
          aria-invalid={invalid || undefined}
          value={current[index] ?? ''}
          onChange={event => handleChange(index, event)}
          onKeyDown={event => handleKeyDown(index, event)}
          onPaste={event => handlePaste(index, event)}
          onFocus={event => handleFocus(index, event)}
        />
      ))}
    </div>
  )
}
