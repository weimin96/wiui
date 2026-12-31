import { useId, useState, type ReactNode } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { IconButton } from './icon-button.js'
import { ProgressRing } from './progress-ring.js'

export type SetupChecklistItem = {
  id: string
  title: string
  description?: string
  done: boolean
  action?: ReactNode
}

export type SetupChecklistProps = {
  title?: string
  items: SetupChecklistItem[]
  collapsible?: boolean
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  onDismiss?: () => void
  dismissLabel?: string
  footer?: ReactNode
  className?: string
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m3.4 8.3 2.9 2.9 6-6.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChevronIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ transform: collapsed ? 'rotate(-90deg)' : undefined, transition: 'transform 180ms ease' }}
    >
      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function SetupChecklist({
  title,
  items,
  collapsible = true,
  collapsed: controlledCollapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  onDismiss,
  dismissLabel,
  footer,
  className,
}: SetupChecklistProps) {
  const text = useText()
  const resolvedTitle = title ?? text('setupGuide')
  const [uncontrolledCollapsed, setUncontrolledCollapsed] = useState(defaultCollapsed)
  const isControlled = controlledCollapsed !== undefined
  const collapsed = collapsible && (isControlled ? controlledCollapsed : uncontrolledCollapsed)
  const titleId = useId()
  const bodyId = useId()
  const total = items.length
  const doneCount = items.filter(item => item.done).length
  const complete = total > 0 && doneCount === total
  const activeIndex = items.findIndex(item => !item.done)

  const toggleCollapsed = () => {
    if (!collapsible) return
    const next = !collapsed
    if (!isControlled) setUncontrolledCollapsed(next)
    onCollapsedChange?.(next)
  }

  return (
    <section
      aria-labelledby={titleId}
      data-wii-setup-checklist=""
      data-complete={complete ? '' : undefined}
      data-collapsed={collapsed ? '' : undefined}
      className={cn('wii-checklist', className)}
    >
      <div className="wii-checklist-head">
        <ProgressRing
          value={doneCount}
          max={Math.max(1, total)}
          size={44}
          thickness={5}
          label={text('setupProgress', resolvedTitle)}
          tone={complete ? 'success' : 'primary'}
        />
        <div className="wii-checklist-title-group">
          <strong id={titleId} className="wii-checklist-title">
            {resolvedTitle}
          </strong>
          <span className="wii-checklist-count">
            {text('setupCompletedCount', doneCount, total)}
          </span>
        </div>
        <div className="wii-checklist-head-actions">
          {collapsible && (
            <IconButton
              size="xs"
              variant="ghost"
              aria-label={collapsed ? text('expandNamed', resolvedTitle) : text('collapseNamed', resolvedTitle)}
              aria-expanded={!collapsed}
              aria-controls={bodyId}
              onClick={toggleCollapsed}
            >
              <ChevronIcon collapsed={collapsed} />
            </IconButton>
          )}
          {onDismiss && (
            <IconButton
              size="xs"
              variant="ghost"
              aria-label={dismissLabel ?? text('closeNamed', resolvedTitle)}
              onClick={onDismiss}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            </IconButton>
          )}
        </div>
      </div>
      <div
        id={bodyId}
        className="wii-checklist-collapse"
        data-collapsed={collapsed ? 'true' : 'false'}
        aria-hidden={collapsed}
        inert={collapsed ? true : undefined}
      >
        <div className="wii-checklist-collapse-inner">
          <ol className="wii-checklist-items">
            {items.map((item, index) => {
              const active = !item.done && index === activeIndex
              const state = item.done ? 'done' : active ? 'active' : 'pending'
              return (
                <li
                  key={item.id}
                  className="wii-checklist-item"
                  data-state={state}
                  aria-current={active ? 'step' : undefined}
                >
                  <span className="wii-checklist-marker" aria-hidden="true">
                    {item.done ? <CheckIcon /> : index + 1}
                  </span>
                  <span className="wii-sr-only">
                    {item.done ? text('statusDoneColon') : active ? text('statusCurrentColon') : text('statusTodoColon')}
                  </span>
                  <div className="wii-checklist-item-body">
                    <span className="wii-checklist-item-title">{item.title}</span>
                    {item.description && (
                      <span className="wii-checklist-item-desc">{item.description}</span>
                    )}
                  </div>
                  {item.action && <div className="wii-checklist-item-action">{item.action}</div>}
                </li>
              )
            })}
          </ol>
          {footer && <div className="wii-checklist-footer">{footer}</div>}
        </div>
      </div>
    </section>
  )
}
