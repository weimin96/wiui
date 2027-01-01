import { createTransactionBus, type TransactionBus, type TransactionEntry, type TransactionSource } from '@weimin96/wiui-interaction'

export type UnifiedEditDomain = 'form' | 'grid' | 'property' | 'layout' | 'file'

export interface PendingChangeProposal<T = unknown> {
  id: string
  domain: UnifiedEditDomain
  source: TransactionSource
  label: string
  before: T
  after: T
  validate?: (after: T) => string | null
  apply: (value: T) => void
}

export interface UnifiedEditController {
  bus: TransactionBus
  propose: <T>(proposal: PendingChangeProposal<T>) => { ok: boolean; error?: string; id: string }
  listPending: () => PendingChangeProposal[]
  confirm: (proposalId: string) => TransactionEntry | null
  reject: (proposalId: string) => boolean
  confirmAll: () => TransactionEntry[]
  undo: () => TransactionEntry | null
  redo: () => TransactionEntry | null
}

/**
 * Unifies manual edits, batch pastes, and AI-proposed mutations across Form, DataGrid, PropertyGrid, and DockLayout
 * into a single preview -> validate -> confirm -> commit -> undo/redo transaction pipeline.
 */
export function createUnifiedEditController(bus: TransactionBus = createTransactionBus()): UnifiedEditController {
  const pending = new Map<string, PendingChangeProposal>()

  const propose = <T,>(proposal: PendingChangeProposal<T>) => {
    const error = proposal.validate?.(proposal.after) ?? null
    if (error) {
      return { ok: false, error, id: proposal.id }
    }
    pending.set(proposal.id, proposal as PendingChangeProposal)
    return { ok: true, id: proposal.id }
  }

  const confirm = (proposalId: string): TransactionEntry | null => {
    const item = pending.get(proposalId)
    if (!item) return null
    pending.delete(proposalId)
    return bus.execute({
      label: item.label,
      source: item.source,
      domain: item.domain,
      apply: () => item.apply(item.after),
      revert: () => item.apply(item.before),
    })
  }

  const reject = (proposalId: string): boolean => pending.delete(proposalId)

  const confirmAll = (): TransactionEntry[] => {
    const entries: TransactionEntry[] = []
    for (const id of Array.from(pending.keys())) {
      const entry = confirm(id)
      if (entry) entries.push(entry)
    }
    return entries
  }

  return {
    bus,
    propose,
    listPending: () => Array.from(pending.values()),
    confirm,
    reject,
    confirmAll,
    undo: () => bus.undo(),
    redo: () => bus.redo(),
  }
}
