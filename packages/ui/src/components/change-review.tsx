import { useState, type ComponentPropsWithRef } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { DiffViewer } from './diff-viewer.js'

export type ChangeReviewDecision = 'pending' | 'accepted' | 'rejected'

export type ChangeReviewItem = {
  id: string
  fileName: string
  summary?: string
  status: ChangeReviewDecision
  before: string
  after: string
}

export type ChangeReviewProps = ComponentPropsWithRef<'section'> & {
  title?: string
  changes: ChangeReviewItem[]
  selectedId?: string
  onSelect?: (id: string) => void
  onDecision?: (id: string, decision: 'accepted' | 'rejected') => void
  onBatchDecision?: (decision: 'accepted' | 'rejected') => void
}

export function ChangeReview({
  title = 'Change Review',
  changes,
  selectedId: controlledSelectedId,
  onSelect,
  onDecision,
  onBatchDecision,
  className,
  ...props
}: ChangeReviewProps) {
  const [uncontrolledSelectedId, setUncontrolledSelectedId] = useState<string | undefined>(
    () => changes[0]?.id,
  )

  const activeId = controlledSelectedId ?? uncontrolledSelectedId
  const activeItem = changes.find(c => c.id === activeId) ?? changes[0] ?? null
  const pendingCount = changes.filter(c => c.status === 'pending').length

  const selectFile = (id: string) => {
    if (controlledSelectedId === undefined) setUncontrolledSelectedId(id)
    onSelect?.(id)
  }

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-change-review=""
      className={cn('wii-change-review', className)}
    >
      <header className="wii-change-review-head">
        <div className="wii-change-review-summary">
          <strong>{title}</strong>
          <span className="wii-change-review-count">
            {changes.length} files · {pendingCount} pending
          </span>
        </div>
        {onBatchDecision && pendingCount > 0 && (
          <div className="wii-change-review-batch">
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => onBatchDecision('rejected')}
            >
              Reject all
            </Button>
            <Button
              type="button"
              size="xs"
              variant="primary"
              onClick={() => onBatchDecision('accepted')}
            >
              Accept all
            </Button>
          </div>
        )}
      </header>

      <div className="wii-change-review-body">
        <div className="wii-change-review-files" role="listbox" aria-label="Modified files">
          {changes.map(item => {
            const selected = activeItem?.id === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={selected}
                data-status={item.status}
                className="wii-change-review-file"
                onClick={() => selectFile(item.id)}
              >
                <span className="wii-change-review-filename">{item.fileName}</span>
                <span className="wii-change-review-status" data-status={item.status}>
                  {item.status}
                </span>
              </button>
            )
          })}
        </div>

        {activeItem && (
          <div className="wii-change-review-diff">
            <div className="wii-change-review-diff-bar">
              <div>
                <strong>{activeItem.fileName}</strong>
                {activeItem.summary && (
                  <span className="wii-change-review-item-summary">{activeItem.summary}</span>
                )}
              </div>
              {onDecision && (
                <div className="wii-change-review-actions">
                  <Button
                    type="button"
                    size="xs"
                    variant={activeItem.status === 'rejected' ? 'secondary' : 'outline'}
                    onClick={() => onDecision(activeItem.id, 'rejected')}
                  >
                    Reject
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={activeItem.status === 'accepted' ? 'secondary' : 'primary'}
                    onClick={() => onDecision(activeItem.id, 'accepted')}
                  >
                    Accept
                  </Button>
                </div>
              )}
            </div>
            <DiffViewer
              fileName={activeItem.fileName}
              before={activeItem.before}
              after={activeItem.after}
            />
          </div>
        )}
      </div>
    </section>
  )
}
