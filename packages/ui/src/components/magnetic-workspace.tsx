import { useCallback, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { readVersionedLayout, writeVersionedLayout, type Rect } from '@wii/interaction'
import { Button } from './button.js'
import { cn } from './cn.js'
import { FloatingWindow, type FloatingDockSide } from './floating-window.js'
import { Workspace } from './workbench.js'

export type MagneticPanelDef = {
  id: string
  title: string
  content: ReactNode
  defaultRect?: Rect
  defaultDock?: FloatingDockSide | null
  minWidth?: number
  minHeight?: number
}

type PanelPlacement = FloatingDockSide | 'floating'

type PersistedPanelState = {
  dock: PanelPlacement
  collapsed?: boolean
}

type PersistedWorkspace = {
  panels: Record<string, PersistedPanelState>
}

function validatePersisted(raw: unknown): PersistedWorkspace | null {
  if (!raw || typeof raw !== 'object') return null
  const panels = (raw as Partial<PersistedWorkspace>).panels
  if (!panels || typeof panels !== 'object') return null
  const out: Record<string, PersistedPanelState> = {}
  for (const [id, value] of Object.entries(panels as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue
    const candidate = value as Partial<PersistedPanelState>
    const dock = candidate.dock
    if (dock === 'left' || dock === 'right' || dock === 'bottom' || dock === 'floating') {
      out[id] = { dock, collapsed: Boolean(candidate.collapsed) }
    }
  }
  return { panels: out }
}

export type MagneticWorkspaceProps = {
  panels: MagneticPanelDef[]
  children: ReactNode
  header?: ReactNode
  sidebar?: ReactNode
  statusBar?: ReactNode
  storageKey?: string
  dockWidth?: number
  className?: string
}

const SIDE_LABEL: Record<FloatingDockSide, string> = {
  left: '左侧',
  right: '右侧',
  bottom: '底部',
}

function initialLayout(panels: MagneticPanelDef[], key?: string): Record<string, PersistedPanelState> {
  const saved = readVersionedLayout<PersistedWorkspace>(key, 1, validatePersisted)
  const out: Record<string, PersistedPanelState> = {}
  for (const panel of panels) {
    const restored = saved?.panels[panel.id]
    out[panel.id] = restored
      ? { dock: restored.dock, collapsed: Boolean(restored.collapsed) }
      : { dock: panel.defaultDock ?? 'floating', collapsed: false }
  }
  return out
}

export function MagneticWorkspace({
  panels,
  children,
  header,
  sidebar,
  statusBar,
  storageKey,
  dockWidth = 280,
  className,
}: MagneticWorkspaceProps) {
  const layoutKey = storageKey ? `${storageKey}:magnetic-panels` : undefined
  const [layout, setLayout] = useState(() => initialLayout(panels, layoutKey))
  const [announcement, setAnnouncement] = useState('')
  const canvasRef = useRef<HTMLDivElement | null>(null)

  const commit = useCallback(
    (next: Record<string, PersistedPanelState>) => {
      setLayout(next)
      writeVersionedLayout(layoutKey, 1, { panels: next } satisfies PersistedWorkspace)
    },
    [layoutKey],
  )

  const getState = (id: string): PersistedPanelState =>
    layout[id] ?? { dock: 'floating', collapsed: false }

  const dockPanel = (panel: MagneticPanelDef, side: FloatingDockSide) => {
    const current = getState(panel.id)
    commit({ ...layout, [panel.id]: { ...current, dock: side, collapsed: false } })
    setAnnouncement(`「${panel.title}」已磁吸停靠到${SIDE_LABEL[side]}`)
  }

  const floatPanel = (panel: MagneticPanelDef) => {
    const current = getState(panel.id)
    commit({ ...layout, [panel.id]: { ...current, dock: 'floating', collapsed: false } })
    setAnnouncement(`「${panel.title}」已恢复为浮动窗口`)
  }

  const toggleCollapsed = (panel: MagneticPanelDef) => {
    const current = getState(panel.id)
    commit({ ...layout, [panel.id]: { ...current, collapsed: !current.collapsed } })
  }

  const renderDocked = (panel: MagneticPanelDef, side: FloatingDockSide) => {
    const state = getState(panel.id)
    return (
      <aside
        key={panel.id}
        aria-label={panel.title}
        data-wii-magnetic-panel=""
        data-side={side}
        data-collapsed={state.collapsed ? '' : undefined}
        className="wii-magnetic-panel"
      >
        <div className="wii-magnetic-panel-header">
          <strong>{panel.title}</strong>
          <div className="wii-magnetic-panel-actions">
            <Button
              size="xs"
              variant="ghost"
              aria-expanded={!state.collapsed}
              onClick={() => toggleCollapsed(panel)}
            >
              {state.collapsed ? '展开' : '收起'}
            </Button>
            <Button size="xs" variant="ghost" onClick={() => floatPanel(panel)}>
              浮动
            </Button>
          </div>
        </div>
        {!state.collapsed && <div className="wii-magnetic-panel-body">{panel.content}</div>}
      </aside>
    )
  }

  const docked = (side: FloatingDockSide) =>
    panels.filter(panel => getState(panel.id).dock === side)
  const floating = panels.filter(panel => getState(panel.id).dock === 'floating')
  const left = docked('left')
  const right = docked('right')
  const bottom = docked('bottom')

  const stage = (
    <div
      className="wii-magnetic-stage"
      data-left-docked={left.length > 0 ? '' : undefined}
      data-right-docked={right.length > 0 ? '' : undefined}
      style={{ '--wii-mw-dock-width': `${dockWidth}px` } as CSSProperties}
    >
      <div className="wii-magnetic-row">
        {left.length > 0 && (
          <div className="wii-magnetic-rail" data-side="left" aria-label="左侧停靠区">
            {left.map(panel => renderDocked(panel, 'left'))}
          </div>
        )}
        <div ref={canvasRef} className="wii-magnetic-canvas">
          {children}
          {floating.map((panel, index) => (
            <FloatingWindow
              key={panel.id}
              id={panel.id}
              scope={storageKey ? `${storageKey}:magnetic` : undefined}
              title={panel.title}
              boundsRef={canvasRef}
              defaultRect={
                panel.defaultRect ?? {
                  x: 20 + index * 28,
                  y: 20 + index * 24,
                  width: 280,
                  height: 190,
                }
              }
              minWidth={panel.minWidth ?? 220}
              minHeight={panel.minHeight ?? 140}
              storageKey={storageKey ? `${storageKey}:${panel.id}:rect` : undefined}
              onDock={side => dockPanel(panel, side)}
            >
              {panel.content}
            </FloatingWindow>
          ))}
        </div>
        {right.length > 0 && (
          <div className="wii-magnetic-rail" data-side="right" aria-label="右侧停靠区">
            {right.map(panel => renderDocked(panel, 'right'))}
          </div>
        )}
      </div>
      {bottom.length > 0 && (
        <div className="wii-magnetic-rail wii-magnetic-bottom-rail" data-side="bottom" aria-label="底部停靠区">
          {bottom.map(panel => renderDocked(panel, 'bottom'))}
        </div>
      )}
      <span className="wii-sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  )

  return (
    <Workspace
      header={header}
      sidebar={sidebar}
      statusBar={statusBar}
      className={cn('wii-magnetic-workspace', className)}
    >
      {stage}
    </Workspace>
  )
}
