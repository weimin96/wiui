import {
  useCallback,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'

export type VirtualListProps<T> = {
  items: T[]
  getItemKey: (item: T, index: number) => string
  itemHeight: number
  height: number
  overscan?: number
  renderItem: (item: T, meta: { index: number; active: boolean }) => ReactNode
  onSelect?: (item: T, index: number) => void
  ariaLabel?: string
  className?: string
}

export function VirtualList<T>({
  items,
  getItemKey,
  itemHeight,
  height,
  overscan = 4,
  renderItem,
  onSelect,
  ariaLabel = '虚拟列表',
  className,
}: VirtualListProps<T>) {
  const [scrollTop, setScrollTop] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const listId = useId()

  const totalHeight = items.length * itemHeight
  const visibleCount = Math.ceil(height / Math.max(1, itemHeight))
  const startIndex = Math.max(0, Math.floor(scrollTop / Math.max(1, itemHeight)) - overscan)
  const endIndex = Math.min(items.length, startIndex + visibleCount + overscan * 2)

  const safeActiveIndex = items.length === 0 ? -1 : Math.min(activeIndex, items.length - 1)

  const ensureVisible = useCallback(
    (index: number) => {
      const el = viewportRef.current
      if (!el) return
      const top = index * itemHeight
      const bottom = top + itemHeight
      if (top < el.scrollTop) {
        el.scrollTop = top
        setScrollTop(top)
      } else if (bottom > el.scrollTop + height) {
        const next = Math.max(0, bottom - height)
        el.scrollTop = next
        setScrollTop(next)
      }
    },
    [itemHeight, height],
  )

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (items.length === 0) return
    let next: number
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      next = Math.min(items.length - 1, safeActiveIndex + 1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      next = Math.max(0, safeActiveIndex - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      next = 0
    } else if (event.key === 'End') {
      event.preventDefault()
      next = items.length - 1
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const item = items[safeActiveIndex]
      if (item !== undefined) onSelect?.(item, safeActiveIndex)
      return
    } else {
      return
    }
    setActiveIndex(next)
    ensureVisible(next)
  }

  const visibleSlice = items.slice(startIndex, endIndex)
  const activeKey =
    safeActiveIndex >= 0 && items[safeActiveIndex] !== undefined
      ? `${listId}-${getItemKey(items[safeActiveIndex]!, safeActiveIndex)}`
      : undefined

  return (
    <div
      ref={viewportRef}
      role="listbox"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-activedescendant={activeKey}
      data-wii-virtual-list=""
      className={cn('wii-virtual-list', className)}
      style={{ height: `${height}px` }}
      onScroll={e => setScrollTop(e.currentTarget.scrollTop)}
      onKeyDown={handleKeyDown}
    >
      <div style={{ position: 'relative', height: `${totalHeight}px`, width: '100%' }}>
        {visibleSlice.map((item, offset) => {
          const index = startIndex + offset
          const key = getItemKey(item, index)
          const active = index === safeActiveIndex
          return (
            <div
              key={key}
              id={`${listId}-${key}`}
              role="option"
              aria-selected={active}
              data-wii-virtual-item=""
              data-active={active ? '' : undefined}
              className="wii-virtual-item"
              style={{
                position: 'absolute',
                top: `${index * itemHeight}px`,
                left: 0,
                right: 0,
                height: `${itemHeight}px`,
              }}
              onClick={() => {
                setActiveIndex(index)
                onSelect?.(item, index)
              }}
            >
              {renderItem(item, { index, active })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
