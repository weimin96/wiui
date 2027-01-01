/**
 * Pure undo/redo transaction history with bounded stack and optional burst coalescing.
 * Callers store serializable before/after patches; the stack never mutates caller state.
 */
export type UndoRedoTransaction<TPatch> = {
  label: string
  /** Patch applied when undoing back across this transaction. */
  before: TPatch
  /** Patch applied when redoing forward across this transaction. */
  after: TPatch
  /** Consecutive transactions with the same key can coalesce into one undo step. */
  coalesceKey?: string
}

export type UndoRedoHistoryOptions<TPatch> = {
  /** Maximum past transactions retained (default 100, minimum 1). */
  limit?: number
  /** Merges two consecutive transactions sharing coalesceKey within coalesceMs. */
  merge?: (previous: UndoRedoTransaction<TPatch>, next: UndoRedoTransaction<TPatch>) => UndoRedoTransaction<TPatch>
}

export type UndoRedoHistory<TPatch> = {
  /** Records a committed transaction and clears the redo branch. */
  push: (transaction: UndoRedoTransaction<TPatch>, options?: { now?: number; coalesceMs?: number }) => { merged: boolean }
  /** Moves one transaction from past to future and returns its `before` patch (null when empty). */
  undo: () => { label: string; patch: TPatch } | null
  /** Moves one transaction from future to past and returns its `after` patch (null when empty). */
  redo: () => { label: string; patch: TPatch } | null
  canUndo: () => boolean
  canRedo: () => boolean
  size: () => { past: number; future: number }
  clear: () => void
}

export function createUndoRedoHistory<TPatch>(options: UndoRedoHistoryOptions<TPatch> = {}): UndoRedoHistory<TPatch> {
  const limit = Number.isFinite(options.limit) ? Math.max(1, Math.floor(options.limit!)) : 100
  const merge = options.merge
  let past: Array<UndoRedoTransaction<TPatch>> = []
  let future: Array<UndoRedoTransaction<TPatch>> = []
  let lastPushedAt = Number.NEGATIVE_INFINITY

  return {
    push(transaction, pushOptions = {}) {
      const now = typeof pushOptions.now === 'number' && Number.isFinite(pushOptions.now) ? pushOptions.now : Date.now()
      const coalesceMs = Number.isFinite(pushOptions.coalesceMs) ? Math.max(0, pushOptions.coalesceMs!) : 0
      const top = past[past.length - 1]
      const canMerge =
        Boolean(merge) &&
        coalesceMs > 0 &&
        transaction.coalesceKey !== undefined &&
        top?.coalesceKey !== undefined &&
        top.coalesceKey === transaction.coalesceKey &&
        now - lastPushedAt <= coalesceMs

      if (canMerge && merge && top) {
        past = [...past.slice(0, -1), merge(top, transaction)]
      } else {
        past = [...past, transaction]
      }
      lastPushedAt = now
      future = []
      if (past.length > limit) past = past.slice(past.length - limit)
      return { merged: Boolean(canMerge) }
    },

    undo() {
      const tx = past[past.length - 1]
      if (!tx) return null
      past = past.slice(0, -1)
      future = [...future, tx]
      return { label: tx.label, patch: tx.before }
    },

    redo() {
      const tx = future[future.length - 1]
      if (!tx) return null
      future = future.slice(0, -1)
      past = [...past, tx]
      return { label: tx.label, patch: tx.after }
    },

    canUndo() {
      return past.length > 0
    },

    canRedo() {
      return future.length > 0
    },

    size() {
      return { past: past.length, future: future.length }
    },

    clear() {
      past = []
      future = []
      lastPushedAt = Number.NEGATIVE_INFINITY
    },
  }
}
