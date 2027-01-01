import { useCallback, useRef, useSyncExternalStore, type ComponentPropsWithRef } from 'react'
import type { TransactionBus, TransactionEntry } from '@weimin96/wiui-interaction'
import { Button } from './button.js'
import { cn } from './cn.js'

export type HistoryPanelProps = ComponentPropsWithRef<'section'> & {
  title?: string
  /** Live TransactionBus instance; when provided, entries/cursor/undo/redo sync automatically. */
  bus?: TransactionBus
  /** Static/controlled entries when not bound to a TransactionBus. */
  entries?: readonly TransactionEntry[]
  /** Active cursor index (-1 means before first entry). */
  cursor?: number
  onUndo?: () => void
  onRedo?: () => void
  onClear?: () => void
}

export function HistoryPanel({
  title = 'History',
  bus,
  entries: propEntries,
  cursor: propCursor,
  onUndo,
  onRedo,
  onClear,
  className,
  ...props
}: HistoryPanelProps) {
  const versionRef = useRef(0)
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!bus) return () => {}
      return bus.subscribe(() => {
        versionRef.current += 1
        onStoreChange()
      })
    },
    [bus],
  )
  const getSnapshot = useCallback(() => versionRef.current, [])
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const entries = bus ? bus.getEntries() : (propEntries ?? [])
  const cursor = bus ? bus.getCursor() : (propCursor ?? entries.length - 1)
  const canUndo = bus ? bus.canUndo() : cursor >= 0
  const canRedo = bus ? bus.canRedo() : cursor + 1 < entries.length

  const handleUndo = () => {
    if (bus) bus.undo()
    else onUndo?.()
  }

  const handleRedo = () => {
    if (bus) bus.redo()
    else onRedo?.()
  }

  const handleClear = () => {
    if (bus) bus.clear()
    else onClear?.()
  }

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-history-panel=""
      className={cn('wii-history-panel', className)}
    >
      <header className="wii-history-panel-head">
        <div className="wii-history-panel-title-row">
          <strong>{title}</strong>
          <span className="wii-history-panel-count">
            {cursor + 1} / {entries.length}
          </span>
        </div>
        <div className="wii-history-panel-actions">
          <Button type="button" size="xs" variant="outline" disabled={!canUndo} onClick={handleUndo}>
            Undo
          </Button>
          <Button type="button" size="xs" variant="outline" disabled={!canRedo} onClick={handleRedo}>
            Redo
          </Button>
          {(bus || onClear) && entries.length > 0 && (
            <Button type="button" size="xs" variant="ghost" onClick={handleClear}>
              Clear
            </Button>
          )}
        </div>
      </header>

      <ol className="wii-history-panel-list">
        {entries.map((entry, idx) => {
          const isCurrent = idx === cursor
          const isUndone = idx > cursor
          return (
            <li
              key={entry.id}
              data-source={entry.source}
              data-current={isCurrent ? '' : undefined}
              data-undone={isUndone ? '' : undefined}
              className="wii-history-panel-item"
            >
              <span className="wii-history-panel-source" data-source={entry.source}>
                {entry.source}
              </span>
              <span className="wii-history-panel-label">{entry.label}</span>
              <span className="wii-history-panel-domain">{entry.domain}</span>
            </li>
          )
        })}
        {entries.length === 0 && (
          <li className="wii-history-panel-empty">No history entries</li>
        )}
      </ol>
    </section>
  )
}
