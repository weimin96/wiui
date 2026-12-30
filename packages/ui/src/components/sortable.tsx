import {
  useCallback,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'

export type SortableItemBase = {
  id: string
}

export type SortableProps<T extends SortableItemBase> = {
  items: T[]
  onReorder: (nextItems: T[]) => void
  getLabel: (item: T) => string
  renderItem: (item: T, meta: { index: number; isGrabbed: boolean }) => ReactNode
  ariaLabel?: string
  className?: string
}

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
    return list
  }
  const copy = [...list]
  const [picked] = copy.splice(from, 1)
  if (picked !== undefined) {
    copy.splice(to, 0, picked)
  }
  return copy
}

export function Sortable<T extends SortableItemBase>({
  items,
  onReorder,
  getLabel,
  renderItem,
  ariaLabel = '可排序列表',
  className,
}: SortableProps<T>) {
  const [grabbedId, setGrabbedId] = useState<string | null>(null)
  const [dragOrigin, setDragOrigin] = useState<T[] | null>(null)
  const [lastUndoSnapshot, setLastUndoSnapshot] = useState<T[] | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [draggingId, setDraggingId] = useState<string | null>(null)

  const commitMove = useCallback(
    (from: number, to: number, itemLabel: string) => {
      if (from === to || to < 0 || to >= items.length) return
      setLastUndoSnapshot(items)
      const next = moveItem(items, from, to)
      onReorder(next)
      setAnnouncement(`已将「${itemLabel}」移动到第 ${to + 1} 位`)
    },
    [items, onReorder],
  )

  const handleUndo = useCallback(() => {
    if (!lastUndoSnapshot) return
    onReorder(lastUndoSnapshot)
    setLastUndoSnapshot(null)
    setAnnouncement('已撤销排序')
  }, [lastUndoSnapshot, onReorder])

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, item: T, index: number) => {
    const label = getLabel(item)
    const isGrabbed = grabbedId === item.id

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      if (!isGrabbed) {
        setGrabbedId(item.id)
        setDragOrigin(items)
        setAnnouncement(`已抓取「${label}」，当前第 ${index + 1} 位。使用上下方向键移动，回车确认，Esc 取消。`)
      } else {
        setGrabbedId(null)
        if (dragOrigin) {
          const changed = dragOrigin.some((orig, idx) => orig.id !== items[idx]?.id)
          if (changed) setLastUndoSnapshot(dragOrigin)
        }
        setDragOrigin(null)
        setAnnouncement(`已确认「${label}」位于第 ${index + 1} 位`)
      }
      return
    }

    if (event.key === 'Escape' && isGrabbed) {
      event.preventDefault()
      if (dragOrigin) {
        onReorder(dragOrigin)
      }
      setGrabbedId(null)
      setDragOrigin(null)
      setAnnouncement(`已取消移动「${label}」`)
      return
    }

    if (isGrabbed && event.key === 'ArrowUp' && index > 0) {
      event.preventDefault()
      const next = moveItem(items, index, index - 1)
      onReorder(next)
      setAnnouncement(`「${label}」移至第 ${index} 位`)
    } else if (isGrabbed && event.key === 'ArrowDown' && index < items.length - 1) {
      event.preventDefault()
      const next = moveItem(items, index, index + 1)
      onReorder(next)
      setAnnouncement(`「${label}」移至第 ${index + 2} 位`)
    }
  }

  return (
    <div className={cn('wii-sortable', className)} data-wii-sortable="">
      <div className="wii-sortable-bar">
        <span className="wii-sortable-live" role="status" aria-live="polite" data-testid="sortable-live">
          {announcement || '支持拖拽、点击上移/下移或键盘空格抓取排序'}
        </span>
        {lastUndoSnapshot && (
          <button
            type="button"
            className="wii-button"
            data-variant="outline"
            data-size="xs"
            onClick={handleUndo}
          >
            撤销排序
          </button>
        )}
      </div>

      <ul className="wii-sortable-list" aria-label={ariaLabel}>
        {items.map((item, index) => {
          const label = getLabel(item)
          const isGrabbed = grabbedId === item.id
          return (
            <li
              key={item.id}
              draggable
              data-wii-sortable-item=""
              data-item-id={item.id}
              data-grabbed={isGrabbed ? '' : undefined}
              className="wii-sortable-item"
              onDragStart={() => setDraggingId(item.id)}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault()
                if (!draggingId || draggingId === item.id) return
                const from = items.findIndex(x => x.id === draggingId)
                if (from !== -1) {
                  commitMove(from, index, getLabel(items[from]!))
                }
                setDraggingId(null)
              }}
              onDragEnd={() => setDraggingId(null)}
            >
              <button
                type="button"
                className="wii-button wii-sortable-handle"
                data-variant={isGrabbed ? 'primary' : 'ghost'}
                data-size="xs"
                aria-label={`排序 ${label}`}
                aria-pressed={isGrabbed}
                onKeyDown={e => handleKeyDown(e, item, index)}
              >
                ⋮⋮
              </button>
              <div className="wii-sortable-content">{renderItem(item, { index, isGrabbed })}</div>
              <div className="wii-sortable-controls">
                <button
                  type="button"
                  className="wii-button"
                  data-variant="ghost"
                  data-size="xs"
                  disabled={index === 0}
                  aria-label={`上移 ${label}`}
                  onClick={() => commitMove(index, index - 1, label)}
                >
                  上移
                </button>
                <button
                  type="button"
                  className="wii-button"
                  data-variant="ghost"
                  data-size="xs"
                  disabled={index === items.length - 1}
                  aria-label={`下移 ${label}`}
                  onClick={() => commitMove(index, index + 1, label)}
                >
                  下移
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
