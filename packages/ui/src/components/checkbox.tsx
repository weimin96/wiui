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
}

export function Checkbox({
  id: providedId,
  label,
  indeterminate = false,
  disabled = false,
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
        className="wii-checkbox-input"
      />
      {label !== undefined && <span className="wii-checkbox-text">{label}</span>}
    </label>
  )
}
