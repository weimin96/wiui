import { useRef, useState } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'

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
  action: BulkActionDef
  targetIds: readonly string[]
  status: 'running' | 'completed' | 'failed'
  outcomes: BulkActionOutcome[]
  error?: string
}

export type BulkActionsProps = {
  selectedIds: string[]
  actions: BulkActionDef[]
  onClearSelection?: () => void
  className?: string
}

export function BulkActions({
  selectedIds,
  actions,
  onClearSelection,
  className,
}: BulkActionsProps) {
  const [activeRun, setActiveRun] = useState<BatchRun | null>(null)
  const seqRef = useRef(0)

  const busy = activeRun?.status === 'running'

  const executeRun = async (
    action: BulkActionDef,
    ids: readonly string[],
    previousOutcomes?: BulkActionOutcome[],
  ) => {
    if (ids.length === 0 || busy) return
    const runId = `batch-${++seqRef.current}`
    const targetIds = [...ids]
    setActiveRun({
      id: runId,
      action,
      targetIds,
      status: 'running',
      outcomes: previousOutcomes ?? [],
    })

    try {
      const result = await action.onExecute(targetIds)
      setActiveRun(prev => {
        if (!prev || prev.id !== runId) return prev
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
      const message = err instanceof Error ? err.message : '批量执行异常'
      setActiveRun(prev => {
        if (!prev || prev.id !== runId) return prev
        return {
          ...prev,
          status: 'failed',
          outcomes: previousOutcomes ?? [],
          error: message,
        }
      })
    }
  }

  const failedOutcomes = activeRun?.status === 'completed'
    ? activeRun.outcomes.filter(o => o.status === 'failed')
    : []
  const succeeded = activeRun?.outcomes.filter(o => o.status === 'success').length ?? 0
  const skipped = activeRun?.outcomes.filter(o => o.status === 'skipped').length ?? 0

  if (selectedIds.length === 0 && !activeRun) return null

  return (
    <div className={cn('wii-bulk-actions', className)} data-wii-bulk-actions="">
      {selectedIds.length > 0 && (
        <div className="wii-bulk-bar">
          <span>已选 {selectedIds.length} 项</span>
          <div className="wii-bulk-btns">
            {actions.map(action => (
              <Button
                key={action.id}
                size="sm"
                variant={action.variant ?? 'outline'}
                loading={busy && activeRun?.action.id === action.id}
                onClick={() => void executeRun(action, selectedIds)}
              >
                {action.label}
              </Button>
            ))}
            {onClearSelection && (
              <Button size="sm" variant="ghost" onClick={onClearSelection}>
                取消选择
              </Button>
            )}
          </div>
        </div>
      )}

      {activeRun && activeRun.status === 'failed' && (
        <div className="wii-bulk-report" role="alert" data-testid="bulk-error">
          <div className="wii-bulk-report-head">
            <span>
              「{activeRun.action.label}」执行失败：{activeRun.error ?? '请求异常'}
            </span>
            <Button
              size="xs"
              variant="primary"
              loading={busy}
              onClick={() => {
                const fresh = actions.find(a => a.id === activeRun.action.id) ?? activeRun.action
                void executeRun(fresh, activeRun.targetIds)
              }}
            >
              重试「{activeRun.action.label}」({activeRun.targetIds.length})
            </Button>
          </div>
        </div>
      )}

      {activeRun && activeRun.outcomes.length > 0 && activeRun.status !== 'failed' && (
        <div className="wii-bulk-report" role="status" aria-live="polite">
          <div className="wii-bulk-report-head">
            <span data-testid="bulk-summary">
              批量结果（共 {activeRun.outcomes.length} 项）：成功 {succeeded}，跳过 {skipped}，失败 {failedOutcomes.length}
            </span>
            {failedOutcomes.length > 0 && (
              <Button
                size="xs"
                variant="primary"
                loading={busy}
                onClick={() => {
                  const fresh = actions.find(a => a.id === activeRun.action.id) ?? activeRun.action
                  void executeRun(
                    fresh,
                    failedOutcomes.map(f => f.id),
                    activeRun.outcomes,
                  )
                }}
              >
                仅重试失败项 ({failedOutcomes.length})
              </Button>
            )}
          </div>
          <ul className="wii-upload-list">
            {activeRun.outcomes.map(o => (
              <li key={o.id} className="wii-upload-item" data-status={o.status}>
                <span>{o.label ?? o.id}</span>
                <span className="wii-upload-item-meta">
                  {o.status === 'success' && '成功'}
                  {o.status === 'skipped' && `跳过${o.reason ? `：${o.reason}` : ''}`}
                  {o.status === 'failed' && `失败${o.reason ? `：${o.reason}` : ''}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
