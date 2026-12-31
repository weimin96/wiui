import {
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
} from 'react'
import { assignRef, cn } from './cn.js'
import { isImeComposing } from './interaction-helpers.js'
import { useLocale } from './locale.js'

export type SearchInputProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'size' | 'onChange' | 'onSubmit'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onSearch?: (value: string) => void
  onClear?: () => void
  loading?: boolean
  clearable?: boolean
  invalid?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function SearchInput({
  id: providedId,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  onSearch,
  onClear,
  loading = false,
  clearable = true,
  invalid = false,
  disabled = false,
  readOnly = false,
  size = 'md',
  placeholder,
  className,
  onKeyDown,
  ref,
  ...props
}: SearchInputProps) {
  const autoId = useId()
  const id = providedId ?? autoId
  const { messages } = useLocale()
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const inputRef = useRef<HTMLInputElement | null>(null)
  const composingRef = useRef(false)

  const update = (next: string) => {
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  const handleClear = () => {
    if (disabled || readOnly) return
    update('')
    onClear?.()
    inputRef.current?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || composingRef.current || isImeComposing(event)) return
    if (event.key === 'Enter') {
      onSearch?.(value)
    } else if (event.key === 'Escape' && value && clearable && !disabled && !readOnly) {
      event.preventDefault()
      handleClear()
    }
  }

  return (
    <div
      data-wii-search-input=""
      data-size={size}
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-search-input', className)}
    >
      <span className="wii-search-input-icon" aria-hidden="true">
        {loading ? (
          <span className="wii-search-spinner" />
        ) : (
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="7" cy="7" r="4.8" />
            <path d="m10.8 10.8 3.2 3.2" />
          </svg>
        )}
      </span>
      <input
        {...props}
        ref={node => {
          inputRef.current = node
          assignRef(ref, node)
        }}
        id={id}
        type="search"
        value={value}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder ?? messages.searchPlaceholder}
        aria-invalid={invalid || props['aria-invalid'] || undefined}
        className="wii-search-input-field"
        onCompositionStart={() => {
          composingRef.current = true
        }}
        onCompositionEnd={() => {
          composingRef.current = false
        }}
        onChange={e => update(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      {clearable && value.length > 0 && !disabled && !readOnly && (
        <button
          type="button"
          className="wii-search-input-clear"
          aria-label={messages.clear}
          onClick={handleClear}
        >
          ×
        </button>
      )}
    </div>
  )
}
