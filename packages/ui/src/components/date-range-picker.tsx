import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
import { assignRef, cn } from './cn.js'
import { useLocale, useText } from './locale.js'
import { returnOverlayFocus } from './overlay-stack.js'
import { useOverlayManager, UIPortal } from './provider.js'

export type DateRangeValue = { start: string | null; end: string | null }
export type DateRangePreset = { label: string; value: DateRangeValue }

export type DateRangePickerProps = {
  value?: DateRangeValue
  defaultValue?: DateRangeValue
  onValueChange?: (value: DateRangeValue) => void
  onBlur?: (event: FocusEvent<HTMLButtonElement>) => void
  min?: string
  max?: string
  disabledDates?: (date: Date) => boolean
  presets?: DateRangePreset[]
  locale?: string
  weekStartsOn?: 0 | 1
  placeholder?: string
  clearable?: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  id?: string
  name?: string
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  ref?: Ref<HTMLButtonElement>
}

const EMPTY_RANGE: DateRangeValue = { start: null, end: null }

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function toISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function parseISO(value: string | null | undefined): Date | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (Number.isNaN(date.getTime())) return null
  return date
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

function sameMonth(left: Date, right: Date): boolean {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth()
}

function CalendarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="2.8" y="4.2" width="12.4" height="11" rx="2.4" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 2.6v3M12 2.6v3M3 7.6h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d={direction === 'left' ? 'm10 3.5-4.5 4.5L10 12.5' : 'm6 3.5 4.5 4.5L6 12.5'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function DateRangePicker({
  value: controlledValue,
  defaultValue = EMPTY_RANGE,
  onValueChange,
  onBlur,
  min,
  max,
  disabledDates,
  presets,
  locale,
  weekStartsOn = 1,
  placeholder,
  clearable = true,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  id: providedId,
  name,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  ref,
}: DateRangePickerProps) {
  const text = useText()
  const { locale: contextLocale, dir } = useLocale()
  const overlayManager = useOverlayManager()
  const autoId = useId()
  const id = providedId ?? autoId
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [uncontrolled, setUncontrolled] = useState<DateRangeValue>(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const [open, setOpen] = useState(false)
  const initialDate = parseISO(value.start) ?? new Date()
  const [month, setMonth] = useState<Date>(() => startOfMonth(initialDate))
  const [focusedDate, setFocusedDate] = useState<Date>(() => initialDate)
  const [pendingStart, setPendingStart] = useState<string | null>(null)
  const [hoverDate, setHoverDate] = useState<string | null>(null)
  const overlayId = useId()
  const [layerIndex, setLayerIndex] = useState(0)
  const [pos, setPos] = useState<FloatingPositionResult>({ top: 8, left: 8, side: 'bottom', maxHeight: 420, transformOrigin: 'top left' })

  const effectiveLocale = locale ?? contextLocale
  const resolvedPlaceholder = placeholder ?? text('dateRangePlaceholder')
  const todayISO = toISO(new Date())

  const isDayDisabled = useCallback((date: Date) => {
    const iso = toISO(date)
    if (min && iso < min) return true
    if (max && iso > max) return true
    return Boolean(disabledDates?.(date))
  }, [disabledDates, max, min])

  const commit = (next: DateRangeValue) => {
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  const close = useCallback((restoreFocus = false) => {
    setOpen(false)
    setPendingStart(null)
    setHoverDate(null)
    if (restoreFocus) requestAnimationFrame(() => returnOverlayFocus(triggerRef.current))
  }, [])

  const openPanel = () => {
    if (disabled) return
    const anchor = parseISO(value.start) ?? new Date()
    setMonth(startOfMonth(anchor))
    setFocusedDate(anchor)
    setPendingStart(null)
    setHoverDate(null)
    setOpen(true)
    requestAnimationFrame(() => {
      const target = panelRef.current?.querySelector<HTMLElement>(`[data-date="${toISO(anchor)}"]`) ?? panelRef.current?.querySelector<HTMLElement>('.wii-date-range-day:not(:disabled)')
      target?.focus()
    })
  }

  useEffect(() => {
    if (!open) return
    overlayManager.pushOverlay(overlayId)
    const update = () => {
      const anchor = rootRef.current?.getBoundingClientRect()
      if (!anchor) return
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const width = Math.min(320, window.innerWidth - 32)
      setPos(
        computeFloatingPosition(
          anchor,
          { width, height: 392 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 6, padding: 8, direction: dir },
        ),
      )
    }
    const raf = requestAnimationFrame(update)
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return
      if (target instanceof Element && target.closest('[data-wii-date-range-panel]')) return
      close(false)
    }
    const onDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !overlayManager.isTopOverlay(overlayId)) return
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onDocumentKeyDown, true)
    return () => {
      cancelAnimationFrame(raf)
      overlayManager.popOverlay(overlayId)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onDocumentKeyDown, true)
    }
  }, [overlayManager, open, close, overlayId, dir])

  const focusDay = (date: Date) => {
    const iso = toISO(date)
    requestAnimationFrame(() => {
      const target = panelRef.current?.querySelector<HTMLElement>(`[data-date="${iso}"]`)
      target?.focus()
    })
  }

  const moveFocus = (date: Date) => {
    let next = date
    // Skip disabled days in the direction of travel, with a bounded search.
    for (let tries = 0; tries < 31 && isDayDisabled(next); tries += 1) {
      next = addDays(next, toISO(next) >= toISO(date) ? 1 : -1)
    }
    setFocusedDate(next)
    if (!sameMonth(next, month)) setMonth(startOfMonth(next))
    focusDay(next)
  }

  const handleDayKeyDown = (event: KeyboardEvent<HTMLButtonElement>, date: Date) => {
    let next: Date | null = null
    const prevDayKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    const nextDayKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    if (event.key === prevDayKey) next = addDays(date, -1)
    else if (event.key === nextDayKey) next = addDays(date, 1)
    else if (event.key === 'ArrowUp') next = addDays(date, -7)
    else if (event.key === 'ArrowDown') next = addDays(date, 7)
    else if (event.key === 'Home') next = addDays(date, -((date.getDay() - weekStartsOn + 7) % 7))
    else if (event.key === 'End') next = addDays(date, 6 - ((date.getDay() - weekStartsOn + 7) % 7))
    else if (event.key === 'PageUp') next = new Date(date.getFullYear(), date.getMonth() - 1, date.getDate())
    else if (event.key === 'PageDown') next = new Date(date.getFullYear(), date.getMonth() + 1, date.getDate())
    if (next) {
      event.preventDefault()
      moveFocus(next)
    }
  }

  const selectDate = (date: Date) => {
    if (isDayDisabled(date)) return
    const iso = toISO(date)
    if (!pendingStart) {
      setPendingStart(iso)
      setHoverDate(null)
      return
    }
    if (iso < pendingStart) {
      setPendingStart(iso)
      setHoverDate(null)
      return
    }
    commit({ start: pendingStart, end: iso })
    close(true)
  }

  const clearValue = () => {
    commit(EMPTY_RANGE)
    close(false)
  }

  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const firstWeekday = new Date(year, monthIndex, 1).getDay()
  const leading = (firstWeekday - weekStartsOn + 7) % 7
  const cells: Array<Date | null> = []
  for (let i = 0; i < leading; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(new Date(year, monthIndex, day))
  while (cells.length % 7 !== 0) cells.push(null)

  const monthTitle = new Intl.DateTimeFormat(effectiveLocale, { year: 'numeric', month: 'long' }).format(month)
  const dateFormatter = new Intl.DateTimeFormat(effectiveLocale, { year: 'numeric', month: 'short', day: 'numeric' })
  const fullDateFormatter = new Intl.DateTimeFormat(effectiveLocale, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })
  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(effectiveLocale, { weekday: 'short' }).format(new Date(2024, 0, 7 + ((index + weekStartsOn) % 7))),
  )
  const startDate = parseISO(value.start)
  const endDate = parseISO(value.end)
  const displayText = startDate
    ? endDate
      ? `${dateFormatter.format(startDate)} – ${dateFormatter.format(endDate)}`
      : text('dateRangeOpen', dateFormatter.format(startDate))
    : resolvedPlaceholder
  const focusedISO = toISO(focusedDate)
  const rangeStart = pendingStart ?? value.start
  const rangeEnd = pendingStart ? (hoverDate && hoverDate >= pendingStart ? hoverDate : pendingStart) : value.end

  return (
    <div
      ref={rootRef}
      data-wii-date-range=""
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-open={open ? '' : undefined}
      className={cn('wii-date-range', className)}
    >
      <div className="wii-date-range-control">
        <button
          ref={node => {
            triggerRef.current = node
            assignRef(ref, node)
          }}
          id={id}
          name={name}
          type="button"
          className="wii-date-range-trigger"
          aria-label={ariaLabel ? text('compositeLabel', ariaLabel, displayText) : text('dateRangeAria', displayText)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-describedby={ariaDescribedBy}
          aria-errormessage={ariaErrorMessage}
          aria-invalid={invalid || ariaInvalid || undefined}
          aria-required={required || ariaRequired || undefined}
          aria-readonly={readOnly || undefined}
          disabled={disabled}
          onBlur={onBlur}
          onClick={() => {
            if (readOnly) return
            if (open) close(false)
            else openPanel()
          }}
        >
          <span className="wii-date-range-icon" aria-hidden="true"><CalendarIcon /></span>
          <span className="wii-date-range-value" data-placeholder={!startDate ? '' : undefined}>{displayText}</span>
        </button>
        {clearable && startDate && !disabled && !readOnly && (
          <button type="button" className="wii-date-range-clear" aria-label={text('clearDateRange')} onClick={clearValue}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {open && (
        <UIPortal>
          <div
            ref={panelRef}
            data-wii-date-range-panel=""
            className="wii-date-range-panel"
            role="dialog"
            aria-label={text('dateRangePlaceholder')}
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              width: `${Math.min(320, typeof window !== 'undefined' ? window.innerWidth - 32 : 320)}px`,
              maxHeight: `${pos.maxHeight}px`,
              transformOrigin: pos.transformOrigin,
              zIndex: 118 + layerIndex * 10,
            }}
          >
          {presets && presets.length > 0 && (
            <div className="wii-date-range-presets" role="group" aria-label={text('quickDateRange')}>
              {presets.map(preset => (
                <button
                  key={preset.label}
                  type="button"
                  className="wii-date-range-preset"
                  onClick={() => {
                    commit(preset.value)
                    close(true)
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
          <div className="wii-date-range-head">
            <button type="button" className="wii-date-range-nav" aria-label={text('previousMonth')} onClick={() => {
              const next = addMonths(month, -1)
              setMonth(next)
              setFocusedDate(next)
            }}>
              <Chevron direction="left" />
            </button>
            <div className="wii-date-range-month" aria-live="polite">{monthTitle}</div>
            <button type="button" className="wii-date-range-nav" aria-label={text('nextMonth')} onClick={() => {
              const next = addMonths(month, 1)
              setMonth(next)
              setFocusedDate(next)
            }}>
              <Chevron direction="right" />
            </button>
          </div>
          <div className="wii-date-range-weekdays" aria-hidden="true">
            {weekdayLabels.map(label => <span key={label}>{label}</span>)}
          </div>
          <div className="wii-date-range-grid" role="grid" aria-label={monthTitle}>
            {cells.map((date, index) => {
              if (!date) return <span key={`blank-${index}`} className="wii-date-range-blank" aria-hidden="true" />
              const iso = toISO(date)
              const dayDisabled = isDayDisabled(date)
              const isStart = iso === rangeStart
              const isEnd = iso === rangeEnd
              const inRange = Boolean(rangeStart && rangeEnd && iso > rangeStart && iso < rangeEnd)
              return (
                <button
                  key={iso}
                  type="button"
                  role="gridcell"
                  className="wii-date-range-day"
                  data-date={iso}
                  data-today={iso === todayISO ? '' : undefined}
                  data-selected={isStart || isEnd ? '' : undefined}
                  data-in-range={inRange ? '' : undefined}
                  data-pending={iso === pendingStart ? '' : undefined}
                  aria-label={fullDateFormatter.format(date)}
                  aria-selected={Boolean(isStart || isEnd || inRange)}
                  tabIndex={iso === focusedISO ? 0 : -1}
                  disabled={dayDisabled}
                  onFocus={() => {
                    setFocusedDate(date)
                    if (!sameMonth(date, month)) setMonth(startOfMonth(date))
                  }}
                  onMouseEnter={() => {
                    if (pendingStart) setHoverDate(iso)
                  }}
                  onClick={() => selectDate(date)}
                  onKeyDown={event => handleDayKeyDown(event, date)}
                >
                  {date.getDate()}
                </button>
              )
            })}
          </div>
          <div className="wii-date-range-foot">
            <span className="wii-date-range-hint">
              {pendingStart ? text('pickEndDate') : value.start && value.end ? text('rangeTo', value.start, value.end) : text('selectStartDate')}
            </span>
            <button type="button" className="wii-date-range-cancel" onClick={() => close(true)}>{text('close')}</button>
          </div>
          </div>
        </UIPortal>
      )}
    </div>
  )
}
