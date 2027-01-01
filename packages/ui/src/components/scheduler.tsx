import { useMemo, type HTMLAttributes } from 'react'
import { cn } from './cn.js'

export interface SchedulerResource {
  id: string
  label: string
  role?: string
}

export interface SchedulerEvent {
  id: string
  resourceId: string
  title: string
  startHour: number
  endHour: number
  tone?: 'primary' | 'success' | 'warning' | 'danger'
}

export interface SchedulerProps extends HTMLAttributes<HTMLDivElement> {
  resources: SchedulerResource[]
  events: SchedulerEvent[]
  startHour?: number
  endHour?: number
  onSelectEvent?: (event: SchedulerEvent) => void
  onCreateSlot?: (resourceId: string, hour: number) => void
}

export function Scheduler({
  resources,
  events,
  startHour = 9,
  endHour = 17,
  onSelectEvent,
  onCreateSlot,
  className,
  ...rest
}: SchedulerProps) {
  const hours = useMemo(() => {
    const list: number[] = []
    for (let h = startHour; h < endHour; h++) list.push(h)
    return list
  }, [startHour, endHour])

  const hasConflict = (ev: SchedulerEvent) =>
    events.some(
      other =>
        other.id !== ev.id &&
        other.resourceId === ev.resourceId &&
        other.startHour < ev.endHour &&
        ev.startHour < other.endHour,
    )

  return (
    <section className={cn('wii-scheduler', className)} aria-label="Resource Scheduler" {...rest}>
      <div className="wii-scheduler-scroll">
        <div
          className="wii-scheduler-grid"
          style={{ gridTemplateColumns: `140px repeat(${hours.length}, minmax(72px, 1fr))` }}
        >
          <div className="wii-scheduler-corner">Resource</div>
          {hours.map(h => (
            <div key={h} className="wii-scheduler-hour">
              {String(h).padStart(2, '0')}:00
            </div>
          ))}
          {resources.map(res => {
            const resEvents = events.filter(e => e.resourceId === res.id)
            return (
              <div key={res.id} className="wii-scheduler-row" style={{ display: 'contents' }}>
                <div className="wii-scheduler-resource">
                  <strong>{res.label}</strong>
                  {res.role && <span className="wii-scheduler-role">{res.role}</span>}
                </div>
                {hours.map(h => {
                  const slotEvents = resEvents.filter(e => e.startHour === h)
                  return (
                    <div
                      key={`${res.id}-${h}`}
                      className="wii-scheduler-slot"
                      onClick={() => {
                        if (slotEvents.length === 0) onCreateSlot?.(res.id, h)
                      }}
                    >
                      {slotEvents.map(ev => (
                        <button
                          key={ev.id}
                          type="button"
                          className="wii-scheduler-event"
                          data-tone={ev.tone ?? 'primary'}
                          data-conflict={hasConflict(ev) ? '' : undefined}
                          onClick={e => {
                            e.stopPropagation()
                            onSelectEvent?.(ev)
                          }}
                        >
                          {ev.title} ({ev.endHour - ev.startHour}h)
                        </button>
                      ))}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
