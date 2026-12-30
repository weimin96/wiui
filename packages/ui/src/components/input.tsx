import {
  useRef,
  type ComponentPropsWithRef,
  type CompositionEvent,
  type KeyboardEvent,
} from 'react'
import { cn } from './cn.js'

export type InputSize = 'sm' | 'md' | 'lg'

export type InputProps = Omit<ComponentPropsWithRef<'input'>, 'size'> & {
  size?: InputSize
  invalid?: boolean
  onEnter?: (event: KeyboardEvent<HTMLInputElement>) => void
}

export function Input({
  size = 'md',
  invalid = false,
  disabled = false,
  className,
  onCompositionStart,
  onCompositionEnd,
  onKeyDown,
  onEnter,
  ref,
  ...props
}: InputProps) {
  const composingRef = useRef(false)

  const handleCompositionStart = (event: CompositionEvent<HTMLInputElement>) => {
    composingRef.current = true
    onCompositionStart?.(event)
  }

  const handleCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
    composingRef.current = false
    onCompositionEnd?.(event)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const isComposing =
      composingRef.current ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229

    if (event.key === 'Enter' && isComposing) {
      event.preventDefault()
      onKeyDown?.(event)
      return
    }

    onKeyDown?.(event)

    if (event.key === 'Enter' && !event.defaultPrevented && !isComposing) {
      onEnter?.(event)
    }
  }

  return (
    <input
      {...props}
      ref={ref}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      data-wii-input=""
      data-size={size}
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-input', className)}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
      onKeyDown={handleKeyDown}
    />
  )
}
