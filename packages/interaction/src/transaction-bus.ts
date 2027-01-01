/**
 * Unified undoable transaction bus for coordinating human edits, workspace layout
 * mutations, and AI-proposed changes in a single reviewable history timeline.
 */

export type TransactionSource = 'user' | 'ai' | 'system'

export type TransactionInput = {
  id?: string
  label: string
  source: TransactionSource
  domain: string
  apply: () => void
  revert: () => void
}

export type TransactionEntry = {
  id: string
  label: string
  source: TransactionSource
  domain: string
  timestamp: number
}

export type TransactionBus = {
  execute(tx: TransactionInput): TransactionEntry
  undo(): TransactionEntry | null
  redo(): TransactionEntry | null
  canUndo(): boolean
  canRedo(): boolean
  getEntries(): ReadonlyArray<TransactionEntry>
  getCursor(): number
  clear(): void
  subscribe(listener: () => void): () => void
}

type StoredTransaction = {
  entry: TransactionEntry
  apply: () => void
  revert: () => void
}

export function createTransactionBus(options?: { maxEntries?: number }): TransactionBus {
  const maxEntries = Math.max(1, options?.maxEntries ?? 200)
  let stack: StoredTransaction[] = []
  let cursor = -1
  let seq = 1
  const listeners = new Set<() => void>()

  const notify = () => {
    for (const listener of [...listeners]) listener()
  }

  return {
    execute(tx) {
      tx.apply()
      const entry: TransactionEntry = {
        id: tx.id ?? `tx-${seq++}`,
        label: tx.label,
        source: tx.source,
        domain: tx.domain,
        timestamp: Date.now(),
      }
      // Drop any undone redo branch
      const nextStack = stack.slice(0, cursor + 1)
      nextStack.push({ entry, apply: tx.apply, revert: tx.revert })
      if (nextStack.length > maxEntries) {
        nextStack.splice(0, nextStack.length - maxEntries)
      }
      stack = nextStack
      cursor = stack.length - 1
      notify()
      return entry
    },

    undo() {
      if (cursor < 0) return null
      const target = stack[cursor]
      if (!target) return null
      target.revert()
      cursor -= 1
      notify()
      return target.entry
    },

    redo() {
      if (cursor + 1 >= stack.length) return null
      const target = stack[cursor + 1]
      if (!target) return null
      target.apply()
      cursor += 1
      notify()
      return target.entry
    },

    canUndo() {
      return cursor >= 0
    },

    canRedo() {
      return cursor + 1 < stack.length
    },

    getEntries() {
      return stack.map(item => item.entry)
    },

    getCursor() {
      return cursor
    },

    clear() {
      if (stack.length === 0 && cursor === -1) return
      stack = []
      cursor = -1
      notify()
    },

    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
