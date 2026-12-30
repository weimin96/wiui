import { useId, useState, type ComponentPropsWithRef, type CSSProperties } from 'react'
import { cn } from './cn.js'

export type SliderProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'value' | 'defaultValue' | 'onChange'> & {
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  label?: string
  unit?: string
  showValue?: boolean
  onValueChange?: (value: number) => void
}

export function Slider({
  id: providedId,
  value: controlledValue,
  defaultValue = 50,
  min = 0,
  max = 100,
  step = 1,
  label,
  unit = '',
  showValue = true,
  disabled = false,
  onValueChange,
  className,
  style,
  ...props
}: SliderProps) {
  const autoId = useId()
  const id = providedId ?? autoId
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const range = max - min
  const progress = range > 0 ? Math.min(100, Math.max(0, ((value - min) / range) * 100)) : 0

  return (
    <div className={cn('wii-slider', className)} data-wii-slider="" data-disabled={disabled ? '' : undefined}>
      {(label || showValue) && (
        <div className="wii-slider-head">
          {label && (
            <label htmlFor={id} className="wii-slider-label">
              {label}
            </label>
          )}
          {showValue && (
            <span className="wii-slider-value" data-testid="slider-value">
              {value}
              {unit}
            </span>
          )}
        </div>
      )}
      <input
        {...props}
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        className="wii-slider-input"
        style={{ '--wii-slider-progress': `${progress}%`, ...style } as CSSProperties}
        onChange={e => {
          const next = Number(e.target.value)
          if (!isControlled) setUncontrolled(next)
          onValueChange?.(next)
        }}
      />
    </div>
  )
}
