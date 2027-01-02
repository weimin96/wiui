import { useMemo, useState, type HTMLAttributes } from 'react'
import { cn } from './cn.js'

export interface CalendarEvent {
  id: string
  date: string // YYYY-MM-DD
  title: string
  tone?: 'primary' | 'success' | 'warning' | 'danger'
}

export interface CalendarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  month?: string // YYYY-MM
  selectedDate?: string // YYYY-MM-DD
  events?: CalendarEvent[]
  weekStartsOn?: 0 | 1
  onSelectDate?: (date: string) => void
  onSelectEvent?: (event: CalendarEvent) => void
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function formatDateKey(y: number, m: number, d: number) {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`
}

const WEEKDAYS_SUN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function Calendar({
  month,
  selectedDate,
  events = [],
  weekStartsOn = 1,
  onSelectDate,
  onSelectEvent,
  className,
  ...rest
}: CalendarProps) {
  const initial = useMemo(() => {
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const [y, m] = month.split('-').map(Number)
      return { year: y ?? 2026, month: (m ?? 1) - 1 }
    }
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  }, [month])

  const [view, setView] = useState(initial)
  const [innerSelected, setInnerSelected] = useState(selectedDate ?? '')
  const activeDate = selectedDate ?? innerSelected

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    for (const ev of events) {
      const list = map.get(ev.date) ?? []
      list.push(ev)
      map.set(ev.date, list)
    }
    return map
  }, [events])

  const cells = useMemo(() => {
    const first = new Date(view.year, view.month, 1)
    const startOffset = (first.getDay() - weekStartsOn + 7) % 7
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate()
    const total = Math.ceil((startOffset + daysInMonth) / 7) * 7
    const list: Array<{ key: string; day: number; inMonth: boolean }> = []
    for (let i = 0; i < total; i++) {
      const d = new Date(view.year, view.month, 1 - startOffset + i)
      list.push({
        key: formatDateKey(d.getFullYear(), d.getMonth(), d.getDate()),
        day: d.getDate(),
        inMonth: d.getMonth() === view.month,
      })
    }
    return list
  }, [view, weekStartsOn])

  const stepMonth = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  const selectDate = (date: string) => {
    if (selectedDate === undefined) setInnerSelected(date)
    onSelectDate?.(date)
  }

  const weekdays = weekStartsOn === 1 ? WEEKDAYS_MON : WEEKDAYS_SUN

  return (
    <section className={cn('wii-calendar', className)} aria-label="Calendar" {...rest}>
      <header className="wii-calendar-head">
        <strong className="wii-calendar-title">
          {view.year}-{pad2(view.month + 1)}
        </strong>
        <div className="wii-calendar-nav">
          <button type="button" className="wii-calendar-nav-btn" aria-label="Previous month" onClick={() => stepMonth(-1)}>
            ‹
          </button>
          <button type="button" className="wii-calendar-nav-btn" aria-label="Next month" onClick={() => stepMonth(1)}>
            ›
          </button>
        </div>
      </header>
      <div className="wii-calendar-grid" role="grid" aria-label={`${view.year}-${pad2(view.month + 1)}`}>
        <div className="wii-calendar-weekdays" role="row" style={{ display: 'contents' }}>
          {weekdays.map(day => (
            <div key={day} className="wii-calendar-weekday" role="columnheader">
              {day}
            </div>
          ))}
        </div>
        {Array.from({ length: Math.ceil(cells.length / 7) }, (_, weekIdx) => (
          <div key={weekIdx} role="row" style={{ display: 'contents' }}>
            {cells.slice(weekIdx * 7, weekIdx * 7 + 7).map(cell => {
              const cellEvents = eventsByDate.get(cell.key) ?? []
              const isSelected = activeDate === cell.key
              return (
                <div
                  key={cell.key}
                  className="wii-calendar-cell"
                  data-outside={!cell.inMonth ? '' : undefined}
                  data-selected={isSelected ? '' : undefined}
                  role="gridcell"
                >
                  <button
                    type="button"
                    className="wii-calendar-day-btn"
                    aria-label={`${cell.day} (${cell.key})`}
                    aria-pressed={isSelected}
                    onClick={() => selectDate(cell.key)}
                  >
                    {cell.day}
                  </button>
                  {cellEvents.length > 0 && (
                    <div className="wii-calendar-events">
                      {cellEvents.map(ev => (
                        <button
                          key={ev.id}
                          type="button"
                          className="wii-calendar-event"
                          data-tone={ev.tone ?? 'primary'}
                          onClick={() => onSelectEvent?.(ev)}
                        >
                          {ev.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </section>
  )
}
