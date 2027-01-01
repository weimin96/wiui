import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  ChangeReview,
  createFilterGroup,
  filterRowsByGroup,
  QueryBuilder,
  RunInspector,
  UIProvider,
  type ChangeReviewItem,
  type FilterGroup,
} from '../packages/ui/src/index.js'

describe('Stage 10: QueryBuilder (P0)', () => {
  it('builds recursive AND/OR rules, toggles rule enablement, and filters rows', () => {
    const rows = [
      { id: '1', name: 'DataGrid', latency: 14 },
      { id: '2', name: 'DockLayout', latency: 18 },
      { id: '3', name: 'Button', latency: 4 },
    ]

    function Harness() {
      const [group, setGroup] = useState<FilterGroup>(() => createFilterGroup('and', []))
      const matched = filterRowsByGroup(rows, group)
      return (
        <div>
          <QueryBuilder
            fields={[
              { id: 'name', label: 'Name', type: 'text' },
              { id: 'latency', label: 'Latency', type: 'number' },
            ]}
            value={group}
            onChange={setGroup}
          />
          <span data-testid="matched-count">{matched.length}</span>
        </div>
      )
    }

    render(
      <UIProvider>
        <Harness />
      </UIProvider>,
    )

    expect(screen.getByTestId('matched-count').textContent).toBe('3')

    // Add a rule and filter by "Data"
    fireEvent.click(screen.getByRole('button', { name: 'Add rule' }))
    fireEvent.change(screen.getByLabelText('Rule 1 value'), { target: { value: 'Data' } })
    expect(screen.getByTestId('matched-count').textContent).toBe('1')

    // Disable rule -> all 3 rows match again
    fireEvent.click(screen.getByLabelText('Toggle rule 1'))
    expect(screen.getByTestId('matched-count').textContent).toBe('3')

    // Add nested group
    fireEvent.click(screen.getByRole('button', { name: 'Add group' }))
    expect(document.querySelectorAll('[data-wii-query-group]').length).toBe(2)
  })
})

describe('Stage 10: RunInspector (P0)', () => {
  it('filters steps by status and inspects selected step I/O and errors', () => {
    const steps = [
      { id: 's1', title: 'Read workspace', kind: 'tool' as const, status: 'completed' as const, durationMs: 42, output: '3 files' },
      { id: 's2', title: 'Run typecheck', kind: 'tool' as const, status: 'failed' as const, durationMs: 120, error: 'TS2322 in grid.tsx' },
    ]

    render(
      <UIProvider>
        <RunInspector title="Agent Run #42" steps={steps} totalTokens={1840} />
      </UIProvider>,
    )

    expect(screen.getByText('2 steps')).toBeInTheDocument()
    expect(screen.getByText('162ms')).toBeInTheDocument()
    expect(screen.getByText('1840 tok')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Failed' }))
    expect(screen.getByRole('alert')).toHaveTextContent('TS2322 in grid.tsx')
  })
})

describe('Stage 10: ChangeReview (P0)', () => {
  it('switches modified files, dispatches per-file decisions, and supports batch accept all', () => {
    const onDecision = vi.fn()
    const onBatchDecision = vi.fn()
    const changes: ChangeReviewItem[] = [
      { id: 'f1', fileName: 'data-grid.tsx', summary: 'Row identity fix', status: 'pending', before: 'row: i', after: 'rowId: r.id' },
      { id: 'f2', fileName: 'form.tsx', summary: 'Dirty field guard', status: 'pending', before: 'reset()', after: 'reset(v, { keepDirtyValues: true })' },
    ]

    render(
      <UIProvider>
        <ChangeReview
          changes={changes}
          onDecision={onDecision}
          onBatchDecision={onBatchDecision}
        />
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('option', { name: /form\.tsx/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Accept' }))
    expect(onDecision).toHaveBeenCalledWith('f2', 'accepted')

    fireEvent.click(screen.getByRole('button', { name: 'Accept all' }))
    expect(onBatchDecision).toHaveBeenCalledWith('accepted')
  })
})
