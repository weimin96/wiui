import {
  useId,
  useState,
  type ComponentPropsWithRef,
} from 'react'
import { cn } from './cn.js'
import { useLocale } from './locale.js'

export type PasswordInputProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'size' | 'onChange'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  visible?: boolean
  defaultVisible?: boolean
  onVisibleChange?: (visible: boolean) => void
  showToggle?: boolean
  invalid?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function PasswordInput({
  id: providedId,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  visible: controlledVisible,
  defaultVisible = false,
  onVisibleChange,
  showToggle = true,
  invalid = false,
  disabled = false,
  readOnly = false,
  size = 'md',
  className,
  ref,
  ...props
}: PasswordInputProps) {
  const autoId = useId()
  const id = providedId ?? autoId
  const { messages } = useLocale()
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const isValueControlled = controlledValue !== undefined
  const value = isValueControlled ? controlledValue : uncontrolledValue

  const [uncontrolledVisible, setUncontrolledVisible] = useState(defaultVisible)
  const isVisibleControlled = controlledVisible !== undefined
  const visible = isVisibleControlled ? controlledVisible : uncontrolledVisible

  const toggleVisible = () => {
    if (disabled) return
    const next = !visible
    if (!isVisibleControlled) setUncontrolledVisible(next)
    onVisibleChange?.(next)
  }

  return (
    <div
      data-wii-password-input=""
      data-size={size}
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-password-input', className)}
    >
      <input
        {...props}
        ref={ref}
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={invalid || props['aria-invalid'] || undefined}
        className="wii-password-input-field"
        onChange={e => {
          const next = e.target.value
          if (!isValueControlled) setUncontrolledValue(next)
          onValueChange?.(next)
        }}
      />
      {showToggle && (
        <button
          type="button"
          className="wii-password-input-toggle"
          disabled={disabled}
          aria-label={visible ? messages.hidePassword : messages.showPassword}
          aria-pressed={visible}
          onClick={toggleVisible}
        >
          {visible ? (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 2l12 12" />
              <path d="M6.6 6.7a2 2 0 0 0 2.7 2.7" />
              <path d="M4.2 4.4C2.7 5.4 1.7 7 1.5 8c.6 2.1 3.1 4.5 6.5 4.5 1.3 0 2.5-.3 3.5-.9" />
              <path d="M9.7 3.7C11.9 4.3 13.7 6 14.5 8c-.2.7-.7 1.5-1.3 2.2" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M1.5 8C2.4 5.5 4.9 3.5 8 3.5S13.6 5.5 14.5 8c-.9 2.5-3.4 4.5-6.5 4.5S2.4 10.5 1.5 8Z" />
              <circle cx="8" cy="8" r="2" />
            </svg>
          )}
        </button>
      )}
    </div>
  )
}
