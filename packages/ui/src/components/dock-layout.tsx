import {
  Fragment,
  useCallback,
  useEffect,
  useImperativeHandle,
  useId,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { createPortal } from 'react-dom'
import {
  collectDockGroups,
  computeDockDropZone,
  createUndoRedoHistory,
  createWindowManagerState,
  dockPanelInTree,
  openFloatingWindow,
  parseDockTree,
  readVersionedLayout,
  reconcileDockTree,
  removePanelFromTree,
  resizeDockSplit,
  setActiveDockPanel,
  setFloatingWindowRect,
  writeVersionedLayout,
  type DockDropSide,
  type DockGroupNode,
  type DockNode,
  type DockSplitNode,
  type DockTree,
  type WindowManagerItem,
  type WindowRect,
} from '@weimin96/wiui-interaction'
export {
  createTransactionBus,
  type TransactionBus,
  type TransactionEntry,
  type TransactionInput,
  type TransactionSource,
} from '@weimin96/wiui-interaction'
import { cn } from './cn.js'
import { Empty } from './feedback.js'
import { FloatingWindow, type FloatingDockSide } from './floating-window.js'
import { isPrimaryPointerDown } from './interaction-helpers.js'
import { useLocale, useText } from './locale.js'
import { NativeSelect } from './native-select.js'

export type DockPanelDef = {
  /** 面板唯一标识 */
  id: string
  /** 标签与浮动窗口标题文案 */
  title: string
  /** 面板主体内容节点 */
  content: ReactNode
  /** 是否显示关闭入口并允许用户关闭该面板 */
  closable?: boolean
}

export type DockLayoutHandle = {
  /** 将指定面板停靠到目标分组中心或四边（若处于浮动状态会先收回浮动窗口） */
  dockPanel: (panelId: string, groupId: string, side: DockDropSide) => void
  /** 将指定面板转为布局容器内的浮动窗口（默认 320x220 并按序号错位） */
  floatPanel: (panelId: string) => void
  /** 将指定面板弹出为独立浏览器窗口（通过 createPortal 共享 React 状态，关闭时自动收回） */
  popoutPanel: (panelId: string) => boolean
  /** 将已弹出的独立浏览器窗口面板收回停靠布局 */
  reclaimPopout: (panelId: string) => void
  /** 获取当前对齐非浮动有效面板后的停靠树 */
  getTree: () => DockNode | null
  /** 撤销上一次布局结构变更 */
  undoLayout: () => boolean
  /** 重做已撤销的布局结构变更 */
  redoLayout: () => boolean
  /** 是否存在可撤销的布局历史 */
  canUndoLayout: () => boolean
  /** 是否存在可重做的布局历史 */
  canRedoLayout: () => boolean
}

export type DockPanelLifecyclePhase = 'activated' | 'hidden' | 'unmounted' | 'restored'

export type DockPanelLifecycleEvent = {
  panelId: string
  phase: DockPanelLifecyclePhase
  groupId?: string
}

export type DockLayoutProps = {
  /** 当前可停靠与可浮动的面板定义列表 */
  panels: DockPanelDef[]
  /** 非受控初始停靠布局树（存在有效本地存储时优先恢复本地存储） */
  defaultLayout?: DockNode | null
  /** 非受控初始浮动面板列表，坐标相对布局容器 */
  defaultFloatingPanels?: Array<{ panelId: string; rect?: WindowRect }>
  /** 停靠树结构、激活标签或尺寸比例变化时触发的回调（仅浮窗位置尺寸提交不触发） */
  onLayoutChange?: (layout: DockNode | null) => void
  /** 用户主动关闭可关闭面板时触发的回调（浮动窗口关闭收回停靠区不触发） */
  onPanelClose?: (panelId: string) => void
  /** 面板生命周期回调：在面板激活、隐藏、卸载或恢复时触发 */
  onPanelLifecycle?: (event: DockPanelLifecycleEvent) => void
  /** 非激活标签页是否保留挂载状态，默认 true；设为 false 时隐藏标签页将卸载并在重新激活时恢复 */
  keepAlive?: boolean
  /** 允许将标签页拖出主浏览器视口边界时自动弹出为独立浏览器窗口，默认 false */
  popoutOnDragOut?: boolean
  /** 面板弹出为独立窗口或收回主窗口时的回调 */
  onPanelPopout?: (panelId: string, poppedOut: boolean) => void
  /** 本地持久化键名，按 `{ schemaVersion: 1, data: { tree, windows } }` 保存与恢复 */
  storageKey?: string
  /** 布局容器高度（单位像素），默认 480 */
  height?: number
  /** 附加到根容器的自定义 CSS 类名 */
  className?: string
  /** 暴露命令式停靠、浮动与查询树方法的 React Ref */
  ref?: Ref<DockLayoutHandle>
}

type InternalDockState = {
  tree: DockTree
  windows: WindowManagerItem[]
}

type DropTarget = {
  groupId: string
  side: DockDropSide
}

type SeparatorDrag = {
  pointerId: number
  direction: 'row' | 'column'
  splitId: string
  childIndex: number
  startClient: number
  splitPx: number
  startShare: number
  lastShare: number
  rtl: boolean
}

function uniqueIds(ids: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const id of ids) {
    if (typeof id === 'string' && id.length > 0 && !seen.has(id)) {
      seen.add(id)
      out.push(id)
    }
  }
  return out
}

