import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { isPrimaryPointerDown } from './interaction-helpers.js'

export type SplitLayout = Record<string, number>

type PaneConfig = {
  id: string
  label: string
  defaultSize: number
  minSize: number
  maxSize?: number
  collapsible: boolean
}

type PersistedSplitState = {
  schemaVersion: 1
  layout: SplitLayout
  collapsed: Record<string, boolean>
}

function readPersisted(storageKey?: string): PersistedSplitState | null {
  if (!storageKey || typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PersistedSplitState>
    if (parsed.schemaVersion !== 1 || !parsed.layout || typeof parsed.layout !== 'object') {
      return null
    }
    const cleanLayout: SplitLayout = {}
    for (const [k, v] of Object.entries(parsed.layout)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 100) {
        cleanLayout[k] = v
      }
    }
    return {
      schemaVersion: 1,
      layout: cleanLayout,
      collapsed: parsed.collapsed && typeof parsed.collapsed === 'object' ? parsed.collapsed : {},
    }
  } catch {
    return null
  }
}

function writePersisted(storageKey: string | undefined, state: PersistedSplitState): void {
  if (!storageKey || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    // Graceful degradation when storage is blocked or full
  }
}

function normalizeLayout(panes: PaneConfig[], candidate?: SplitLayout): SplitLayout {
  const result: SplitLayout = {}
  let total = 0
  for (const pane of panes) {
    const val = candidate?.[pane.id]
    const valid = typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : pane.defaultSize
    result[pane.id] = valid
    total += valid
  }
  if (total <= 0) {
    const equal = 100 / Math.max(1, panes.length)
    for (const pane of panes) result[pane.id] = equal
    return result
  }
  for (const pane of panes) {
    result[pane.id] = Number(((result[pane.id]! / total) * 100).toFixed(2))
  }
  return result
}

type PairBounds = {
  combinedPct: number
  currentBeforePx: number
  minPx: number
  maxPx: number
}

/** Resize one adjacent pair without changing its combined share of the container. */
function pairBounds(before: PaneConfig, after: PaneConfig, layout: SplitLayout, availablePx: number): PairBounds {
  const beforePct = layout[before.id] ?? before.defaultSize
  const afterPct = layout[after.id] ?? after.defaultSize
  const combinedPct = beforePct + afterPct
  const combinedPx = combinedPct * availablePx / 100
  const currentBeforePx = beforePct * availablePx / 100
  const nonnegative = (value: number, fallback: number) => Number.isFinite(value) ? Math.max(0, value) : fallback
  let beforeMin = Math.min(combinedPx, nonnegative(before.minSize, 0))
  let afterMin = Math.min(combinedPx, nonnegative(after.minSize, 0))
  // A viewport can temporarily be smaller than both minimums combined.
  // Shrink the two minimums proportionally, rather than privileging either pane.
  if (beforeMin + afterMin > combinedPx) {
    const ratio = combinedPx / (beforeMin + afterMin)
    beforeMin *= ratio
    afterMin *= ratio
  }
  const beforeMax = Math.min(combinedPx, nonnegative(before.maxSize ?? combinedPx, combinedPx))
  const afterMax = Math.min(combinedPx, nonnegative(after.maxSize ?? combinedPx, combinedPx))
  const minPx = Math.max(beforeMin, combinedPx - afterMax)
  const maxPx = Math.min(combinedPx - afterMin, beforeMax)
  if (minPx > maxPx) {
    // Conflicting maxima/minima are mathematically infeasible. Keep a stable
    // size within the usable minimum range instead of alternating violations.
    const stablePx = Math.min(combinedPx - afterMin, Math.max(beforeMin, currentBeforePx))
    return { combinedPct, currentBeforePx, minPx: stablePx, maxPx: stablePx }
  }
  return { combinedPct, currentBeforePx, minPx, maxPx }
}

