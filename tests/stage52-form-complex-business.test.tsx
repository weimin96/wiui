import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Form, Input, useFormField, useFormState } from '@weimin96/wiui'

function PartialSubmitControls({ onPartial }: { onPartial: (vals: Record<string, unknown>) => void }) {
  const form = useFormState()
  return (
    <button
      type="button"
      onClick={() => {
        void form.submitFields(['step1Name'], vals => onPartial(vals))
      }}
    >
      Submit Step 1 Only
    </button>
  )
}

function ConflictControls({
  onResolved,
}: {
  onResolved: (res: { mergedValues: Record<string, unknown>; preservedDirtyFields: string[] }) => void
}) {
  const form = useFormState()
  return (
    <>
      <button
        type="button"
        onClick={() => {
          const res = form.resolveSaveConflict(
            { title: 'Server Title', owner: 'Server Owner', note: 'Server Note' },
            'merge-dirty',
          )
          onResolved(res)
        }}
      >
        Merge Dirty With Server
      </button>
      <button
        type="button"
        onClick={() => {
          const res = form.resolveSaveConflict(
            { title: 'Server Title', owner: 'Server Owner', note: 'Server Note' },
            'accept-server',
          )
          onResolved(res)
        }}
      >
        Accept Server
      </button>
    </>
  )
}

function IsolatedField({ name, onRender }: { name: string; onRender: (name: string) => void }) {
  onRender(name)
  const field = useFormField<string>(name)
  return (
    <input
      aria-label={name}
      value={field.value ?? ''}
      onChange={e => field.onChange(e.target.value)}
    />
  )
}

describe('Stage 52 — Form complex business scenarios (partial submit, conflict recovery, async race, 100-field isolation)', () => {
  it('validates and submits only selected fields via submitFields even when other sections are invalid', async () => {
    const onPartial = vi.fn()
    render(
      <Form.Root defaultValues={{ step1Name: 'Ada', step2Required: '' }} onSubmit={() => {}}>
        <Form.Field
          name="step1Name"
          label="Step 1"
          validate={v => (String(v ?? '').trim() ? undefined : 'Step 1 required')}
        >
          <Input aria-label="Step 1" />
        </Form.Field>
        <Form.Field
          name="step2Required"
          label="Step 2"
          validate={v => (String(v ?? '').trim() ? undefined : 'Step 2 required')}
        >
          <Input aria-label="Step 2" />
        </Form.Field>
        <PartialSubmitControls onPartial={onPartial} />
      </Form.Root>,
    )

    // Step 2 is invalid, yet submitting only Step 1 succeeds with a clean partial payload
    fireEvent.click(screen.getByRole('button', { name: 'Submit Step 1 Only' }))
    await waitFor(() => {
      expect(onPartial).toHaveBeenCalledWith({ step1Name: 'Ada' })
    })
  })

  it('recovers from async save conflicts by merging fresh server fields while preserving dirty user edits', () => {
    const onResolved = vi.fn()
    render(
      <Form.Root
        defaultValues={{ title: 'Initial Title', owner: 'Initial Owner', note: 'Initial Note' }}
        onSubmit={() => {}}
      >
        <Form.Field name="title" label="Title">
          {field => (
            <Input
              aria-label="Title"
              value={String(field.value ?? '')}
              onChange={e => field.onChange(e.target.value)}
            />
          )}
        </Form.Field>
        <Form.Field name="owner" label="Owner">
          {field => (
            <Input
              aria-label="Owner"
              value={String(field.value ?? '')}
              onChange={e => field.onChange(e.target.value)}
            />
          )}
        </Form.Field>
        <Form.Field name="note" label="Note">
          {field => (
            <Input
              aria-label="Note"
              value={String(field.value ?? '')}
              onChange={e => field.onChange(e.target.value)}
            />
          )}
        </Form.Field>
        <ConflictControls onResolved={onResolved} />
      </Form.Root>,
    )

    // User edits only 'title' (dirty); 'owner' and 'note' remain clean
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'My Local Title' } })
    fireEvent.click(screen.getByRole('button', { name: 'Merge Dirty With Server' }))

    expect(onResolved).toHaveBeenLastCalledWith({
      mergedValues: {
        title: 'My Local Title',
        owner: 'Server Owner',
        note: 'Server Note',
      },
      preservedDirtyFields: ['title'],
    })

    // Accepting server overwrites even dirty fields
    fireEvent.click(screen.getByRole('button', { name: 'Accept Server' }))
    expect(onResolved).toHaveBeenLastCalledWith({
      mergedValues: {
        title: 'Server Title',
        owner: 'Server Owner',
        note: 'Server Note',
      },
      preservedDirtyFields: [],
    })
  })

  it('discards stale out-of-order async field validation results (race condition protection)', async () => {
    const resolvers: Array<(err: string | undefined) => void> = []
    const asyncValidator = vi.fn(
      () =>
        new Promise<string | undefined>(resolve => {
          resolvers.push(resolve)
        }),
    )

    render(
      <Form.Root defaultValues={{ handle: '' }} validateOn="change" onSubmit={() => {}}>
        <Form.Field name="handle" label="Handle" validate={asyncValidator}>
          {field => (
            <Input
              aria-label="Handle"
              value={String(field.value ?? '')}
              onChange={e => field.onChange(e.target.value)}
            />
          )}
        </Form.Field>
      </Form.Root>,
    )

    const input = screen.getByLabelText('Handle')
    fireEvent.change(input, { target: { value: 'first' } })
    fireEvent.change(input, { target: { value: 'second' } })
    expect(resolvers.length).toBeGreaterThanOrEqual(2)

    // Resolve the SECOND (latest) request first as valid
    await act(async () => {
      resolvers[resolvers.length - 1]!(undefined)
    })
    // Then resolve the FIRST (stale) request with an error -> must be ignored!
    await act(async () => {
      resolvers[0]!('Stale error from first request')
    })

    expect(screen.queryByText('Stale error from first request')).toBeNull()
  })

  it('isolates per-field subscriptions in a 100-field dynamic form so editing field_0 does not re-render field_99', () => {
    const counts = new Map<string, number>()
    const onRender = (name: string) => counts.set(name, (counts.get(name) ?? 0) + 1)
    const defaults: Record<string, string> = {}
    const names: string[] = []
    for (let i = 0; i < 100; i += 1) {
      const k = `field_${i}`
      names.push(k)
      defaults[k] = ''
    }

    render(
      <Form.Root defaultValues={defaults} onSubmit={() => {}}>
        {names.map(n => (
          <IsolatedField key={n} name={n} onRender={onRender} />
        ))}
      </Form.Root>,
    )

    const f0Before = counts.get('field_0') ?? 0
    const f99Before = counts.get('field_99') ?? 0

    fireEvent.change(screen.getByLabelText('field_0'), { target: { value: 'updated' } })

    expect(counts.get('field_0')).toBeGreaterThan(f0Before)
    expect(counts.get('field_99')).toBe(f99Before)
  })
})
