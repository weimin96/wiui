import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Button, type ButtonProps, type ButtonVariant } from './button.js'
import { cn } from './cn.js'
import { DropdownMenu } from './dropdown-menu.js'
import { useLocale, useText } from './locale.js'

export type ToolbarRootProps = ComponentPropsWithRef<'div'> & {
  'aria-label': string
}

function ToolbarRoot({ className, onKeyDown, ...props }: ToolbarRootProps) {
  const { dir } = useLocale()
  const ref = useRef<HTMLDivElement | null>(null)

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const items = Array.from(
      ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [role="button"]:not([aria-disabled="true"])') ?? [],
    )
    if (items.length === 0) return
    const idx = items.indexOf(document.activeElement as HTMLElement)
    if (idx === -1) return

    let next: HTMLElement | undefined
    const nextKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const prevKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    if (event.key === nextKey) next = items[(idx + 1) % items.length]
    else if (event.key === prevKey) next = items[(idx - 1 + items.length) % items.length]
    else if (event.key === 'Home') next = items[0]
    else if (event.key === 'End') next = items[items.length - 1]

    if (next) {
      event.preventDefault()
      for (const el of items) el.tabIndex = el === next ? 0 : -1
      next.focus()
    }
  }

  return (
    <div
      {...props}
      ref={ref}
      role="toolbar"
      data-wii-toolbar=""
      className={cn('wii-toolbar', className)}
      onKeyDown={handleKeyDown}
    />
  )
}

function ToolbarButton({ className, ...props }: ButtonProps) {
  return <Button {...props} size={props.size ?? 'sm'} className={cn('wii-toolbar-btn', className)} />
}

function ToolbarSeparator({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} role="separator" aria-orientation="vertical" className={cn('wii-toolbar-sep', className)} />
}

export type AdaptiveToolbarAction = {
  id: string
  label: string
  icon?: ReactNode
  priority?: 'primary' | 'secondary'
  variant?: ButtonVariant
  disabled?: boolean
  loading?: boolean
  danger?: boolean
  onSelect: () => void
}

export type AdaptiveToolbarProps = {
  'aria-label': string
  actions: AdaptiveToolbarAction[]
  itemEstimatedWidth?: number
  moreLabel?: string
  className?: string
}

type AdaptiveLayout = {
  width: number
  widths: Record<string, number>
  moreWidth: number
}

const ADAPTIVE_GAP = 6
const ADAPTIVE_PADDING = 12
const DEFAULT_MORE_WIDTH = 78
const DEFAULT_ACTION_WIDTH = 88

function computeAdaptiveLayout(
  actions: AdaptiveToolbarAction[],
  layout: AdaptiveLayout,
  fallbackWidth: number,
): { visible: AdaptiveToolbarAction[]; overflow: AdaptiveToolbarAction[] } {
  if (actions.length === 0) return { visible: [], overflow: [] }
  const widthOf = (action: AdaptiveToolbarAction) =>
    layout.widths[action.id] || fallbackWidth || DEFAULT_ACTION_WIDTH
  const total = actions.reduce((sum, action, idx) => sum + widthOf(action) + (idx > 0 ? ADAPTIVE_GAP : 0), 0)
  const available = Math.max(0, layout.width - ADAPTIVE_PADDING)
  if (total <= available) return { visible: actions, overflow: [] }

  const moreWidth = layout.moreWidth || DEFAULT_MORE_WIDTH
  const budget = Math.max(0, available - moreWidth - ADAPTIVE_GAP)
  const kept = new Set<string>()
  let used = 0

  const tryKeep = (action: AdaptiveToolbarAction, force = false) => {
    if (kept.has(action.id)) return
    const extra = widthOf(action) + (kept.size > 0 ? ADAPTIVE_GAP : 0)
    if (force || used + extra <= budget) {
      kept.add(action.id)
      used += extra
    }
  }

  const primaries = actions.filter(action => action.priority === 'primary')
  const secondaries = actions.filter(action => action.priority !== 'primary')
  if (primaries.length > 0) {
    tryKeep(primaries[0]!, true)
    for (const action of primaries.slice(1)) tryKeep(action)
  }
  for (const action of secondaries) tryKeep(action)
  // Extremely narrow containers still keep the first action reachable.
  if (kept.size === 0) tryKeep(actions[0]!, true)

  return {
    visible: actions.filter(action => kept.has(action.id)),
    overflow: actions.filter(action => !kept.has(action.id)),
  }
}

