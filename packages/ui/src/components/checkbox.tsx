import {
  useEffect,
  useId,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react'
import { assignRef, cn } from './cn.js'

export type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type'> & {
  label?: ReactNode
  indeterminate?: boolean
  invalid?: boolean
  onCheckedChange?: (checked: boolean) => void
}

export function Checkbox({
  id: providedId,
  label,
  indeterminate = false,
  invalid = false,
  disabled = false,
  readOnly = false,
  required = false,
  onChange,
  onCheckedChange,
  className,
  ref,
  ...props
}: CheckboxProps) {
  const autoId = useId()
  const id = providedId ?? autoId
  const innerRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (innerRef.current) {
      innerRef.current.indeterminate = indeterminate
    }
  }, [indeterminate])

  return (
    <label
      htmlFor={id}
      data-wii-checkbox=""
      data-disabled={disabled ? '' : undefined}
      data-invalid={invalid ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      className={cn('wii-checkbox-label', className)}
    >
      <input
        {...props}
        id={id}
        ref={node => {
          innerRef.current = node
          assignRef(ref, node)
        }}
        type="checkbox"
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        aria-invalid={invalid || props['aria-invalid'] || undefined}
        aria-required={required || props['aria-required'] || undefined}
        aria-readonly={readOnly || undefined}
        className="wii-checkbox-input"
        onChange={event => {
          if (readOnly) {
            event.preventDefault()
            return
          }
          onChange?.(event)
          onCheckedChange?.(event.target.checked)
        }}
      />
      {label !== undefined && <span className="wii-checkbox-text">{label}</span>}
    </label>
  )
}

Checkbox.displayName = 'Checkbox'
