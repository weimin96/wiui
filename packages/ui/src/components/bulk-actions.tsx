import { useEffect, useRef, useState } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type BulkActionOutcome = {
  id: string
  label?: string
  status: 'success' | 'skipped' | 'failed'
  reason?: string
}

export type BulkActionDef = {
  id: string
  label: string
  variant?: 'primary' | 'secondary' | 'outline' | 'danger'
  onExecute: (ids: string[]) => Promise<BulkActionOutcome[]>
}

export type BatchRun = {
  id: string
  scopeKey?: string | number
  action: BulkActionDef
  targetIds: readonly string[]
  status: 'running' | 'completed' | 'failed'
  outcomes: BulkActionOutcome[]
  error?: string
}

export type BulkActionsProps = {
  scopeKey?: string | number
  selectedIds: string[]
  actions: BulkActionDef[]
  onClearSelection?: () => void
  className?: string
}

export function BulkActions({
  scopeKey,
  selectedIds,
  actions,
  onClearSelection,
  className,
}: BulkActionsProps) {
  const text = useText()
  const [activeRun, setActiveRun] = useState<BatchRun | null>(null)
  const seqRef = useRef(0)
  const scopeRef = useRef(scopeKey)
  useEffect(() => {
    scopeRef.current = scopeKey
  }, [scopeKey])

  // Invalidate any historical run when business scope changes so retries never cross datasets
  const currentRun = activeRun && activeRun.scopeKey === scopeKey ? activeRun : null
  const busy = currentRun?.status === 'running'

  const executeRun = async (
    action: BulkActionDef,
    ids: readonly string[],
    previousOutcomes?: BulkActionOutcome[],
  ) => {
    if (ids.length === 0 || busy) return
    const runId = `batch-${++seqRef.current}`
    const runScope = scopeKey
    const targetIds = [...ids]
    setActiveRun({
      id: runId,
      scopeKey: runScope,
      action,
      targetIds,
      status: 'running',
      outcomes: previousOutcomes ?? [],
    })

    try {
      const result = await action.onExecute(targetIds)
      setActiveRun(prev => {
        if (!prev || prev.id !== runId || scopeRef.current !== runScope) return prev
        const merged = previousOutcomes
          ? (() => {
              const map = new Map(previousOutcomes.map(o => [o.id, o]))
              for (const item of result) map.set(item.id, item)
              return Array.from(map.values())
            })()
          : result
        return {
          ...prev,
          status: 'completed',
          outcomes: merged,
          error: undefined,
        }
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : text('bulkError')
      setActiveRun(prev => {
        if (!prev || prev.id !== runId || scopeRef.current !== runScope) return prev
        return {
          ...prev,
          status: 'failed',
          outcomes: previousOutcomes ?? [],
          error: message,
        }
      })
    }
  }

  const failedOutcomes = currentRun?.status === 'completed'
    ? currentRun.outcomes.filter(o => o.status === 'failed')
    : []
  const succeeded = currentRun?.outcomes.filter(o => o.status === 'success').length ?? 0
  const skipped = currentRun?.outcomes.filter(o => o.status === 'skipped').length ?? 0
  // Only allow retrying if the action STILL exists in the current actions list (never call removed actions!)
  const retryableAction = currentRun ? actions.find(a => a.id === currentRun.action.id) : undefined

  if (selectedIds.length === 0 && !currentRun) return null

  return (
    <div className={cn('wii-bulk-actions', className)} data-wii-bulk-actions="">
      {selectedIds.length > 0 && (
        <div className="wii-bulk-bar">
          <span>{text.plural('selectionCount', selectedIds.length, selectedIds.length)}</span>
          <div className="wii-bulk-btns">
            {actions.map(action => (
              <Button
                key={action.id}
                size="sm"
                variant={action.variant ?? 'outline'}
                loading={busy && currentRun?.action.id === action.id}
                onClick={() => void executeRun(action, selectedIds)}
              >
                {action.label}
              </Button>
            ))}
            {onClearSelection && (
              <Button size="sm" variant="ghost" onClick={onClearSelection}>
                {text('clearSelectionPlain')}
              </Button>
            )}
          </div>
        </div>
      )}

      {currentRun && currentRun.status === 'failed' && (
        <div className="wii-bulk-report" role="alert" data-testid="bulk-error">
          <div className="wii-bulk-report-head">
            <span>
              {text('bulkActionFailed', currentRun.action.label, currentRun.error ?? text('requestError'))}
            </span>
            {retryableAction && (
              <Button
                size="xs"
                variant="primary"
                loading={busy}
                onClick={() => void executeRun(retryableAction, currentRun.targetIds)}
              >
                {text('retryNamed', retryableAction.label, currentRun.targetIds.length)}
              </Button>
            )}
          </div>
        </div>
      )}

      {currentRun && currentRun.outcomes.length > 0 && currentRun.status !== 'failed' && (
        <div className="wii-bulk-report" role="status" aria-live="polite">
          <div className="wii-bulk-report-head">
            <span data-testid="bulk-summary">
              {text('bulkSummary', currentRun.outcomes.length, succeeded, skipped, failedOutcomes.length)}
            </span>
            {failedOutcomes.length > 0 && retryableAction && (
              <Button
                size="xs"
                variant="primary"
                loading={busy}
                onClick={() =>
                  void executeRun(
                    retryableAction,
                    failedOutcomes.map(f => f.id),
                    currentRun.outcomes,
                  )
                }
              >
                {text('retryFailedOnly', failedOutcomes.length)}
              </Button>
            )}
          </div>
          <ul className="wii-upload-list">
            {currentRun.outcomes.map(o => (
              <li key={o.id} className="wii-upload-item" data-status={o.status}>
                <span>{o.label ?? o.id}</span>
                <span className="wii-upload-item-meta">
                  {o.status === 'success' && text('statusSuccess')}
                  {o.status === 'skipped' && (o.reason ? text('skippedWithReason', o.reason) : text('statusSkipped'))}
                  {o.status === 'failed' && (o.reason ? text('failedWithReason', o.reason) : text('statusFailed'))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
