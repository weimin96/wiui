import { describe, expect, it } from 'vitest'
import {
  createUnifiedEditController,
  createWorkspaceLayoutStore,
  evaluateGridFormulas,
  groupGridRows,
  migrateDockLayout,
  pivotGridRows,
  serializeDockLayoutVersioned,
  type DockTree,
} from '@weimin96/wiui'

describe('Stage 32: Flagship Depth (Grouping, Pivot, Formulas, Dock Migrations, Unified Transactions)', () => {
  it('groupGridRows and pivotGridRows compute hierarchical summaries and pivot matrices', () => {
    const rows = [
      { id: '1', region: 'East', team: 'Core', revenue: 120 },
      { id: '2', region: 'East', team: 'AI', revenue: 280 },
      { id: '3', region: 'West', team: 'Core', revenue: 200 },
    ]
    const groups = groupGridRows(rows, ['region', 'team'], { revenue: 'sum' })
    expect(groups).toHaveLength(2)
    expect(groups[0]?.aggregates.revenue).toBe(400)
    expect(groups[0]?.children).toHaveLength(2)

    const pivot = pivotGridRows(rows, { rowKey: 'region', colKey: 'team', valueKey: 'revenue', agg: 'sum' })
    expect(pivot.columns).toEqual(['region', 'Core', 'AI'])
    expect(pivot.rows[0]).toEqual({ region: 'East', Core: 120, AI: 280 })
    expect(pivot.rows[1]).toEqual({ region: 'West', Core: 200, AI: 0 })
  })

  it('evaluateGridFormulas evaluates dependent formulas and safely guards cycles', () => {
    const rows = [{ id: '1', price: 25, qty: 4, discount: 10 }]
    const computed = evaluateGridFormulas(rows, {
      subtotal: '=price * qty',
      total: '=subtotal - discount',
      avgVal: '=AVG(price, discount)',
      cycleA: '=cycleB + 1',
      cycleB: '=cycleA + 1',
    })
    expect(computed[0]?.subtotal).toBe(100)
    expect(computed[0]?.total).toBe(90)
    expect(computed[0]?.avgVal).toBe(17.5)
    expect(typeof computed[0]?.cycleA).toBe('number')
  })

  it('DockLayout versioned migration and multi-workspace store manage independent layouts', () => {
    const treeV1: DockTree = {
      type: 'group',
      id: 'g1',
      panelIds: ['editor'],
      activePanelId: 'editor',
    }
    const serialized = serializeDockLayoutVersioned(treeV1, 1)
    const migrated = migrateDockLayout(serialized, 2, {
      1: tree =>
        tree && tree.type === 'group' ? { ...tree, panelIds: [...tree.panelIds, 'inspector'] } : tree,
    })
    expect(migrated.schemaVersion).toBe(2)
    expect(migrated.tree && migrated.tree.type === 'group' && migrated.tree.panelIds).toEqual(['editor', 'inspector'])

    const store = createWorkspaceLayoutStore({ ide: migrated.tree })
    expect(store.getActiveWorkspace()).toBe('ide')
    store.saveLayout('data', treeV1)
    expect(store.switchWorkspace('data')).toEqual(treeV1)
    expect(store.listWorkspaces()).toEqual(['ide', 'data'])
  })

  it('createUnifiedEditController validates, confirms, and undoes/redoes mixed human + AI edits', () => {
    let state = { title: 'Draft', count: 1 }
    const ctrl = createUnifiedEditController()

    const bad = ctrl.propose({
      id: 'p-bad',
      domain: 'form',
      source: 'ai',
      label: 'Invalid count',
      before: state.count,
      after: -5,
      validate: v => (v < 0 ? 'Must be non-negative' : null),
      apply: v => {
        state = { ...state, count: v }
      },
    })
    expect(bad.ok).toBe(false)
    expect(bad.error).toBe('Must be non-negative')

    ctrl.propose({
      id: 'p-ok',
      domain: 'property',
      source: 'ai',
      label: 'AI rename title',
      before: state.title,
      after: 'Release v1',
      apply: v => {
        state = { ...state, title: v }
      },
    })
    expect(ctrl.listPending()).toHaveLength(1)
    ctrl.confirm('p-ok')
    expect(state.title).toBe('Release v1')
    ctrl.undo()
    expect(state.title).toBe('Draft')
    ctrl.redo()
    expect(state.title).toBe('Release v1')
  })
})
