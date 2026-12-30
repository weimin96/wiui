import {
  useCallback,
  useId,
  useMemo,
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
  const [activeKey, setActiveKey] = useState<string | null>(() =>
    items.length > 0 ? getItemKey(items[0]!, 0) : null,
  )
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const listId = useId()

  const safeRowH = Math.max(1, itemHeight)
  const totalHeight = items.length * safeRowH
  const visibleCount = Math.ceil(height / safeRowH)
  const visibleStart = Math.max(0, Math.floor(scrollTop / safeRowH))
  const visibleEnd = Math.min(items.length - 1, visibleStart + visibleCount - 1)
  const startIndex = Math.max(0, visibleStart - overscan)
  const endIndex = Math.min(items.length, startIndex + visibleCount + overscan * 2)

  // Resolve activeIndex by stable key so insertions/deletions/reorders preserve active object
  const safeActiveIndex = useMemo(() => {
    if (items.length === 0) return -1
    if (activeKey !== null) {
      const found = items.findIndex((item, idx) => getItemKey(item, idx) === activeKey)
      if (found !== -1) return found
    }
    return Math.min(visibleStart, items.length - 1)
  }, [items, activeKey, getItemKey, visibleStart])

  const ensureVisible = useCallback(
    (index: number) => {
      const el = viewportRef.current
      if (!el) return
      const top = index * safeRowH
      const bottom = top + safeRowH
      if (top < el.scrollTop) {
        el.scrollTop = top
        setScrollTop(top)
      } else if (bottom > el.scrollTop + height) {
        const next = Math.max(0, bottom - height)
        el.scrollTop = next
        setScrollTop(next)
      }
    },
    [safeRowH, height],
  )

  const handleScroll = (nextScrollTop: number) => {
    setScrollTop(nextScrollTop)
    if (items.length === 0) return
    const nextVisStart = Math.max(0, Math.floor(nextScrollTop / safeRowH))
    const nextVisEnd = Math.min(items.length - 1, nextVisStart + visibleCount - 1)
    // Keep virtual focus inside the mounted visible window so aria-activedescendant never dangles
    // and switching to keyboard navigation continues from current viewport instead of jumping to top
    if (safeActiveIndex < nextVisStart || safeActiveIndex > nextVisEnd) {
      const clampedIdx = Math.max(0, Math.min(items.length - 1, nextVisStart))
      setActiveKey(getItemKey(items[clampedIdx]!, clampedIdx))
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (items.length === 0) return
    const currentIdx =
      safeActiveIndex >= visibleStart && safeActiveIndex <= visibleEnd
        ? safeActiveIndex
        : Math.max(0, Math.min(items.length - 1, visibleStart))

    let next: number
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      next = Math.min(items.length - 1, currentIdx + 1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      next = Math.max(0, currentIdx - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      next = 0
    } else if (event.key === 'End') {
      event.preventDefault()
      next = items.length - 1
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const item = items[currentIdx]
      if (item !== undefined) onSelect?.(item, currentIdx)
      return
    } else {
      return
    }
    setActiveKey(getItemKey(items[next]!, next))
    ensureVisible(next)
  }

  const visibleSlice = items.slice(startIndex, endIndex)
  const isActiveMounted = safeActiveIndex >= startIndex && safeActiveIndex < endIndex
  const activeDomId =
    isActiveMounted && safeActiveIndex >= 0 && items[safeActiveIndex] !== undefined
      ? `${listId}-${getItemKey(items[safeActiveIndex]!, safeActiveIndex)}`
      : undefined

  return (
    <div
      ref={viewportRef}
      role="listbox"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-activedescendant={activeDomId}
      data-wii-virtual-list=""
      className={cn('wii-virtual-list', className)}
      style={{ height: `${height}px` }}
      onScroll={e => handleScroll(e.currentTarget.scrollTop)}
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
              data-index={index}
              data-active={active ? '' : undefined}
              className="wii-virtual-item"
              style={{
                position: 'absolute',
                top: `${index * safeRowH}px`,
                left: 0,
                right: 0,
                height: `${safeRowH}px`,
              }}
              onClick={() => {
                setActiveKey(key)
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
