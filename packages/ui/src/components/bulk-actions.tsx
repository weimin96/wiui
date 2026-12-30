import { useState } from 'react'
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
  const [busy, setBusy] = useState(false)
  const [lastAction, setLastAction] = useState<BulkActionDef | null>(null)
  const [outcomes, setOutcomes] = useState<BulkActionOutcome[]>([])

  const run = async (action: BulkActionDef, ids: string[], mergePrevious = false) => {
    if (ids.length === 0 || busy) return
    setBusy(true)
    setLastAction(action)
    try {
      const result = await action.onExecute(ids)
      setOutcomes(prev => {
        if (!mergePrevious) return result
        const map = new Map(prev.map(o => [o.id, o]))
        for (const item of result) map.set(item.id, item)
        return Array.from(map.values())
      })
    } finally {
      setBusy(false)
    }
  }

  const failed = outcomes.filter(o => o.status === 'failed')
  const succeeded = outcomes.filter(o => o.status === 'success').length
  const skipped = outcomes.filter(o => o.status === 'skipped').length

  if (selectedIds.length === 0 && outcomes.length === 0) return null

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
                loading={busy && lastAction?.id === action.id}
                onClick={() => void run(action, selectedIds, false)}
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

      {outcomes.length > 0 && (
        <div className="wii-bulk-report" role="status" aria-live="polite">
          <div className="wii-bulk-report-head">
            <span data-testid="bulk-summary">
              批量结果（共 {outcomes.length} 项）：成功 {succeeded}，跳过 {skipped}，失败 {failed.length}
            </span>
            {failed.length > 0 && lastAction && (
              <Button
                size="xs"
                variant="primary"
                loading={busy}
                onClick={() =>
                  void run(
                    lastAction,
                    failed.map(f => f.id),
                    true,
                  )
                }
              >
                仅重试失败项 ({failed.length})
              </Button>
            )}
          </div>
          <ul className="wii-upload-list">
            {outcomes.map(o => (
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
