import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from 'react'
import { returnOverlayFocus } from './overlay-stack.js'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
import { assignRef, cn } from './cn.js'
import {
  formatColorDisplay,
  hexToRgba,
  hsvaToRgba,
  isValidHexColor,
  rgbaToHex,
  rgbaToHsva,
  type ColorFormat,
  type HsvaColor,
} from './color-utils.js'
import { isImeComposing, scrollOptionIntoView } from './interaction-helpers.js'
import { useLocale, useText } from './locale.js'
import { useOverlayManager, UIPortal } from './provider.js'
import type { TreeNode } from './tree.js'

/* ---------- Shared date/time helpers ---------- */
function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function parseISODate(value: string | undefined): Date | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (!match) return null
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

function parseTimeParts(value: string | undefined): { hour: number; minute: number; second: number } | null {
  if (!value) return null
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(value.trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  const second = match[3] ? Number(match[3]) : 0
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) return null
  return { hour, minute, second }
}

function CalendarSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="2.8" y="4.2" width="12.4" height="11" rx="2.4" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 2.6v3M12 2.6v3M3 7.6h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function ClockSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="6.4" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 5.5v3.8l2.5 1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ClearSvg() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function ChevronSvg({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d={direction === 'left' ? 'm10 3.5-4.5 4.5L10 12.5' : 'm6 3.5 4.5 4.5L6 12.5'}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/* ---------- DatePicker ---------- */
export type DatePickerMode = 'date' | 'month' | 'year' | 'datetime'
export type DatePickerPreset = { label: string; value: string }

export type DatePickerProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max'
> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Picker granularity: date (YYYY-MM-DD), month (YYYY-MM), year (YYYY), or datetime (YYYY-MM-DDTHH:mm). */
  picker?: DatePickerMode
  presets?: DatePickerPreset[]
  min?: string
  max?: string
  disabledDates?: (date: Date) => boolean
  locale?: string
  /** First day of week: 0 = Sunday, 1 = Monday. Defaults automatically by locale. */
  weekStartsOn?: 0 | 1
  clearable?: boolean
  showToday?: boolean
  label?: string
  invalid?: boolean
}

function defaultWeekStartsOnForLocale(locale: string): 0 | 1 {
  const lower = locale.toLowerCase()
  if (lower.startsWith('ar') || lower === 'en-us' || lower.startsWith('ja')) return 0
  return 1
}

export function DatePicker({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  picker = 'date',
  presets,
  min,
  max,
  disabledDates,
  locale,
  weekStartsOn,
  clearable = true,
  showToday = true,
  label,
  invalid = false,
  disabled = false,
  readOnly = false,
  required = false,
  placeholder,
  id: providedId,
  className,
  onBlur,
  ref,
  ...props
}: DatePickerProps) {
  const text = useText()
  const { locale: contextLocale, dir } = useLocale()
  const effectiveLocale = locale ?? contextLocale
  const effectiveWeekStartsOn = weekStartsOn ?? defaultWeekStartsOnForLocale(effectiveLocale)
  const overlayManager = useOverlayManager()
  const autoId = useId()
  const id = providedId ?? autoId
  const overlayId = useId()
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled

  const [open, setOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'date' | 'month' | 'year'>(
    picker === 'month' ? 'month' : picker === 'year' ? 'year' : 'date',
  )
  const [cursorDate, setCursorDate] = useState<Date>(() => parseISODate(value) ?? new Date())
  const [layerIndex, setLayerIndex] = useState(0)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 380,
    transformOrigin: 'top left',
  })

  const rootRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  const commit = useCallback(
    (next: string) => {
      if (disabled || readOnly) return
      if (!isControlled) setUncontrolled(next)
      onValueChange?.(next)
    },
    [disabled, readOnly, isControlled, onValueChange],
  )

  const openPanel = () => {
    if (disabled || readOnly) return
    const parsed = parseISODate(value)
    if (parsed) setCursorDate(parsed)
    else if (picker === 'month' && /^\d{4}-\d{2}$/.test(value)) {
      const [y, m] = value.split('-').map(Number)
      if (y && m) setCursorDate(new Date(y, m - 1, 1))
    } else if (picker === 'year' && /^\d{4}$/.test(value)) {
      setCursorDate(new Date(Number(value), 0, 1))
    }
    setViewMode(picker === 'month' ? 'month' : picker === 'year' ? 'year' : 'date')
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    overlayManager.pushOverlay(overlayId)
    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchor = rootRef.current?.getBoundingClientRect()
      const panel = panelRef.current?.getBoundingClientRect()
      if (!anchor) return
      setPos(
        computeFloatingPosition(
          anchor,
          { width: panel?.width || 308, height: panel?.height || 340 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 6, padding: 8, direction: dir },
        ),
      )
    }
    const raf = requestAnimationFrame(update)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && overlayManager.isTopOverlay(overlayId)) {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        inputRef.current?.focus()
      }
    }
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (target && (rootRef.current?.contains(target) || panelRef.current?.contains(target))) return
      setOpen(false)
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, open, overlayId, dir])

  const minDate = parseISODate(min)
  const maxDate = parseISODate(max)
  const todayISO = toISODate(new Date())

  const isDayDisabled = (date: Date) => {
    const iso = toISODate(date)
    if (minDate && iso < toISODate(minDate)) return true
    if (maxDate && iso > toISODate(maxDate)) return true
    return Boolean(disabledDates?.(date))
  }

  const timePart = useMemo(() => {
    if (picker !== 'datetime') return { hour: 9, minute: 0 }
    const m = /T(\d{2}):(\d{2})/.exec(value)
    return m ? { hour: Number(m[1]), minute: Number(m[2]) } : { hour: 9, minute: 0 }
  }, [picker, value])

  const year = cursorDate.getFullYear()
  const monthIndex = cursorDate.getMonth()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const firstWeekday = new Date(year, monthIndex, 1).getDay()
  const leading = (firstWeekday - effectiveWeekStartsOn + 7) % 7
  const cells: Array<Date | null> = []
  for (let i = 0; i < leading; i += 1) cells.push(null)
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(year, monthIndex, d))
  while (cells.length % 7 !== 0) cells.push(null)

  const weekdayLabels = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) =>
        new Intl.DateTimeFormat(effectiveLocale, { weekday: 'short' }).format(
          new Date(2024, 0, 7 + ((i + effectiveWeekStartsOn) % 7)),
        ),
      ),
    [effectiveLocale, effectiveWeekStartsOn],
  )
  const monthLabels = useMemo(
    () => Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(effectiveLocale, { month: 'short' }).format(new Date(2024, m, 1))),
    [effectiveLocale],
  )
  const decadeStart = Math.floor(year / 10) * 10
  const yearCells = Array.from({ length: 12 }, (_, i) => decadeStart - 1 + i)

  const defaultPlaceholder =
    picker === 'month' ? 'YYYY-MM' : picker === 'year' ? 'YYYY' : picker === 'datetime' ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD'

  const selectDay = (date: Date) => {
    if (isDayDisabled(date)) return
    const iso = toISODate(date)
    if (picker === 'datetime') {
      commit(`${iso}T${pad2(timePart.hour)}:${pad2(timePart.minute)}`)
    } else {
      commit(iso)
      setOpen(false)
      inputRef.current?.focus()
    }
  }

  const updateDateTime = (nextHour: number, nextMinute: number) => {
    const baseDate = parseISODate(value) ? toISODate(parseISODate(value)!) : todayISO
    commit(`${baseDate}T${pad2(nextHour)}:${pad2(nextMinute)}`)
  }

  const selectedDateISO = parseISODate(value) ? toISODate(parseISODate(value)!) : ''

  return (
    <div
      ref={rootRef}
      data-wii-date-picker=""
      data-picker={picker}
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-open={open ? '' : undefined}
      className={cn('wii-picker-field', className)}
    >
      {label && (
        <label htmlFor={id} className="wii-picker-label">
          {label}
        </label>
      )}
      <div className="wii-picker-control" data-invalid={invalid ? '' : undefined} data-disabled={disabled ? '' : undefined}>
        <input
          {...props}
          ref={node => {
            inputRef.current = node
            assignRef(ref, node)
          }}
          id={id}
          type="text"
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={invalid || props['aria-invalid'] || undefined}
          aria-required={required || props['aria-required'] || undefined}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          placeholder={placeholder ?? defaultPlaceholder}
          value={value}
          data-invalid={invalid ? '' : undefined}
          className="wii-picker-input"
          onClick={() => openPanel()}
          onKeyDown={event => {
            props.onKeyDown?.(event)
            if (event.key === 'ArrowDown' && !open) {
              event.preventDefault()
              openPanel()
            }
          }}
          onChange={e => commit(e.target.value)}
          onBlur={onBlur}
        />
        {clearable && value && !disabled && !readOnly && (
          <button
            type="button"
            className="wii-picker-icon-btn"
            aria-label={text('clearDate')}
            onClick={() => {
              commit('')
              inputRef.current?.focus()
            }}
          >
            <ClearSvg />
          </button>
        )}
        <button
          type="button"
          className="wii-picker-icon-btn"
          aria-label={text('openCalendar')}
          disabled={disabled || readOnly}
          onClick={() => (open ? setOpen(false) : openPanel())}
        >
          <CalendarSvg />
        </button>
      </div>

      {open && (
        <UIPortal>
          <div
            ref={panelRef}
            role="dialog"
            aria-label={text('selectDate')}
            data-wii-date-picker-panel=""
            className="wii-picker-panel"
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              transformOrigin: pos.transformOrigin,
              zIndex: 118 + layerIndex * 10,
            }}
          >
            {presets && presets.length > 0 && (
              <div className="wii-date-range-presets" role="group" aria-label={text('quickDate')}>
                {presets.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    className="wii-date-range-preset"
                    onClick={() => {
                      commit(preset.value)
                      setOpen(false)
                      inputRef.current?.focus()
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            <div className="wii-date-range-head">
              <button
                type="button"
                className="wii-date-range-nav"
                aria-label={viewMode === 'year' ? text('previousDecade') : viewMode === 'month' ? text('previousYear') : text('previousMonth')}
                onClick={() => {
                  if (viewMode === 'year') setCursorDate(new Date(year - 10, monthIndex, 1))
                  else if (viewMode === 'month') setCursorDate(new Date(year - 1, monthIndex, 1))
                  else setCursorDate(new Date(year, monthIndex - 1, 1))
                }}
              >
                <ChevronSvg direction="left" />
              </button>

              <div className="wii-picker-head-title">
                {viewMode === 'year' ? (
                  <span>{decadeStart} – {decadeStart + 9}</span>
                ) : (
                  <>
                    <button type="button" className="wii-picker-title-btn" onClick={() => setViewMode('year')}>
                      {text('yearText', year)}
                    </button>
                    {viewMode === 'date' && (
                      <button type="button" className="wii-picker-title-btn" onClick={() => setViewMode('month')}>
                        {monthLabels[monthIndex]}
                      </button>
                    )}
                  </>
                )}
              </div>

              <button
                type="button"
                className="wii-date-range-nav"
                aria-label={viewMode === 'year' ? text('nextDecade') : viewMode === 'month' ? text('nextYear') : text('nextMonth')}
                onClick={() => {
                  if (viewMode === 'year') setCursorDate(new Date(year + 10, monthIndex, 1))
                  else if (viewMode === 'month') setCursorDate(new Date(year + 1, monthIndex, 1))
                  else setCursorDate(new Date(year, monthIndex + 1, 1))
                }}
              >
                <ChevronSvg direction="right" />
              </button>
            </div>

            {viewMode === 'date' && (
              <>
                <div className="wii-date-range-weekdays" aria-hidden="true">
                  {weekdayLabels.map(lbl => <span key={lbl}>{lbl}</span>)}
                </div>
                <div className="wii-date-range-grid" role="grid" aria-label={text('yearMonthGrid', year, monthIndex + 1)}>
                  {cells.map((date, idx) => {
                    if (!date) return <span key={`b-${idx}`} className="wii-date-range-blank" aria-hidden="true" />
                    const iso = toISODate(date)
                    const dayDisabled = isDayDisabled(date)
                    const selected = iso === selectedDateISO
                    return (
                      <button
                        key={iso}
                        type="button"
                        role="gridcell"
                        className="wii-date-range-day"
                        data-date={iso}
                        data-today={iso === todayISO ? '' : undefined}
                        data-selected={selected ? '' : undefined}
                        aria-selected={selected}
                        disabled={dayDisabled}
                        onClick={() => selectDay(date)}
                      >
                        {date.getDate()}
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {viewMode === 'month' && (
              <div className="wii-picker-cell-grid" role="grid" aria-label={text('yearMonthsGrid', year)}>
                {monthLabels.map((mLabel, mIdx) => {
                  const ym = `${year}-${pad2(mIdx + 1)}`
                  const selected = picker === 'month' ? value === ym : monthIndex === mIdx
                  return (
                    <button
                      key={ym}
                      type="button"
                      className="wii-picker-cell"
                      data-selected={selected ? '' : undefined}
                      onClick={() => {
                        setCursorDate(new Date(year, mIdx, 1))
                        if (picker === 'month') {
                          commit(ym)
                          setOpen(false)
                          inputRef.current?.focus()
                        } else {
                          setViewMode('date')
                        }
                      }}
                    >
                      {mLabel}
                    </button>
                  )
                })}
              </div>
            )}

            {viewMode === 'year' && (
              <div className="wii-picker-cell-grid" role="grid" aria-label={text('selectYear')}>
                {yearCells.map(y => {
                  const selected = picker === 'year' ? value === String(y) : year === y
                  return (
                    <button
                      key={y}
                      type="button"
                      className="wii-picker-cell"
                      data-selected={selected ? '' : undefined}
                      onClick={() => {
                        setCursorDate(new Date(y, monthIndex, 1))
                        if (picker === 'year') {
                          commit(String(y))
                          setOpen(false)
                          inputRef.current?.focus()
                        } else {
                          setViewMode(picker === 'month' ? 'month' : 'date')
                        }
                      }}
                    >
                      {y}
                    </button>
                  )
                })}
              </div>
            )}

            {picker === 'datetime' && viewMode === 'date' && (
              <div className="wii-picker-datetime-bar">
                <span className="wii-picker-datetime-label">{text('timeLabel')}</span>
                <select
                  aria-label={text('selectHour')}
                  className="wii-picker-mini-select"
                  value={timePart.hour}
                  onChange={e => updateDateTime(Number(e.target.value), timePart.minute)}
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>{text('hourOption', pad2(h))}</option>
                  ))}
                </select>
                <select
                  aria-label={text('selectMinute')}
                  className="wii-picker-mini-select"
                  value={timePart.minute}
                  onChange={e => updateDateTime(timePart.hour, Number(e.target.value))}
                >
                  {Array.from({ length: 12 }, (_, i) => i * 5).map(m => (
                    <option key={m} value={m}>{text('minuteOption', pad2(m))}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="wii-date-range-foot">
              {showToday ? (
                <button
                  type="button"
                  className="wii-date-range-cancel"
                  onClick={() => {
                    const now = new Date()
                    if (picker === 'year') commit(String(now.getFullYear()))
                    else if (picker === 'month') commit(`${now.getFullYear()}-${pad2(now.getMonth() + 1)}`)
                    else if (picker === 'datetime') commit(`${toISODate(now)}T${pad2(now.getHours())}:${pad2(now.getMinutes())}`)
                    else commit(toISODate(now))
                    setOpen(false)
                    inputRef.current?.focus()
                  }}
                >
                  {picker === 'datetime' ? text('nowLabel') : picker === 'month' ? text('thisMonth') : picker === 'year' ? text('thisYear') : text('today')}
                </button>
              ) : <span />}
              <button type="button" className="wii-date-range-cancel" onClick={() => setOpen(false)}>{text('ok')}</button>
            </div>
          </div>
        </UIPortal>
      )}
    </div>
  )
}

/* ---------- TimePicker ---------- */
export type TimePickerPreset = { label: string; value: string }

export type TimePickerProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'value' | 'defaultValue' | 'onChange'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  showSeconds?: boolean
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
  minTime?: string
  maxTime?: string
  presets?: TimePickerPreset[]
  clearable?: boolean
  label?: string
  invalid?: boolean
}

export function TimePicker({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  showSeconds = false,
  use12Hours = false,
  hourStep = 1,
  minuteStep = 5,
  secondStep = 5,
  minTime,
  maxTime,
  presets,
  clearable = true,
  label,
  invalid = false,
  disabled = false,
  readOnly = false,
  required = false,
  placeholder,
  id: providedId,
  className,
  onBlur,
  ref,
  ...props
}: TimePickerProps) {
  const text = useText()
  const { dir } = useLocale()
  const overlayManager = useOverlayManager()
  const autoId = useId()
  const id = providedId ?? autoId
  const overlayId = useId()
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const [open, setOpen] = useState(false)
  const [layerIndex, setLayerIndex] = useState(0)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 320,
    transformOrigin: 'top left',
  })

  const rootRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  const commit = useCallback(
    (next: string) => {
      if (disabled || readOnly) return
      if (!isControlled) setUncontrolled(next)
      onValueChange?.(next)
    },
    [disabled, readOnly, isControlled, onValueChange],
  )

  useEffect(() => {
    if (!open) return
    overlayManager.pushOverlay(overlayId)
    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchor = rootRef.current?.getBoundingClientRect()
      const panel = panelRef.current?.getBoundingClientRect()
      if (!anchor) return
      setPos(
        computeFloatingPosition(
          anchor,
          { width: panel?.width || 240, height: panel?.height || 280 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 6, padding: 8, direction: dir },
        ),
      )
    }
    const raf = requestAnimationFrame(update)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && overlayManager.isTopOverlay(overlayId)) {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        inputRef.current?.focus()
      }
    }
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (target && (rootRef.current?.contains(target) || panelRef.current?.contains(target))) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, open, overlayId, dir])

  const parsed = parseTimeParts(value) ?? { hour: 9, minute: 0, second: 0 }
  const isPM = parsed.hour >= 12
  const displayHour12 = parsed.hour % 12 === 0 ? 12 : parsed.hour % 12

  const formatTime = (h: number, m: number, s: number) =>
    showSeconds ? `${pad2(h)}:${pad2(m)}:${pad2(s)}` : `${pad2(h)}:${pad2(m)}`

  const isTimeDisabled = (h: number, m: number, s: number) => {
    const candidate = formatTime(h, m, s)
    if (minTime && candidate < minTime) return true
    if (maxTime && candidate > maxTime) return true
    return false
  }

  const hours = useMemo(() => {
    const list: number[] = []
    if (use12Hours) {
      for (let h = 1; h <= 12; h += Math.max(1, hourStep)) list.push(h)
    } else {
      for (let h = 0; h < 24; h += Math.max(1, hourStep)) list.push(h)
    }
    return list
  }, [use12Hours, hourStep])

  const minutes = useMemo(() => {
    const list: number[] = []
    for (let m = 0; m < 60; m += Math.max(1, minuteStep)) list.push(m)
    return list
  }, [minuteStep])

  const seconds = useMemo(() => {
    const list: number[] = []
    for (let s = 0; s < 60; s += Math.max(1, secondStep)) list.push(s)
    return list
  }, [secondStep])

  const selectHour = (h: number) => {
    const actualH = use12Hours ? (isPM ? (h === 12 ? 12 : h + 12) : h === 12 ? 0 : h) : h
    if (isTimeDisabled(actualH, parsed.minute, parsed.second)) return
    commit(formatTime(actualH, parsed.minute, parsed.second))
  }

  const selectPeriod = (nextPM: boolean) => {
    let nextH = parsed.hour
    if (nextPM && nextH < 12) nextH += 12
    else if (!nextPM && nextH >= 12) nextH -= 12
    if (isTimeDisabled(nextH, parsed.minute, parsed.second)) return
    commit(formatTime(nextH, parsed.minute, parsed.second))
  }

  return (
    <div
      ref={rootRef}
      data-wii-time-picker=""
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-open={open ? '' : undefined}
      className={cn('wii-picker-field', className)}
    >
      {label && (
        <label htmlFor={id} className="wii-picker-label">
          {label}
        </label>
      )}
      <div className="wii-picker-control" data-invalid={invalid ? '' : undefined} data-disabled={disabled ? '' : undefined}>
        <input
          {...props}
          ref={node => {
            inputRef.current = node
            assignRef(ref, node)
          }}
          id={id}
          type="text"
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={invalid || props['aria-invalid'] || undefined}
          aria-required={required || props['aria-required'] || undefined}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          placeholder={placeholder ?? (showSeconds ? 'HH:mm:ss' : 'HH:mm')}
          value={value}
          data-invalid={invalid ? '' : undefined}
          className="wii-picker-input"
          onClick={() => {
            if (!disabled && !readOnly) setOpen(true)
          }}
          onKeyDown={event => {
            props.onKeyDown?.(event)
            if (event.key === 'ArrowDown' && !open && !disabled && !readOnly) {
              event.preventDefault()
              setOpen(true)
            }
          }}
          onChange={e => commit(e.target.value)}
          onBlur={onBlur}
        />
        {clearable && value && !disabled && !readOnly && (
          <button
            type="button"
            className="wii-picker-icon-btn"
            aria-label={text('clearTime')}
            onClick={() => {
              commit('')
              inputRef.current?.focus()
            }}
          >
            <ClearSvg />
          </button>
        )}
        <button
          type="button"
          className="wii-picker-icon-btn"
          aria-label={text('selectTime')}
          disabled={disabled || readOnly}
          onClick={() => setOpen(v => !v)}
        >
          <ClockSvg />
        </button>
      </div>

      {open && (
        <UIPortal>
          <div
            ref={panelRef}
            role="dialog"
            aria-label={text('selectTime')}
            data-wii-time-picker-panel=""
            className="wii-picker-panel wii-time-panel"
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              transformOrigin: pos.transformOrigin,
              zIndex: 118 + layerIndex * 10,
            }}
          >
            {presets && presets.length > 0 && (
              <div className="wii-date-range-presets" role="group" aria-label={text('quickTime')}>
                {presets.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    className="wii-date-range-preset"
                    onClick={() => {
                      commit(preset.value)
                      setOpen(false)
                      inputRef.current?.focus()
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            <div className="wii-time-columns">
              <ul className="wii-time-column" role="listbox" aria-label={text('hours')}>
                {hours.map(h => {
                  const selected = use12Hours ? displayHour12 === h : parsed.hour === h
                  const actualH = use12Hours ? (isPM ? (h === 12 ? 12 : h + 12) : h === 12 ? 0 : h) : h
                  const cellDisabled = isTimeDisabled(actualH, parsed.minute, parsed.second)
                  return (
                    <li key={h} role="none">
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        disabled={cellDisabled}
                        data-selected={selected ? '' : undefined}
                        className="wii-time-cell"
                        onClick={() => selectHour(h)}
                      >
                        {pad2(h)}
                      </button>
                    </li>
                  )
                })}
              </ul>

              <ul className="wii-time-column" role="listbox" aria-label={text('minutes')}>
                {minutes.map(m => {
                  const selected = parsed.minute === m
                  const cellDisabled = isTimeDisabled(parsed.hour, m, parsed.second)
                  return (
                    <li key={m} role="none">
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        disabled={cellDisabled}
                        data-selected={selected ? '' : undefined}
                        className="wii-time-cell"
                        onClick={() => commit(formatTime(parsed.hour, m, parsed.second))}
                      >
                        {pad2(m)}
                      </button>
                    </li>
                  )
                })}
              </ul>

              {showSeconds && (
                <ul className="wii-time-column" role="listbox" aria-label={text('seconds')}>
                  {seconds.map(s => {
                    const selected = parsed.second === s
                    const cellDisabled = isTimeDisabled(parsed.hour, parsed.minute, s)
                    return (
                      <li key={s} role="none">
                        <button
                          type="button"
                          role="option"
                          aria-selected={selected}
                          disabled={cellDisabled}
                          data-selected={selected ? '' : undefined}
                          className="wii-time-cell"
                          onClick={() => commit(formatTime(parsed.hour, parsed.minute, s))}
                        >
                          {pad2(s)}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}

              {use12Hours && (
                <ul className="wii-time-column wii-time-period" role="listbox" aria-label={text('amPm')}>
                  {[
                    { label: 'AM', pm: false },
                    { label: 'PM', pm: true },
                  ].map(period => (
                    <li key={period.label} role="none">
                      <button
                        type="button"
                        role="option"
                        aria-selected={isPM === period.pm}
                        data-selected={isPM === period.pm ? '' : undefined}
                        className="wii-time-cell"
                        onClick={() => selectPeriod(period.pm)}
                      >
                        {period.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="wii-date-range-foot">
              <button
                type="button"
                className="wii-date-range-cancel"
                onClick={() => {
                  const now = new Date()
                  commit(formatTime(now.getHours(), now.getMinutes(), now.getSeconds()))
                  setOpen(false)
                  inputRef.current?.focus()
                }}
              >
                {text('nowLabel')}
              </button>
              <button type="button" className="wii-date-range-cancel" onClick={() => setOpen(false)}>{text('ok')}</button>
            </div>
          </div>
        </UIPortal>
      )}
    </div>
  )
}

/* ---------- ColorPicker ---------- */
const DEFAULT_SWATCHES = [
  '#0f766e',
  '#1d4ed8',
  '#15803d',
  '#b45309',
  '#b91c1c',
  '#6d28d9',
  '#0284c7',
  '#db2777',
  '#18181b',
  '#71717a',
]

export type ColorPickerProps = {
  id?: string
  name?: string
  value?: string
  defaultValue?: string
  onValueChange?: (hex: string) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  /** Render full spectrum inline (default) or inside a compact popover trigger. */
  triggerMode?: 'inline' | 'popover'
  /** Show opacity slider and output 8-digit hex when alpha < 1. */
  showAlpha?: boolean
  /** Allow switching display format between HEX, RGB and HSL. */
  showFormatSwitch?: boolean
  defaultFormat?: ColorFormat
  swatches?: string[]
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  className?: string
  ref?: Ref<HTMLInputElement>
}

export function ColorPicker({
  id,
  name,
  value: controlledValue,
  defaultValue = '#1d4ed8',
  onValueChange,
  onBlur,
  triggerMode = 'inline',
  showAlpha = false,
  showFormatSwitch = true,
  defaultFormat = 'hex',
  swatches = DEFAULT_SWATCHES,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  className,
  ref,
}: ColorPickerProps) {
  const text = useText()
  const { dir } = useLocale()
  const resolvedAriaLabel = ariaLabel ?? text('selectColor')
  const overlayManager = useOverlayManager()
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const [draft, setDraft] = useState<string | null>(null)
  const [format, setFormat] = useState<ColorFormat>(defaultFormat)
  const [open, setOpen] = useState(false)
  const [layerIndex, setLayerIndex] = useState(0)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 380,
    transformOrigin: 'top left',
  })

  const overlayId = useId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const svAreaRef = useRef<HTMLDivElement | null>(null)

  const rgba = useMemo(() => hexToRgba(value) ?? { r: 29, g: 78, b: 216, a: 1 }, [value])
  const hsva = useMemo(() => rgbaToHsva(rgba), [rgba])
  const [hueOverride, setHueOverride] = useState<number | null>(null)
  const activeHue = hsva.s === 0 && hueOverride !== null ? hueOverride : hsva.h

  const displayHex = draft !== null ? draft : value
  const isInvalid = invalid || Boolean(ariaInvalid) || (draft !== null && !isValidHexColor(draft, showAlpha))

  const commit = useCallback(
    (next: string) => {
      if (disabled || readOnly || !isValidHexColor(next, showAlpha)) return
      setDraft(null)
      if (!isControlled) setUncontrolled(next)
      onValueChange?.(next)
    },
    [disabled, readOnly, showAlpha, isControlled, onValueChange],
  )

  const commitHsva = useCallback(
    (next: HsvaColor) => {
      setHueOverride(next.h)
      const nextRgba = hsvaToRgba(next)
      commit(rgbaToHex(nextRgba, showAlpha))
    },
    [commit, showAlpha],
  )

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const rect = svAreaRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) return
    const s = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)))
    const v = Math.max(0, Math.min(100, Math.round((1 - (clientY - rect.top) / rect.height) * 100)))
    commitHsva({ h: activeHue, s, v, a: hsva.a })
  }

  const handleSvPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || readOnly) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    updateSvFromPointer(event.clientX, event.clientY)
  }

  const handleSvPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || readOnly) return
    if (event.buttons === 0) return
    updateSvFromPointer(event.clientX, event.clientY)
  }

  const handleSvKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || readOnly) return
    const step = event.shiftKey ? 10 : 2
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      commitHsva({ h: activeHue, s: Math.min(100, hsva.s + step), v: hsva.v, a: hsva.a })
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      commitHsva({ h: activeHue, s: Math.max(0, hsva.s - step), v: hsva.v, a: hsva.a })
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      commitHsva({ h: activeHue, s: hsva.s, v: Math.min(100, hsva.v + step), a: hsva.a })
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      commitHsva({ h: activeHue, s: hsva.s, v: Math.max(0, hsva.v - step), a: hsva.a })
    }
  }

  useEffect(() => {
    if (triggerMode !== 'popover' || !open) return
    overlayManager.pushOverlay(overlayId)
    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchor = triggerRef.current?.getBoundingClientRect()
      const panel = panelRef.current?.getBoundingClientRect()
      if (!anchor) return
      setPos(
        computeFloatingPosition(
          anchor,
          { width: panel?.width || 276, height: panel?.height || 320 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 6, padding: 8, direction: dir },
        ),
      )
    }
    const raf = requestAnimationFrame(update)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && overlayManager.isTopOverlay(overlayId)) {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        returnOverlayFocus(triggerRef.current)
      }
    }
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (target && (triggerRef.current?.contains(target) || panelRef.current?.contains(target))) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, triggerMode, open, overlayId, dir])

  const supportsEyeDropper = typeof window !== 'undefined' && 'EyeDropper' in window

  const openEyeDropper = async () => {
    if (disabled || readOnly || !supportsEyeDropper) return
    try {
      const EyeDropperCtor = (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper
      const result = await new EyeDropperCtor().open()
      if (result?.sRGBHex) commit(result.sRGBHex)
    } catch {
      // User cancelled eyedropper.
    }
  }

  const panelBody = (
    <div className="wii-color-panel-body">
      <div
        ref={svAreaRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={text('saturationBrightness', resolvedAriaLabel)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hsva.s}
        aria-valuetext={text('saturationBrightnessValue', hsva.s, hsva.v)}
        className="wii-color-sv"
        style={{ '--wii-color-hue': `${activeHue}` } as CSSProperties}
        onPointerDown={handleSvPointerDown}
        onPointerMove={handleSvPointerMove}
        onKeyDown={handleSvKeyDown}
      >
        <span
          className="wii-color-sv-thumb"
          aria-hidden="true"
          style={{ left: `${hsva.s}%`, top: `${100 - hsva.v}%`, backgroundColor: value }}
        />
      </div>

      <div className="wii-color-sliders">
        <div className="wii-color-slider-row">
          <span className="wii-color-preview-dot" style={{ backgroundColor: value }} aria-hidden="true" />
          <div className="wii-color-slider-tracks">
            <input
              type="range"
              aria-label={text('hueLabel', resolvedAriaLabel)}
              min={0}
              max={360}
              value={activeHue}
              disabled={disabled || readOnly}
              className="wii-color-hue-slider"
              onChange={e => commitHsva({ h: Number(e.target.value), s: hsva.s || 80, v: hsva.v || 80, a: hsva.a })}
            />
            {showAlpha && (
              <input
                type="range"
                aria-label={text('alphaLabel', resolvedAriaLabel)}
                min={0}
                max={100}
                value={Math.round(rgba.a * 100)}
                disabled={disabled || readOnly}
                className="wii-color-alpha-slider"
                style={{ '--wii-color-solid': rgbaToHex({ ...rgba, a: 1 }) } as CSSProperties}
                onChange={e => commit(rgbaToHex({ ...rgba, a: Number(e.target.value) / 100 }, true))}
              />
            )}
          </div>
          {supportsEyeDropper && (
            <button
              type="button"
              className="wii-picker-icon-btn"
              aria-label={text('screenPicker')}
              disabled={disabled || readOnly}
              onClick={() => void openEyeDropper()}
            >
              <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M12.7 3.3a1.8 1.8 0 0 1 2.5 2.5l-1.9 1.9.8.8-1 1-1.3-1.3-5.2 5.2-2.6.6.6-2.6 5.2-5.2-1.3-1.3 1-1 .8.8 2.4-2.4Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="wii-color-picker-row">
        <input
          ref={ref}
          id={id}
          name={name}
          type="text"
          aria-label={text('colorValueLabel', resolvedAriaLabel)}
          aria-describedby={ariaDescribedBy}
          aria-errormessage={ariaErrorMessage}
          aria-invalid={isInvalid || undefined}
          aria-required={required || ariaRequired || undefined}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          data-invalid={isInvalid ? '' : undefined}
          value={displayHex}
          className="wii-input wii-color-hex"
          onChange={e => {
            if (readOnly) return
            const next = e.target.value
            setDraft(next)
            if (isValidHexColor(next, showAlpha)) {
              commit(next)
            }
          }}
          onBlur={e => {
            setDraft(null)
            onBlur?.(e)
          }}
        />
        {showFormatSwitch && (
          <div className="wii-color-format-group" role="group" aria-label={text('colorFormat')}>
            {(['hex', 'rgb', 'hsl'] as const).map(fmt => (
              <button
                key={fmt}
                type="button"
                className="wii-color-format-btn"
                aria-pressed={format === fmt}
                data-active={format === fmt ? '' : undefined}
                onClick={() => setFormat(fmt)}
              >
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </div>

      {format !== 'hex' && (
        <div className="wii-color-formatted" data-testid="color-formatted-value">
          {formatColorDisplay(rgba, format, showAlpha)}
        </div>
      )}

      {swatches.length > 0 && (
        <div className="wii-color-swatches" role="group" aria-label={text('presetSwatches')}>
          {swatches.map(hex => (
            <button
              key={hex}
              type="button"
              disabled={disabled || readOnly}
              aria-label={text('selectColorHex', hex)}
              aria-pressed={value.toLowerCase() === hex.toLowerCase()}
              className="wii-color-swatch"
              style={{ backgroundColor: hex }}
              onClick={() => commit(hex)}
            />
          ))}
        </div>
      )}
    </div>
  )

  if (triggerMode === 'popover') {
    return (
      <div
        data-wii-color-picker=""
        data-mode="popover"
        data-invalid={isInvalid ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        className={cn('wii-color-picker', className)}
      >
        <button
          ref={triggerRef}
          type="button"
          className="wii-color-trigger"
          aria-label={text('colorCurrent', resolvedAriaLabel, value)}
          aria-haspopup="dialog"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => {
            if (!readOnly) setOpen(v => !v)
          }}
        >
          <span className="wii-color-trigger-chip" style={{ backgroundColor: value }} aria-hidden="true" />
          <span className="wii-color-trigger-label">{formatColorDisplay(rgba, format, showAlpha)}</span>
        </button>
        {open && (
          <UIPortal>
            <div
              ref={panelRef}
              role="dialog"
              aria-label={resolvedAriaLabel}
              data-wii-color-picker-panel=""
              className="wii-picker-panel wii-color-popover-panel"
              style={{
                position: 'fixed',
                top: `${pos.top}px`,
                left: `${pos.left}px`,
                transformOrigin: pos.transformOrigin,
                zIndex: 118 + layerIndex * 10,
              }}
            >
              {panelBody}
            </div>
          </UIPortal>
        )}
      </div>
    )
  }

  return (
    <div
      data-wii-color-picker=""
      data-mode="inline"
      data-invalid={isInvalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-color-picker wii-color-picker-inline', className)}
    >
      {panelBody}
    </div>
  )
}

/* ---------- TreeSelect ---------- */
export type TreeSelectProps = {
  id?: string
  name?: string
  nodes: TreeNode[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
  onBlur?: (event: FocusEvent<HTMLButtonElement>) => void
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  'aria-label': string
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  className?: string
  ref?: Ref<HTMLButtonElement>
}

function flattenNodes(nodes: TreeNode[], depth = 0): Array<{ id: string; label: string; depth: number }> {
  const list: Array<{ id: string; label: string; depth: number }> = []
  for (const node of nodes) {
    list.push({ id: node.id, label: node.label, depth })
    if (node.children?.length) {
      list.push(...flattenNodes(node.children, depth + 1))
    }
  }
  return list
}

export function TreeSelect({
  id,
  name,
  nodes,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  onBlur,
  placeholder,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  className,
  ref,
}: TreeSelectProps) {
  const text = useText()
  const { dir } = useLocale()
  const resolvedPlaceholder = placeholder ?? text('selectNodePlaceholder')
  const overlayManager = useOverlayManager()
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const listboxId = useId()
  const overlayId = useId()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const composingRef = useRef(false)
  const [layerIndex, setLayerIndex] = useState(0)
  const [anchorWidth, setAnchorWidth] = useState(220)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 260,
    transformOrigin: 'top left',
  })

  const flat = flattenNodes(nodes)
  const selected = flat.find(n => n.id === value)
  const visible = query.trim()
    ? flat.filter(n => n.label.toLowerCase().includes(query.trim().toLowerCase()))
    : flat
  const safeActive = visible.length === 0 ? -1 : Math.min(activeIndex, visible.length - 1)
  const activeItem = safeActive >= 0 ? visible[safeActive] : undefined

  const close = (restoreTriggerFocus = false) => {
    setOpen(false)
    setQuery('')
    if (restoreTriggerFocus) returnOverlayFocus(triggerRef.current)
  }

  const select = (nextId: string) => {
    if (!isControlled) setUncontrolled(nextId)
    onValueChange?.(nextId)
    close(true)
  }

  useEffect(() => {
    if (!open) return
    overlayManager.pushOverlay(overlayId)

    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchor = triggerRef.current?.getBoundingClientRect()
      const panel = panelRef.current?.getBoundingClientRect()
      if (!anchor) return
      const targetWidth = Math.max(200, Math.round(anchor.width))
      setAnchorWidth(targetWidth)
      setPos(
        computeFloatingPosition(
          anchor,
          { width: targetWidth, height: panel?.height || 240 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 4, padding: 8, direction: dir },
        ),
      )
    }

    update()
    const raf = requestAnimationFrame(() => {
      update()
      searchInputRef.current?.focus()
    })
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (composingRef.current || isImeComposing(event)) return
      if (event.key === 'Escape' && overlayManager.isTopOverlay(overlayId)) {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        setQuery('')
        returnOverlayFocus(triggerRef.current)
      }
    }
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (target && (rootRef.current?.contains(target) || panelRef.current?.contains(target))) return
      setOpen(false)
      setQuery('')
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, open, overlayId, dir])

  useEffect(() => {
    if (!open || !activeItem) return
    scrollOptionIntoView(listRef.current, document.getElementById(`${listboxId}-${activeItem.id}`))
  }, [open, activeItem, listboxId])

  const handleNavKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (composingRef.current || isImeComposing(event)) {
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setActiveIndex(0)
      } else if (visible.length > 0) {
        setActiveIndex(i => (i + 1) % visible.length)
      }
    } else if (event.key === 'ArrowUp' && open && visible.length > 0) {
      event.preventDefault()
      setActiveIndex(i => (i - 1 + visible.length) % visible.length)
    } else if (event.key === 'Home' && open && visible.length > 0) {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End' && open && visible.length > 0) {
      event.preventDefault()
      setActiveIndex(visible.length - 1)
    } else if (event.key === 'Enter' && open && activeItem) {
      event.preventDefault()
      select(activeItem.id)
    } else if (event.key === 'Tab' && open) {
      close(false)
    }
  }

  return (
    <div ref={rootRef} data-wii-tree-select="" data-invalid={invalid ? '' : undefined} className={cn('wii-tree-select', className)}>
      <button
        ref={node => {
          triggerRef.current = node
          assignRef(ref, node)
        }}
        id={id}
        name={name}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-errormessage={ariaErrorMessage}
        aria-invalid={invalid || ariaInvalid || undefined}
        aria-required={required || ariaRequired || undefined}
        aria-readonly={readOnly || undefined}
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={open && activeItem ? `${listboxId}-${activeItem.id}` : undefined}
        data-invalid={invalid ? '' : undefined}
        className="wii-select-trigger"
        onClick={() => {
          if (disabled || readOnly) return
          if (!open && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect()
            const targetWidth = Math.max(200, Math.round(rect.width))
            setAnchorWidth(targetWidth)
            setPos(
              computeFloatingPosition(
                rect,
                { width: targetWidth, height: 240 },
                { width: window.innerWidth, height: window.innerHeight },
                { preferredSide: 'bottom', align: 'start', sideOffset: 4, padding: 8, direction: dir },
              ),
            )
          }
          setOpen(v => !v)
          setActiveIndex(0)
        }}
        onBlur={onBlur}
        onKeyDown={e => {
          if (disabled || readOnly) return
          handleNavKeyDown(e)
        }}
      >
        <span>{selected ? selected.label : resolvedPlaceholder}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <UIPortal>
          <div
            ref={panelRef}
            className="wii-tree-select-panel"
            data-side={pos.side}
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              width: `${anchorWidth}px`,
              maxWidth: 'calc(100vw - 16px)',
              maxHeight: `${pos.maxHeight}px`,
              transformOrigin: pos.transformOrigin,
              zIndex: 118 + layerIndex * 10,
            }}
          >
            <input
              ref={searchInputRef}
              type="search"
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-activedescendant={open && activeItem ? `${listboxId}-${activeItem.id}` : undefined}
              aria-label={text('filterNamed', ariaLabel)}
              placeholder={text('filterNodesPlaceholder')}
              value={query}
              className="wii-input"
              onCompositionStart={() => {
                composingRef.current = true
              }}
              onCompositionEnd={() => {
                composingRef.current = false
              }}
              onChange={e => {
                setQuery(e.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={handleNavKeyDown}
            />
            <ul ref={listRef} id={listboxId} role="listbox" className="wii-tree-select-list">
              {visible.map((item, idx) => (
                <li
                  key={item.id}
                  id={`${listboxId}-${item.id}`}
                  role="option"
                  aria-selected={item.id === value}
                  data-active={idx === safeActive ? '' : undefined}
                  className="wii-tree-select-option"
                  style={{ paddingLeft: `${10 + item.depth * 14}px` }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => select(item.id)}
                >
                  {item.label}
                </li>
              ))}
              {visible.length === 0 && <li className="wii-combobox-empty">{text('noMatchingNodes')}</li>}
            </ul>
          </div>
        </UIPortal>
      )}
    </div>
  )
}