/**
 * Panels with a `windows` entry are either floating (`open: true`) or explicitly
 * dismissed (`open: false` tombstone). Docked panels have no entry in `windows`,
 * which keeps them from being re-added by `reconcileDockTree` when closed.
 */
function computeDockValidIds(
  panelIds: readonly string[],
  windows: readonly WindowManagerItem[],
): string[] {
  const excluded = new Set(windows.map(w => w.panelId))
  return panelIds.filter(id => !excluded.has(id))
}

function isValidRectShape(raw: unknown): raw is WindowRect {
  if (!raw || typeof raw !== 'object') return false
  const r = raw as Partial<WindowRect>
  return (
    typeof r.x === 'number' &&
    Number.isFinite(r.x) &&
    typeof r.y === 'number' &&
    Number.isFinite(r.y) &&
    typeof r.width === 'number' &&
    Number.isFinite(r.width) &&
    r.width > 0 &&
    typeof r.height === 'number' &&
    Number.isFinite(r.height) &&
    r.height > 0
  )
}

function parsePersistedDockState(
  raw: unknown,
  initialPanelIds: readonly string[],
): InternalDockState | null {
  if (!raw || typeof raw !== 'object') return null
  const rec = raw as Record<string, unknown>
  if (!('tree' in rec)) return null
  if (rec.windows !== undefined && !Array.isArray(rec.windows)) return null

  const parsedTree = parseDockTree({ schemaVersion: 1, tree: rec.tree ?? null })
  if (rec.tree !== null && !parsedTree) return null

  const validPanelSet = new Set(initialPanelIds)
  const seenPanels = new Set<string>()
  const windows: WindowManagerItem[] = []
  for (const item of createWindowManagerState(Array.isArray(rec.windows) ? rec.windows : []).windows) {
    if (!validPanelSet.has(item.panelId) || seenPanels.has(item.panelId)) continue
    seenPanels.add(item.panelId)
    windows.push(item)
  }

  const tree = reconcileDockTree(parsedTree, computeDockValidIds(initialPanelIds, windows))
  return { tree, windows }
}

function createInitialDockState(options: {
  panels: readonly DockPanelDef[]
  defaultLayout?: DockNode | null
  defaultFloatingPanels?: Array<{ panelId: string; rect?: WindowRect }>
  storageKey?: string
}): InternalDockState {
  const panelIds = uniqueIds(options.panels.map(p => p.id))
  const saved = readVersionedLayout(
    options.storageKey,
    1,
    (raw): InternalDockState | null => parsePersistedDockState(raw, panelIds),
  )
  if (saved) return saved

  let windows: WindowManagerItem[] = []
  const defaultFloats = Array.isArray(options.defaultFloatingPanels) ? options.defaultFloatingPanels : []
  const validSet = new Set(panelIds)
  const floatedSet = new Set<string>()
  for (const entry of defaultFloats) {
    if (!entry || !validSet.has(entry.panelId) || floatedSet.has(entry.panelId)) continue
    floatedSet.add(entry.panelId)
    windows = openFloatingWindow(
      { windows },
      {
        id: entry.panelId,
        panelId: entry.panelId,
        ...(isValidRectShape(entry.rect) ? { rect: entry.rect } : {}),
      },
    ).windows
  }

  const baseTree = reconcileDockTree(options.defaultLayout ?? null, panelIds)
  const tree = reconcileDockTree(baseTree, computeDockValidIds(panelIds, windows))
  return { tree, windows }
}

function pairLeftShare(node: DockSplitNode, index: number): number {
  const left = node.sizes[index] ?? 0
  const right = node.sizes[index + 1] ?? 0
  const sum = left + right
  return sum > 0 ? left / sum : 0.5
}

const CROSS_WINDOW_DOCK_MIME = 'application/x-wiui-dock-panel'

function syncStylesToPopoutWindow(popWin: Window, dir: 'ltr' | 'rtl') {
  try {
    const srcRoot = document.documentElement
    const dstRoot = popWin.document.documentElement
    dstRoot.setAttribute('dir', dir)
    for (const attr of ['data-theme', 'data-preset', 'data-contrast', 'data-density', 'class']) {
      const val = srcRoot.getAttribute(attr)
      if (val !== null) dstRoot.setAttribute(attr, val)
    }
    const head = popWin.document.head
    if (head) {
      const nodes = document.head.querySelectorAll('style, link[rel="stylesheet"]')
      nodes.forEach(node => {
        try {
          head.appendChild(popWin.document.importNode(node, true))
        } catch {
          // ignore cross-origin stylesheet copy errors
        }
      })
    }
  } catch {
    // ignore in restricted environments
  }
}

