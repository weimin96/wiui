import { describe, expect, it } from 'vitest'
import { createUndoRedoHistory } from '@weimin96/wiui-interaction'

type Patch = { values: Record<string, number> }
const mergeNumbers = (
  prev: { label: string; before: Patch; after: Patch },
  next: { label: string; before: Patch; after: Patch },
) => ({
  label: next.label,
  before: prev.before,
  after: { values: { ...prev.after.values, ...next.after.values } },
})

describe('shared UndoRedoHistory', () => {
  it('applies before/after patches across undo and redo and clears redo on new push', () => {
    const history = createUndoRedoHistory<Patch>({ limit: 3 })
    expect(history.canUndo()).toBe(false)
    expect(history.undo()).toBeNull()
    history.push({ label: 'a', before: { values: { a: 1 } }, after: { values: { a: 2 } } })
    history.push({ label: 'b', before: { values: { b: 1 } }, after: { values: { b: 2 } } })
    expect(history.canUndo()).toBe(true)
    expect(history.undo()?.patch).toEqual({ values: { b: 1 } })
    expect(history.canRedo()).toBe(true)
    expect(history.redo()?.patch).toEqual({ values: { b: 2 } })
    expect(history.undo()?.patch).toEqual({ values: { b: 1 } })
    // New push clears the redo branch.
    history.push({ label: 'c', before: { values: { c: 0 } }, after: { values: { c: 9 } } })
    expect(history.canRedo()).toBe(false)
    expect(history.size()).toEqual({ past: 2, future: 0 })
  })

  it('coalesces bursts by key and time window while keeping original before state', () => {
    const history = createUndoRedoHistory<Patch>({ merge: mergeNumbers })
    history.push({ label: 's1', before: { values: { x: 10 } }, after: { values: { x: 12 } }, coalesceKey: 'field:x' }, { now: 100, coalesceMs: 500 })
    const second = history.push({ label: 's2', before: { values: { x: 12 } }, after: { values: { x: 15 } }, coalesceKey: 'field:x' }, { now: 300, coalesceMs: 500 })
    expect(second.merged).toBe(true)
    expect(history.size()).toEqual({ past: 1, future: 0 })
    expect(history.undo()?.patch).toEqual({ values: { x: 10 } })
    expect(history.redo()?.patch).toEqual({ values: { x: 15 } })

    // Expired window or different key starts a fresh transaction.
    history.push({ label: 's3', before: { values: { x: 15 } }, after: { values: { x: 20 } }, coalesceKey: 'field:x' }, { now: 2000, coalesceMs: 500 })
    expect(history.size()).toEqual({ past: 2, future: 0 })
  })

  it('trims oldest entries beyond the configured limit', () => {
    const history = createUndoRedoHistory<number>({ limit: 2 })
    for (let i = 1; i <= 5; i++) history.push({ label: String(i), before: i - 1, after: i })
    expect(history.size()).toEqual({ past: 2, future: 0 })
    expect(history.undo()?.patch).toBe(4)
    expect(history.undo()?.patch).toBe(3)
    expect(history.canUndo()).toBe(false)
  })
})
