import { type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'

export type ExecutionPlanStepStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped'

export type ExecutionPlanStep = {
  id: string
  title: string
  status: ExecutionPlanStepStatus
  detail?: ReactNode
  durationMs?: number
}

export type ExecutionPlanProps = ComponentPropsWithRef<'section'> & {
  title?: string
  steps: ExecutionPlanStep[]
  onRetryStep?: (stepId: string) => void
}

const STATUS_SYMBOL: Record<ExecutionPlanStepStatus, string> = {
  pending: '○',
  running: '◐',
  completed: '✓',
  failed: '!',
  skipped: '–',
}

const STATUS_LABEL: Record<ExecutionPlanStepStatus, string> = {
  pending: '待执行',
  running: '执行中',
  completed: '已完成',
  failed: '失败',
  skipped: '已跳过',
}

export function ExecutionPlan({
  title = '执行计划',
  steps,
  onRetryStep,
  className,
  ...props
}: ExecutionPlanProps) {
  const completedCount = steps.filter(s => s.status === 'completed').length

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-execution-plan=""
      className={cn('wii-execution-plan', className)}
    >
      <header className="wii-execution-plan-head">
        <strong className="wii-execution-plan-title">{title}</strong>
        <span className="wii-execution-plan-progress">
          {completedCount} / {steps.length}
        </span>
      </header>
      <ol className="wii-execution-plan-list">
        {steps.map(step => (
          <li key={step.id} className="wii-execution-plan-item" data-status={step.status}>
            <span
              className="wii-execution-plan-badge"
              aria-label={STATUS_LABEL[step.status]}
              title={STATUS_LABEL[step.status]}
            >
              {STATUS_SYMBOL[step.status]}
            </span>
            <div className="wii-execution-plan-copy">
              <div className="wii-execution-plan-row">
                <span className="wii-execution-plan-step-title">{step.title}</span>
                {step.durationMs !== undefined && (
                  <span className="wii-execution-plan-duration">{step.durationMs}ms</span>
                )}
              </div>
              {step.detail && <div className="wii-execution-plan-detail">{step.detail}</div>}
            </div>
            {step.status === 'failed' && onRetryStep && (
              <button
                type="button"
                className="wii-execution-plan-retry"
                onClick={() => onRetryStep(step.id)}
              >
                重试
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
