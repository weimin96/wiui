import {
  useId,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'

export type SwitchProps = Omit<ComponentPropsWithRef<'button'>, 'type' | 'onChange'> & {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  onValueChange?: (checked: boolean) => void
  invalid?: boolean
  required?: boolean
  readOnly?: boolean
  label?: ReactNode
}

export function Switch({
  id: providedId,
  checked: controlledChecked,
  defaultChecked = false,
  onCheckedChange,
  onValueChange,
  disabled = false,
  invalid = false,
  required = false,
  readOnly = false,
  label,
  className,
  onClick,
  ...props
}: SwitchProps) {
  const autoId = useId()
  const id = providedId ?? autoId
  const [uncontrolled, setUncontrolled] = useState(defaultChecked)
  const isControlled = controlledChecked !== undefined
  const checked = isControlled ? controlledChecked : uncontrolled

  const toggle = () => {
    if (disabled || readOnly) return
    const next = !checked
    if (!isControlled) setUncontrolled(next)
    onCheckedChange?.(next)
    onValueChange?.(next)
  }

  return (
    <div
      className={cn('wii-switch-wrap', className)}
      data-wii-switch-wrap=""
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
    >
      <button
        {...props}
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-invalid={invalid || props['aria-invalid'] || undefined}
        aria-required={required || props['aria-required'] || undefined}
        aria-readonly={readOnly || undefined}
        disabled={disabled}
        data-wii-switch=""
        data-state={checked ? 'checked' : 'unchecked'}
        data-invalid={invalid ? '' : undefined}
        className="wii-switch"
        onClick={event => {
          onClick?.(event)
          if (!event.defaultPrevented) toggle()
        }}
      >
        <span className="wii-switch-thumb" aria-hidden="true" />
      </button>
      {label !== undefined && (
        <label htmlFor={id} className="wii-switch-label">
          {label}
        </label>
      )}
    </div>
  )
}

Switch.displayName = 'Switch'
