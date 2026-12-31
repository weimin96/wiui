import { useEffect, useId, useRef, useState, type FocusEvent, type ReactNode, type Ref } from 'react'
import { Checkbox } from './checkbox.js'
import { assignRef, cn } from './cn.js'
import { useText } from './locale.js'

export type CheckboxGroupOption = {
  value: string
  label: ReactNode
  disabled?: boolean
  description?: string
}

export type CheckboxGroupProps = {
  options: CheckboxGroupOption[]
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  label?: string
  orientation?: 'vertical' | 'horizontal'
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  selectAll?: boolean
  selectAllLabel?: string
  id?: string
  name?: string
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  ref?: Ref<HTMLInputElement>
}

export function CheckboxGroup({
  options,
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  onBlur,
  label,
  orientation = 'vertical',
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  selectAll = false,
  selectAllLabel,
  id: providedId,
  name,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  ref,
}: CheckboxGroupProps) {
  const text = useText()
  const resolvedSelectAllLabel = selectAllLabel ?? text('selectAllPlain')
  const autoId = useId()
  const id = providedId ?? autoId
  const [uncontrolled, setUncontrolled] = useState<string[]>(defaultValue)
  const isControlled = controlledValue !== undefined
  const selected = isControlled ? controlledValue : uncontrolled
  const selectAllRef = useRef<HTMLInputElement | null>(null)
  const enabledValues = options.filter(option => !option.disabled).map(option => option.value)
  const selectedEnabled = enabledValues.filter(item => selected.includes(item))
  const allChecked = enabledValues.length > 0 && selectedEnabled.length === enabledValues.length
  const indeterminate = selectedEnabled.length > 0 && !allChecked

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = indeterminate
  }, [indeterminate])

  const commit = (next: string[]) => {
    if (disabled || readOnly) return
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  const toggleOption = (optionValue: string, checked: boolean) => {
    if (checked) commit([...selected.filter(item => item !== optionValue), optionValue])
    else commit(selected.filter(item => item !== optionValue))
  }

  return (
    <div
      id={id}
      role="group"
      aria-label={ariaLabel ?? label}
      aria-describedby={ariaDescribedBy}
      aria-errormessage={ariaErrorMessage}
      aria-invalid={invalid || ariaInvalid || undefined}
      aria-required={required || ariaRequired || undefined}
      aria-readonly={readOnly || undefined}
      data-wii-checkbox-group=""
      data-orientation={orientation}
      data-invalid={invalid ? '' : undefined}
      className={cn('wii-checkbox-group', className)}
    >
      {selectAll && (
        <Checkbox
          ref={node => {
            selectAllRef.current = node
            assignRef(ref, node)
          }}
          label={resolvedSelectAllLabel}
          checked={allChecked}
          indeterminate={indeterminate}
          disabled={disabled || enabledValues.length === 0}
          readOnly={readOnly}
          invalid={invalid}
          onBlur={onBlur}
          onChange={event => {
            if (event.target.checked) commit(Array.from(new Set([...selected, ...enabledValues])))
            else commit(selected.filter(item => !enabledValues.includes(item)))
          }}
        />
      )}
      {options.map((option, index) => {
        const checked = selected.includes(option.value)
        return (
          <div key={option.value} className="wii-checkbox-group-option">
            <Checkbox
              ref={!selectAll && index === 0 ? ref : undefined}
              name={name}
              value={option.value}
              label={option.label}
              checked={checked}
              disabled={disabled || option.disabled}
              readOnly={readOnly}
              invalid={invalid}
              onBlur={onBlur}
              onChange={event => toggleOption(option.value, event.target.checked)}
            />
            {option.description && <span className="wii-checkbox-group-desc">{option.description}</span>}
          </div>
        )
      })}
    </div>
  )
}
