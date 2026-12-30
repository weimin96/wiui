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
  label?: ReactNode
}

export function Switch({
  id: providedId,
  checked: controlledChecked,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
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
    if (disabled) return
    const next = !checked
    if (!isControlled) setUncontrolled(next)
    onCheckedChange?.(next)
  }

  return (
    <div className={cn('wii-switch-wrap', className)} data-wii-switch-wrap="">
      <button
        {...props}
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        data-wii-switch=""
        data-state={checked ? 'checked' : 'unchecked'}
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
