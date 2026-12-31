import { useText } from './locale.js'
import {
  useCallback,
  useEffect,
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
  /** Enable dynamic per-row height measurement (uses itemHeight or estimateItemHeight as initial estimate). */
  dynamicHeight?: boolean
  estimateItemHeight?: (item: T, index: number) => number
  height: number
  overscan?: number
  renderItem: (item: T, meta: { index: number; active: boolean }) => ReactNode
  onSelect?: (item: T, index: number) => void
  ariaLabel?: string
  className?: string
}

function findOffsetIndex(offsets: number[], scrollTop: number): number {
  let lo = 0
  let hi = offsets.length - 2
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (offsets[mid + 1]! <= scrollTop) lo = mid + 1
    else if (offsets[mid]! > scrollTop) hi = mid - 1
    else return mid
  }
  return Math.max(0, Math.min(offsets.length - 2, lo))
}

export function VirtualList<T>({
  items,
  getItemKey,
  itemHeight,
  dynamicHeight = false,
  estimateItemHeight,
  height,
  overscan = 4,
  renderItem,
  onSelect,
  ariaLabel: customAriaLabel,
  className,
}: VirtualListProps<T>) {
  const text = useText()
  const ariaLabel = customAriaLabel ?? text('virtualList')
  const [scrollTop, setScrollTop] = useState(0)
  const [measuredHeights, setMeasuredHeights] = useState<Record<string, number>>({})
  const [activeKey, setActiveKey] = useState<string | null>(() =>
    items.length > 0 ? getItemKey(items[0]!, 0) : null,
  )
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const observerRef = useRef<ResizeObserver | null>(null)
  const observedNodesRef = useRef<Map<Element, string>>(new Map())
  const nodeByKeyRef = useRef<Map<string, Element>>(new Map())
  const listId = useId()

  useEffect(() => {
    if (!dynamicHeight || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(entries => {
      const updates: Array<[string, number]> = []
      for (const entry of entries) {
        const key = observedNodesRef.current.get(entry.target)
        if (!key) continue
        const measured = Math.round(entry.target.getBoundingClientRect().height)
        if (measured > 0) updates.push([key, measured])
      }
      if (updates.length === 0) return
      setMeasuredHeights(prev => {
        let changed = false
        let next = prev
        for (const [k, h] of updates) {
          if (next[k] !== h) {
            if (!changed) {
              next = { ...prev }
              changed = true
            }
            next[k] = h
          }
        }
        return next
      })
    })
    observerRef.current = ro
    for (const [node] of observedNodesRef.current) {
      ro.observe(node)
    }
    return () => {
      ro.disconnect()
      observerRef.current = null
    }
  }, [dynamicHeight])

  const safeRowH = Math.max(1, itemHeight)
  const useVariable = dynamicHeight || Boolean(estimateItemHeight)

  const layout = useMemo(() => {
    if (!useVariable) {
      return {
        offsets: null as number[] | null,
        totalHeight: items.length * safeRowH,
      }
    }
    const offsets = new Array<number>(items.length + 1)
    offsets[0] = 0
    for (let i = 0; i < items.length; i += 1) {
      const key = getItemKey(items[i]!, i)
      const h =
        measuredHeights[key] ??
        (estimateItemHeight ? Math.max(1, estimateItemHeight(items[i]!, i)) : safeRowH)
      offsets[i + 1] = offsets[i]! + h
    }
    return { offsets, totalHeight: offsets[items.length] ?? 0 }
  }, [useVariable, items, safeRowH, getItemKey, measuredHeights, estimateItemHeight])

  const { visibleStart, visibleEnd, startIndex, endIndex } = useMemo(() => {
    if (items.length === 0) {
      return { visibleStart: 0, visibleEnd: -1, startIndex: 0, endIndex: 0 }
    }
    if (!layout.offsets) {
      const visibleCount = Math.ceil(height / safeRowH)
      const vStart = Math.max(0, Math.floor(scrollTop / safeRowH))
      const vEnd = Math.min(items.length - 1, vStart + visibleCount - 1)
      const sIdx = Math.max(0, vStart - overscan)
      const eIdx = Math.min(items.length, sIdx + visibleCount + overscan * 2)
      return { visibleStart: vStart, visibleEnd: vEnd, startIndex: sIdx, endIndex: eIdx }
    }
    const vStart = findOffsetIndex(layout.offsets, scrollTop)
    const vEnd = findOffsetIndex(layout.offsets, scrollTop + height)
    const sIdx = Math.max(0, vStart - overscan)
    const eIdx = Math.min(items.length, vEnd + 1 + overscan)
    return { visibleStart: vStart, visibleEnd: vEnd, startIndex: sIdx, endIndex: eIdx }
  }, [items.length, layout.offsets, height, safeRowH, scrollTop, overscan])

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
      const top = layout.offsets ? (layout.offsets[index] ?? 0) : index * safeRowH
      const bottom = layout.offsets ? (layout.offsets[index + 1] ?? top + safeRowH) : top + safeRowH
      if (top < el.scrollTop) {
        el.scrollTop = top
        setScrollTop(top)
      } else if (bottom > el.scrollTop + height) {
        const next = Math.max(0, bottom - height)
        el.scrollTop = next
        setScrollTop(next)
      }
    },
    [layout.offsets, safeRowH, height],
  )

  const handleScroll = (nextScrollTop: number) => {
    setScrollTop(nextScrollTop)
    if (items.length === 0) return
    const nextVisStart = layout.offsets
      ? findOffsetIndex(layout.offsets, nextScrollTop)
      : Math.max(0, Math.floor(nextScrollTop / safeRowH))
    const nextVisEnd = layout.offsets
      ? findOffsetIndex(layout.offsets, nextScrollTop + height)
      : Math.min(items.length - 1, nextVisStart + Math.ceil(height / safeRowH) - 1)
    if (safeActiveIndex < nextVisStart || safeActiveIndex > nextVisEnd) {
      const clampedIdx = Math.max(0, Math.min(items.length - 1, nextVisStart))
      setActiveKey(getItemKey(items[clampedIdx]!, clampedIdx))
    }
  }

  const measureRow = useCallback(
    (key: string, node: HTMLDivElement | null) => {
      if (!dynamicHeight) return
      const prevNode = nodeByKeyRef.current.get(key)
      if (prevNode && prevNode !== node) {
        observerRef.current?.unobserve(prevNode)
        observedNodesRef.current.delete(prevNode)
        nodeByKeyRef.current.delete(key)
      }
      if (!node) return
      nodeByKeyRef.current.set(key, node)
      observedNodesRef.current.set(node, key)
      observerRef.current?.observe(node)
      const measured = Math.round(node.getBoundingClientRect().height)
      if (measured > 0) {
        setMeasuredHeights(prev => (prev[key] === measured ? prev : { ...prev, [key]: measured }))
      }
    },
    [dynamicHeight],
  )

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
      <div style={{ position: 'relative', height: `${layout.totalHeight}px`, width: '100%' }}>
        {visibleSlice.map((item, offset) => {
          const index = startIndex + offset
          const key = getItemKey(item, index)
          const active = index === safeActiveIndex
          const top = layout.offsets ? (layout.offsets[index] ?? 0) : index * safeRowH
          const rowHeight = layout.offsets
            ? (layout.offsets[index + 1] ?? top + safeRowH) - top
            : safeRowH
          return (
            <div
              key={key}
              ref={dynamicHeight ? node => measureRow(key, node) : undefined}
              id={`${listId}-${key}`}
              role="option"
              aria-selected={active}
              data-wii-virtual-item=""
              data-index={index}
              data-active={active ? '' : undefined}
              className="wii-virtual-item"
              style={{
                position: 'absolute',
                top: `${top}px`,
                left: 0,
                right: 0,
                ...(dynamicHeight ? {} : { height: `${rowHeight}px` }),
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