type SplitContextValue = {
  orientation: 'horizontal' | 'vertical'
  isNarrow: boolean
  activeNarrowPane: string
  setActiveNarrowPane: (id: string) => void
  panes: PaneConfig[]
  layout: SplitLayout
  collapsed: Record<string, boolean>
  containerRef: React.RefObject<HTMLDivElement | null>
  resizePair: (leftId: string, rightId: string, deltaPx: number, commit: boolean) => void
  getPairRange: (before: string, after: string) => { min: number; max: number } | undefined
  commitCurrentLayout: () => void
  restoreLayoutSnapshot: (snapshot: SplitLayout) => void
  resetLayout: () => void
  toggleCollapse: (id: string) => void
  jumpToBoundary: (leftId: string, rightId: string, edge: 'min' | 'max') => void
}

const SplitContext = createContext<SplitContextValue | null>(null)

function useSplitContext(name: string) {
  const ctx = useContext(SplitContext)
  if (!ctx) throw new Error(`${name} must be used inside SplitPanel.Group`)
  return ctx
}

export type SplitPanelPaneProps = ComponentPropsWithRef<'div'> & {
  /** Retain the inactive pane in narrow drill-down layouts. */
  keepMounted?: boolean
  id: string
  label?: string
  /** Initial relative percentage; shares are normalized to 100 across all panes. */
  defaultSize?: number
  /** Minimum pane size in pixels, applied by the adjacent resize handle. */
  minSize?: number
  /** Maximum pane size in pixels, applied by either adjacent resize handle. */
  maxSize?: number
  collapsible?: boolean
}

function SplitPanelPane({
  id,
  keepMounted = false,
  className,
  style,
  children,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  label: _label,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  defaultSize: _defaultSize,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  minSize: _minSize,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  maxSize: _maxSize,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  collapsible: _collapsible,
  ...props
}: SplitPanelPaneProps) {
  const { isNarrow, activeNarrowPane, layout, collapsed } = useSplitContext('SplitPanel.Pane')

  if (isNarrow && activeNarrowPane !== id && !keepMounted) return null
  const isCollapsed = isNarrow ? activeNarrowPane !== id : Boolean(collapsed[id])
  const sizePct = isCollapsed ? 0 : (layout[id] ?? 50)

  return (
    <div
      {...props}
      id={`wii-pane-${id}`}
      data-wii-split-pane=""
      data-pane-id={id}
      data-collapsed={isCollapsed ? '' : undefined}
      hidden={isCollapsed || props.hidden}
      inert={isCollapsed || props.inert}
      className={cn('wii-split-pane', className)}
      style={{
        ...(isNarrow ? { flex: '1 1 auto' } : { flexGrow: sizePct, flexShrink: 1, flexBasis: '0%' }),
        ...style,
      }}
    >
      {children}
    </div>
  )
}

export type SplitPanelHandleProps = ComponentPropsWithRef<'div'> & {
  before: string
  after: string
  'aria-label'?: string
}

