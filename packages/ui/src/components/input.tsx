import {
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithRef,
  type CompositionEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { assignRef, cn } from './cn.js'
import { useText } from './locale.js'

export type InputSize = 'sm' | 'md' | 'lg'
export type InputShape = 'rounded' | 'pill'

export type InputProps = Omit<ComponentPropsWithRef<'input'>, 'size' | 'prefix'> & {
  size?: InputSize
  /** Override the preset radius for a plain input or its prefix/suffix shell. */
  shape?: InputShape
  invalid?: boolean
  onValueChange?: (value: string) => void
  onEnter?: (event: KeyboardEvent<HTMLInputElement>) => void
  prefix?: ReactNode
  suffix?: ReactNode
  clearable?: boolean
  onClear?: () => void
  showPasswordToggle?: boolean
  showCount?: boolean
  ref?: Ref<HTMLInputElement>
}

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {open ? (
        <>
          <path d="M2.5 10s2.7-5 7.5-5 7.5 5 7.5 5-2.7 5-7.5 5-7.5-5-7.5-5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="10" cy="10" r="2.1" stroke="currentColor" strokeWidth="1.4" />
        </>
      ) : (
        <>
          <path d="M3 3l14 14M8.2 5.3A8.2 8.2 0 0 1 10 5c4.8 0 7.5 5 7.5 5a12 12 0 0 1-2 2.5M12 14.5A8 8 0 0 1 10 15c-4.8 0-7.5-5-7.5-5a12 12 0 0 1 2.2-2.7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}

export function Input({
  size = 'md',
  shape,
  invalid = false,
  disabled = false,
  type = 'text',
  className,
  prefix,
  suffix,
  clearable = false,
  onClear,
  showPasswordToggle = false,
  showCount = false,
  onCompositionStart,
  onCompositionEnd,
  onKeyDown,
  onEnter,
  onChange,
  onValueChange,
  ref,
  value,
  defaultValue,
  maxLength,
  ...props
}: InputProps) {
  const text = useText()
  const ariaInvalid = invalid ? true : props['aria-invalid']
  const markedInvalid = ariaInvalid === true || (typeof ariaInvalid === 'string' && ariaInvalid !== 'false')
  const composingRef = useRef(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [uncontrolledLength, setUncontrolledLength] = useState(() => String(defaultValue ?? '').length)
  const hasExtras = prefix !== undefined || suffix !== undefined || clearable || showPasswordToggle || showCount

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

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setUncontrolledLength(event.target.value.length)
    onChange?.(event)
    onValueChange?.(event.target.value)
  }

  const inputType = showPasswordToggle ? (passwordVisible ? 'text' : 'password') : type
  const count = value !== undefined ? String(value).length : uncontrolledLength
  const input = (
    <input
      {...props}
      ref={node => {
        inputRef.current = node
        assignRef(ref, node)
      }}
      type={inputType}
      disabled={disabled}
      value={value}
      defaultValue={defaultValue}
      maxLength={maxLength}
      aria-invalid={ariaInvalid}
      aria-required={props.required ? true : props['aria-required']}
      data-wii-input=""
      data-size={size}
      data-shape={shape}
      data-invalid={markedInvalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={hasExtras ? 'wii-input wii-input-bare' : cn('wii-input', className)}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
      onKeyDown={handleKeyDown}
      onChange={handleChange}
    />
  )

  if (!hasExtras) return input

  return (
    <div
      data-wii-input-shell=""
      data-size={size}
      data-shape={shape}
      data-invalid={markedInvalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-input-shell', className)}
    >
      {prefix !== undefined && <span className="wii-input-prefix">{prefix}</span>}
      {input}
      <span className="wii-input-suffix">
        {suffix}
        {clearable && onClear && (
          <button
            type="button"
            className="wii-input-action"
            aria-label={text('clearInput')}
            disabled={disabled}
            onClick={() => {
              onClear()
              requestAnimationFrame(() => inputRef.current?.focus())
            }}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {showPasswordToggle && (
          <button
            type="button"
            className="wii-input-action"
            aria-label={passwordVisible ? text('hidePassword') : text('showPassword')}
            aria-pressed={passwordVisible}
            disabled={disabled}
            onClick={() => setPasswordVisible(current => !current)}
          >
            <EyeIcon open={passwordVisible} />
          </button>
        )}
        {showCount && (
          <span className="wii-input-count" aria-label={maxLength ? text('charCountLimit', count, maxLength) : text('charCount', count)}>
            {count}{maxLength ? `/${maxLength}` : ''}
          </span>
        )}
      </span>
    </div>
  )
}
