import { useState, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from './cn.js'

export interface MultiWindowItem {
  id: string
  title: string
  content: ReactNode
  minimized?: boolean
}

export interface MultiWindowProps extends HTMLAttributes<HTMLDivElement> {
  windows: MultiWindowItem[]
  activeWindowId?: string
  layout?: 'tile' | 'cascade'
  onSelectWindow?: (id: string) => void
  onCloseWindow?: (id: string) => void
  onPopoutWindow?: (id: string) => void
}

export function MultiWindow({
  windows,
  activeWindowId,
  layout: controlledLayout,
  onSelectWindow,
  onCloseWindow,
  onPopoutWindow,
  className,
  ...rest
}: MultiWindowProps) {
  const [innerLayout, setInnerLayout] = useState<'tile' | 'cascade'>(controlledLayout ?? 'tile')
  const [innerActive, setInnerActive] = useState<string>(activeWindowId ?? windows[0]?.id ?? '')
  const [minimizedIds, setMinimizedIds] = useState<Set<string>>(() => new Set())

  const layout = controlledLayout ?? innerLayout
  const activeId = activeWindowId ?? innerActive

  const select = (id: string) => {
    if (activeWindowId === undefined) setInnerActive(id)
    onSelectWindow?.(id)
  }

  const toggleMinimize = (id: string) => {
    setMinimizedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <section className={cn('wii-multi-window', className)} data-layout={layout} aria-label="Multi-Window Workspace" {...rest}>
      <header className="wii-multi-window-bar">
        <span className="wii-multi-window-count">{windows.length} window(s)</span>
        <div className="wii-multi-window-controls">
          <button
            type="button"
            className="wii-multi-window-btn"
            aria-pressed={layout === 'tile'}
            onClick={() => setInnerLayout('tile')}
          >
            Tile
          </button>
          <button
            type="button"
            className="wii-multi-window-btn"
            aria-pressed={layout === 'cascade'}
            onClick={() => setInnerLayout('cascade')}
          >
            Cascade
          </button>
        </div>
      </header>
      <div className="wii-multi-window-stage">
        {windows.map((win, index) => {
          const isMin = win.minimized || minimizedIds.has(win.id)
          const isActive = win.id === activeId
          return (
            <article
              key={win.id}
              className="wii-multi-window-pane"
              data-active={isActive ? '' : undefined}
              data-minimized={isMin ? '' : undefined}
              style={
                layout === 'cascade'
                  ? { marginInlineStart: index * 16 }
                  : undefined
              }
              onClick={() => select(win.id)}
            >
              <header className="wii-multi-window-pane-head">
                <strong className="wii-multi-window-pane-title">{win.title}</strong>
                <div className="wii-multi-window-pane-actions">
                  <button
                    type="button"
                    className="wii-multi-window-icon-btn"
                    aria-label={`Minimize ${win.title}`}
                    onClick={e => {
                      e.stopPropagation()
                      toggleMinimize(win.id)
                    }}
                  >
                    {isMin ? '□' : '—'}
                  </button>
                  {onPopoutWindow && (
                    <button
                      type="button"
                      className="wii-multi-window-icon-btn"
                      aria-label={`Popout ${win.title}`}
                      onClick={e => {
                        e.stopPropagation()
                        onPopoutWindow(win.id)
                      }}
                    >
                      ↗
                    </button>
                  )}
                  {onCloseWindow && (
                    <button
                      type="button"
                      className="wii-multi-window-icon-btn"
                      aria-label={`Close ${win.title}`}
                      onClick={e => {
                        e.stopPropagation()
                        onCloseWindow(win.id)
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              </header>
              {!isMin && <div className="wii-multi-window-pane-body">{win.content}</div>}
            </article>
          )
        })}
      </div>
    </section>
  )
}
