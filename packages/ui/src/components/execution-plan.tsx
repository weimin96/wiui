import { type ComponentPropsWithRef, type ReactNode } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { useText } from './locale.js'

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

const STATUS_LABEL: Record<ExecutionPlanStepStatus, 'planStatusPending' | 'planStatusRunning' | 'planStatusCompleted' | 'planStatusFailed' | 'planStatusSkipped'> = {
  pending: 'planStatusPending',
  running: 'planStatusRunning',
  completed: 'planStatusCompleted',
  failed: 'planStatusFailed',
  skipped: 'planStatusSkipped',
}

export function ExecutionPlan({
  title,
  steps,
  onRetryStep,
  className,
  ...props
}: ExecutionPlanProps) {
  const text = useText()
  const resolvedTitle = title ?? text('executionPlan')
  const completedCount = steps.filter(s => s.status === 'completed').length

  return (
    <section
      {...props}
      aria-label={resolvedTitle}
      data-wii-execution-plan=""
      className={cn('wii-execution-plan', className)}
    >
      <header className="wii-execution-plan-head">
        <strong className="wii-execution-plan-title">{resolvedTitle}</strong>
        <span className="wii-execution-plan-progress">
          {completedCount} / {steps.length}
        </span>
      </header>
      <ol className="wii-execution-plan-list">
        {steps.map(step => (
          <li key={step.id} className="wii-execution-plan-item" data-status={step.status}>
            <span
              className="wii-execution-plan-badge"
              aria-label={text(STATUS_LABEL[step.status])}
              title={text(STATUS_LABEL[step.status])}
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
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="wii-execution-plan-retry"
                onClick={() => onRetryStep(step.id)}
              >
                {text('retry')}
              </Button>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
