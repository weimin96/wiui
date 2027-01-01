import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createGridDataSource } from '@weimin96/wiui-interaction'
import {
  DataGrid,
  useDataGridServerDataSource,
  type DataGridColumn,
  type DataGridRow,
} from '@weimin96/wiui'

type TreeGridRow = DataGridRow & { subRows?: TreeGridRow[] }

function ServerGridHarness({
  fetchRange,
  startRow,
  endRow,
}: {
  fetchRange: ReturnType<typeof vi.fn>
  startRow: number
  endRow: number
}) {
  const ds = createGridDataSource<DataGridRow, { sort?: string }>({
    fetchRange: fetchRange as never,
    blockSize: 10,
  })
  const { rows, totalCount, loading, stats } = useDataGridServerDataSource(ds, {
    startRow,
    endRow,
    query: { sort: 'name:asc' },
  })
  return (
    <div>
      <span data-testid="server-meta">
        {loading ? 'loading' : `rows:${rows.length},total:${totalCount ?? 0},misses:${stats.cacheMisses}`}
      </span>
      <DataGrid
        rows={rows}
        columns={[{ id: 'name', header: 'Name', width: 160 }]}
        height={180}
        onRowsChange={() => {}}
      />
    </div>
  )
}

describe('Stage 47 — DataGrid multi-column sort, tree row expand, and server DataSource hook', () => {
  it('supports Shift+Click multi-column priority sorting with aria-sort and priority badges', () => {
    const columns: DataGridColumn[] = [
      { id: 'group', header: 'Group', width: 100, sortable: true },
      { id: 'score', header: 'Score', width: 100, sortable: true, type: 'number' },
    ]
    const rows: DataGridRow[] = [
      { id: '1', group: 'B', score: 10 },
      { id: '2', group: 'A', score: 30 },
      { id: '3', group: 'A', score: 10 },
      { id: '4', group: 'B', score: 20 },
    ]

    const { container } = render(
      <DataGrid rows={rows} columns={columns} height={220} onRowsChange={() => {}} />,
    )

    const groupHdr = screen.getByRole('columnheader', { name: /Group/ })
    const scoreHdr = screen.getByRole('columnheader', { name: /Score/ })

    // Primary sort: Group asc
    fireEvent.click(groupHdr)
    expect(groupHdr.getAttribute('aria-sort')).toBe('ascending')

    // Secondary sort: Shift+Click Score asc -> priority 1 on Group, priority 2 on Score
    fireEvent.click(scoreHdr, { shiftKey: true })
    expect(scoreHdr.getAttribute('aria-sort')).toBe('ascending')
    expect(groupHdr.textContent).toContain('↑1')
    expect(scoreHdr.textContent).toContain('↑2')

    const renderedScores = Array.from(container.querySelectorAll('[role="row"][aria-rowindex]')).map(
      r => r.querySelector('[data-col-index="1"]')?.textContent,
    )
    // A:10, A:30, B:10, B:20
    expect(renderedScores).toEqual(['10', '30', '10', '20'])

    // Shift+Click Score again -> desc (A:30, A:10, B:20, B:10)
    fireEvent.click(scoreHdr, { shiftKey: true })
    expect(scoreHdr.getAttribute('aria-sort')).toBe('descending')
    const descScores = Array.from(container.querySelectorAll('[role="row"][aria-rowindex]')).map(
      r => r.querySelector('[data-col-index="1"]')?.textContent,
    )
    expect(descScores).toEqual(['30', '10', '20', '10'])
  })

  it('supports tree row expand/collapse via getSubRows with indentation and aria-expanded', () => {
    const treeRows: TreeGridRow[] = [
      {
        id: 'eng',
        name: 'Engineering',
        subRows: [
          { id: 'fe', name: 'Frontend' },
          { id: 'be', name: 'Backend' },
        ],
      },
      { id: 'design', name: 'Design' },
    ]

    render(
      <DataGrid
        rows={treeRows}
        columns={[{ id: 'name', header: 'Team', width: 200 }]}
        getSubRows={r => (r as TreeGridRow).subRows}
        height={220}
        onRowsChange={() => {}}
      />,
    )

    expect(screen.getByText('Engineering')).toBeTruthy()
    expect(screen.getByText('Design')).toBeTruthy()
    expect(screen.queryByText('Frontend')).toBeNull()

    const toggle = screen.getByRole('button', { name: 'Expand row' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(toggle)

    expect(screen.getByText('Frontend')).toBeTruthy()
    expect(screen.getByText('Backend')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Collapse row' }).getAttribute('aria-expanded')).toBe('true')
  })

  it('binds GridDataSource into DataGrid via useDataGridServerDataSource', async () => {
    const fetchRange = vi.fn().mockResolvedValue({
      rows: [
        { id: 'srv-1', name: 'Server Row 1' },
        { id: 'srv-2', name: 'Server Row 2' },
      ],
      totalCount: 500,
    })

    render(<ServerGridHarness fetchRange={fetchRange} startRow={0} endRow={2} />)

    await waitFor(() => {
      expect(screen.getByTestId('server-meta').textContent).toBe('rows:2,total:500,misses:1')
    })
    expect(screen.getByText('Server Row 1')).toBeTruthy()
    expect(screen.getByText('Server Row 2')).toBeTruthy()
  })
})
