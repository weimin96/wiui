import {
  useRef,
  type ComponentPropsWithRef,
  type CompositionEvent,
  type KeyboardEvent,
} from 'react'
import { cn } from './cn.js'

export type TextareaProps = ComponentPropsWithRef<'textarea'> & {
  invalid?: boolean
  onModEnter?: (event: KeyboardEvent<HTMLTextAreaElement>) => void
}

export function Textarea({
  invalid = false,
  disabled = false,
  className,
  onCompositionStart,
  onCompositionEnd,
  onKeyDown,
  onModEnter,
  ref,
  ...props
}: TextareaProps) {
  const composingRef = useRef(false)

  const handleCompositionStart = (event: CompositionEvent<HTMLTextAreaElement>) => {
    composingRef.current = true
    onCompositionStart?.(event)
  }

  const handleCompositionEnd = (event: CompositionEvent<HTMLTextAreaElement>) => {
    composingRef.current = false
    onCompositionEnd?.(event)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const isComposing =
      composingRef.current || event.nativeEvent.isComposing || event.keyCode === 229
    onKeyDown?.(event)
    if (
      !event.defaultPrevented &&
      !isComposing &&
      event.key === 'Enter' &&
      (event.metaKey || event.ctrlKey)
    ) {
      event.preventDefault()
      onModEnter?.(event)
    }
  }

  return (
    <textarea
      {...props}
      ref={ref}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      data-wii-textarea=""
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-textarea', className)}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
      onKeyDown={handleKeyDown}
    />
  )
}