function SplitPanelHandle({
  before,
  after,
  'aria-label': ariaLabel,
  className,
  ...props
}: SplitPanelHandleProps) {
  const text = useText()
  const resolvedAriaLabel = ariaLabel ?? text('resizeSplit')
  const {
    orientation,
    isNarrow,
    layout,
    resizePair,
    getPairRange,
    commitCurrentLayout,
    restoreLayoutSnapshot,
    resetLayout,
    jumpToBoundary,
  } = useSplitContext('SplitPanel.Handle')

  const dragRef = useRef<{
    pointerId: number
    lastPos: number
    snapshot: SplitLayout
    moved: boolean
  } | null>(null)

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && dragRef.current) {
        const snapshot = dragRef.current.snapshot
        dragRef.current = null
        restoreLayoutSnapshot(snapshot)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [restoreLayoutSnapshot])

  if (isNarrow) return null

  const valueNow = Math.round(layout[before] ?? 50)
  const range = getPairRange(before, after)
  // Preserve the current (possibly restored) value as an attainable position
  // while advertising the exact keyboard/pointer boundaries for this pair.
  const valueMin = Math.min(valueNow, range?.min ?? 0)
  const valueMax = Math.max(valueNow, range?.max ?? 100)

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!isPrimaryPointerDown(event)) return
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic or inactive pointerId
    }
    dragRef.current = {
      pointerId: event.pointerId,
      lastPos: orientation === 'horizontal' ? event.clientX : event.clientY,
      snapshot: { ...layout },
      moved: false,
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const currentPos = orientation === 'horizontal' ? event.clientX : event.clientY
    const rawDelta = currentPos - drag.lastPos
    if (rawDelta === 0) return
    const isRtl =
      orientation === 'horizontal' &&
      typeof window !== 'undefined' &&
      getComputedStyle(event.currentTarget).direction === 'rtl'
    const delta = isRtl ? -rawDelta : rawDelta
    drag.lastPos = currentPos
    drag.moved = true
    resizePair(before, after, delta, false)
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const moved = drag.moved
    dragRef.current = null
    if (moved) {
      commitCurrentLayout()
    }
  }

  const handlePointerCancel = () => {
    if (!dragRef.current) return
    const snapshot = dragRef.current.snapshot
    dragRef.current = null
    restoreLayoutSnapshot(snapshot)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const isRtl =
      orientation === 'horizontal' &&
      typeof window !== 'undefined' &&
      getComputedStyle(event.currentTarget).direction === 'rtl'
    const decKey = orientation === 'horizontal' ? (isRtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
    const incKey = orientation === 'horizontal' ? (isRtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown'
    const stepPx = event.shiftKey ? 48 : 24

    if (event.key === decKey) {
      event.preventDefault()
      resizePair(before, after, -stepPx, true)
    } else if (event.key === incKey) {
      event.preventDefault()
      resizePair(before, after, stepPx, true)
    } else if (event.key === 'Home') {
      event.preventDefault()
      jumpToBoundary(before, after, 'min')
    } else if (event.key === 'End') {
      event.preventDefault()
      jumpToBoundary(before, after, 'max')
    } else if (event.key === 'Enter') {
      event.preventDefault()
      resetLayout()
    }
  }

  return (
    <div
      {...props}
      role="separator"
      tabIndex={0}
      aria-label={resolvedAriaLabel}
      aria-orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'}
      aria-controls={`wii-pane-${before} wii-pane-${after}`}
      aria-valuemin={valueMin}
      aria-valuemax={valueMax}
      aria-valuenow={valueNow}
      data-wii-split-handle=""
      data-orientation={orientation}
      className={cn('wii-split-handle', className)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onDoubleClick={() => resetLayout()}
      onKeyDown={handleKeyDown}
    />
  )
}

export type SplitPanelGroupProps = ComponentPropsWithRef<'div'> & {
  appearance?: 'default' | 'plain'
  narrowPaneId?: string
  onNarrowPaneChange?: (id: string) => void
  /** Hide built-in pane selectors when the host provides its own navigation. */
  showNarrowTabs?: boolean
  orientation?: 'horizontal' | 'vertical'
  storageKey?: string
  narrowBreakpoint?: number
  onLayoutCommit?: (layout: SplitLayout) => void
  children: ReactNode
}

function SplitPanelGroup({
  appearance,
  narrowPaneId,
  onNarrowPaneChange,
  showNarrowTabs = true,
  orientation = 'horizontal',
  storageKey,
  narrowBreakpoint = 560,
  onLayoutCommit,
  className,
  children,
  ...props
}: SplitPanelGroupProps) {
  const text = useText()
  const panes = useMemo<PaneConfig[]>(() => {
    const list: PaneConfig[] = []
    Children.forEach(children, child => {
      if (isValidElement(child) && child.type === SplitPanelPane) {
        const p = child.props as SplitPanelPaneProps
        list.push({
          id: p.id,
          label: p.label ?? p.id,
          defaultSize: p.defaultSize ?? 50,
          minSize: p.minSize ?? 140,
          maxSize: p.maxSize,
          collapsible: Boolean(p.collapsible),
        })
      }
    })
    return list
  }, [children])

  const defaultLayout = useMemo(() => normalizeLayout(panes), [panes])

  const [layout, setLayout] = useState<SplitLayout>(() => {
    const saved = readPersisted(storageKey)
    return normalizeLayout(panes, saved?.layout)
  })
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    const saved = readPersisted(storageKey)
    return saved?.collapsed ?? {}
  })
  const [isNarrow, setIsNarrow] = useState(false)
  const [measuredAvailablePx, setMeasuredAvailablePx] = useState<number>()
  const [localPane, setLocalPane] = useState(() => panes[0]?.id ?? '')
  const desiredPane = narrowPaneId ?? localPane
  const activeNarrowPane = panes.some(pane => pane.id === desiredPane) ? desiredPane : panes[0]?.id ?? ''
  const setActiveNarrowPane = (id: string) => {
    if (narrowPaneId === undefined) setLocalPane(id)
    onNarrowPaneChange?.(id)
  }

  const containerRef = useRef<HTMLDivElement | null>(null)
  const layoutRef = useRef<SplitLayout>(layout)
  const collapsedRef = useRef<Record<string, boolean>>(collapsed)

  useEffect(() => {
    layoutRef.current = layout
  }, [layout])

  useEffect(() => {
    collapsedRef.current = collapsed
  }, [collapsed])

  const getAvailablePx = useCallback(() => {
    const el = containerRef.current
    const rect = el?.getBoundingClientRect()
    const total = orientation === 'horizontal' ? (rect?.width || 800) : (rect?.height || 500)
    const handleCount = Math.max(0, panes.length - 1)
    return Math.max(200, total - handleCount * 8)
  }, [orientation, panes.length])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const check = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0) setIsNarrow(rect.width < narrowBreakpoint)
      setMeasuredAvailablePx(getAvailablePx())
    }
    check()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', check)
      return () => window.removeEventListener('resize', check)
    }
    const observer = new ResizeObserver(check)
    observer.observe(el)
    return () => observer.disconnect()
  }, [narrowBreakpoint, getAvailablePx])

  const getPairRange = useCallback((beforeId: string, afterId: string) => {
    const before = panes.find(p => p.id === beforeId)
    const after = panes.find(p => p.id === afterId)
    if (!before || !after) return undefined
    const available = measuredAvailablePx ?? getAvailablePx()
    const bounds = pairBounds(before, after, layout, available)
    return {
      min: Math.round(bounds.minPx / available * 100),
      max: Math.round(bounds.maxPx / available * 100),
    }
  }, [panes, layout, measuredAvailablePx, getAvailablePx])

  const commitLayout = useCallback(
    (nextLayout: SplitLayout, nextCollapsed = collapsedRef.current) => {
      layoutRef.current = nextLayout
      collapsedRef.current = nextCollapsed
      setLayout(nextLayout)
      setCollapsed(nextCollapsed)
      writePersisted(storageKey, {
        schemaVersion: 1,
        layout: nextLayout,
        collapsed: nextCollapsed,
      })
      onLayoutCommit?.(nextLayout)
    },
    [storageKey, onLayoutCommit],
  )

  const resizePair = useCallback(
    (leftId: string, rightId: string, deltaPx: number, commit: boolean) => {
      const leftPane = panes.find(p => p.id === leftId)
      const rightPane = panes.find(p => p.id === rightId)
      if (!leftPane || !rightPane) return

      const available = getAvailablePx()
      const current = layoutRef.current
      const bounds = pairBounds(leftPane, rightPane, current, available)
      const nextLeftPx = Math.max(bounds.minPx, Math.min(bounds.maxPx, bounds.currentBeforePx + deltaPx))
      const nextLeftPct = Number(((nextLeftPx / available) * 100).toFixed(2))
      const nextRightPct = Number((bounds.combinedPct - nextLeftPct).toFixed(2))

      const nextLayout: SplitLayout = {
        ...current,
        [leftId]: nextLeftPct,
        [rightId]: nextRightPct,
      }

      if (commit) {
        commitLayout(nextLayout)
      } else {
        layoutRef.current = nextLayout
        setLayout(nextLayout)
      }
    },
    [panes, getAvailablePx, commitLayout],
  )

  const commitCurrentLayout = useCallback(() => {
    commitLayout(layoutRef.current)
  }, [commitLayout])

  const restoreLayoutSnapshot = useCallback((snapshot: SplitLayout) => {
    layoutRef.current = snapshot
    setLayout(snapshot)
  }, [])

  const resetLayout = useCallback(() => {
    commitLayout(defaultLayout, {})
  }, [defaultLayout, commitLayout])

  const toggleCollapse = useCallback(
    (id: string) => {
      const nextCollapsed = { ...collapsedRef.current, [id]: !collapsedRef.current[id] }
      commitLayout(layoutRef.current, nextCollapsed)
    },
    [commitLayout],
  )

  const jumpToBoundary = useCallback(
    (leftId: string, rightId: string, edge: 'min' | 'max') => {
      const delta = edge === 'min' ? -Infinity : Infinity
      resizePair(leftId, rightId, delta, true)
    },
    [resizePair],
  )

  return (
    <SplitContext.Provider
      value={{
        orientation,
        isNarrow,
        activeNarrowPane,
        setActiveNarrowPane,
        panes,
        layout,
        collapsed,
        containerRef,
        resizePair,
        getPairRange,
        commitCurrentLayout,
        restoreLayoutSnapshot,
        resetLayout,
        toggleCollapse,
        jumpToBoundary,
      }}
    >
      <div
        {...props}
        ref={containerRef}
        data-wii-split-group=""
        data-appearance={appearance}
        data-orientation={orientation}
        data-narrow={isNarrow ? '' : undefined}
        className={cn('wii-split-group', className)}
      >
        {isNarrow && showNarrowTabs && panes.length > 1 && (
          <div className="wii-split-narrow-tabs" role="tablist" aria-label={text('switchWorkspacePanel')}>
            {panes.map(pane => (
              <button
                key={pane.id}
                type="button"
                role="tab"
                aria-selected={activeNarrowPane === pane.id}
                className="wii-tabs-trigger"
                data-state={activeNarrowPane === pane.id ? 'active' : 'inactive'}
                onClick={() => setActiveNarrowPane(pane.id)}
              >
                {pane.label}
              </button>
            ))}
          </div>
        )}
        <div className="wii-split-panes" data-orientation={orientation}>
          {children}
        </div>
      </div>
    </SplitContext.Provider>
  )
}

