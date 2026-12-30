import {
  useEffect,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { cn } from './cn.js'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'

export type ButtonProps = Omit<ComponentPropsWithRef<'button'>, 'type'> & {
  type?: 'button' | 'submit' | 'reset'
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  spinnerDelay?: number
}

export function Button({
  type = 'button',
  variant = 'secondary',
  size = 'md',
  loading = false,
  spinnerDelay = 150,
  disabled = false,
  className,
  children,
  onClick,
  onKeyDown,
  ref,
  ...props
}: ButtonProps) {
  const [showSpinner, setShowSpinner] = useState(false)

  useEffect(() => {
    if (!loading) {
      return
    }
    if (spinnerDelay <= 0) {
      const id = setTimeout(() => setShowSpinner(true), 0)
      return () => {
        clearTimeout(id)
        setShowSpinner(false)
      }
    }
    const timer = setTimeout(() => setShowSpinner(true), spinnerDelay)
    return () => {
      clearTimeout(timer)
      setShowSpinner(false)
    }
  }, [loading, spinnerDelay])

  const isBlocked = disabled || loading

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isBlocked) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    onClick?.(event)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (loading && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      return
    }
    onKeyDown?.(event)
  }

  return (
    <button
      {...props}
      ref={ref}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading ? true : undefined}
      data-wii-button=""
      data-variant={variant}
      data-size={size}
      data-loading={loading ? '' : undefined}
      data-disabled={isBlocked ? '' : undefined}
      className={cn('wii-button', className)}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <span className="wii-button-content" data-hidden={showSpinner && loading ? '' : undefined}>
        {children}
      </span>
      {loading && showSpinner && (
        <span className="wii-button-spinner" aria-hidden="true" data-wii-spinner="" />
      )}
    </button>
  )
}
