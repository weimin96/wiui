import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  buildItemOffsets,
  clampScrollOffset,
  scrollOffsetToIndex,
  virtualRange,
  type VirtualAlign,
} from './virtualizer.js'

export type VirtualWindowOptions = {
  /** Whether windowing is active; when false, range covers all items and observers detach. */
  enabled: boolean
  /** Stable ordered keys of the full item set (length = item count). */
  keys: readonly string[]
  /** Estimated/fallback row height in px. */
  itemHeight: number
  /** Viewport height hint in px; actual clientHeight of the scroll container overrides via ResizeObserver. */
  viewportHeight: number
  /** Fixed gap between rows in px (included in offsets). */
  gap?: number
  overscan?: number
  /** Measure row heights with ResizeObserver; false for fixed-height rows. */
  dynamicHeight?: boolean
  /** Optional per-index initial height estimate before measurement. */
  estimateHeight?: (index: number) => number | undefined
}

export type VirtualWindow = {
  containerRef: React.RefObject<HTMLDivElement | null>
  startIndex: number
  endIndex: number
  visibleStart: number
  visibleEnd: number
  /** Length count + 1; offsets[i] is item top (gaps before included), offsets[count] is content bottom. */
  offsets: number[]
  totalHeight: number
  viewportHeight: number
  /** Callback ref helper for each row wrapper. */
  registerItem: (key: string, node: HTMLElement | null) => void
  /** Read scrollTop from container into hook state; returns current offset. */
  handleScroll: () => number
  /** Programmatically set scrollTop and sync hook state. */
  scrollToOffset: (offset: number) => number
  /** Scroll item index into view (or align) and sync hook state. */
  scrollToIndex: (index: number, align?: VirtualAlign) => void
}

/**
 * Internal shared variable/fixed window hook for LogViewer, ConversationList and ChatTranscript.
 * Reuses virtualRange, buildItemOffsets, clampScrollOffset and scrollOffsetToIndex from virtualizer.ts
 * and the proven ResizeObserver/ref lifecycle pattern from VirtualList.
 */
