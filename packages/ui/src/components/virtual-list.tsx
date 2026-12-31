import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type VirtualListAlign = 'start' | 'center' | 'end' | 'auto'

export type VirtualListRange = {
  /** First visible row index (inclusive). */
  visibleStart: number
  /** Last visible row index (inclusive, -1 for empty lists). */
  visibleEnd: number
  /** First rendered row index (includes overscan). */
  startIndex: number
  /** Rendered end index (exclusive, includes overscan). */
  endIndex: number
}

export type VirtualListHandle = {
  scrollToIndex: (index: number, options?: { align?: VirtualListAlign }) => void
  scrollToKey: (key: string, options?: { align?: VirtualListAlign }) => boolean
  getVisibleRange: () => VirtualListRange
}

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
  onRangeChange?: (range: VirtualListRange) => void
  ariaLabel?: string
  className?: string
  ref?: Ref<VirtualListHandle>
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
  onRangeChange,
  ariaLabel: customAriaLabel,
  className,
  ref,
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

  const range = useMemo<VirtualListRange>(() => {
    if (items.length === 0) {
      return { visibleStart: 0, visibleEnd: -1, startIndex: 0, endIndex: 0 }
    }
    if (!layout.offsets) {
      const visibleCount = Math.max(1, Math.ceil(height / safeRowH))
      const vStart = Math.max(0, Math.floor(scrollTop / safeRowH))
      const vEnd = Math.min(items.length - 1, vStart + visibleCount - 1)
      const sIdx = Math.max(0, vStart - overscan)
      const eIdx = Math.min(items.length, vStart + visibleCount + overscan * 2)
      return { visibleStart: vStart, visibleEnd: vEnd, startIndex: sIdx, endIndex: eIdx }
    }
    const vStart = findOffsetIndex(layout.offsets, scrollTop)
    const vEnd = findOffsetIndex(layout.offsets, Math.min(layout.totalHeight, scrollTop + height))
    const sIdx = Math.max(0, vStart - overscan)
    const eIdx = Math.min(items.length, vEnd + 1 + overscan)
    return { visibleStart: vStart, visibleEnd: vEnd, startIndex: sIdx, endIndex: eIdx }
  }, [items.length, layout.offsets, layout.totalHeight, height, safeRowH, scrollTop, overscan])

  const { visibleStart, visibleEnd, startIndex, endIndex } = range

  // Scroll anchoring: keep the first visible row stable when rows are prepended/deleted,
  // fonts/images resize, or measured heights above the viewport change.
  const anchorRef = useRef<{ key: string; offset: number; index: number } | null>(null)
  const lastRangeRef = useRef<VirtualListRange>(range)
  const captureAnchor = useCallback(
    (nextScrollTop: number) => {
      if (items.length === 0) {
        anchorRef.current = null
        return
      }
      const idx = layout.offsets
        ? findOffsetIndex(layout.offsets, nextScrollTop)
        : Math.max(0, Math.min(items.length - 1, Math.floor(nextScrollTop / safeRowH)))
      const top = layout.offsets ? (layout.offsets[idx] ?? 0) : idx * safeRowH
      anchorRef.current = {
        key: getItemKey(items[idx]!, idx),
        offset: nextScrollTop - top,
        index: idx,
      }
    },
    [items, getItemKey, layout.offsets, safeRowH],
  )

  useLayoutEffect(() => {
    const el = viewportRef.current
    const anchor = anchorRef.current
    if (!el) return
    if (anchor && items.length > 0) {
      const direct = items.findIndex((item, idx) => getItemKey(item, idx) === anchor.key)
      // Anchor row removed: keep the nearest surviving row in view.
      const nextIndex = direct !== -1 ? direct : Math.max(0, Math.min(items.length - 1, anchor.index))
      const nextTop = layout.offsets
        ? (layout.offsets[nextIndex] ?? 0)
        : nextIndex * safeRowH
      const maxScroll = Math.max(0, layout.totalHeight - height)
      const nextScroll = Math.max(0, Math.min(maxScroll, nextTop + (direct !== -1 ? anchor.offset : 0)))
      if (Math.abs(nextScroll - el.scrollTop) > 0.5) {
        el.scrollTop = nextScroll
        setScrollTop(nextScroll)
      }
      const keyAtAnchor = items[nextIndex] ? getItemKey(items[nextIndex]!, nextIndex) : null
      anchorRef.current = keyAtAnchor
        ? { key: keyAtAnchor, offset: nextScroll - nextTop, index: nextIndex }
        : null
    } else if (items.length > 0) {
      const maxScroll = Math.max(0, layout.totalHeight - height)
      if (el.scrollTop > maxScroll) {
        el.scrollTop = maxScroll
        setScrollTop(maxScroll)
      }
    }
  }, [layout, items, getItemKey, height, safeRowH])

  // Prune measurement cache entries that no longer exist to avoid unbounded growth in long sessions.
  // Deferred to the next frame so the effect never triggers a synchronous cascading render.
  useEffect(() => {
    const keys = new Set<string>()
    for (let i = 0; i < items.length; i += 1) keys.add(getItemKey(items[i]!, i))
    let hasStale = false
    for (const key of Object.keys(measuredHeights)) {
      if (!keys.has(key)) {
        hasStale = true
        break
      }
    }
    if (!hasStale) return
    const frame = requestAnimationFrame(() => {
      setMeasuredHeights(prev => {
        let changed = false
        for (const key of Object.keys(prev)) {
          if (!keys.has(key)) {
            changed = true
            break
          }
        }
        if (!changed) return prev
        const next: Record<string, number> = {}
        for (const [key, value] of Object.entries(prev)) {
          if (keys.has(key)) next[key] = value
        }
        return next
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [items, getItemKey, measuredHeights])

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
        return changed ? next : prev
      })
    })
    observerRef.current = ro
    for (const [node] of observedNodesRef.current) ro.observe(node)
    return () => {
      ro.disconnect()
      observerRef.current = null
    }
  }, [dynamicHeight])

  // Keep mounted measurements in sync when the item order/key mapping changes.
  useEffect(() => {
    const observed = observedNodesRef.current
    const nodes = nodeByKeyRef.current
    for (const [key, node] of nodes) {
      let exists = false
      for (let i = 0; i < items.length; i += 1) {
        if (getItemKey(items[i]!, i) === key) {
          exists = true
          break
        }
      }
      if (!exists) {
        observerRef.current?.unobserve(node)
        observed.delete(node)
        nodes.delete(key)
      }
    }
  }, [items, getItemKey])

  useEffect(() => {
    const prev = lastRangeRef.current
    if (
      prev.visibleStart !== range.visibleStart ||
      prev.visibleEnd !== range.visibleEnd ||
      prev.startIndex !== range.startIndex ||
      prev.endIndex !== range.endIndex
    ) {
      lastRangeRef.current = range
      onRangeChange?.(range)
    }
  }, [range, onRangeChange])

  const getRowSize = useCallback(
    (index: number) => {
      if (!layout.offsets) return safeRowH
      const top = layout.offsets[index] ?? 0
      return (layout.offsets[index + 1] ?? top + safeRowH) - top
    },
    [layout.offsets, safeRowH],
  )

  const scrollToIndex = useCallback(
    (index: number, options?: { align?: VirtualListAlign }) => {
      const el = viewportRef.current
      if (!el || items.length === 0) return
      const safeIndex = Math.max(0, Math.min(items.length - 1, Math.floor(index)))
      const rowTop = layout.offsets ? (layout.offsets[safeIndex] ?? 0) : safeIndex * safeRowH
      const rowHeight = layout.offsets ? getRowSize(safeIndex) : safeRowH
      const align = options?.align ?? 'auto'
      const current = el.scrollTop
      let next = current
      if (align === 'start') next = rowTop
      else if (align === 'end') next = rowTop + rowHeight - height
      else if (align === 'center') next = rowTop + rowHeight / 2 - height / 2
      else if (rowTop < current) next = rowTop
      else if (rowTop + rowHeight > current + height) next = rowTop + rowHeight - height
      const maxScroll = Math.max(0, layout.totalHeight - height)
      next = Math.max(0, Math.min(maxScroll, Math.round(next)))
      if (next !== el.scrollTop) {
        el.scrollTop = next
        setScrollTop(next)
        captureAnchor(next)
      }
    },
    [items.length, layout.offsets, layout.totalHeight, safeRowH, getRowSize, height, captureAnchor],
  )

  useImperativeHandle(
    ref,
    () => ({
      scrollToIndex,
      scrollToKey: (key, options) => {
        const index = items.findIndex((item, idx) => getItemKey(item, idx) === key)
        if (index === -1) return false
        scrollToIndex(index, options)
        return true
      },
      getVisibleRange: () => lastRangeRef.current,
    }),
    [scrollToIndex, items, getItemKey],
  )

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
      scrollToIndex(index, { align: 'auto' })
    },
    [scrollToIndex],
  )

  const handleScroll = (nextScrollTop: number) => {
    setScrollTop(nextScrollTop)
    captureAnchor(nextScrollTop)
    if (items.length === 0) return
    const nextVisStart = layout.offsets
      ? findOffsetIndex(layout.offsets, nextScrollTop)
      : Math.max(0, Math.floor(nextScrollTop / safeRowH))
    const nextVisEnd = layout.offsets
      ? findOffsetIndex(layout.offsets, Math.min(layout.totalHeight, nextScrollTop + height))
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
    } else if (event.key === 'PageDown') {
      event.preventDefault()
      next = Math.min(items.length - 1, currentIdx + Math.max(1, Math.floor(height / safeRowH)))
    } else if (event.key === 'PageUp') {
      event.preventDefault()
      next = Math.max(0, currentIdx - Math.max(1, Math.floor(height / safeRowH)))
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
      data-total-count={items.length}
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
              aria-setsize={items.length}
              aria-posinset={index + 1}
              data-wii-virtual-item=""
              data-index={index}
              data-active={active ? '' : undefined}
              className="wii-virtual-item"
              style={{
                position: 'absolute',
                top: `${top}px`,
                insetInline: 0,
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