function AdaptiveActionBar({
  'aria-label': ariaLabel,
  actions,
  itemEstimatedWidth = 88,
  moreLabel,
  className,
}: AdaptiveToolbarProps) {
  const text = useText()
  const resolvedMoreLabel = moreLabel ?? text('more')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const measureRef = useRef<HTMLDivElement | null>(null)
  const [layout, setLayout] = useState<AdaptiveLayout>({
    width: 800,
    widths: {},
    moreWidth: DEFAULT_MORE_WIDTH,
  })
  const actionsKey = actions.map(action => `${action.id}:${action.label}:${action.icon ? 'i' : ''}`).join('|')

  useEffect(() => {
    const wrap = containerRef.current
    const measureHost = measureRef.current
    if (!wrap) return
    const measure = () => {
      const width = wrap.getBoundingClientRect().width
      const widths: Record<string, number> = {}
      if (measureHost) {
        for (const node of Array.from(measureHost.querySelectorAll<HTMLElement>('[data-measure-id]'))) {
          const id = node.dataset.measureId
          if (id) widths[id] = node.getBoundingClientRect().width
        }
      }
      const moreNode = measureHost?.querySelector<HTMLElement>('[data-measure-more]')
      const moreWidth = moreNode?.getBoundingClientRect().width || 0
      setLayout(prev => {
        const nextWidth = width > 0 && Math.abs(width - prev.width) >= 4 ? width : prev.width
        let changed = nextWidth !== prev.width
        const nextWidths = { ...prev.widths }
        for (const action of actions) {
          const measured = widths[action.id]
          if (measured && measured > 0 && Math.abs(measured - (nextWidths[action.id] ?? 0)) >= 0.5) {
            nextWidths[action.id] = measured
            changed = true
          }
        }
        const nextMore = moreWidth > 0 ? moreWidth + 30 : prev.moreWidth
        if (Math.abs(nextMore - prev.moreWidth) >= 0.5) changed = true
        if (!changed) return prev
        return { width: nextWidth, widths: nextWidths, moreWidth: nextMore }
      })
    }
    const raf = requestAnimationFrame(measure)
    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(wrap)
      if (measureHost) observer.observe(measureHost)
    }
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
    // actionsKey captures label/icon changes that alter measured widths without resizing the wrapper.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionsKey, itemEstimatedWidth, resolvedMoreLabel])

  const { visible, overflow } = useMemo(() => {
    return computeAdaptiveLayout(actions, layout, itemEstimatedWidth)
  }, [actions, layout, itemEstimatedWidth])

  return (
    <div ref={containerRef} className={cn('wii-adaptive-toolbar-wrap', className)}>
      <div ref={measureRef} className="wii-adaptive-measure" aria-hidden="true">
        {actions.map(action => (
          <span key={action.id} className="wii-adaptive-measure-item" data-measure-id={action.id}>
            {action.icon && <span className="wii-adaptive-measure-icon" />}
            <span>{action.label}</span>
          </span>
        ))}
        <span className="wii-adaptive-measure-item" data-measure-more="">
          {resolvedMoreLabel}
        </span>
      </div>
      <ToolbarRoot aria-label={ariaLabel} className="wii-adaptive-toolbar">
        {visible.map(action => (
          <ToolbarButton
            key={action.id}
            variant={action.variant ?? (action.priority === 'primary' ? 'primary' : 'outline')}
            disabled={action.disabled}
            loading={action.loading}
            onClick={action.onSelect}
          >
            {action.icon}
            {action.label}
          </ToolbarButton>
        ))}
        {overflow.length > 0 && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <ToolbarButton variant="outline" aria-label={resolvedMoreLabel}>
                <span aria-hidden="true">{resolvedMoreLabel}</span>
                <span className="wii-adaptive-count" aria-hidden="true">
                  {overflow.length}
                </span>
              </ToolbarButton>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content>
              {overflow.map(action => (
                <DropdownMenu.Item
                  key={action.id}
                  disabled={action.disabled}
                  danger={action.danger}
                  onSelect={action.onSelect}
                >
                  {action.label}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        )}
      </ToolbarRoot>
    </div>
  )
}

export { AdaptiveActionBar }

export const Toolbar = {
  Root: ToolbarRoot,
  Button: ToolbarButton,
  Separator: ToolbarSeparator,
  Adaptive: AdaptiveActionBar,
}