export function useVirtualWindow({
  enabled,
  keys,
  itemHeight,
  viewportHeight,
  gap = 0,
  overscan = 4,
  dynamicHeight = true,
  estimateHeight,
}: VirtualWindowOptions): VirtualWindow {
  const safeItemHeight = Number.isFinite(itemHeight) ? Math.max(1, itemHeight) : 40
  const safeViewport = Number.isFinite(viewportHeight) ? Math.max(1, viewportHeight) : safeItemHeight
  const safeGap = Number.isFinite(gap) ? Math.max(0, gap) : 0
  const useOffsets = enabled && (dynamicHeight || safeGap > 0)

  const [scrollTop, setScrollTop] = useState(0)
  const [measuredViewport, setMeasuredViewport] = useState<number | null>(null)
  const [measuredHeights, setMeasuredHeights] = useState(() => new Map<string, number>())
  const containerRef = useRef<HTMLDivElement | null>(null)
  const observerRef = useRef<ResizeObserver | null>(null)
  const observedNodesRef = useRef<Map<Element, string>>(new Map())
  const nodeByKeyRef = useRef<Map<string, Element>>(new Map())

  const height = measuredViewport !== null && measuredViewport > 0 ? measuredViewport : safeViewport

  const layout = useMemo(() => {
    if (!enabled) return { offsets: null as number[] | null, totalHeight: 0 }
    if (!useOffsets) {
      return { offsets: null, totalHeight: keys.length * safeItemHeight + Math.max(0, keys.length - 1) * safeGap }
    }
    const offsets = buildItemOffsets(keys.length, safeItemHeight, index => {
      const key = keys[index]!
      return measuredHeights.get(key) ?? estimateHeight?.(index)
    }, safeGap)
    return { offsets, totalHeight: offsets[keys.length] ?? 0 }
  }, [enabled, useOffsets, keys, safeItemHeight, safeGap, measuredHeights, estimateHeight])

  const range = useMemo(
    () =>
      enabled
        ? virtualRange(keys.length, safeItemHeight, height, scrollTop, overscan, layout.offsets)
        : { visibleStart: keys.length > 0 ? 0 : -1, visibleEnd: keys.length - 1, startIndex: 0, endIndex: keys.length },
    [enabled, keys.length, safeItemHeight, height, scrollTop, overscan, layout.offsets],
  )

  // Observe the scroll container viewport size; initial RO callback populates measuredViewport.
  useEffect(() => {
    if (!enabled || typeof ResizeObserver === 'undefined') return
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const h = Math.round(entry.target.getBoundingClientRect().height)
        if (h > 0) setMeasuredViewport(h)
      }
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
    }
  }, [enabled])

  // Clamp scroll position on data shrink / total height changes, and keep hook state synced with DOM.
  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el || !enabled) return
    const next = clampScrollOffset(el.scrollTop, layout.totalHeight, height)
    if (Math.abs(next - el.scrollTop) > 0.5) el.scrollTop = next
    setScrollTop(el.scrollTop)
  }, [enabled, layout.totalHeight, height, keys.length])

  // Prune stale measurements so long sessions never accumulate detached keys.
  useEffect(() => {
    if (!enabled || !dynamicHeight || measuredHeights.size === 0) return
    const alive = new Set(keys)
    let hasStale = false
    for (const key of measuredHeights.keys()) {
      if (!alive.has(key)) {
        hasStale = true
        break
      }
    }
    if (!hasStale) return
    const frame = requestAnimationFrame(() => {
      setMeasuredHeights(prev => new Map([...prev].filter(([key]) => alive.has(key))))
    })
    return () => cancelAnimationFrame(frame)
  }, [enabled, dynamicHeight, keys, measuredHeights])

  // Single ResizeObserver instance for row measurement.
  useEffect(() => {
    if (!enabled || !dynamicHeight || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(entries => {
      const updates: Array<[string, number]> = []
      for (const entry of entries) {
        const key = observedNodesRef.current.get(entry.target)
        if (key === undefined) continue
        const measured = Math.round(entry.target.getBoundingClientRect().height)
        if (measured > 0) updates.push([key, measured])
      }
      if (updates.length === 0) return
      setMeasuredHeights(prev => {
        let changed = false
        let next = prev
        for (const [k, h] of updates) {
          if (next.get(k) !== h) {
            if (!changed) next = new Map(prev)
            changed = true
            next.set(k, h)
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
  }, [enabled, dynamicHeight])

  // Detach observers for keys that left the data set.
  useEffect(() => {
    const alive = new Set(keys)
    const observed = observedNodesRef.current
    const nodes = nodeByKeyRef.current
    for (const [key, node] of nodes) {
      if (!alive.has(key)) {
        observerRef.current?.unobserve(node)
        observed.delete(node)
        nodes.delete(key)
      }
    }
  }, [keys])

  const registerItem = useCallback(
    (key: string, node: HTMLElement | null) => {
      const prevNode = nodeByKeyRef.current.get(key)
      if (prevNode && prevNode !== node) {
        observerRef.current?.unobserve(prevNode)
        observedNodesRef.current.delete(prevNode)
        nodeByKeyRef.current.delete(key)
      }
      if (!node) return
      nodeByKeyRef.current.set(key, node)
      observedNodesRef.current.set(node, key)
      if (enabled && dynamicHeight) {
        observerRef.current?.observe(node)
        const measured = Math.round(node.getBoundingClientRect().height)
        if (measured > 0) {
          setMeasuredHeights(prev => (prev.get(key) === measured ? prev : new Map(prev).set(key, measured)))
        }
      }
    },
    [enabled, dynamicHeight],
  )

  const handleScroll = useCallback(() => {
    const el = containerRef.current
    if (!el) return 0
    setScrollTop(el.scrollTop)
    return el.scrollTop
  }, [])

  const scrollToOffset = useCallback((offset: number) => {
    const el = containerRef.current
    if (!el) return 0
    el.scrollTop = Number.isFinite(offset) ? Math.max(0, offset) : 0
    setScrollTop(el.scrollTop)
    return el.scrollTop
  }, [])

  const scrollToIndex = useCallback(
    (index: number, align: VirtualAlign = 'auto') => {
      const el = containerRef.current
      if (!el || keys.length === 0) return
      const next = scrollOffsetToIndex(index, safeItemHeight, height, el.scrollTop, align, layout.offsets)
      if (next !== el.scrollTop) el.scrollTop = next
      setScrollTop(el.scrollTop)
    },
    [keys.length, safeItemHeight, height, layout.offsets],
  )

  const fallbackOffsets = useMemo(() => {
    if (layout.offsets) return layout.offsets
    // For fixed non-gapped enabled lists offsets are also useful for absolute positioning callers.
    return buildItemOffsets(keys.length, safeItemHeight, undefined, safeGap)
  }, [layout.offsets, keys.length, safeItemHeight, safeGap])

  return {
    containerRef,
    startIndex: enabled ? range.startIndex : 0,
    endIndex: enabled ? range.endIndex : keys.length,
    visibleStart: enabled ? range.visibleStart : keys.length > 0 ? 0 : -1,
    visibleEnd: enabled ? range.visibleEnd : keys.length - 1,
    offsets: enabled ? fallbackOffsets : [],
    totalHeight: enabled ? layout.totalHeight : 0,
    viewportHeight: height,
    registerItem,
    handleScroll,
    scrollToOffset,
    scrollToIndex,
  }
}