function SplitPanelResetButton({
  children,
  className,
  ...props
}: ComponentPropsWithRef<'button'>) {
  const text = useText()
  const { resetLayout } = useSplitContext('SplitPanel.ResetButton')
  return (
    <button
      {...props}
      type="button"
      className={cn('wii-button', className)}
      data-variant="outline"
      data-size="sm"
      onClick={() => resetLayout()}
    >
      {children ?? text('resetSplit')}
    </button>
  )
}

function SplitPanelCollapseButton({
  paneId,
  collapseLabel,
  expandLabel,
  className,
  ...props
}: ComponentPropsWithRef<'button'> & {
  paneId: string
  collapseLabel?: string
  expandLabel?: string
}) {
  const text = useText()
  const { collapsed, toggleCollapse } = useSplitContext('SplitPanel.CollapseButton')
  const isCollapsed = Boolean(collapsed[paneId])
  return (
    <button
      {...props}
      type="button"
      aria-expanded={!isCollapsed}
      aria-controls={`wii-pane-${paneId}`}
      className={cn('wii-button', className)}
      data-variant="outline"
      data-size="sm"
      onClick={() => toggleCollapse(paneId)}
    >
      {isCollapsed ? (expandLabel ?? text('expandSidePane')) : (collapseLabel ?? text('collapseSidePane'))}
    </button>
  )
}

export const SplitPanel = {
  Group: SplitPanelGroup,
  Pane: SplitPanelPane,
  Handle: SplitPanelHandle,
  ResetButton: SplitPanelResetButton,
  CollapseButton: SplitPanelCollapseButton,
}
