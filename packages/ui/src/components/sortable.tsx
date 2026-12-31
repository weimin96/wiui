import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { isPrimaryPointerDown } from './interaction-helpers.js'
import { UIPortal } from './provider.js'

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

type PointerDragState = {
  itemId: string
  fromIndex: number
  overIndex: number
  width: number
  height: number
  clientX: number
  clientY: number
  grabX: number
  grabY: number
  rects: Array<{ id: string; top: number; height: number }>
}

type PointerGesture = {
  pointerId: number
  itemId: string
  fromIndex: number
  startX: number
  startY: number
  activated: boolean
  width: number
  height: number
  grabX: number
  grabY: number
  lastAnnouncedIndex: number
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

const POINTER_ACTIVATION_DISTANCE = 5

export function Sortable<T extends SortableItemBase>({
  items,
  onReorder,
  getLabel,
  renderItem,
  ariaLabel,
  className,
}: SortableProps<T>) {
  const text = useText()
  const resolvedAriaLabel = ariaLabel ?? text('sortableList')
  const [grabbedId, setGrabbedId] = useState<string | null>(null)
  const [dragOrigin, setDragOrigin] = useState<T[] | null>(null)
  const [lastUndoSnapshot, setLastUndoSnapshot] = useState<T[] | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [pointerDrag, setPointerDrag] = useState<PointerDragState | null>(null)
  const gestureRef = useRef<PointerGesture | null>(null)
  const itemRectsRef = useRef<Array<{ id: string; top: number; height: number }>>([])
  const itemRefs = useRef<Map<string, HTMLLIElement>>(new Map())

  const commitMove = useCallback(
    (from: number, to: number, itemLabel: string) => {
      if (from === to || to < 0 || to >= items.length) return
      setLastUndoSnapshot(items)
      const next = moveItem(items, from, to)
      onReorder(next)
      setAnnouncement(text('movedToPosition', itemLabel, to + 1))
    },
    [items, onReorder, text],
  )

  const handleUndo = useCallback(() => {
    if (!lastUndoSnapshot) return
    onReorder(lastUndoSnapshot)
    setLastUndoSnapshot(null)
    setAnnouncement(text('sortUndone'))
  }, [lastUndoSnapshot, onReorder, text])

  const cancelPointerDrag = useCallback((announce = true) => {
    if (!gestureRef.current) return
    gestureRef.current = null
    setPointerDrag(null)
    if (announce) setAnnouncement(text('sortCancelled'))
  }, [text])

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && gestureRef.current) {
        event.preventDefault()
        event.stopPropagation()
        cancelPointerDrag()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [cancelPointerDrag])

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, item: T, index: number) => {
    const label = getLabel(item)
    const isGrabbed = grabbedId === item.id

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      if (!isGrabbed) {
        setGrabbedId(item.id)
        setDragOrigin(items)
        setAnnouncement(text('grabbedItem', label, index + 1))
      } else {
        setGrabbedId(null)
        if (dragOrigin) {
          const changed = dragOrigin.some((orig, idx) => orig.id !== items[idx]?.id)
          if (changed) setLastUndoSnapshot(dragOrigin)
        }
        setDragOrigin(null)
        setAnnouncement(text('confirmedPosition', label, index + 1))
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
      setAnnouncement(text('cancelledMove', label))
      return
    }

    if (isGrabbed && event.key === 'ArrowUp' && index > 0) {
      event.preventDefault()
      const next = moveItem(items, index, index - 1)
      onReorder(next)
      setAnnouncement(text('movedToIndex', label, index))
    } else if (isGrabbed && event.key === 'ArrowDown' && index < items.length - 1) {
      event.preventDefault()
      const next = moveItem(items, index, index + 1)
      onReorder(next)
      setAnnouncement(text('movedToIndex', label, index + 2))
    }
  }

  const handleHandlePointerDown = (
    event: PointerEvent<HTMLButtonElement>,
    item: T,
    index: number,
  ) => {
    if (!isPrimaryPointerDown(event) || grabbedId) return
    const li = itemRefs.current.get(item.id)
    if (!li) return
    const rect = li.getBoundingClientRect()
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic pointer capture is unavailable in jsdom; window listeners still work in tests.
    }
    gestureRef.current = {
      pointerId: event.pointerId,
      itemId: item.id,
      fromIndex: index,
      startX: event.clientX,
      startY: event.clientY,
      activated: false,
      width: rect.width || 320,
      height: rect.height || 48,
      grabX: event.clientX - (rect.left || 0),
      grabY: event.clientY - (rect.top || 0),
      lastAnnouncedIndex: index,
    }
    itemRectsRef.current = items.map(entry => {
      const el = itemRefs.current.get(entry.id)
      const r = el?.getBoundingClientRect()
      return { id: entry.id, top: r?.top ?? 0, height: r?.height ?? 48 }
    })
  }

  const handleHandlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const gesture = gestureRef.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    const dx = event.clientX - gesture.startX
    const dy = event.clientY - gesture.startY
    if (!gesture.activated) {
      if (Math.hypot(dx, dy) < POINTER_ACTIVATION_DISTANCE) return
      gesture.activated = true
      const item = items[gesture.fromIndex]
      if (item) {
        setAnnouncement(text('grabbedDrag', getLabel(item)))
      }
    }
    const rects = itemRectsRef.current
    let overIndex = gesture.fromIndex
    if (rects.length > 0) {
      const first = rects[0]!
      const last = rects[rects.length - 1]!
      if (event.clientY <= first.top + first.height / 2) overIndex = 0
      else if (event.clientY >= last.top + last.height / 2) overIndex = rects.length - 1
      else {
        const hit = rects.findIndex(r => event.clientY < r.top + r.height / 2)
        overIndex = hit === -1 ? rects.length - 1 : hit
      }
    }
    if (overIndex !== gesture.lastAnnouncedIndex) {
      gesture.lastAnnouncedIndex = overIndex
      const item = items[gesture.fromIndex]
      if (item) setAnnouncement(text('moveToPosition', getLabel(item), overIndex + 1))
    }
    setPointerDrag({
      itemId: gesture.itemId,
      fromIndex: gesture.fromIndex,
      overIndex,
      width: gesture.width,
      height: gesture.height,
      clientX: event.clientX,
      clientY: event.clientY,
      grabX: gesture.grabX,
      grabY: gesture.grabY,
      rects: [...rects],
    })
  }

  const handleHandlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const gesture = gestureRef.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    gestureRef.current = null
    setPointerDrag(null)
    if (!gesture.activated) return
    const item = items[gesture.fromIndex]
    if (item) {
      const targetIndex = gesture.lastAnnouncedIndex
      commitMove(gesture.fromIndex, targetIndex, getLabel(item))
    }
  }

  const handleHandlePointerCancel = () => {
    if (!gestureRef.current) return
    gestureRef.current = null
    setPointerDrag(null)
    setAnnouncement(text('sortCancelled'))
  }

  const draggedItem = pointerDrag
    ? items.find(item => item.id === pointerDrag.itemId) ?? null
    : null
  const dragFromIndex = pointerDrag?.fromIndex ?? -1
  const rects = pointerDrag?.rects ?? []
  const estimatedGap =
    rects.length > 1
      ? Math.max(0, (rects[1]?.top ?? 0) - ((rects[0]?.top ?? 0) + (rects[0]?.height ?? 0)))
      : 6

  const getDragTransform = (itemId: string, index: number): string | undefined => {
    if (!pointerDrag || dragFromIndex < 0) return undefined
    const fromRect = rects.find(rect => rect.id === pointerDrag.itemId)
    const ownRect = rects.find(rect => rect.id === itemId)
    if (!fromRect || !ownRect) return undefined
    const to = pointerDrag.overIndex
    let delta = 0
    if (itemId === pointerDrag.itemId) {
      if (to === dragFromIndex) return undefined
      const target = rects[to]
      if (!target) return undefined
      delta =
        to > dragFromIndex
          ? target.top + target.height - fromRect.height - fromRect.top
          : target.top - fromRect.top
    } else if (dragFromIndex < to && index > dragFromIndex && index <= to) {
      delta = -(fromRect.height + estimatedGap)
    } else if (dragFromIndex > to && index >= to && index < dragFromIndex) {
      delta = fromRect.height + estimatedGap
    }
    return delta === 0 ? undefined : `translateY(${delta}px)`
  }

  return (
    <div className={cn('wii-sortable', className)} data-wii-sortable="">
      <div className="wii-sortable-bar">
        <span className="wii-sortable-live" role="status" aria-live="polite" data-testid="sortable-live">
          {announcement || text('sortHint')}
        </span>
        {lastUndoSnapshot && (
          <button
            type="button"
            className="wii-button"
            data-variant="outline"
            data-size="xs"
            onClick={handleUndo}
          >
            {text('undoSort')}
          </button>
        )}
      </div>

      <ul className="wii-sortable-list" aria-label={resolvedAriaLabel} data-dragging={pointerDrag ? '' : undefined}>
        {items.map((item, index) => {
          const label = getLabel(item)
          const isGrabbed = grabbedId === item.id
          const isPointerDragging = pointerDrag?.itemId === item.id
          const dragTransform = getDragTransform(item.id, index)
          return (
            <li
              key={item.id}
              ref={node => {
                if (node) itemRefs.current.set(item.id, node)
                else itemRefs.current.delete(item.id)
              }}
              data-wii-sortable-item=""
              data-item-id={item.id}
              data-grabbed={isGrabbed ? '' : undefined}
              data-dragging={isPointerDragging ? '' : undefined}
              className="wii-sortable-item"
              style={{ transform: dragTransform }}
            >
              <button
                type="button"
                className="wii-button wii-sortable-handle"
                data-variant={isGrabbed ? 'primary' : 'ghost'}
                data-size="xs"
                aria-label={text('sortNamed', label)}
                aria-pressed={isGrabbed}
                onKeyDown={e => handleKeyDown(e, item, index)}
                onPointerDown={e => handleHandlePointerDown(e, item, index)}
                onPointerMove={handleHandlePointerMove}
                onPointerUp={handleHandlePointerUp}
                onPointerCancel={handleHandlePointerCancel}
                onLostPointerCapture={handleHandlePointerCancel}
              >
                <span className="wii-sortable-grip" aria-hidden="true">
                  ⋮⋮
                </span>
              </button>
              <div className="wii-sortable-content">{renderItem(item, { index, isGrabbed: isGrabbed || isPointerDragging })}</div>
              <div className="wii-sortable-controls">
                <button
                  type="button"
                  className="wii-button"
                  data-variant="ghost"
                  data-size="xs"
                  disabled={index === 0}
                  aria-label={text('moveUpNamed', label)}
                  onClick={() => commitMove(index, index - 1, label)}
                >
                  {text('moveUp')}
                </button>
                <button
                  type="button"
                  className="wii-button"
                  data-variant="ghost"
                  data-size="xs"
                  disabled={index === items.length - 1}
                  aria-label={text('moveDownNamed', label)}
                  onClick={() => commitMove(index, index + 1, label)}
                >
                  {text('moveDown')}
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      {pointerDrag && draggedItem && (
        <UIPortal>
          <div
            className="wii-sortable-overlay"
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: `${pointerDrag.clientX - pointerDrag.grabX}px`,
              top: `${pointerDrag.clientY - pointerDrag.grabY}px`,
              width: `${pointerDrag.width}px`,
              zIndex: 125,
            }}
          >
            <div className="wii-sortable-overlay-inner">
              {renderItem(draggedItem, { index: pointerDrag.overIndex, isGrabbed: true })}
            </div>
          </div>
        </UIPortal>
      )}
    </div>
  )
}
