import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { isTopOverlay, popOverlay, pushOverlay } from './overlay-stack.js'

/* ---------- Statistic ---------- */
export type StatisticProps = ComponentPropsWithRef<'div'> & {
  label: ReactNode
  value: ReactNode
  delta?: ReactNode
  deltaTone?: 'positive' | 'negative' | 'neutral'
  hint?: ReactNode
}

export function Statistic({
  label,
  value,
  delta,
  deltaTone = 'neutral',
  hint,
  className,
  ...props
}: StatisticProps) {
  return (
    <div {...props} data-wii-statistic="" className={cn('wii-statistic', className)}>
      <div className="wii-statistic-label">{label}</div>
      <div className="wii-statistic-value-row">
        <span className="wii-statistic-value">{value}</span>
        {delta !== undefined && (
          <span className="wii-statistic-delta" data-tone={deltaTone}>
            {delta}
          </span>
        )}
      </div>
      {hint && <div className="wii-statistic-hint">{hint}</div>}
    </div>
  )
}

/* ---------- Description ---------- */
export type DescriptionItem = {
  key: string
  label: ReactNode
  value: ReactNode
  span?: number
}

export type DescriptionProps = ComponentPropsWithRef<'dl'> & {
  items: DescriptionItem[]
  columns?: 1 | 2 | 3
}

export function Description({ items, columns = 2, className, style, ...props }: DescriptionProps) {
  return (
    <dl
      {...props}
      data-wii-description=""
      className={cn('wii-description', className)}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, ...style }}
    >
      {items.map(item => (
        <div
          key={item.key}
          className="wii-description-item"
          style={item.span ? { gridColumn: `span ${item.span}` } : undefined}
        >
          <dt className="wii-description-label">{item.label}</dt>
          <dd className="wii-description-value">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/* ---------- Result ---------- */
export type ResultStatus = 'info' | 'success' | 'warning' | 'error'

export type ResultProps = ComponentPropsWithRef<'section'> & {
  status?: ResultStatus
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  icon?: ReactNode
}

export function Result({
  status = 'info',
  title,
  description,
  actions,
  icon,
  className,
  ...props
}: ResultProps) {
  return (
    <section
      {...props}
      role={status === 'error' ? 'alert' : 'status'}
      data-wii-result=""
      data-status={status}
      className={cn('wii-result', className)}
    >
      {icon && <div className="wii-result-icon" aria-hidden="true">{icon}</div>}
      <h3 className="wii-result-title">{title}</h3>
      {description && <p className="wii-result-description">{description}</p>}
      {actions && <div className="wii-result-actions">{actions}</div>}
    </section>
  )
}

/* ---------- Breadcrumb ---------- */
export type BreadcrumbItem = {
  id: string
  label: ReactNode
  href?: string
  onClick?: () => void
}

export type BreadcrumbProps = ComponentPropsWithRef<'nav'> & {
  items: BreadcrumbItem[]
  separator?: ReactNode
}

export function Breadcrumb({
  items,
  separator = '/',
  className,
  ...props
}: BreadcrumbProps) {
  return (
    <nav
      {...props}
      aria-label={props['aria-label'] ?? '面包屑导航'}
      data-wii-breadcrumb=""
      className={cn('wii-breadcrumb', className)}
    >
      <ol className="wii-breadcrumb-list">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1
          return (
            <li key={item.id} className="wii-breadcrumb-item">
              {isLast ? (
                <span aria-current="page" className="wii-breadcrumb-current">
                  {item.label}
                </span>
              ) : item.href ? (
                <a href={item.href} className="wii-breadcrumb-link" onClick={item.onClick}>
                  {item.label}
                </a>
              ) : (
                <button type="button" className="wii-breadcrumb-link" onClick={item.onClick}>
                  {item.label}
                </button>
              )}
              {!isLast && (
                <span className="wii-breadcrumb-sep" aria-hidden="true">
                  {separator}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/* ---------- Menu ---------- */
export type MenuItem = {
  id: string
  label: ReactNode
  disabled?: boolean
  danger?: boolean
  shortcut?: string
  onSelect: () => void
}

export type MenuProps = ComponentPropsWithRef<'div'> & {
  items: MenuItem[]
  'aria-label': string
}

export function Menu({ items, className, onKeyDown, ...props }: MenuProps) {
  const ref = useRef<HTMLDivElement | null>(null)

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const buttons = Array.from(
      ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])') ?? [],
    )
    if (buttons.length === 0) return
    const idx = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      buttons[(idx + 1) % buttons.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      buttons[(idx - 1 + buttons.length) % buttons.length]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      buttons[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      buttons[buttons.length - 1]?.focus()
    }
  }

  return (
    <div
      {...props}
      ref={ref}
      role="menu"
      data-wii-menu=""
      className={cn('wii-menu-list', className)}
      onKeyDown={handleKeyDown}
    >
      {items.map(item => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          data-danger={item.danger ? '' : undefined}
          className="wii-menu-item"
          onClick={item.onSelect}
        >
          <span>{item.label}</span>
          {item.shortcut && <kbd className="wii-kbd">{item.shortcut}</kbd>}
        </button>
      ))}
    </div>
  )
}

/* ---------- HoverCard ---------- */
export type HoverCardProps = {
  trigger: ReactNode
  content: ReactNode
  openDelay?: number
  closeDelay?: number
  className?: string
}

export function HoverCard({
  trigger,
  content,
  openDelay = 120,
  closeDelay = 150,
  className,
}: HoverCardProps) {
  const [open, setOpen] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrapRef = useRef<HTMLSpanElement | null>(null)
  const cardId = useId()
  const overlayId = useId()

  const schedule = (next: boolean, delay: number) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (delay <= 0) {
      setOpen(next)
      return
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      setOpen(next)
    }, delay)
  }

  useEffect(() => {
    if (!open) return
    pushOverlay(overlayId)
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && isTopOverlay(overlayId)) {
        e.preventDefault()
        e.stopPropagation()
        if (timerRef.current) {
          clearTimeout(timerRef.current)
          timerRef.current = null
        }
        setOpen(false)
      }
    }
    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (!isTopOverlay(overlayId)) return
      const target = e.target as Node | null
      if (target && wrapRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      popOverlay(overlayId)
    }
  }, [open, overlayId])

  return (
    <span
      ref={wrapRef}
      data-wii-hover-card=""
      className={cn('wii-hover-card-wrap', className)}
      onPointerEnter={() => schedule(true, openDelay)}
      onPointerLeave={() => schedule(false, closeDelay)}
      onFocusCapture={() => schedule(true, 0)}
      onBlurCapture={e => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          schedule(false, 0)
        }
      }}
    >
      <span aria-describedby={open ? cardId : undefined}>{trigger}</span>
      {open && (
        <div id={cardId} role="dialog" className="wii-hover-card-content">
          {content}
        </div>
      )}
    </span>
  )
}
