import {
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { assignRef, cn } from './cn.js'
import { useText } from './locale.js'

export type NumberInputFormatStyle = 'decimal' | 'currency' | 'percent'

export type NumberInputProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'size'
> & {
  value?: number | null
  defaultValue?: number | null
  onValueChange?: (value: number | null) => void
  min?: number
  max?: number
  step?: number
  precision?: number
  locale?: string
  formatStyle?: NumberInputFormatStyle
  currency?: string
  /** Prevent accidental scroll-wheel increments while focused. Defaults to true. */
  preventWheelChange?: boolean
  prefix?: ReactNode
  suffix?: ReactNode
  showStepper?: boolean
  invalid?: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  placeholder?: string
  id?: string
  className?: string
  ref?: Ref<HTMLInputElement>
}

function formatNumber(
  value: number,
  locale?: string,
  precision?: number,
  formatStyle: NumberInputFormatStyle = 'decimal',
  currency?: string,
): string {
  try {
    const options: Intl.NumberFormatOptions = {
      style: formatStyle,
      maximumFractionDigits: precision ?? (formatStyle === 'currency' ? 2 : 10),
      useGrouping: true,
    }
    if (formatStyle === 'currency') {
      options.currency = currency ?? 'CNY'
    }
    return new Intl.NumberFormat(locale, options).format(value)
  } catch {
    return String(value)
  }
}

function parseNumber(raw: string, locale?: string, formatStyle: NumberInputFormatStyle = 'decimal'): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  let group = ''
  let decimal = '.'
  try {
    const parts = new Intl.NumberFormat(locale).formatToParts(12345.6)
    group = parts.find(part => part.type === 'group')?.value ?? ''
    decimal = parts.find(part => part.type === 'decimal')?.value ?? '.'
  } catch {
    // Use default separators.
  }
  let normalized = trimmed.replace(/\s/g, '')
  if (formatStyle === 'currency') {
    normalized = normalized.replace(/[^\d.,+-]/g, '')
  } else if (formatStyle === 'percent') {
    normalized = normalized.replace(/%/g, '')
  }
  if (group) normalized = normalized.split(group).join('')
  if (decimal !== '.') normalized = normalized.split(decimal).join('.')
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(normalized)) return null
  const result = Number(normalized)
  if (!Number.isFinite(result)) return null
  return formatStyle === 'percent' && trimmed.includes('%') ? result / 100 : result
}

function roundTo(value: number, precision?: number): number {
  if (precision === undefined) return value
  const factor = 10 ** Math.max(0, Math.min(12, precision))
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function ChevronIcon({ up = false }: { up?: boolean }) {
  return (
    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true">
      <path d={up ? 'm1 5 4-4 4 4' : 'm1 1 4 4 4-4'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function NumberInput({
  value: controlledValue,
  defaultValue = null,
  onValueChange,
  min,
  max,
  step = 1,
  precision,
  locale,
  formatStyle = 'decimal',
  currency,
  preventWheelChange = true,
  prefix,
  suffix,
  showStepper = true,
  invalid = false,
  disabled = false,
  readOnly = false,
  required = false,
  placeholder,
  id: providedId,
  className,
  ref,
  onFocus,
  onBlur,
  onKeyDown,
  onWheel,
  ...props
}: NumberInputProps) {
  const text = useText()
  const autoId = useId()
  const id = providedId ?? autoId
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [uncontrolled, setUncontrolled] = useState<number | null>(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const [draft, setDraft] = useState<string | null>(null)

  const normalize = (next: number): number => {
    let result = roundTo(next, precision)
    if (min !== undefined) result = Math.max(min, result)
    if (max !== undefined) result = Math.min(max, result)
    return roundTo(result, precision)
  }

  const commit = (next: number | null) => {
    const normalized = next === null ? null : normalize(next)
    if (!isControlled) setUncontrolled(normalized)
    if (normalized !== value) onValueChange?.(normalized)
    setDraft(null)
  }

  const commitDraft = () => {
    if (draft === null || readOnly) return
    if (!draft.trim()) {
      commit(null)
      return
    }
    const parsed = parseNumber(draft, locale, formatStyle)
    if (parsed === null) {
      setDraft(null)
      return
    }
    commit(parsed)
  }

  const nudge = (direction: 1 | -1, multiplier = 1) => {
    if (disabled || readOnly) return
    const base = value ?? (draft !== null ? parseNumber(draft, locale, formatStyle) : null) ?? (min ?? 0)
    commit(base + direction * step * multiplier)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || disabled || readOnly) return
    const key = event.key
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault()
      nudge(key === 'ArrowUp' ? 1 : -1, event.shiftKey ? 10 : 1)
    } else if (key === 'PageUp' || key === 'PageDown') {
      event.preventDefault()
      nudge(key === 'PageUp' ? 1 : -1, 10)
    } else if (key === 'Home' && min !== undefined) {
      event.preventDefault()
      commit(min)
    } else if (key === 'End' && max !== undefined) {
      event.preventDefault()
      commit(max)
    } else if (key === 'Enter') {
      commitDraft()
    } else if (key === 'Escape') {
      event.preventDefault()
      setDraft(null)
    }
  }

  const display =
    draft !== null
      ? draft
      : value === null || value === undefined
        ? ''
        : formatNumber(value, locale, precision, formatStyle, currency)
  const atMax = max !== undefined && value !== null && value !== undefined && value >= max
  const atMin = min !== undefined && value !== null && value !== undefined && value <= min

  return (
    <div
      data-wii-number-input=""
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-number-input', className)}
    >
      {prefix !== undefined && <span className="wii-number-input-affix">{prefix}</span>}
      <input
        {...props}
        ref={node => {
          inputRef.current = node
          assignRef(ref, node)
        }}
        id={id}
        type="text"
        role="spinbutton"
        inputMode={precision === 0 ? 'numeric' : 'decimal'}
        autoComplete="off"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value === null || value === undefined ? undefined : value}
        aria-valuetext={
          value === null || value === undefined
            ? undefined
            : formatNumber(value, locale, precision, formatStyle, currency)
        }
        aria-invalid={invalid || props['aria-invalid'] || undefined}
        aria-required={required || props['aria-required'] || undefined}
        aria-readonly={readOnly || undefined}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        placeholder={placeholder}
        className="wii-number-input-field"
        value={display}
        onFocus={(event: FocusEvent<HTMLInputElement>) => {
          onFocus?.(event)
          event.currentTarget.select()
        }}
        onBlur={(event: FocusEvent<HTMLInputElement>) => {
          commitDraft()
          onBlur?.(event)
        }}
        onChange={event => {
          if (readOnly) return
          setDraft(event.target.value)
        }}
        onWheel={event => {
          onWheel?.(event)
          if (preventWheelChange && document.activeElement === event.currentTarget) {
            event.currentTarget.blur()
          }
        }}
        onKeyDown={handleKeyDown}
      />
      {suffix !== undefined && <span className="wii-number-input-affix">{suffix}</span>}
      {showStepper && (
        <span className="wii-number-input-stepper">
          <button type="button" tabIndex={-1} aria-label={text('increase')} disabled={disabled || readOnly || atMax} onMouseDown={event => event.preventDefault()} onClick={() => nudge(1)}>
            <ChevronIcon up />
          </button>
          <button type="button" tabIndex={-1} aria-label={text('decrease')} disabled={disabled || readOnly || atMin} onMouseDown={event => event.preventDefault()} onClick={() => nudge(-1)}>
            <ChevronIcon />
          </button>
        </span>
      )}
    </div>
  )
}
