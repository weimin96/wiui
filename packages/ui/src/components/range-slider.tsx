import { useId, useState, type CSSProperties, type FocusEvent, type Ref } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type RangeSliderMark = {
  value: number
  label?: string
}

export type RangeSliderProps = {
  value?: [number, number]
  defaultValue?: [number, number]
  min?: number
  max?: number
  step?: number
  label?: string
  unit?: string
  showValue?: boolean
  orientation?: 'horizontal' | 'vertical'
  marks?: RangeSliderMark[]
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  onValueChange?: (value: [number, number]) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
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

export function RangeSlider({
  value: controlledValue,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  label,
  unit = '',
  showValue = true,
  orientation = 'horizontal',
  marks,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  onValueChange,
  onBlur,
  id: providedId,
  name,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  ref,
}: RangeSliderProps) {
  const text = useText()
  const autoId = useId()
  const id = providedId ?? autoId
  const [uncontrolled, setUncontrolled] = useState<[number, number]>(() => defaultValue ?? [min, max])
  const isControlled = controlledValue !== undefined
  const [low, high] = isControlled ? controlledValue : uncontrolled
  const range = Math.max(1e-9, max - min)
  const lowPercent = Math.max(0, Math.min(100, ((low - min) / range) * 100))
  const highPercent = Math.max(0, Math.min(100, ((high - min) / range) * 100))

  const commit = (next: [number, number]) => {
    if (disabled || readOnly) return
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  const handleLow = (next: number) => {
    commit([Math.min(next, high), high])
  }

  const handleHigh = (next: number) => {
    commit([low, Math.max(next, low)])
  }

  const isVertical = orientation === 'vertical'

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
      data-wii-range-slider=""
      data-orientation={orientation}
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-range-slider', className)}
    >
      {(label || showValue) && (
        <div className="wii-range-slider-head">
          {label && <span className="wii-range-slider-label">{label}</span>}
          {showValue && (
            <span className="wii-range-slider-value" data-testid="range-slider-value">
              {low}{unit} – {high}{unit}
            </span>
          )}
        </div>
      )}
      <div className="wii-range-slider-track-wrap">
        <span className="wii-range-slider-track" aria-hidden="true" />
        <span
          className="wii-range-slider-fill"
          aria-hidden="true"
          style={
            isVertical
              ? { bottom: `${lowPercent}%`, height: `${Math.max(0, highPercent - lowPercent)}%` }
              : { left: `${lowPercent}%`, width: `${Math.max(0, highPercent - lowPercent)}%` }
          }
        />
        <input
          ref={ref}
          type="range"
          name={name ? `${name}.min` : undefined}
          aria-label={text('minValueAria', ariaLabel ?? label ?? text('rangeFallback'))}
          aria-orientation={orientation}
          aria-invalid={invalid || ariaInvalid || undefined}
          aria-required={required || ariaRequired || undefined}
          min={min}
          max={max}
          step={step}
          value={low}
          disabled={disabled}
          readOnly={readOnly}
          style={{ '--wii-range-thumb': 'low' } as CSSProperties}
          className="wii-range-slider-input"
          onBlur={onBlur}
          onChange={event => handleLow(Number(event.target.value))}
        />
        <input
          type="range"
          name={name ? `${name}.max` : undefined}
          aria-label={text('maxValueAria', ariaLabel ?? label ?? text('rangeFallback'))}
          aria-orientation={orientation}
          aria-invalid={invalid || ariaInvalid || undefined}
          min={min}
          max={max}
          step={step}
          value={high}
          disabled={disabled}
          readOnly={readOnly}
          style={{ '--wii-range-thumb': 'high' } as CSSProperties}
          className="wii-range-slider-input"
          onBlur={onBlur}
          onChange={event => handleHigh(Number(event.target.value))}
        />
      </div>
      {marks && marks.length > 0 && (
        <div className="wii-range-slider-marks" aria-hidden="true">
          {marks.map(mark => {
            const pct = Math.max(0, Math.min(100, ((mark.value - min) / range) * 100))
            return (
              <span
                key={mark.value}
                className="wii-range-slider-mark"
                style={isVertical ? { bottom: `${pct}%` } : { left: `${pct}%` }}
              >
                {mark.label ?? `${mark.value}${unit}`}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
