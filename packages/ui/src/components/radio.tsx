import {
  createContext,
  useCallback,
  useContext,
  useId,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'

type RadioContextValue = {
  name: string
  value: string
  disabled: boolean
  readOnly: boolean
  required: boolean
  onChange: (next: string) => void
}

const RadioContext = createContext<RadioContextValue | null>(null)

export type RadioGroupProps = Omit<ComponentPropsWithRef<'div'>, 'onChange'> & {
  name?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  orientation?: 'vertical' | 'horizontal'
  variant?: 'default' | 'card'
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  'aria-label'?: string
  children: ReactNode
}

function RadioGroup({
  name: providedName,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  orientation = 'vertical',
  variant = 'default',
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  className,
  children,
  ...props
}: RadioGroupProps) {
  const autoName = useId()
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolledValue

  const onChange = useCallback(
    (next: string) => {
      if (disabled || readOnly || next === value) return
      if (!isControlled) setUncontrolledValue(next)
      onValueChange?.(next)
    },
    [disabled, readOnly, value, isControlled, onValueChange],
  )

  return (
    <RadioContext.Provider value={{ name: providedName ?? autoName, value, disabled, readOnly, required, onChange }}>
      <div
        {...props}
        role="radiogroup"
        aria-orientation={orientation}
        aria-invalid={invalid || props['aria-invalid'] || undefined}
        aria-required={required || props['aria-required'] || undefined}
        aria-readonly={readOnly || undefined}
        data-wii-radio-group=""
        data-variant={variant}
        data-orientation={orientation}
        data-invalid={invalid ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        className={cn('wii-radio-group', className)}
      >
        {children}
      </div>
    </RadioContext.Provider>
  )
}

export type RadioItemProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'name' | 'checked' | 'onChange'> & {
  value: string
  label: ReactNode
}

function RadioItem({ value, label, disabled: itemDisabled = false, className, id: providedId, ...props }: RadioItemProps) {
  const ctx = useContext(RadioContext)
  if (!ctx) throw new Error('Radio.Item must be used inside Radio.Group')
  const autoId = useId()
  const id = providedId ?? autoId
  const disabled = ctx.disabled || itemDisabled
  const checked = ctx.value === value

  return (
    <label
      htmlFor={id}
      data-wii-radio=""
      data-checked={checked ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-radio-label', className)}
    >
      <input
        {...props}
        id={id}
        type="radio"
        name={ctx.name}
        value={value}
        checked={checked}
        disabled={disabled}
        readOnly={ctx.readOnly}
        required={ctx.required}
        className="wii-radio-input"
        onChange={() => ctx.onChange(value)}
      />
      <span className="wii-radio-text">{label}</span>
    </label>
  )
}

export const Radio = {
  Group: RadioGroup,
  Item: RadioItem,
}
