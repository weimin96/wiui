import { useMemo, useState, type ComponentPropsWithRef } from 'react'
import { Button } from './button.js'
import { Checkbox } from './checkbox.js'
import { cn } from './cn.js'
import { Badge } from './display.js'
import { Empty } from './feedback.js'

export type ApprovalQueueRisk = 'low' | 'medium' | 'high'
export type ApprovalQueueStatus = 'pending' | 'approved' | 'denied'

export type ApprovalQueueItem = {
  id: string
  title: string
  target: string
  impact: string
  risk: ApprovalQueueRisk
  status: ApprovalQueueStatus
  actor?: string
}

export type ApprovalQueueProps = ComponentPropsWithRef<'section'> & {
  title?: string
  items: ApprovalQueueItem[]
  onDecision?: (id: string, decision: 'approved' | 'denied') => void
  onBatchDecision?: (ids: string[], decision: 'approved' | 'denied') => void
}

const RISK_FILTERS: Array<{ id: 'all' | ApprovalQueueRisk; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
]

export function ApprovalQueue({
  title = 'Approval Queue',
  items,
  onDecision,
  onBatchDecision,
  className,
  ...props
}: ApprovalQueueProps) {
  const [riskFilter, setRiskFilter] = useState<'all' | ApprovalQueueRisk>('all')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())

  const filtered = useMemo(
    () => (riskFilter === 'all' ? items : items.filter(i => i.risk === riskFilter)),
    [items, riskFilter],
  )
  const pendingItems = useMemo(() => filtered.filter(i => i.status === 'pending'), [filtered])
  const selectedPendingIds = useMemo(
    () => pendingItems.filter(i => selectedIds.has(i.id)).map(i => i.id),
    [pendingItems, selectedIds],
  )

  const toggleItem = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleBatch = (decision: 'approved' | 'denied') => {
    if (selectedPendingIds.length === 0) return
    onBatchDecision?.(selectedPendingIds, decision)
    setSelectedIds(new Set())
  }

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-approval-queue=""
      className={cn('wii-approval-queue', className)}
    >
      <header className="wii-approval-queue-head">
        <div className="wii-approval-queue-title-row">
          <strong>{title}</strong>
          <span className="wii-approval-queue-meta">
            {pendingItems.length} pending / {items.length} total
          </span>
        </div>
        <div className="wii-approval-queue-toolbar">
          <div className="wii-approval-queue-filters" role="group" aria-label="Filter by risk">
            {RISK_FILTERS.map(f => (
              <Button
                key={f.id}
                type="button"
                size="xs"
                variant={riskFilter === f.id ? 'secondary' : 'ghost'}
                aria-pressed={riskFilter === f.id}
                onClick={() => setRiskFilter(f.id)}
              >
                {f.label}
              </Button>
            ))}
          </div>
          {onBatchDecision && selectedPendingIds.length > 0 && (
            <div className="wii-approval-queue-batch">
              <Button type="button" size="xs" variant="outline" onClick={() => handleBatch('denied')}>
                Deny ({selectedPendingIds.length})
              </Button>
              <Button type="button" size="xs" variant="primary" onClick={() => handleBatch('approved')}>
                Approve ({selectedPendingIds.length})
              </Button>
            </div>
          )}
        </div>
      </header>

      <div className="wii-approval-queue-list">
        {filtered.map(item => (
          <article
            key={item.id}
            data-risk={item.risk}
            data-status={item.status}
            className="wii-approval-queue-item"
          >
            {item.status === 'pending' && onBatchDecision && (
              <Checkbox
                size="sm"
                aria-label={`Select ${item.title}`}
                checked={selectedIds.has(item.id)}
                className="wii-approval-queue-check"
                onCheckedChange={() => toggleItem(item.id)}
              />
            )}
            <div className="wii-approval-queue-info">
              <div className="wii-approval-queue-item-head">
                <strong>{item.title}</strong>
                <Badge
                  size="sm"
                  tone={item.risk === 'high' ? 'danger' : item.risk === 'medium' ? 'warning' : 'neutral'}
                  className="wii-approval-queue-risk"
                  data-risk={item.risk}
                >
                  {item.risk}
                </Badge>
                <Badge
                  size="sm"
                  tone={item.status === 'approved' ? 'success' : item.status === 'denied' ? 'danger' : 'warning'}
                  className="wii-status-pill"
                  data-status={item.status}
                >
                  {item.status}
                </Badge>
              </div>
              <div className="wii-approval-queue-target">
                {item.actor ? `${item.actor} · ` : ''}
                {item.target}
              </div>
              <p className="wii-approval-queue-impact">{item.impact}</p>
            </div>
            {item.status === 'pending' && onDecision && (
              <div className="wii-approval-queue-actions">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => onDecision(item.id, 'denied')}
                >
                  Deny
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="primary"
                  onClick={() => onDecision(item.id, 'approved')}
                >
                  Approve
                </Button>
              </div>
            )}
          </article>
        ))}
        {filtered.length === 0 && (
          <Empty title="No matching approvals" variant="filtered" className="wii-approval-queue-empty" />
        )}
      </div>
    </section>
  )
}
