import {
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithRef,
  type CompositionEvent,
  type KeyboardEvent,
} from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type TextareaProps = ComponentPropsWithRef<'textarea'> & {
  invalid?: boolean
  onValueChange?: (value: string) => void
  onModEnter?: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  autoGrow?: boolean
  maxRows?: number
  showCount?: boolean
}

export function Textarea({
  invalid = false,
  disabled = false,
  className,
  autoGrow = false,
  maxRows = 8,
  showCount = false,
  value,
  defaultValue,
  maxLength,
  onChange,
  onValueChange,
  onCompositionStart,
  onCompositionEnd,
  onKeyDown,
  onModEnter,
  ref,
  ...props
}: TextareaProps) {
  const text = useText()
  const ariaInvalid = invalid ? true : props['aria-invalid']
  const markedInvalid = ariaInvalid === true || (typeof ariaInvalid === 'string' && ariaInvalid !== 'false')
  const composingRef = useRef(false)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const [uncontrolledLength, setUncontrolledLength] = useState(() => String(defaultValue ?? '').length)

  useLayoutEffect(() => {
    if (!autoGrow) return
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    const styles = typeof window !== 'undefined' ? window.getComputedStyle(el) : null
    const lineHeight = styles ? Number.parseFloat(styles.lineHeight) || 22 : 22
    const padding = styles ? (Number.parseFloat(styles.paddingTop) || 0) + (Number.parseFloat(styles.paddingBottom) || 0) : 0
    const border = styles ? (Number.parseFloat(styles.borderTopWidth) || 0) + (Number.parseFloat(styles.borderBottomWidth) || 0) : 0
    const maxHeight = Math.max(lineHeight + padding + border, lineHeight * Math.max(1, maxRows) + padding + border)
    el.style.height = `${Math.min(el.scrollHeight + border, maxHeight)}px`
    el.style.overflowY = el.scrollHeight + border > maxHeight ? 'auto' : 'hidden'
  }, [autoGrow, maxRows, value])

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

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setUncontrolledLength(event.target.value.length)
    onChange?.(event)
    onValueChange?.(event.target.value)
  }

  const count = value !== undefined ? String(value).length : uncontrolledLength
  const field = (
    <textarea
      {...props}
      ref={node => {
        textareaRef.current = node
        if (typeof ref === 'function') ref(node)
        else if (ref && typeof ref === 'object') ref.current = node
      }}
      value={value}
      defaultValue={defaultValue}
      maxLength={maxLength}
      disabled={disabled}
      aria-invalid={ariaInvalid}
      aria-required={props.required ? true : props['aria-required']}
      data-wii-textarea=""
      data-invalid={markedInvalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-auto-grow={autoGrow ? '' : undefined}
      className={cn('wii-textarea', className)}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
      onKeyDown={handleKeyDown}
    />
  )

  if (!showCount) return field

  return (
    <div className="wii-textarea-shell" data-invalid={markedInvalid ? '' : undefined}>
      {field}
      <span className="wii-input-count wii-textarea-count" aria-label={maxLength ? text('charCountLimit', count, maxLength) : text('charCount', count)}>
        {count}{maxLength ? `/${maxLength}` : ''}
      </span>
    </div>
  )
}
