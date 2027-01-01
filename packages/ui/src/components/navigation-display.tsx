import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
import { cn } from './cn.js'
import { useLocale, useText } from './locale.js'
import { useOverlayManager, UIPortal } from './provider.js'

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
  /** Collapse middle items into an expandable ellipsis button when items exceed maxItems. */
  maxItems?: number
}

export function Breadcrumb({
  items,
  separator = '/',
  maxItems,
  className,
  ...props
}: BreadcrumbProps) {
  const text = useText()
  const [expanded, setExpanded] = useState(false)
  const shouldCollapse =
    !expanded && maxItems !== undefined && maxItems >= 2 && items.length > maxItems
  const visibleItems = shouldCollapse
    ? [items[0]!, ...items.slice(-(maxItems - 1))]
    : items
  const collapsedCount = shouldCollapse ? items.length - maxItems : 0

  return (
    <nav
      {...props}
      aria-label={props['aria-label'] ?? text('breadcrumbNav')}
      data-wii-breadcrumb=""
      className={cn('wii-breadcrumb', className)}
    >
      <ol className="wii-breadcrumb-list">
        {visibleItems.map((item, idx) => {
          const isLast = idx === visibleItems.length - 1
          const showEllipsisAfter = shouldCollapse && idx === 0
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
              {showEllipsisAfter && (
                <>
                  <button
                    type="button"
                    className="wii-breadcrumb-link wii-breadcrumb-ellipsis"
                    aria-label={text('expandCollapsedPath', collapsedCount)}
                    onClick={() => setExpanded(true)}
                  >
                    …
                  </button>
                  <span className="wii-breadcrumb-sep" aria-hidden="true">
                    {separator}
                  </span>
                </>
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
  const { dir } = useLocale()
  const overlayManager = useOverlayManager()
  const [open, setOpen] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrapRef = useRef<HTMLSpanElement | null>(null)
  const cardRef = useRef<HTMLDivElement | null>(null)
  const cardId = useId()
  const overlayId = useId()
  const [layerIndex, setLayerIndex] = useState(0)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 320,
    transformOrigin: 'top left',
  })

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
    overlayManager.pushOverlay(overlayId)

    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchor = wrapRef.current?.getBoundingClientRect()
      const card = cardRef.current?.getBoundingClientRect()
      if (!anchor) return
      setPos(
        computeFloatingPosition(
          anchor,
          { width: card?.width || 240, height: card?.height || 100 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 6, padding: 8, direction: dir },
        ),
      )
    }

    const raf = requestAnimationFrame(update)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && overlayManager.isTopOverlay(overlayId)) {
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
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = e.target as Node | null
      if (target && (wrapRef.current?.contains(target) || cardRef.current?.contains(target))) return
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

  return (
    <span
      ref={wrapRef}
      data-wii-hover-card=""
      className={cn('wii-hover-card-wrap', className)}
      onPointerEnter={() => schedule(true, openDelay)}
      onPointerLeave={() => schedule(false, closeDelay)}
      onFocusCapture={() => schedule(true, 0)}
      onBlurCapture={e => {
        const next = e.relatedTarget as Node | null
        if (!e.currentTarget.contains(next) && !cardRef.current?.contains(next)) {
          schedule(false, 0)
        }
      }}
    >
      <span aria-describedby={open ? cardId : undefined}>{trigger}</span>
      {open && (
        <UIPortal>
          <div
            ref={cardRef}
            id={cardId}
            role="dialog"
            data-side={pos.side}
            className="wii-hover-card-content"
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              maxHeight: `${pos.maxHeight}px`,
              overflowY: 'auto',
              transformOrigin: pos.transformOrigin,
              zIndex: 118 + layerIndex * 10,
            }}
            onPointerEnter={() => schedule(true, 0)}
            onPointerLeave={() => schedule(false, closeDelay)}
          >
            {content}
          </div>
        </UIPortal>
      )}
    </span>
  )
}
