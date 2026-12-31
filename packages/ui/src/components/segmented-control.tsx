import {
  useCallback,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useLocale } from './locale.js'

export type SegmentedControlOption = {
  value: string
  label: ReactNode
  icon?: ReactNode
  disabled?: boolean
}

export type SegmentedControlProps = Omit<ComponentPropsWithRef<'div'>, 'onChange'> & {
  options: SegmentedControlOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
  disabled?: boolean
  'aria-label'?: string
}

export function SegmentedControl({
  options,
  value: controlledValue,
  defaultValue,
  onValueChange,
  size = 'md',
  fullWidth = false,
  disabled = false,
  className,
  ...props
}: SegmentedControlProps) {
  const firstEnabled = options.find(o => !o.disabled)?.value ?? options[0]?.value ?? ''
  const [uncontrolled, setUncontrolled] = useState(defaultValue ?? firstEnabled)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const groupRef = useRef<HTMLDivElement | null>(null)
  const { dir } = useLocale()

  const select = useCallback(
    (next: string) => {
      if (disabled || next === value) return
      if (!isControlled) setUncontrolled(next)
      onValueChange?.(next)
    },
    [disabled, value, isControlled, onValueChange],
  )

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    const enabled = options
      .map((o, idx) => (o.disabled ? -1 : idx))
      .filter(idx => idx !== -1)
    if (enabled.length < 2) return
    event.preventDefault()

    const pos = enabled.indexOf(currentIndex)
    let targetIdx = currentIndex
    const nextKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const prevKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    if (event.key === nextKey) targetIdx = enabled[(pos + 1) % enabled.length]!
    else if (event.key === prevKey) targetIdx = enabled[(pos - 1 + enabled.length) % enabled.length]!
    else if (event.key === 'Home') targetIdx = enabled[0]!
    else if (event.key === 'End') targetIdx = enabled[enabled.length - 1]!

    const targetOption = options[targetIdx]
    if (!targetOption) return
    select(targetOption.value)
    const buttons = groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    buttons?.[targetIdx]?.focus()
  }

  return (
    <div
      {...props}
      ref={groupRef}
      role="radiogroup"
      data-wii-segmented=""
      data-size={size}
      data-full-width={fullWidth ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-segmented', className)}
    >
      {options.map((opt, idx) => {
        const checked = opt.value === value
        const itemDisabled = disabled || Boolean(opt.disabled)
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={itemDisabled}
            tabIndex={checked ? 0 : -1}
            data-wii-segmented-item=""
            data-checked={checked ? '' : undefined}
            className="wii-segmented-item"
            onClick={() => select(opt.value)}
            onKeyDown={e => handleKeyDown(e, idx)}
          >
            {opt.icon && <span className="wii-segmented-icon" aria-hidden="true">{opt.icon}</span>}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
