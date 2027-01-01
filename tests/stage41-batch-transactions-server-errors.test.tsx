import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  applyGridBatchTransaction,
  Form,
  Input,
  revertGridBatchTransaction,
  useFormState,
  type GridBatchChangeProposal,
  type GridBatchColumnContract,
} from '@weimin96/wiui'

type DemoRow = { id: string; name: string; budget: number; locked: string }

const COLUMNS: GridBatchColumnContract<DemoRow>[] = [
  { id: 'name', editable: true, validate: v => (String(v ?? '').trim() ? undefined : 'Name required') },
  { id: 'budget', editable: true, validate: v => (Number(v) >= 0 ? undefined : 'Must be >= 0') },
  { id: 'locked', editable: false },
]

function ServerErrorTrigger() {
  const form = useFormState()
  return (
    <button
      type="button"
      onClick={() =>
        form.setServerErrors(
          { email: 'Email already taken', username: 'Reserved handle' },
          { focusFirst: true, formMessage: 'Server rejected submission' },
        )
      }
    >
      Apply Server Errors
    </button>
  )
}

describe('Stage 41 — Unified Grid Batch Transactions & Form Server Error Mapping', () => {
  it('supports selective approval, validation, conflict detection, atomic rollback, and safe undo', () => {
    const rows: DemoRow[] = [
      { id: 'r1', name: 'Alpha', budget: 100, locked: 'sys' },
      { id: 'r2', name: 'Beta', budget: 200, locked: 'sys' },
      { id: 'r3', name: 'Gamma', budget: 300, locked: 'sys' },
    ]

    const proposals: GridBatchChangeProposal[] = [
      { id: 'p1', rowId: 'r1', columnId: 'budget', expectedBefore: 100, after: 150, approved: true },
      { id: 'p2', rowId: 'r2', columnId: 'budget', expectedBefore: 200, after: 250, approved: false }, // user unchecked
      { id: 'p3', rowId: 'r3', columnId: 'budget', expectedBefore: 300, after: -10, approved: true }, // invalid
      { id: 'p4', rowId: 'r1', columnId: 'locked', expectedBefore: 'sys', after: 'hack', approved: true }, // readonly
      { id: 'p5', rowId: 'r2', columnId: 'name', expectedBefore: 'STALE', after: 'Beta2', approved: true }, // conflict
    ]

    // Atomic mode rejects the entire batch because approved items failed
    const atomicResult = applyGridBatchTransaction(rows, COLUMNS, proposals, { atomic: true })
    expect(atomicResult.committed).toBe(false)
    expect(atomicResult.nextRows[0]?.budget).toBe(100)

    // Partial approval mode commits valid approved changes and reports exact rejection codes
    const partial = applyGridBatchTransaction(rows, COLUMNS, proposals)
    expect(partial.committed).toBe(true)
    expect(partial.applied).toHaveLength(1)
    expect(partial.nextRows[0]?.budget).toBe(150)
    expect(partial.nextRows[1]?.budget).toBe(200)
    expect(partial.rejected.map(r => r.code)).toEqual(['unapproved', 'invalid', 'readonly', 'conflict'])

    // Undo succeeds when untouched
    const undone = revertGridBatchTransaction(partial.nextRows, COLUMNS, partial.undoPatch)
    expect(undone.conflicts).toHaveLength(0)
    expect(undone.nextRows[0]?.budget).toBe(100)

    // Undo detects external concurrent edit and refuses to overwrite
    const externallyEdited = partial.nextRows.map(r => (r.id === 'r1' ? { ...r, budget: 999 } : r))
    const conflictedUndo = revertGridBatchTransaction(externallyEdited, COLUMNS, partial.undoPatch)
    expect(conflictedUndo.conflicts).toHaveLength(1)
    expect(conflictedUndo.conflicts[0]?.code).toBe('conflict')
    expect(conflictedUndo.nextRows[0]?.budget).toBe(999)
  })

  it('maps server-side validation errors to Form fields and focuses the first errored field', () => {
    render(
      <Form.Root defaultValues={{ email: '', username: '' }} onSubmit={() => {}}>
        <Form.Field name="email" label="Email">
          <Input aria-label="Email" />
        </Form.Field>
        <Form.Field name="username" label="Username">
          <Input aria-label="Username" />
        </Form.Field>
        <ServerErrorTrigger />
      </Form.Root>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Apply Server Errors' }))

    expect(screen.getByText('Email already taken')).toBeTruthy()
    expect(screen.getByText('Reserved handle')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Email'))
  })
})
