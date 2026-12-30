import { useEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent } from 'react'
import { Button, type ButtonProps, type ButtonVariant } from './button.js'
import { cn } from './cn.js'
import { DropdownMenu } from './dropdown-menu.js'

export type ToolbarRootProps = ComponentPropsWithRef<'div'> & {
  'aria-label': string
}

function ToolbarRoot({ className, onKeyDown, ...props }: ToolbarRootProps) {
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
    if (event.key === 'ArrowRight') next = items[(idx + 1) % items.length]
    else if (event.key === 'ArrowLeft') next = items[(idx - 1 + items.length) % items.length]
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
  priority?: 'primary' | 'secondary'
  variant?: ButtonVariant
  disabled?: boolean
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

function AdaptiveToolbar({
  'aria-label': ariaLabel,
  actions,
  itemEstimatedWidth = 88,
  moreLabel = '更多',
  className,
}: AdaptiveToolbarProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [containerWidth, setContainerWidth] = useState(800)

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const w = el.getBoundingClientRect().width
      if (w > 0) {
        // Hysteresis of 8px prevents jitter near breakpoints
        setContainerWidth(prev => (Math.abs(w - prev) >= 8 ? w : prev))
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { visible, overflow } = useMemo(() => {
    const primary = actions.filter(a => a.priority === 'primary')
    const secondary = actions.filter(a => a.priority !== 'primary')

    const totalSlots = Math.max(primary.length, Math.floor((containerWidth - 24) / itemEstimatedWidth))
    if (primary.length + secondary.length <= totalSlots) {
      return { visible: actions, overflow: [] as AdaptiveToolbarAction[] }
    }

    // Reserve 1 slot for the "更多" overflow menu trigger
    const secondaryBudget = Math.max(0, totalSlots - primary.length - 1)
    const keptSecondaryIds = new Set(secondary.slice(0, secondaryBudget).map(a => a.id))

    const visibleList: AdaptiveToolbarAction[] = []
    const overflowList: AdaptiveToolbarAction[] = []
    for (const action of actions) {
      if (action.priority === 'primary' || keptSecondaryIds.has(action.id)) {
        visibleList.push(action)
      } else {
        overflowList.push(action)
      }
    }
    return { visible: visibleList, overflow: overflowList }
  }, [actions, containerWidth, itemEstimatedWidth])

  return (
    <div ref={containerRef} className={cn('wii-adaptive-toolbar-wrap', className)}>
      <ToolbarRoot aria-label={ariaLabel} className="wii-adaptive-toolbar">
        {visible.map(action => (
          <ToolbarButton
            key={action.id}
            variant={action.variant ?? (action.priority === 'primary' ? 'primary' : 'outline')}
            disabled={action.disabled}
            onClick={action.onSelect}
          >
            {action.label}
          </ToolbarButton>
        ))}
        {overflow.length > 0 && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <ToolbarButton variant="outline" aria-label={moreLabel}>
                {moreLabel} ({overflow.length})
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

export const Toolbar = {
  Root: ToolbarRoot,
  Button: ToolbarButton,
  Separator: ToolbarSeparator,
  Adaptive: AdaptiveToolbar,
}
