import { Button } from './button.js'
import { cn } from './cn.js'
import { Badge, type SemanticTone } from './display.js'
import { useText } from './locale.js'
import type {
  AIApprovalRecord,
  AICitation,
  AIToolCallRecord,
  AIToolStatus,
} from './ai-protocol.js'

const STATUS_LABEL: Record<AIToolStatus, 'statusPending' | 'statusRunning' | 'statusPartial' | 'statusCompleted' | 'statusDenied' | 'statusFailed'> = {
  pending: 'statusPending',
  running: 'statusRunning',
  partial: 'statusPartial',
  completed: 'statusCompleted',
  denied: 'statusDenied',
  failed: 'statusFailed',
}

function toolStatusTone(status: AIToolStatus): SemanticTone {
  if (status === 'completed') return 'success'
  if (status === 'failed' || status === 'denied') return 'danger'
  if (status === 'running' || status === 'partial') return 'primary'
  return 'neutral'
}

export type ToolCallProps = {
  tool: AIToolCallRecord
  className?: string
}

export function ToolCall({ tool, className }: ToolCallProps) {
  const text = useText()
  const safeEntries = tool.safeArgs ? Object.entries(tool.safeArgs) : []
  return (
    <div
      data-wii-tool-call=""
      data-status={tool.status}
      className={cn('wii-tool-call', className)}
    >
      <div className="wii-tool-call-head">
        <code className="wii-tool-name">{tool.name}</code>
        <Badge size="sm" tone={toolStatusTone(tool.status)} className="wii-status-pill" data-status={tool.status}>
          {text(STATUS_LABEL[tool.status])}
        </Badge>
      </div>
      {safeEntries.length > 0 && (
        <dl className="wii-tool-args">
          {safeEntries.map(([k, v]) => (
            <div key={k} className="wii-tool-arg-pair">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {tool.summary && <p className="wii-tool-summary">{tool.summary}</p>}
      {tool.error && (
        <p role="alert" className="wii-tool-error">
          {tool.error}
        </p>
      )}
    </div>
  )
}

export type CitationProps = {
  citations: AICitation[]
  onSelect?: (citation: AICitation) => void
  className?: string
}

export function Citation({ citations, onSelect, className }: CitationProps) {
  const text = useText()
  if (citations.length === 0) return null
  return (
    <div className={cn('wii-citations', className)} data-wii-citations="" aria-label={text('citations')}>
      {citations.map((c, idx) => (
        <button
          key={c.id}
          type="button"
          className="wii-citation-chip"
          onClick={() => onSelect?.(c)}
        >
          <span className="wii-citation-index">[{idx + 1}]</span>
          <span>{c.title}</span>
          <span className="wii-citation-source">{c.source}</span>
        </button>
      ))}
    </div>
  )
}

export type ApprovalDiffLine = {
  type: 'add' | 'remove' | 'context'
  line: string
}

export type ApprovalCardProps = {
  approval: AIApprovalRecord
  /** Optional structured diff lines to preview code or config changes before approving. */
  diff?: ApprovalDiffLine[]
  onApprove: (id: string) => void
  onDeny: (id: string) => void
  className?: string
}

export function ApprovalCard({
  approval,
  diff,
  onApprove,
  onDeny,
  className,
}: ApprovalCardProps) {
  const text = useText()
  const isPending = approval.status === 'pending'
  return (
    <section
      aria-label={text('approvalRequest', approval.target)}
      data-wii-approval-card=""
      data-status={approval.status}
      className={cn('wii-approval-card', className)}
    >
      <div className="wii-tool-call-head">
        <strong>{text('approvalPendingTitle')}</strong>
        <Badge
          size="sm"
          tone={approval.status === 'approved' ? 'success' : approval.status === 'denied' ? 'danger' : 'warning'}
          className="wii-status-pill"
          data-status={approval.status === 'approved' ? 'completed' : approval.status}
        >
          {approval.status === 'pending'
            ? text('statusWaitingApproval')
            : approval.status === 'approved'
              ? text('statusApproved')
              : text('statusDenied')}
        </Badge>
      </div>
      <p className="wii-approval-line">
        <strong>{text('approvalTarget')}</strong>
        {approval.target}
      </p>
      <p className="wii-approval-line">
        <strong>{text('approvalImpact')}</strong>
        {approval.impact}
      </p>
      {diff && diff.length > 0 && (
        <pre className="wii-approval-diff" aria-label={text('approvalDiff')}>
          <code>
            {diff.map((entry, idx) => (
              <span key={idx} className="wii-approval-diff-line" data-diff={entry.type}>
                <span aria-hidden="true">{entry.type === 'add' ? '+ ' : entry.type === 'remove' ? '- ' : '  '}</span>
                {entry.line}
              </span>
            ))}
          </code>
        </pre>
      )}
      {isPending && (
        <div className="wii-approval-actions">
          <Button size="sm" variant="outline" onClick={() => onDeny(approval.id)}>
            {text('reject')}
          </Button>
          <Button size="sm" variant="primary" onClick={() => onApprove(approval.id)}>
            {text('approve')}
          </Button>
        </div>
      )}
    </section>
  )
}

export type AgentTimelineStep = {
  id: string
  title: string
  status: AIToolStatus
  detail?: string
}

export type AgentTimelineProps = {
  steps: AgentTimelineStep[]
  className?: string
}

export function AgentTimeline({ steps, className }: AgentTimelineProps) {
  const text = useText()
  return (
    <ol className={cn('wii-agent-timeline', className)} data-wii-agent-timeline="" aria-label={text('agentTimeline')}>
      {steps.map(step => (
        <li key={step.id} className="wii-timeline-step" data-status={step.status}>
          <div className="wii-tool-call-head">
            <span>{step.title}</span>
            <Badge size="sm" tone={toolStatusTone(step.status)} className="wii-status-pill" data-status={step.status}>
              {text(STATUS_LABEL[step.status])}
            </Badge>
          </div>
          {step.detail && <p className="wii-tool-summary">{step.detail}</p>}
        </li>
      ))}
    </ol>
  )
}
