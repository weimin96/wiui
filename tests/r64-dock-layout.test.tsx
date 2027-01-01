import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createRef, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  closeFloatingWindow,
  collectDockGroups,
  collectDockedPanelIds,
  computeDockDropZone,
  createDockTree,
  createWindowManagerState,
  dockPanelInTree,
  openFloatingWindow,
  parseDockTree,
  reconcileDockTree,
  removePanelFromTree,
  resizeDockSplit,
  serializeDockTree,
  setActiveDockPanel,
  setFloatingWindowRect,
  tileFloatingWindows,
  cascadeFloatingWindows,
  type DockNode,
  type DockTree,
} from '@weimin96/wiui-interaction'
import { UIProvider } from '@weimin96/wiui'
import {
  DockLayout,
  type DockLayoutHandle,
  type DockPanelDef,
} from '../packages/ui/src/components/dock-layout.js'

function assertValidTree(root: DockTree) {
  const panels: string[] = []
  const groups = collectDockGroups(root)
  for (const group of groups) {
    const unique = new Set(group.panelIds)
    expect(unique.size).toBe(group.panelIds.length)
    for (const id of group.panelIds) {
      expect(panels.includes(id)).toBe(false)
      panels.push(id)
    }
    if (group.panelIds.length > 0) {
      expect(group.activePanelId && group.panelIds.includes(group.activePanelId)).toBe(true)
    }
  }

  const walk = (node: DockNode) => {
    if (node.type === 'split') {
      expect(node.children.length).toBeGreaterThanOrEqual(2)
      expect(node.sizes.length).toBe(node.children.length)
      for (const s of node.sizes) {
        expect(Number.isFinite(s)).toBe(true)
        expect(s).toBeGreaterThan(0)
      }
      expect(node.sizes.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
      for (const child of node.children) {
        if (child.type === 'split') {
          expect(child.direction).not.toBe(node.direction)
        }
        walk(child)
      }
    }
  }
  if (root) walk(root)
  return groups
}

function samplePanels(): DockPanelDef[] {
  return [
    {
      id: 'p1',
      title: 'Alpha',
      content: (
        <div data-testid="body-p1">
          <input data-testid="input-p1" defaultValue="" />
          Alpha body
        </div>
      ),
    },
    {
      id: 'p2',
      title: 'Beta',
      closable: true,
      content: <div data-testid="body-p2">Beta body</div>,
    },
    {
      id: 'p3',
      title: 'Gamma',
      content: <div data-testid="body-p3">Gamma body</div>,
    },
  ]
}

function renderDock(ui: ReactNode, rtl = false) {
  return render(
    <UIProvider locale={rtl ? 'ar-SA' : 'zh-CN'} dir={rtl ? 'rtl' : 'ltr'}>
      {ui}
    </UIProvider>,
  )
}

describe('pure dock tree engine', () => {
  it('creates a deduplicated base group and keeps panel identities unique through center/side/edge docking', () => {
    const base = createDockTree(['a', 'b', 'a', ''])
    expect(base).toEqual({ type: 'group', id: 'group-0', panelIds: ['a', 'b'], activePanelId: 'a' })

    const center = dockPanelInTree(base, 'a', { type: 'group', groupId: 'group-0', side: 'center' })
    assertValidTree(center)
    expect(collectDockedPanelIds(center).sort()).toEqual(['a', 'b'])

    let tree: DockTree = createDockTree(['a', 'b', 'c', 'd'])
    const g0 = collectDockGroups(tree)[0]!.id
    tree = dockPanelInTree(tree, 'b', { type: 'group', groupId: g0, side: 'left' }, 0.3)
    assertValidTree(tree)
    expect(tree?.type).toBe('split')
    if (tree?.type === 'split') {
      expect(tree.direction).toBe('row')
      expect(tree.sizes[0]).toBeCloseTo(0.3)
      expect(tree.sizes[1]).toBeCloseTo(0.7)
    }

    // Move a to root right edge, c to bottom edge, then d to center of the group containing b.
    tree = dockPanelInTree(tree, 'a', { type: 'edge', side: 'right' })
    tree = dockPanelInTree(tree, 'c', { type: 'edge', side: 'bottom' }, 0.2)
    const groups = collectDockGroups(tree)
    const targetGroup = groups.find(g => g.panelIds.includes('b'))!.id
    tree = dockPanelInTree(tree, 'd', { type: 'group', groupId: targetGroup, side: 'top' }, 0.35)
    assertValidTree(tree)
    expect(collectDockedPanelIds(tree).sort()).toEqual(['a', 'b', 'c', 'd'])

    // Verify repeated edge insertions flatten into a single split of matching direction.
    let edgeTree: DockTree = createDockTree(['x', 'y', 'z'])
    for (const id of ['x', 'y']) {
      edgeTree = dockPanelInTree(edgeTree, id, { type: 'edge', side: 'left' })
      assertValidTree(edgeTree)
    }
    expect(edgeTree?.type).toBe('split')
    if (edgeTree?.type === 'split') {
      expect(edgeTree.direction).toBe('row')
      expect(edgeTree.children.some(c => c.type === 'split' && c.direction === 'row')).toBe(false)
    }
  })

  it('never loses a panel when docking to its own group center or edge, and clamps ratio', () => {
    const single = createDockTree(['only'])
    const gid = collectDockGroups(single)[0]!.id

    const selfCenter = dockPanelInTree(single, 'only', { type: 'group', groupId: gid, side: 'center' })
    assertValidTree(selfCenter)
    expect(collectDockedPanelIds(selfCenter)).toEqual(['only'])

    const selfEdge = dockPanelInTree(single, 'only', { type: 'group', groupId: gid, side: 'right' }, 0.99)
    assertValidTree(selfEdge)
    expect(collectDockedPanelIds(selfEdge)).toEqual(['only'])

    const multi = createDockTree(['a', 'b', 'c'])
    const multiCenter = dockPanelInTree(multi, 'b', { type: 'group', groupId: gid, side: 'center' })
    assertValidTree(multiCenter)
    expect(collectDockedPanelIds(multiCenter).sort()).toEqual(['a', 'b', 'c'])

    const lowRatio = dockPanelInTree(single, 'only', { type: 'group', groupId: gid, side: 'bottom' }, 0.001)
    if (lowRatio?.type === 'split') expect(Math.min(...lowRatio.sizes)).toBeCloseTo(0.1)
    const nanRatio = dockPanelInTree(single, 'only', { type: 'edge', side: 'left' }, Number.NaN)
    if (nanRatio?.type === 'split') expect(nanRatio.sizes[0]).toBeCloseTo(0.25)

    const missingGroup = dockPanelInTree(single, 'only', { type: 'group', groupId: 'nope', side: 'center' })
    assertValidTree(missingGroup)
    expect(collectDockedPanelIds(missingGroup)).toEqual(['only'])
  })

  it('removes, activates, resizes with pair preservation and clamps, and reconciles panel lists', () => {
    let tree: DockTree = createDockTree(['a', 'b', 'c'])
    const gid = collectDockGroups(tree)[0]!.id
    tree = dockPanelInTree(tree, 'b', { type: 'group', groupId: gid, side: 'left' }, 0.25)
    tree = dockPanelInTree(tree, 'c', { type: 'edge', side: 'top' }, 0.2)
    assertValidTree(tree)

    const removed = removePanelFromTree(tree, 'b')
    assertValidTree(removed)
    expect(collectDockedPanelIds(removed).sort()).toEqual(['a', 'c'])
    expect(removePanelFromTree(removePanelFromTree(removed, 'a'), 'c')).toBeNull()
    // removePanelFromTree on nonexistent id is a no-op for membership
    expect(collectDockedPanelIds(removePanelFromTree(removed, 'missing')).sort()).toEqual(['a', 'c'])

    const groups = collectDockGroups(tree)
    const lastGroup = groups[groups.length - 1]!
    const activated = setActiveDockPanel(tree, lastGroup.id, lastGroup.panelIds[0]!)
    expect(collectDockGroups(activated).find(g => g.id === lastGroup.id)?.activePanelId).toBe(lastGroup.panelIds[0])
    const unchangedActive = setActiveDockPanel(tree, lastGroup.id, 'not-in-group')
    expect(collectDockGroups(unchangedActive).find(g => g.id === lastGroup.id)?.activePanelId).toBe(lastGroup.activePanelId)

    // Resize pair share & clamps
    const rowRoot: DockTree = {
      type: 'split',
      id: 'split-main',
      direction: 'row',
      children: [
        { type: 'group', id: 'g-a', panelIds: ['a'], activePanelId: 'a' },
        { type: 'group', id: 'g-b', panelIds: ['b'], activePanelId: 'b' },
        { type: 'group', id: 'g-c', panelIds: ['c'], activePanelId: 'c' },
      ],
      sizes: [0.3, 0.3, 0.4],
    }
    const resized = resizeDockSplit(rowRoot, 'split-main', 0, 0.9, 0.1)
    expect(resized?.type).toBe('split')
    if (resized?.type === 'split') {
      // pairSum = 0.6, left share clamped to <= 0.9 -> 0.54, right 0.06
      expect(resized.sizes[0]! + resized.sizes[1]!).toBeCloseTo(0.6, 10)
      expect(resized.sizes[0]! / (resized.sizes[0]! + resized.sizes[1]!)).toBeCloseTo(0.9, 10)
      expect(resized.sizes[2]).toBeCloseTo(0.4, 10)
      expect(resized.sizes.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
    }
    const minClamped = resizeDockSplit(rowRoot, 'split-main', 0, -5, 0.01)
    if (minClamped?.type === 'split') {
      // minPairShare clamped to >= 0.05
      const pairSum = minClamped.sizes[0]! + minClamped.sizes[1]!
      expect(minClamped.sizes[0]! / pairSum).toBeCloseTo(0.05, 10)
    }
    expect(resizeDockSplit(rowRoot, 'split-main', 5, 0.5)).toBe(rowRoot)

    // Reconcile: drop stale, dedup, repair active, append new ids to last group, never null
    const messy: DockTree = {
      type: 'split',
      id: 's',
      direction: 'row',
      children: [
        { type: 'group', id: 'g1', panelIds: ['keep', 'dup', 'stale'], activePanelId: 'stale' },
        { type: 'group', id: 'g2', panelIds: ['dup', 'ghost'], activePanelId: null },
      ],
      sizes: [2, 3],
    }
    const reconciled = reconcileDockTree(messy, ['keep', 'dup', 'fresh1', 'fresh2'])
    assertValidTree(reconciled)
    expect(collectDockedPanelIds(reconciled)).toEqual(['keep', 'dup', 'fresh1', 'fresh2'])
    const lastAfter = collectDockGroups(reconciled).at(-1)!.panelIds
    expect(lastAfter).toContain('fresh1')
    expect(lastAfter).toContain('fresh2')
    expect(reconcileDockTree(null, [])).toEqual({
      type: 'group',
      id: 'group-0',
      panelIds: [],
      activePanelId: null,
    })
  })

  it('serializes and safely parses dock trees without throwing on corrupt payloads', () => {
    const tree = dockPanelInTree(createDockTree(['a', 'b', 'c']), 'b', { type: 'edge', side: 'bottom' })
    const raw = serializeDockTree(tree)
    expect(JSON.parse(raw).schemaVersion).toBe(1)
    expect(parseDockTree(raw)).toEqual(tree)

    expect(parseDockTree('{not-json')).toBeNull()
    expect(parseDockTree('')).toBeNull()
    expect(parseDockTree(null)).toBeNull()
    expect(parseDockTree(42)).toBeNull()
    expect(parseDockTree({ schemaVersion: 99, tree })).toBeNull()
    expect(parseDockTree({ schemaVersion: 1 })).toBeNull()
    expect(
      parseDockTree({
        schemaVersion: 1,
        tree: {
          type: 'split',
          id: 's',
          direction: 'row',
          children: [
            { type: 'group', id: 'g1', panelIds: ['a'], activePanelId: 'a' },
            { type: 'group', id: 'g2', panelIds: ['b'], activePanelId: 'b' },
          ],
          sizes: [Number.NaN, 1],
        },
      }),
    ).toBeNull()
    expect(
      parseDockTree({
        schemaVersion: 1,
        tree: {
          type: 'split',
          id: 's',
          direction: 'diagonal',
          children: [],
          sizes: [],
        },
      }),
    ).toBeNull()

    // Non-unit sizes get normalized when parsing without validPanelIds; with validPanelIds it reconciles.
    const denorm = JSON.stringify({
      schemaVersion: 1,
      tree: {
        type: 'split',
        id: 's',
        direction: 'row',
        children: [
          { type: 'group', id: 'g1', panelIds: ['a', 'stale'], activePanelId: 'stale' },
          { type: 'group', id: 'g2', panelIds: ['b'], activePanelId: 'b' },
        ],
        sizes: [1, 1],
      },
    })
    const normalized = parseDockTree(denorm)
    expect(normalized?.type).toBe('split')
    if (normalized?.type === 'split') expect(normalized.sizes[0]).toBeCloseTo(0.5)
    const reconciled = parseDockTree(denorm, ['a', 'b', 'new'])
    assertValidTree(reconciled)
    expect(collectDockedPanelIds(reconciled).sort()).toEqual(['a', 'b', 'new'])
  })

  it('computes deterministic mutually exclusive drop zones for edges, corners and center', () => {
    const rect = { left: 0, top: 0, width: 400, height: 300 }
    expect(computeDockDropZone(20, 150, rect)).toBe('left')
    expect(computeDockDropZone(380, 150, rect)).toBe('right')
    expect(computeDockDropZone(200, 20, rect)).toBe('top')
    expect(computeDockDropZone(200, 280, rect)).toBe('bottom')
    expect(computeDockDropZone(200, 150, rect)).toBe('center')
    expect(computeDockDropZone(10, 10, rect)).toBe('left')
    expect(computeDockDropZone(390, 10, rect)).toBe('right')
    expect(computeDockDropZone(10, 290, rect)).toBe('left')
    expect(computeDockDropZone(390, 290, rect)).toBe('right')
    // Exact tie at origin resolves deterministically (never crashes)
    expect(computeDockDropZone(0, 0, rect)).toBe('left')
    expect(computeDockDropZone(0, 0, rect, 0.01)).toBe('left')
    expect(computeDockDropZone(200, 150, { left: 0, top: 0, width: 0, height: 0 })).toBe('center')
  })
})

describe('pure window manager', () => {
  const bounds = { width: 800, height: 600 }

  it('creates filtered states, opens cascaded windows, updates by id and closes idempotently', () => {
    const filtered = createWindowManagerState([
      { id: 'ok', panelId: 'p1', rect: { x: 1, y: 2, width: 200, height: 150 }, open: true },
      { id: 'bad', panelId: 'p2', rect: { x: 0, y: 0, width: 0, height: 100 }, open: true },
    ])
    expect(filtered.windows.map(w => w.id)).toEqual(['ok'])

    let state = createWindowManagerState()
    state = openFloatingWindow(state, { id: 'w1', panelId: 'p1' }, bounds)
    state = openFloatingWindow(state, { id: 'w2', panelId: 'p2' }, bounds)
    expect(state.windows.length).toBe(2)
    expect(state.windows[0]!.rect.width).toBe(320)
    expect(state.windows[0]!.rect.height).toBe(220)
    expect(state.windows[1]!.rect.x).toBeGreaterThan(state.windows[0]!.rect.x)
    expect(state.windows[1]!.rect.y).toBeGreaterThan(state.windows[0]!.rect.y)
    for (const w of state.windows) {
      expect(w.open).toBe(true)
      expect(w.rect.x).toBeGreaterThanOrEqual(0)
      expect(w.rect.y).toBeGreaterThanOrEqual(0)
      expect(w.rect.y + w.rect.height).toBeLessThanOrEqual(bounds.height)
    }

    // Re-opening same id updates without duplicating
    state = openFloatingWindow(state, { id: 'w1', panelId: 'p1', rect: { x: 500, y: 450, width: 250, height: 200 } }, bounds)
    expect(state.windows.length).toBe(2)
    const w1 = state.windows.find(w => w.id === 'w1')!
    expect(w1.rect.x).toBeLessThanOrEqual(bounds.width - w1.rect.width)
    expect(w1.rect.y).toBeLessThanOrEqual(bounds.height - Math.min(40, w1.rect.height))

    state = closeFloatingWindow(state, 'w2')
    expect(state.windows.length).toBe(1)
    expect(closeFloatingWindow(state, 'w2').windows.length).toBe(1)

    // Small bounds adaptation
    const tiny = openFloatingWindow(createWindowManagerState(), { id: 't', panelId: 'p1' }, { width: 180, height: 100 })
    expect(tiny.windows[0]!.rect.width).toBeLessThanOrEqual(180)
    expect(tiny.windows[0]!.rect.height).toBeLessThanOrEqual(100)
  })

  it('clamps window rect size/position, cascades within bounds and tiles without overlap', () => {
    const base = {
      windows: [{ id: 'w', panelId: 'p', rect: { x: 0, y: 0, width: 200, height: 150 }, open: true }],
    }
    const clamped = setFloatingWindowRect(base, 'w', { x: 9999, y: 9999, width: 10, height: -5 }, bounds)
    expect(clamped.windows[0]!.rect.width).toBe(80)
    expect(clamped.windows[0]!.rect.height).toBe(80)
    expect(clamped.windows[0]!.rect.x).toBe(bounds.width - 80)
    expect(clamped.windows[0]!.rect.y).toBeLessThanOrEqual(bounds.height - 40)

    // Cascade many windows: all stay within bounds and use modulo wrap rather than saturating corner
    const many = createWindowManagerState(
      Array.from({ length: 30 }, (_, i) => ({
        id: `w${i}`,
        panelId: `p${i}`,
        rect: { x: 0, y: 0, width: 100, height: 100 },
        open: true,
      })),
    )
    const cBounds = { width: 640, height: 420 }
    const cascaded = cascadeFloatingWindows(many, cBounds)
    expect(cascaded.windows.length).toBe(30)
    expect(new Set(cascaded.windows.map(w => w.rect.x)).size).toBeGreaterThan(5)
    for (const w of cascaded.windows) {
      expect(w.rect.x).toBeGreaterThanOrEqual(0)
      expect(w.rect.y).toBeGreaterThanOrEqual(0)
      expect(w.rect.x + w.rect.width).toBeLessThanOrEqual(cBounds.width)
      expect(w.rect.y + w.rect.height).toBeLessThanOrEqual(cBounds.height)
    }

    // Tile 7 windows into 3 columns (ceil(sqrt(7)) = 3) covering full bounds without overlap
    const tBounds = { width: 901, height: 601 }
    const seven = { windows: many.windows.slice(0, 7) }
    const tiled = tileFloatingWindows(seven, tBounds)
    const n = tiled.windows.length
    const cols = Math.ceil(Math.sqrt(n))
    expect(cols).toBe(3)
    expect(tiled.windows).toHaveLength(n)
    for (let i = 0; i < n; i++) {
      const r = tiled.windows[i]!.rect
      expect(r.width).toBeGreaterThan(0)
      expect(r.height).toBeGreaterThan(0)
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.y).toBeGreaterThanOrEqual(0)
      expect(r.x + r.width).toBeLessThanOrEqual(tBounds.width + 1e-6)
      expect(r.y + r.height).toBeLessThanOrEqual(tBounds.height + 1e-6)
      for (let j = i + 1; j < n; j++) {
        const o = tiled.windows[j]!.rect
        const overlapX = Math.min(r.x + r.width, o.x + o.width) - Math.max(r.x, o.x)
        const overlapY = Math.min(r.y + r.height, o.y + o.height) - Math.max(r.y, o.y)
        expect(Math.min(overlapX, overlapY)).toBeLessThanOrEqual(1e-6)
      }
    }
    // Full 3x3 grid covers bounds area exactly; partial last row leaves remaining grid slots empty.
    const nine = { windows: many.windows.slice(0, 9) }
    const fullTiled = tileFloatingWindows(nine, tBounds)
    const totalArea = fullTiled.windows.reduce((sum, w) => sum + w.rect.width * w.rect.height, 0)
    expect(totalArea).toBeCloseTo(tBounds.width * tBounds.height, 4)
    // Explicit columns argument
    const explicit = tileFloatingWindows(seven, tBounds, 4)
    expect(explicit.windows[0]!.rect.width).toBeCloseTo(tBounds.width / 4, 8)
  })
})

describe('DockLayout component', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it('renders tabs/tablist/tabpanel semantics and preserves inactive panel DOM + draft state via hidden', () => {
    renderDock(<DockLayout panels={samplePanels()} />)

    expect(screen.getByRole('region', { name: '停靠面板布局' })).toBeInTheDocument()
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map(t => t.textContent)).toEqual(['Alpha', 'Beta', 'Gamma'])
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false')

    const panelEls = screen.getAllByRole('tabpanel', { hidden: true })
    expect(panelEls.length).toBe(3)
    expect(panelEls[0]).not.toHaveAttribute('hidden')
    expect(panelEls[1]).toHaveAttribute('hidden')

    // Type a draft into Alpha input, switch to Beta, then back to Alpha: value preserved
    const input = screen.getByTestId('input-p1') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'draft-123' } })
    fireEvent.click(tabs[1]!)
    expect(screen.getByTestId('input-p1')).toBe(input)
    expect(input.closest('[role="tabpanel"]')).toHaveAttribute('hidden')
    expect(screen.getByTestId('body-p2').closest('[role="tabpanel"]')).not.toHaveAttribute('hidden')
    fireEvent.click(tabs[0]!)
    expect(input.value).toBe('draft-123')

    // Keyboard navigation on tabs (ArrowRight / End / Home)
    fireEvent.keyDown(tabs[0]!, { key: 'ArrowRight' })
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[1]).toHaveFocus()
    fireEvent.keyDown(tabs[1]!, { key: 'End' })
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(tabs[2]!, { key: 'Home' })
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
  })

  it('adjusts separator sizes via keyboard and RTL direction awareness', () => {
    const defaultLayout: DockNode = {
      type: 'split',
      id: 'root-split',
      direction: 'row',
      children: [
        { type: 'group', id: 'g-left', panelIds: ['p1'], activePanelId: 'p1' },
        { type: 'group', id: 'g-right', panelIds: ['p2'], activePanelId: 'p2' },
      ],
      sizes: [0.5, 0.5],
    }
    const onLayoutChange = vi.fn()
    const { unmount } = renderDock(
      <DockLayout panels={samplePanels()} defaultLayout={defaultLayout} onLayoutChange={onLayoutChange} />,
    )
    expect(document.querySelectorAll('.wii-dock-group').length).toBe(2)
    const sep = screen.getByRole('separator')
    expect(sep).toHaveAttribute('aria-orientation', 'vertical')
    expect(sep).toHaveAttribute('data-child-index', '0')
    expect(sep).toHaveAttribute('aria-valuenow', '50')

    fireEvent.keyDown(sep, { key: 'ArrowRight' })
    expect(sep).toHaveAttribute('aria-valuenow', '55')
    expect(onLayoutChange).toHaveBeenCalled()

    fireEvent.keyDown(sep, { key: 'End' })
    expect(sep).toHaveAttribute('aria-valuenow', '90')
    fireEvent.keyDown(sep, { key: 'Home' })
    expect(sep).toHaveAttribute('aria-valuenow', '10')
    unmount()

    // RTL row flex reverses visual order: ArrowRight moves separator rightwards -> child 0 (on right) shrinks
    renderDock(<DockLayout panels={samplePanels()} defaultLayout={defaultLayout} />, true)
    const rtlRoot = document.querySelector('[data-wii-dock-layout]') as HTMLElement
    expect(rtlRoot.getAttribute('dir')).toBe('rtl')
    const rtlSep = screen.getByRole('separator')
    fireEvent.keyDown(rtlSep, { key: 'ArrowRight' })
    expect(rtlSep).toHaveAttribute('aria-valuenow', '45')
  })

  it('docks via select left/right into new groups and floats a panel without duplicating its content', () => {
    const onPanelClose = vi.fn()
    renderDock(<DockLayout panels={samplePanels()} onPanelClose={onPanelClose} />)

    const firstSelect = () => document.querySelector('.wii-dock-actions') as HTMLSelectElement
    expect(firstSelect().value).toBe('')

    // Split active p1 to left of its group with ratio 0.3
    fireEvent.change(firstSelect(), { target: { value: 'left' } })
    expect(document.querySelectorAll('.wii-dock-group').length).toBe(2)
    expect(screen.getAllByRole('separator').length).toBe(1)

    // Float active panel of a group -> FloatingWindow appears, panel body rendered exactly once
    fireEvent.change(document.querySelectorAll('.wii-dock-actions')[1] as HTMLSelectElement, {
      target: { value: 'float' },
    })
    expect(document.querySelectorAll('[data-wii-floating-window]').length).toBe(1)
    // No dock tab for floated panel, and content exists once only
    expect(document.querySelectorAll('.wii-dock-tab[data-panel-id]').length).toBe(2)
    const floatedPanelId = document.querySelector('[data-wii-floating-window]')!.getAttribute('data-window-id')
    expect(document.querySelectorAll(`.wii-dock-tab[data-panel-id="${floatedPanelId}"]`).length).toBe(0)
    const allTabpanelBodies = screen.getAllByRole('tabpanel', { hidden: true })
    for (const tp of allTabpanelBodies) {
      expect(tp.getAttribute('data-panel-id')).not.toBe(floatedPanelId)
    }
    // Verify body content of floated panel is rendered once overall
    const floatWin = document.querySelector('[data-wii-floating-window]') as HTMLElement
    expect(floatWin.querySelectorAll('.wii-floating-body > *').length).toBe(1)
    expect(within(floatWin).getByText(/body/i)).toBeInTheDocument()

    // Non-closable check: if floated was p2 closable, restore & test close; else dock back and check close button
    fireEvent.click(within(floatWin).getByRole('button', { name: '复位' }))
    // Dock floating back via its built-in onDock('right') header button ("停靠")
    fireEvent.click(within(floatWin).getByRole('button', { name: '停靠' }))
    expect(document.querySelectorAll('[data-wii-floating-window]').length).toBe(0)
    expect(document.querySelectorAll('.wii-dock-tab[data-panel-id]').length).toBe(3)
    expect(onPanelClose).not.toHaveBeenCalled()
  })

  it('closes floating window by re-docking into the last group and closes closable tabs with onPanelClose', () => {
    const onPanelClose = vi.fn()

    // Float p1 via imperative handle to also verify ref API
    const ref = createRef<DockLayoutHandle>()
    renderDock(<DockLayout panels={samplePanels()} ref={ref} onPanelClose={onPanelClose} />)

    act(() => {
      ref.current!.floatPanel('p1')
    })
    expect(document.querySelectorAll('[data-wii-floating-window]').length).toBe(1)
    expect(document.querySelectorAll('.wii-dock-tab[data-panel-id="p1"]').length).toBe(0)
    expect(screen.getAllByTestId('body-p1').length).toBe(1)

    // Close floating window -> returns to dock groups, onPanelClose NOT fired
    fireEvent.click(screen.getByRole('button', { name: '关闭 Alpha' }))
    expect(document.querySelectorAll('[data-wii-floating-window]').length).toBe(0)
    expect(document.querySelectorAll('.wii-dock-tab[data-panel-id="p1"]').length).toBe(1)
    expect(screen.getAllByTestId('body-p1').length).toBe(1)
    expect(onPanelClose).not.toHaveBeenCalled()

    // Close p2 via tab close button (closable)
    const closeBtn = screen.getByRole('button', { name: '关闭 Beta' })
    fireEvent.click(closeBtn)
    expect(onPanelClose).toHaveBeenCalledTimes(1)
    expect(onPanelClose).toHaveBeenCalledWith('p2')
    expect(document.querySelectorAll('.wii-dock-tab[data-panel-id="p2"]').length).toBe(0)
    expect(screen.queryByTestId('body-p2')).toBeNull()

    // Close via select close option on p3? p3 not closable -> option absent. Verify non-closable select has no close.
    const groups = document.querySelectorAll('.wii-dock-group')
    const p1Select = groups[groups.length - 1]!.querySelector('.wii-dock-actions') as HTMLSelectElement
    expect(Array.from(p1Select.options).some(o => o.value === 'close')).toBe(false)

    // Imperative dockPanel moves p1 into target group bottom and getTree reflects it
    const tree = ref.current!.getTree()
    const targetGroupId = collectDockGroups(tree)[0]!.id
    act(() => {
      ref.current!.dockPanel('p1', targetGroupId, 'bottom')
    })
    expect(ref.current!.getTree()).toBeTruthy()
    assertValidTree(ref.current!.getTree())
  })

  it('supports HTML5 tab drag-and-drop with drop zone overlay and drop onto another group', () => {
    const defaultLayout: DockNode = {
      type: 'split',
      id: 's1',
      direction: 'row',
      children: [
        { type: 'group', id: 'ga', panelIds: ['p1'], activePanelId: 'p1' },
        { type: 'group', id: 'gb', panelIds: ['p2'], activePanelId: 'p2' },
      ],
      sizes: [0.5, 0.5],
    }
    renderDock(<DockLayout panels={samplePanels()} defaultLayout={defaultLayout} />)
    const groups = document.querySelectorAll('.wii-dock-group')
    const ga = groups[0] as HTMLElement
    const gb = groups[1] as HTMLElement

    vi.spyOn(ga, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, right: 200, bottom: 480, width: 200, height: 480, x: 0, y: 0,
      toJSON: () => ({}),
    })
    vi.spyOn(gb, 'getBoundingClientRect').mockReturnValue({
      left: 200, top: 0, right: 400, bottom: 480, width: 200, height: 480, x: 200, y: 0,
      toJSON: () => ({}),
    })

    const dataTransfer = {
      data: {} as Record<string, string>,
      setData(type: string, v: string) { this.data[type] = v },
      getData(type: string) { return this.data[type] ?? '' },
      dropEffect: 'move',
      effectAllowed: 'move',
    }

    const tabP1 = ga.querySelector('[role="tab"]') as HTMLButtonElement
    fireEvent.dragStart(tabP1, { dataTransfer })
    // Drag over left edge of group B (use MouseEvent init so jsdom carries clientX/clientY)
    const overEvt = new MouseEvent('dragover', { bubbles: true, cancelable: true, clientX: 210, clientY: 200 })
    Object.defineProperty(overEvt, 'dataTransfer', { value: dataTransfer })
    fireEvent(gb, overEvt)
    const overlay = document.querySelector('.wii-dock-drop-overlay')
    expect(overlay).not.toBeNull()
    expect(overlay).toHaveAttribute('data-drop-zone', 'left')

    const dropEvt = new MouseEvent('drop', { bubbles: true, cancelable: true, clientX: 210, clientY: 200 })
    Object.defineProperty(dropEvt, 'dataTransfer', { value: dataTransfer })
    fireEvent(gb, dropEvt)
    expect(document.querySelector('.wii-dock-drop-overlay')).toBeNull()
    // p1 docked to left edge of group B -> both still in tree, active panel in group B area is p1
    expect(document.querySelectorAll('.wii-dock-tab[data-panel-id="p1"]').length).toBe(1)
    const gbAfter = document.querySelector('[data-dock-group-id="gb"]') as HTMLElement
    expect(gbAfter.getAttribute('data-active-panel')).toBe('p2')
    // p1 is in a group adjacent to gb (split around target group)
    const p1Group = document.querySelector('.wii-dock-tab[data-panel-id="p1"]')!.closest('.wii-dock-group')!
    expect(p1Group.getAttribute('data-active-panel')).toBe('p1')
  })


  it('honors defaultFloatingPanels on mount without duplicating panel content in dock groups', () => {
    renderDock(
      <DockLayout
        panels={samplePanels()}
        defaultFloatingPanels={[{ panelId: 'p2', rect: { x: 40, y: 36, width: 300, height: 200 } }]}
      />,
    )
    const floats = document.querySelectorAll('[data-wii-floating-window]')
    expect(floats.length).toBe(1)
    expect(floats[0]!.getAttribute('data-window-id')).toBe('p2')
    expect(document.querySelectorAll('.wii-dock-tab[data-panel-id="p2"]').length).toBe(0)
    expect(document.querySelectorAll('.wii-dock-tab[data-panel-id="p1"]').length).toBe(1)
    expect(screen.getAllByTestId('body-p2').length).toBe(1)
    expect(screen.getAllByText('Beta body').length).toBe(1)
  })

  it('falls back safely on corrupt localStorage and restores valid persisted layout across remounts', () => {
    const key = 'wii-r64-dock-storage'
    window.localStorage.setItem(key, '{broken-json')
    const { unmount } = renderDock(<DockLayout panels={samplePanels()} storageKey={key} />)
    expect(document.querySelectorAll('.wii-dock-tab').length).toBe(3)
    unmount()

    window.localStorage.setItem(
      key,
      JSON.stringify({
        schemaVersion: 1,
        data: {
          tree: { type: 'split', id: 's', direction: 'row', children: [], sizes: [Number.NaN] },
          windows: 'not-array',
        },
      }),
    )
    const { unmount: unmount2 } = renderDock(<DockLayout panels={samplePanels()} storageKey={key} />)
    expect(document.querySelectorAll('.wii-dock-group').length).toBe(1)
    // Split left and activate Gamma -> persisted
    fireEvent.change(document.querySelector('.wii-dock-actions') as HTMLSelectElement, { target: { value: 'right' } })
    expect(document.querySelectorAll('.wii-dock-group').length).toBe(2)
    const savedRaw = JSON.parse(window.localStorage.getItem(key)!)
    expect(savedRaw.schemaVersion).toBe(1)
    expect(savedRaw.data.tree).toBeTruthy()
    expect(Array.isArray(savedRaw.data.windows)).toBe(true)
    unmount2()

    renderDock(<DockLayout panels={samplePanels()} storageKey={key} />)
    expect(document.querySelectorAll('.wii-dock-group').length).toBe(2)
    expect(screen.getAllByRole('separator').length).toBe(1)
  })

  it('reconciles panels prop additions/removals and renders under RTL locale', () => {
    function Controlled({ extra, removed }: { extra: boolean; removed: boolean }) {
      const list = samplePanels().filter(p => !(removed && p.id === 'p1'))
      if (extra) list.push({ id: 'p4', title: 'Delta', content: <div>Delta body</div> })
      return <DockLayout panels={list} />
    }
    const { rerender } = renderDock(<Controlled extra={false} removed={false} />, true)
    expect(document.querySelectorAll('.wii-dock-tab').length).toBe(3)
    rerender(
      <UIProvider locale="ar-SA" dir="rtl">
        <Controlled extra removed />
      </UIProvider>,
    )
    expect(document.querySelectorAll('.wii-dock-tab')).toHaveLength(3)
    const titles = Array.from(document.querySelectorAll('.wii-dock-tab')).map(t => t.textContent)
    expect(titles).toContain('Delta')
    expect(titles).not.toContain('Alpha')
    const root = document.querySelector('[data-wii-dock-layout]') as HTMLElement
    expect(root.getAttribute('dir')).toBe('rtl')
  })

  it('supports pointer dragging of separators when split geometry is available', () => {
    const defaultLayout: DockNode = {
      type: 'split',
      id: 'ps',
      direction: 'row',
      children: [
        { type: 'group', id: 'pa', panelIds: ['p1'], activePanelId: 'p1' },
        { type: 'group', id: 'pb', panelIds: ['p2'], activePanelId: 'p2' },
      ],
      sizes: [0.5, 0.5],
    }
    renderDock(<DockLayout panels={samplePanels()} defaultLayout={defaultLayout} />)
    const sep = screen.getByRole('separator')
    const splitEl = sep.parentElement as HTMLElement
    vi.spyOn(splitEl, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, right: 1000, bottom: 480, width: 1000, height: 480, x: 0, y: 0,
      toJSON: () => ({}),
    })
    expect(sep).toHaveAttribute('aria-valuenow', '50')
    fireEvent.pointerDown(sep, { button: 0, pointerId: 7, clientX: 500 })
    fireEvent.pointerMove(window, { pointerId: 7, clientX: 700 })
    fireEvent.pointerUp(window, { pointerId: 7, clientX: 700 })
    expect(sep.getAttribute('aria-valuenow')).not.toBe('50')
    expect(Number(sep.getAttribute('aria-valuenow'))).toBeGreaterThan(50)
  })
})
