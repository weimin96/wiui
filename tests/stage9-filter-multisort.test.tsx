import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  countActiveFilterRules,
  createFilterGroup,
  DataTable,
  filterRowsByGroup,
  UIProvider,
  type DataTableColumn,
  type SortEntry,
} from '../packages/ui/src/index.js'
import { DataStudio } from '../registry/blocks/DataStudio.js'

describe('Stage 9: Structured FilterEngine (AND/OR recursive rules)', () => {
  const records = [
    { id: '1', name: 'DataGrid', team: 'Data', latency: 14, active: true },
    { id: '2', name: 'StreamingMarkdown', team: 'AI', latency: 9, active: true },
    { id: '3', name: 'DockLayout', team: 'Workspace', latency: 18, active: true },
    { id: '4', name: 'LegacyModal', team: 'Core', latency: 32, active: false },
  ]

  it('evaluates nested AND/OR groups, numeric operators, in, and skips disabled rules', () => {
    const group = createFilterGroup('and', [
      { id: 'r1', field: 'active', operator: 'eq', value: 'true' },
      createFilterGroup(
        'or',
        [
          { id: 'r2', field: 'latency', operator: 'lt', value: 10 },
          { id: 'r3', field: 'team', operator: 'in', value: ['Data', 'Workspace'] },
        ],
        'nested',
      ),
      { id: 'r4', field: 'name', operator: 'eq', value: 'NO_MATCH', enabled: false },
    ])

    expect(countActiveFilterRules(group)).toBe(3)
    const matched = filterRowsByGroup(records, group)
    expect(matched.map(r => r.id)).toEqual(['1', '2', '3'])
  })
})

describe('Stage 9: DataTable multi-column priority sorting', () => {
  type Row = { id: string; group: string; score: number }
  const rows: Row[] = [
    { id: 'a', group: 'B', score: 20 },
    { id: 'b', group: 'A', score: 30 },
    { id: 'c', group: 'A', score: 10 },
    { id: 'd', group: 'B', score: 5 },
  ]
  const columns: DataTableColumn<Row>[] = [
    { id: 'group', header: '分组', sortable: true, sortValue: r => r.group, cell: r => r.group },
    { id: 'score', header: '分数', sortable: true, sortValue: r => r.score, cell: r => `${r.id}:${r.score}` },
  ]

  it('sorts by primary column then breaks ties by Shift+Click secondary column with priority badges', () => {
    const onSortsChange = vi.fn()
    const { container } = render(
      <UIProvider>
        <DataTable
          rows={rows}
          columns={columns}
          getRowKey={r => r.id}
          multiSort
          onSortsChange={onSortsChange}
          pagination={false}
          selectable={false}
        />
      </UIProvider>,
    )

    const groupBtn = screen.getByRole('button', { name: '分组' })
    const scoreBtn = screen.getByRole('button', { name: '分数' })

    // Primary sort: group asc
    fireEvent.click(groupBtn)
    // Secondary sort via Shift+Click: score asc
    fireEvent.click(scoreBtn, { shiftKey: true })

    const lastSorts = onSortsChange.mock.calls.at(-1)?.[0] as SortEntry[]
    expect(lastSorts).toEqual([
      { columnId: 'group', direction: 'asc' },
      { columnId: 'score', direction: 'asc' },
    ])

    // Priority order badges 1 & 2 rendered
    expect(container.querySelector('[data-sort-order="1"]')).not.toBeNull()
    expect(container.querySelector('[data-sort-order="2"]')).not.toBeNull()

    // Expected order: (A,10)=c, (A,30)=b, (B,5)=d, (B,20)=a
    const bodyCells = Array.from(container.querySelectorAll('tbody tr td:nth-child(2)')).map(td => td.textContent)
    expect(bodyCells).toEqual(['c:10', 'b:30', 'd:5', 'a:20'])

    // Shift+Click score again -> flips secondary sort to desc: (A,30)=b, (A,10)=c, (B,20)=a, (B,5)=d
    fireEvent.click(scoreBtn, { shiftKey: true })
    const descCells = Array.from(container.querySelectorAll('tbody tr td:nth-child(2)')).map(td => td.textContent)
    expect(descCells).toEqual(['b:30', 'c:10', 'a:20', 'd:5'])
  })
})

describe('Stage 9: DataStudio interactive condition builder', () => {
  it('adds a structured rule, filters rows live, toggles combinator, and resets cleanly', () => {
    render(
      <UIProvider>
        <DataStudio title="Query Studio" />
      </UIProvider>,
    )

    expect(screen.getByText('显示 5 / 5 行')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '添加条件' }))
    fireEvent.change(screen.getByLabelText('条件 1 值'), { target: { value: 'DataGrid' } })
    expect(screen.getByText('显示 1 / 5 行')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '满足全部 (AND)' }))
    expect(screen.getByRole('button', { name: '满足任一 (OR)' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '删除条件 1' }))
    expect(screen.getByText('显示 5 / 5 行')).toBeInTheDocument()
  })
})