export function DockLayout({
  panels,
  defaultLayout,
  defaultFloatingPanels,
  onLayoutChange,
  onPanelClose,
  onPanelLifecycle,
  keepAlive = true,
  popoutOnDragOut = false,
  onPanelPopout,
  storageKey,
  height = 480,
  className,
  ref,
}: DockLayoutProps) {
  const text = useText()
  const { dir } = useLocale()
  const isRtl = dir === 'rtl'

  const panelList = useMemo(() => {
    const seen = new Set<string>()
    const out: DockPanelDef[] = []
    for (const p of Array.isArray(panels) ? panels : []) {
      if (!p || typeof p.id !== 'string' || p.id.length === 0 || seen.has(p.id)) continue
      seen.add(p.id)
      out.push(p)
    }
    return out
  }, [panels])

  const panelMap = useMemo(() => new Map(panelList.map(p => [p.id, p])), [panelList])
  const panelIds = useMemo(() => panelList.map(p => p.id), [panelList])

  const [rawState, setRawState] = useState<InternalDockState>(() =>
    createInitialDockState({
      panels: panelList,
      defaultLayout,
      defaultFloatingPanels,
      storageKey,
    }),
  )

  const effectiveTree = useMemo(
    () => reconcileDockTree(rawState.tree, computeDockValidIds(panelIds, rawState.windows)),
    [rawState.tree, rawState.windows, panelIds],
  )

  const effectiveTreeRef = useRef<DockTree>(effectiveTree)
  const rawWindowsRef = useRef<WindowManagerItem[]>(rawState.windows)
  const panelIdsRef = useRef<string[]>(panelIds)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const dragSessionRef = useRef<SeparatorDrag | null>(null)
  const dragPanelIdRef = useRef<string | null>(null)
  const scopeId = useId()
  const idPrefix = useMemo(() => scopeId.replace(/[^a-zA-Z0-9_-]/g, ''), [scopeId])

  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null)
  const [popouts, setPopouts] = useState<Array<{ panelId: string; win: Window; container: HTMLElement }>>([])
  const popoutsRef = useRef(popouts)
  useEffect(() => {
    popoutsRef.current = popouts
  }, [popouts])
  const [layoutHistory] = useState(() => createUndoRedoHistory<InternalDockState>())

  useEffect(() => {
    effectiveTreeRef.current = effectiveTree
    rawWindowsRef.current = rawState.windows
  }, [effectiveTree, rawState.windows])

  useEffect(() => {
    panelIdsRef.current = panelIds
  }, [panelIds])

  const onPanelLifecycleRef = useRef(onPanelLifecycle)
  useEffect(() => {
    onPanelLifecycleRef.current = onPanelLifecycle
  }, [onPanelLifecycle])

  const prevVisiblePanelsRef = useRef<Map<string, string | undefined>>(new Map())
  const unmountedPanelsRef = useRef<Set<string>>(new Set())
  useEffect(() => {
    const currentVisible = new Map<string, string | undefined>()
    for (const group of collectDockGroups(effectiveTree)) {
      if (group.activePanelId) currentVisible.set(group.activePanelId, group.id)
    }
    for (const w of rawState.windows) {
      currentVisible.set(w.panelId, undefined)
    }

    const cb = onPanelLifecycleRef.current
    const prevVisible = prevVisiblePanelsRef.current
    if (cb) {
      for (const [panelId, groupId] of prevVisible.entries()) {
        if (!currentVisible.has(panelId)) {
          cb({ panelId, phase: 'hidden', groupId })
          if (!keepAlive || !panelIds.includes(panelId)) {
            unmountedPanelsRef.current.add(panelId)
            cb({ panelId, phase: 'unmounted', groupId })
          }
        }
      }
      for (const [panelId, groupId] of currentVisible.entries()) {
        if (!prevVisible.has(panelId)) {
          if (unmountedPanelsRef.current.has(panelId)) {
            unmountedPanelsRef.current.delete(panelId)
            cb({ panelId, phase: 'restored', groupId })
          }
          cb({ panelId, phase: 'activated', groupId })
        }
      }
    }
    prevVisiblePanelsRef.current = currentVisible
  }, [effectiveTree, rawState.windows, keepAlive, panelIds])

  const commit = useCallback(
    (
      candidateTree: DockTree,
      candidateWindows: WindowManagerItem[],
      notifyTree = true,
      recordHistory = true,
    ) => {
      const prevState: InternalDockState = {
        tree: effectiveTreeRef.current,
        windows: rawWindowsRef.current,
      }
      const currentPanelIds = panelIdsRef.current
      const validSet = new Set(currentPanelIds)
      const seenPanels = new Set<string>()
      const windows: WindowManagerItem[] = []
      for (const w of candidateWindows) {
        if (!validSet.has(w.panelId) || seenPanels.has(w.panelId)) continue
        seenPanels.add(w.panelId)
        windows.push(w)
      }
      const nextTree = reconcileDockTree(candidateTree, computeDockValidIds(currentPanelIds, windows))
      const nextState: InternalDockState = { tree: nextTree, windows }
      if (recordHistory && notifyTree) {
        layoutHistory.push({ label: 'layout', before: prevState, after: nextState })
      }
      effectiveTreeRef.current = nextTree
      rawWindowsRef.current = windows
      setRawState(nextState)
      writeVersionedLayout(storageKey, 1, { tree: nextTree, windows })
      if (notifyTree) onLayoutChange?.(nextTree)
    },
    [storageKey, onLayoutChange, layoutHistory],
  )

  const undoLayout = useCallback(() => {
    const entry = layoutHistory.undo()
    if (!entry) return false
    commit(entry.patch.tree, entry.patch.windows, true, false)
    return true
  }, [layoutHistory, commit])

  const redoLayout = useCallback(() => {
    const entry = layoutHistory.redo()
    if (!entry) return false
    commit(entry.patch.tree, entry.patch.windows, true, false)
    return true
  }, [layoutHistory, commit])

  const getRootBounds = useCallback((): { width: number; height: number } | undefined => {
    const el = rootRef.current
    if (!el) return undefined
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) return { width: r.width, height: r.height }
    return undefined
  }, [])

  const dockPanelToGroup = useCallback(
    (panelId: string, groupId: string, side: DockDropSide, ratio = 0.25) => {
      if (!panelIdsRef.current.includes(panelId)) return
      const nextWindows = rawWindowsRef.current.filter(w => w.panelId !== panelId)
      const nextTree = dockPanelInTree(
        effectiveTreeRef.current,
        panelId,
        { type: 'group', groupId, side },
        ratio,
      )
      commit(nextTree, nextWindows, true)
    },
    [commit],
  )

  const floatPanelInternal = useCallback(
    (panelId: string) => {
      if (!panelIdsRef.current.includes(panelId)) return
      const previous = rawWindowsRef.current.find(w => w.panelId === panelId)
      const rest = rawWindowsRef.current.filter(w => w.panelId !== panelId)
      const wm = openFloatingWindow(
        { windows: rest },
        {
          id: panelId,
          panelId,
          ...(previous?.rect ? { rect: previous.rect } : {}),
        },
        getRootBounds(),
      )
      commit(effectiveTreeRef.current, wm.windows, true)
    },
    [commit, getRootBounds],
  )

  const restoreFloatingPanel = useCallback(
    (panelId: string) => {
      const nextWindows = rawWindowsRef.current.filter(w => w.panelId !== panelId)
      let nextTree = reconcileDockTree(
        effectiveTreeRef.current,
        computeDockValidIds(panelIdsRef.current, nextWindows),
      )
      const groups = collectDockGroups(nextTree)
      const lastGroup = groups[groups.length - 1]
      if (lastGroup) nextTree = setActiveDockPanel(nextTree, lastGroup.id, panelId)
      commit(nextTree, nextWindows, true)
    },
    [commit],
  )

  const dockFloatingPanel = useCallback(
    (panelId: string, side: FloatingDockSide) => {
      const nextWindows = rawWindowsRef.current.filter(w => w.panelId !== panelId)
      const nextTree = dockPanelInTree(
        effectiveTreeRef.current,
        panelId,
        { type: 'edge', side },
        0.25,
      )
      commit(nextTree, nextWindows, true)
    },
    [commit],
  )

  const closePanelInternal = useCallback(
    (panelId: string) => {
      const panel = panelList.find(p => p.id === panelId)
      if (!panel?.closable) return
      const previous = rawWindowsRef.current.find(w => w.panelId === panelId)
      const rest = rawWindowsRef.current.filter(w => w.panelId !== panelId)
      const closedEntry: WindowManagerItem = {
        id: panelId,
        panelId,
        rect: previous?.rect ?? { x: 16, y: 16, width: 320, height: 220 },
        open: false,
      }
      const nextTree = removePanelFromTree(effectiveTreeRef.current, panelId)
      commit(nextTree, [...rest, closedEntry], true)
      onPanelClose?.(panelId)
    },
    [commit, onPanelClose, panelList],
  )

  const commitWindowRect = useCallback(
    (windowId: string, rect: WindowRect) => {
      const nextWindows = setFloatingWindowRect(
        { windows: rawWindowsRef.current },
        windowId,
        rect,
        getRootBounds(),
      ).windows
      commit(effectiveTreeRef.current, nextWindows, false)
    },
    [commit, getRootBounds],
  )

  const reclaimPopout = useCallback(
    (panelId: string, target?: { groupId: string; side: DockDropSide }) => {
      const existing = popoutsRef.current.find(p => p.panelId === panelId)
      if (!existing) return
      setPopouts(prev => prev.filter(p => p.panelId !== panelId))
      try {
        if (!existing.win.closed) existing.win.close()
      } catch {
        // ignore cross-origin or already-closed errors
      }
      const nextWindows = rawWindowsRef.current.filter(w => w.panelId !== panelId)
      let nextTree: DockTree
      if (target) {
        nextTree = dockPanelInTree(
          effectiveTreeRef.current,
          panelId,
          { type: 'group', groupId: target.groupId, side: target.side },
          0.3,
        )
      } else {
        nextTree = reconcileDockTree(
          effectiveTreeRef.current,
          computeDockValidIds(panelIdsRef.current, nextWindows),
        )
        const groups = collectDockGroups(nextTree)
        const lastGroup = groups[groups.length - 1]
        if (lastGroup) nextTree = setActiveDockPanel(nextTree, lastGroup.id, panelId)
      }
      commit(nextTree, nextWindows, true)
      onPanelPopout?.(panelId, false)
    },
    [commit, onPanelPopout],
  )

  const popoutPanelInternal = useCallback(
    (panelId: string): boolean => {
      if (typeof window === 'undefined' || typeof window.open !== 'function') return false
      const panel = panelList.find(p => p.id === panelId)
      if (!panel) return false
      if (popoutsRef.current.some(p => p.panelId === panelId)) return true
      const popWin = window.open('', `wiui-popout-${panelId}`, 'width=720,height=520')
      if (!popWin) return false
      popWin.document.title = panel.title
      syncStylesToPopoutWindow(popWin, dir)
      const container = popWin.document.createElement('div')
      container.setAttribute('data-wii-popout-root', panelId)
      popWin.document.body.appendChild(container)
      popWin.addEventListener('beforeunload', () => {
        reclaimPopout(panelId)
      })
      setPopouts(prev => [...prev, { panelId, win: popWin, container }])
      const rest = rawWindowsRef.current.filter(w => w.panelId !== panelId)
      const hiddenEntry: WindowManagerItem = {
        id: panelId,
        panelId,
        rect: { x: 16, y: 16, width: 320, height: 220 },
        open: false,
      }
      const nextTree = removePanelFromTree(effectiveTreeRef.current, panelId)
      commit(nextTree, [...rest, hiddenEntry], true)
      onPanelPopout?.(panelId, true)
      return true
    },
    [panelList, dir, commit, reclaimPopout, onPanelPopout],
  )

  useEffect(() => {
    return () => {
      for (const p of popoutsRef.current) {
        try {
          if (!p.win.closed) p.win.close()
        } catch {
          // ignore
        }
      }
    }
  }, [])

  useImperativeHandle(
    ref,
    () => ({
      dockPanel: (panelId, groupId, side) => dockPanelToGroup(panelId, groupId, side),
      floatPanel: panelId => floatPanelInternal(panelId),
      popoutPanel: panelId => popoutPanelInternal(panelId),
      reclaimPopout: panelId => reclaimPopout(panelId),
      getTree: () => effectiveTreeRef.current,
      undoLayout,
      redoLayout,
      canUndoLayout: () => layoutHistory.canUndo(),
      canRedoLayout: () => layoutHistory.canRedo(),
    }),
    [dockPanelToGroup, floatPanelInternal, popoutPanelInternal, reclaimPopout, undoLayout, redoLayout, layoutHistory],
  )

  const onSeparatorWindowMove = useCallback(
    (event: globalThis.PointerEvent) => {
      const drag = dragSessionRef.current
      if (!drag || event.pointerId !== drag.pointerId) return
      let deltaPx = (drag.direction === 'row' ? event.clientX : event.clientY) - drag.startClient
      if (drag.rtl) deltaPx = -deltaPx
      const nextShare = drag.startShare + deltaPx / drag.splitPx
      if (Math.abs(nextShare - drag.lastShare) < 1e-6) return
      drag.lastShare = nextShare
      const nextTree = resizeDockSplit(
        effectiveTreeRef.current,
        drag.splitId,
        drag.childIndex,
        nextShare,
      )
      commit(nextTree, rawWindowsRef.current, true)
    },
    [commit],
  )

  const onSeparatorWindowUp = useCallback((event: globalThis.PointerEvent) => {
    const drag = dragSessionRef.current
    if (!drag || event.pointerId !== drag.pointerId) return
    dragSessionRef.current = null
  }, [])

  useEffect(() => {
    window.addEventListener('pointermove', onSeparatorWindowMove)
    window.addEventListener('pointerup', onSeparatorWindowUp)
    window.addEventListener('pointercancel', onSeparatorWindowUp)
    return () => {
      window.removeEventListener('pointermove', onSeparatorWindowMove)
      window.removeEventListener('pointerup', onSeparatorWindowUp)
      window.removeEventListener('pointercancel', onSeparatorWindowUp)
      dragSessionRef.current = null
    }
  }, [onSeparatorWindowMove, onSeparatorWindowUp])

  const handleSeparatorPointerDown = (
    event: PointerEvent<HTMLDivElement>,
    node: DockSplitNode,
    idx: number,
  ) => {
    if (!isPrimaryPointerDown(event)) return
    event.preventDefault()
    const splitEl = event.currentTarget.parentElement
    if (!splitEl) return
    const rect = splitEl.getBoundingClientRect()
    const splitPx = node.direction === 'row' ? rect.width : rect.height
    if (!(splitPx > 0)) return
    const rtl =
      node.direction === 'row' &&
      (isRtl || window.getComputedStyle(splitEl).direction === 'rtl')
    dragSessionRef.current = {
      pointerId: event.pointerId,
      direction: node.direction,
      splitId: node.id,
      childIndex: idx,
      startClient: node.direction === 'row' ? event.clientX : event.clientY,
      splitPx,
      startShare: pairLeftShare(node, idx),
      lastShare: pairLeftShare(node, idx),
      rtl,
    }
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic pointer in tests
    }
  }

  const handleSeparatorKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    node: DockSplitNode,
    idx: number,
  ) => {
    const step = event.shiftKey ? 0.1 : 0.05
    const currentShare = pairLeftShare(node, idx)
    let nextShare: number | null = null
    if (node.direction === 'row') {
      if (event.key === 'ArrowRight') nextShare = currentShare + (isRtl ? -step : step)
      else if (event.key === 'ArrowLeft') nextShare = currentShare + (isRtl ? step : -step)
    } else {
      if (event.key === 'ArrowDown') nextShare = currentShare + step
      else if (event.key === 'ArrowUp') nextShare = currentShare - step
    }
    if (nextShare !== null) {
      event.preventDefault()
      const nextTree = resizeDockSplit(effectiveTreeRef.current, node.id, idx, nextShare)
      commit(nextTree, rawWindowsRef.current, true)
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const boundaryShare = event.key === 'Home' ? 0 : 1
      const nextTree = resizeDockSplit(effectiveTreeRef.current, node.id, idx, boundaryShare, 0.1)
      commit(nextTree, rawWindowsRef.current, true)
    }
  }

  const activatePanel = useCallback(
    (groupId: string, panelId: string) => {
      const nextTree = setActiveDockPanel(effectiveTreeRef.current, groupId, panelId)
      commit(nextTree, rawWindowsRef.current, true)
    },
    [commit],
  )

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    group: DockGroupNode,
    index: number,
  ) => {
    const count = group.panelIds.length
    if (count === 0) return
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + (isRtl ? -1 : 1) + count) % count
    else if (event.key === 'ArrowLeft') nextIndex = (index + (isRtl ? 1 : -1) + count) % count
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = count - 1
    if (nextIndex === null) return
    event.preventDefault()
    const nextPanelId = group.panelIds[nextIndex]
    if (!nextPanelId) return
    activatePanel(group.id, nextPanelId)
    const nextTabId = `${idPrefix}-${group.id}-${nextPanelId}-tab`
    document.getElementById(nextTabId)?.focus()
  }

  const safeClientPoint = (clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }) => ({
    x: Number.isFinite(clientX) ? clientX : rect.left + rect.width / 2,
    y: Number.isFinite(clientY) ? clientY : rect.top + rect.height / 2,
  })

  const handleGroupDragOver = (event: DragEvent<HTMLDivElement>, group: DockGroupNode) => {
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
    const rect = event.currentTarget.getBoundingClientRect()
    const pt = safeClientPoint(event.clientX, event.clientY, rect)
    const zone = computeDockDropZone(pt.x, pt.y, rect)
    setDropTarget(prev => (prev?.groupId === group.id && prev.side === zone ? prev : { groupId: group.id, side: zone }))
  }

  const handleGroupDragLeave = (event: DragEvent<HTMLDivElement>, group: DockGroupNode) => {
    const related = event.relatedTarget
    if (!related || !event.currentTarget.contains(related as Node)) {
      setDropTarget(prev => (prev?.groupId === group.id ? null : prev))
    }
  }

  const handleGroupDrop = (event: DragEvent<HTMLDivElement>, group: DockGroupNode) => {
    event.preventDefault()
    let panelId: string | null = null
    const crossRaw = event.dataTransfer?.getData(CROSS_WINDOW_DOCK_MIME)
    if (crossRaw) {
      try {
        const parsed = JSON.parse(crossRaw) as { panelId?: string }
        if (typeof parsed.panelId === 'string') panelId = parsed.panelId
      } catch {
        // fallback to text/plain
      }
    }
    if (!panelId) {
      panelId = event.dataTransfer?.getData('text/plain') || dragPanelIdRef.current
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const fallbackSide: DockDropSide =
      dropTarget?.groupId === group.id ? dropTarget.side : 'center'
    const pt = safeClientPoint(event.clientX, event.clientY, rect)
    const side: DockDropSide =
      rect.width > 0 && rect.height > 0 ? computeDockDropZone(pt.x, pt.y, rect) : fallbackSide
    setDropTarget(null)
    dragPanelIdRef.current = null
    if (panelId && panelIdsRef.current.includes(panelId)) {
      if (popoutsRef.current.some(p => p.panelId === panelId)) {
        reclaimPopout(panelId, { groupId: group.id, side })
      } else {
        dockPanelToGroup(panelId, group.id, side)
      }
    }
  }

  const handleGroupAction = (group: DockGroupNode, action: string) => {
    if (!action) return
    const latestGroup =
      collectDockGroups(effectiveTreeRef.current).find(g => g.id === group.id) ?? group
    const activeId = latestGroup.activePanelId
    if (!activeId) return

    if (action === 'left' || action === 'right' || action === 'top' || action === 'bottom') {
      const nextTree = dockPanelInTree(
        effectiveTreeRef.current,
        activeId,
        { type: 'group', groupId: latestGroup.id, side: action },
        0.3,
      )
      commit(nextTree, rawWindowsRef.current, true)
    } else if (action === 'float') {
      floatPanelInternal(activeId)
    } else if (action === 'popout') {
      popoutPanelInternal(activeId)
    } else if (action === 'close') {
      closePanelInternal(activeId)
    }
  }

  const renderSeparator = (node: DockSplitNode, idx: number) => {
    const share = pairLeftShare(node, idx)
    return (
      <div
        key={`${node.id}-sep-${idx}`}
        role="separator"
        tabIndex={0}
        aria-label={text('dockSeparatorLabel')}
        aria-orientation={node.direction === 'row' ? 'vertical' : 'horizontal'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share * 100)}
        data-split-id={node.id}
        data-child-index={idx}
        className="wii-dock-separator"
        onPointerDown={e => handleSeparatorPointerDown(e, node, idx)}
        onKeyDown={e => handleSeparatorKeyDown(e, node, idx)}
      />
    )
  }

  const renderGroup = (group: DockGroupNode): ReactNode => {
    const activePanel = group.activePanelId ? panelMap.get(group.activePanelId) : undefined
    const panelNodes = group.panelIds.flatMap(panelId => {
      const panel = panelMap.get(panelId)
      return panel ? [panel] : []
    })
    const activeZone = dropTarget?.groupId === group.id ? dropTarget.side : null

    return (
      <div
        key={group.id}
        data-dock-group-id={group.id}
        data-active-panel={group.activePanelId ?? ''}
        className="wii-dock-group"
        style={{ position: 'relative' }}
        onDragOver={e => handleGroupDragOver(e, group)}
        onDragLeave={e => handleGroupDragLeave(e, group)}
        onDrop={e => handleGroupDrop(e, group)}
      >
        <div className="wii-dock-tabbar">
          <div role="tablist" aria-label={text('dockLayoutLabel')} className="wii-dock-tablist">
            {panelNodes.map((panel, index) => {
              const isActive = panel.id === group.activePanelId
              const tabId = `${idPrefix}-${group.id}-${panel.id}-tab`
              return (
                <div key={panel.id} role="presentation" className="wii-dock-tab-item" data-active={isActive ? 'true' : 'false'}>
                  <button
                    type="button"
                    role="tab"
                    id={tabId}
                    aria-selected={isActive}
                    aria-controls={`${tabId}-panel`}
                    tabIndex={isActive ? 0 : -1}
                    data-panel-id={panel.id}
                    draggable
                    className="wii-dock-tab"
                    data-state={isActive ? 'active' : 'inactive'}
                    onClick={() => activatePanel(group.id, panel.id)}
                    onKeyDown={e => handleTabKeyDown(e, group, index)}
                    onDragStart={e => {
                      dragPanelIdRef.current = panel.id
                      if (e.dataTransfer) {
                        e.dataTransfer.setData('text/plain', panel.id)
                        e.dataTransfer.effectAllowed = 'move'
                      }
                    }}
                    onDragEnd={e => {
                      const dragged = dragPanelIdRef.current
                      dragPanelIdRef.current = null
                      setDropTarget(null)
                      if (
                        popoutOnDragOut &&
                        dragged &&
                        typeof window !== 'undefined' &&
                        (e.clientX < 0 ||
                          e.clientY < 0 ||
                          e.clientX > window.innerWidth ||
                          e.clientY > window.innerHeight)
                      ) {
                        popoutPanelInternal(dragged)
                      }
                    }}
                  >
                    {panel.title}
                  </button>
                  {panel.closable ? (
                    <button
                      type="button"
                      className="wii-dock-tab-close"
                      aria-label={text('close') + ' ' + panel.title}
                      onClick={e => {
                        e.stopPropagation()
                        closePanelInternal(panel.id)
                      }}
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              )
            })}
          </div>
          <NativeSelect
            size="sm"
            className="wii-dock-actions"
            aria-label={text('dockPanelActions', activePanel?.title ?? '')}
            value=""
            onChange={e => handleGroupAction(group, e.target.value)}
          >
            <option value="">{text('dock')}</option>
            <option value="left">{text('dockMoveLeft')}</option>
            <option value="right">{text('dockMoveRight')}</option>
            <option value="top">{text('dockMoveTop')}</option>
            <option value="bottom">{text('dockMoveBottom')}</option>
            <option value="float">{text('floatPanel')}</option>
            <option value="popout">{text('popoutPanel')}</option>
            {activePanel?.closable ? <option value="close">{text('close')}</option> : null}
          </NativeSelect>
        </div>
        {panelNodes.length === 0 ? (
          <Empty title={text('noDockPanels')} className="wii-dock-empty" />
        ) : (
          <div className="wii-dock-panels">
            {panelNodes.map(panel => {
              const tabId = `${idPrefix}-${group.id}-${panel.id}-tab`
              return (
                <div
                  key={panel.id}
                  role="tabpanel"
                  id={`${tabId}-panel`}
                  aria-labelledby={tabId}
                  hidden={panel.id !== group.activePanelId}
                  data-panel-id={panel.id}
                  tabIndex={0}
                  className="wii-dock-tabpanel"
                >
                  {keepAlive || panel.id === group.activePanelId ? panel.content : null}
                </div>
              )
            })}
          </div>
        )}
        {activeZone ? (
          <div
            aria-hidden="true"
            className="wii-dock-drop-overlay"
            data-drop-zone={activeZone}
          />
        ) : null}
      </div>
    )
  }

  const renderNode = (node: DockNode): ReactNode => {
    if (node.type === 'group') return renderGroup(node)
    return (
      <div
        key={node.id}
        data-dock-split-id={node.id}
        className="wii-dock-split"
        style={{ display: 'flex', flexDirection: node.direction }}
      >
        {node.children.map((child, idx) => (
          <Fragment key={child.id}>
            {idx > 0 ? renderSeparator(node, idx - 1) : null}
            <div
              className="wii-dock-pane"
              style={{
                flexGrow: node.sizes[idx] ?? 1 / node.children.length,
                flexBasis: 0,
                flexShrink: 1,
                minWidth: 0,
                minHeight: 0,
              }}
            >
              {renderNode(child)}
            </div>
          </Fragment>
        ))}
      </div>
    )
  }

  const openWindows = rawState.windows.filter(w => w.open)

  return (
    <div
      ref={rootRef}
      data-wii-dock-layout=""
      role="region"
      aria-label={text('dockLayoutLabel')}
      dir={dir}
      style={{ position: 'relative', height: `${height}px` }}
      className={cn('wii-dock-layout', className)}
    >
      <div className="wii-dock-surface">{effectiveTree ? renderNode(effectiveTree) : null}</div>
      {openWindows.map(w => {
        const panel = panelMap.get(w.panelId)
        if (!panel) return null
        return (
          <FloatingWindow
            key={w.id}
            id={w.id}
            title={panel.title}
            open={w.open}
            defaultRect={w.rect}
            boundsRef={rootRef}
            scope={scopeId}
            minimizable
            maximizable
            onOpenChange={open => {
              if (!open) restoreFloatingPanel(w.panelId)
            }}
            onDock={side => dockFloatingPanel(w.panelId, side)}
            onLayoutCommit={rect => commitWindowRect(w.id, rect)}
          >
            {panel.content}
          </FloatingWindow>
        )
      })}
      {popouts.map(p => {
        const panel = panelMap.get(p.panelId)
        if (!panel) return null
        return (
          <Fragment key={`popout-${p.panelId}`}>
            {createPortal(
              <div
                className="wii-dock-popout-shell"
                data-wii-popout-panel={p.panelId}
                style={{ display: 'grid', gridTemplateRows: 'auto 1fr', height: '100vh' }}
              >
                <div
                  data-wii-popout-header=""
                  draggable
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '6px 10px',
                    borderBottom: '1px solid var(--wii-border)',
                    background: 'var(--wii-surface-subtle, var(--wii-surface))',
                    cursor: 'grab',
                  }}
                  onDragStart={e => {
                    dragPanelIdRef.current = p.panelId
                    if (e.dataTransfer) {
                      e.dataTransfer.setData(
                        CROSS_WINDOW_DOCK_MIME,
                        JSON.stringify({ panelId: p.panelId, source: 'popout' }),
                      )
                      e.dataTransfer.setData('text/plain', p.panelId)
                      e.dataTransfer.effectAllowed = 'move'
                    }
                  }}
                  onDragEnd={() => {
                    dragPanelIdRef.current = null
                    setDropTarget(null)
                  }}
                >
                  <strong style={{ fontSize: 12 }}>{panel.title}</strong>
                  <button
                    type="button"
                    data-popout-reclaim=""
                    onClick={() => reclaimPopout(p.panelId)}
                    style={{
                      fontSize: 12,
                      padding: '2px 8px',
                      borderRadius: 6,
                      border: '1px solid var(--wii-border)',
                      background: 'var(--wii-surface)',
                      color: 'inherit',
                      cursor: 'pointer',
                    }}
                  >
                    {text('reclaimPopoutPanel')}
                  </button>
                </div>
                <div style={{ minHeight: 0, overflow: 'auto' }}>{panel.content}</div>
              </div>,
              p.container,
            )}
          </Fragment>
        )
      })}
    </div>
  )
}
