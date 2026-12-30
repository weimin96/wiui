import { useCallback, useId, useState, type CSSProperties, type ReactNode } from 'react'
import { readVersionedLayout, writeVersionedLayout, type Rect } from '@wii/interaction'
import { Button } from './button.js'
import { cn } from './cn.js'
import { FloatingWindow, type FloatingDockSide } from './floating-window.js'

export type FloatingInspectorProps = {
  title: string
  children: ReactNode
  boundsRef: React.RefObject<HTMLElement | null>
  storageKey?: string
  defaultDock?: FloatingDockSide | null
  defaultRect?: Rect
  minWidth?: number
  minHeight?: number
  dockWidth?: number
  className?: string
}

type PersistedInspector = {
  dock: FloatingDockSide | null
}

function validatePersisted(raw: unknown): PersistedInspector | null {
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Partial<PersistedInspector>
  if (value.dock === null || value.dock === 'left' || value.dock === 'right' || value.dock === 'bottom') {
    return { dock: value.dock }
  }
  return null
}

const DOCK_LABEL: Record<FloatingDockSide, string> = {
  left: '左侧',
  right: '右侧',
  bottom: '底部',
}

export function FloatingInspector({
  title,
  children,
  boundsRef,
  storageKey,
  defaultDock = null,
  defaultRect = { x: 24, y: 24, width: 300, height: 260 },
  minWidth = 240,
  minHeight = 160,
  dockWidth = 300,
  className,
}: FloatingInspectorProps) {
  const generatedId = useId()
  const dockKey = storageKey ? `${storageKey}:inspector-dock` : undefined
  const [dock, setDock] = useState<FloatingDockSide | null>(() => {
    const saved = readVersionedLayout<PersistedInspector>(dockKey, 1, validatePersisted)
    return saved ? saved.dock : defaultDock
  })
  const [collapsed, setCollapsed] = useState(false)

  const commitDock = useCallback(
    (next: FloatingDockSide | null) => {
      setDock(next)
      setCollapsed(false)
      writeVersionedLayout(dockKey, 1, { dock: next } satisfies PersistedInspector)
    },
    [dockKey],
  )

  if (dock) {
    const dockedStyle = { '--wii-fi-width': `${dockWidth}px` } as CSSProperties
    return (
      <>
        <aside
          aria-label={title}
          data-wii-floating-inspector=""
          data-docked={dock}
          data-collapsed={collapsed ? '' : undefined}
          className={cn('wii-inspector', 'wii-floating-inspector', className)}
          style={dockedStyle}
        >
          <div className="wii-inspector-header">
            <strong className="wii-inspector-title">{title}</strong>
            <div className="wii-floating-inspector-actions">
              <Button
                size="xs"
                variant="ghost"
                aria-expanded={!collapsed}
                onClick={() => setCollapsed(value => !value)}
              >
                {collapsed ? '展开' : '收起'}
              </Button>
              <Button size="xs" variant="ghost" onClick={() => commitDock(null)}>
                浮动
              </Button>
            </div>
          </div>
          {!collapsed && (
            <div className="wii-inspector-body wii-floating-inspector-body">{children}</div>
          )}
        </aside>
        <span className="wii-sr-only" aria-live="polite">
          已停靠到{DOCK_LABEL[dock]}
        </span>
      </>
    )
  }

  return (
    <>
      <FloatingWindow
        id={`floating-inspector-${generatedId}`}
        title={title}
        boundsRef={boundsRef}
        defaultRect={defaultRect}
        minWidth={minWidth}
        minHeight={minHeight}
        storageKey={storageKey ? `${storageKey}:rect` : undefined}
        onDock={side => commitDock(side)}
        className={cn('wii-floating-inspector-float', className)}
      >
        <div className="wii-inspector-body">{children}</div>
      </FloatingWindow>
      <span className="wii-sr-only" aria-live="polite">
        {dock ? `已停靠到${DOCK_LABEL[dock]}` : ''}
      </span>
    </>
  )
}
