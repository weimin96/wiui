import { useCallback, useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { readVersionedLayout, writeVersionedLayout } from '@wii/interaction'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type DockSide = 'left' | 'right' | 'bottom'

type PersistedDock = {
  size: number
  collapsed: boolean
}

function validateDock(raw: unknown): PersistedDock | null {
  if (!raw || typeof raw !== 'object') return null
  const d = raw as Partial<PersistedDock>
  if (typeof d.size === 'number' && Number.isFinite(d.size) && typeof d.collapsed === 'boolean') {
    return { size: d.size, collapsed: d.collapsed }
  }
  return null
}

export type DockProps = ComponentPropsWithRef<'aside'> & {
  title: string
  side?: DockSide
  defaultSize?: number
  minSize?: number
  maxSize?: number
  defaultCollapsed?: boolean
  storageKey?: string
  children: ReactNode
}

export function Dock({
  title,
  side = 'right',
  defaultSize = 260,
  minSize = 180,
  maxSize = 480,
  defaultCollapsed = false,
  storageKey,
  className,
  style,
  children,
  ...props
}: DockProps) {
  const text = useText()
  const [state, setState] = useState<PersistedDock>(() => {
    const saved = readVersionedLayout<PersistedDock>(storageKey, 1, validateDock)
    if (saved) {
      return {
        size: Math.max(minSize, Math.min(maxSize, saved.size)),
        collapsed: saved.collapsed,
      }
    }
    return { size: defaultSize, collapsed: defaultCollapsed }
  })

  const update = useCallback(
    (next: PersistedDock) => {
      const clamped: PersistedDock = {
        size: Math.max(minSize, Math.min(maxSize, next.size)),
        collapsed: next.collapsed,
      }
      setState(clamped)
      writeVersionedLayout(storageKey, 1, clamped)
    },
    [minSize, maxSize, storageKey],
  )

  const dimensionStyle =
    side === 'bottom'
      ? { height: state.collapsed ? 'auto' : `${state.size}px` }
      : { width: state.collapsed ? 'auto' : `min(${state.size}px, 100%)` }

  return (
    <aside
      {...props}
      aria-label={title}
      data-wii-dock=""
      data-side={side}
      data-collapsed={state.collapsed ? '' : undefined}
      className={cn('wii-dock', className)}
      style={{ ...dimensionStyle, ...style }}
    >
      <div className="wii-dock-header">
        <strong>{title}</strong>
        <button
          type="button"
          className="wii-button"
          data-variant="ghost"
          data-size="xs"
          aria-expanded={!state.collapsed}
          onClick={() => update({ ...state, collapsed: !state.collapsed })}
        >
          {state.collapsed ? text('expand') : text('collapse')}
        </button>
      </div>
      {!state.collapsed && <div className="wii-dock-body">{children}</div>}
    </aside>
  )
}
