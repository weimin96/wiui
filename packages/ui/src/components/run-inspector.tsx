import { useMemo, useState, type ComponentPropsWithRef } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Badge } from './display.js'
import { Empty } from './feedback.js'

export type RunInspectorStepStatus = 'pending' | 'running' | 'completed' | 'failed'

export type RunInspectorStep = {
  id: string
  title: string
  kind?: 'plan' | 'tool' | 'model' | 'approval' | 'output'
  status: RunInspectorStepStatus
  durationMs?: number
  tokens?: number
  input?: string
  output?: string
  error?: string
}

export type RunInspectorProps = ComponentPropsWithRef<'section'> & {
  title?: string
  steps: RunInspectorStep[]
  selectedStepId?: string
  onSelectStep?: (stepId: string) => void
  totalDurationMs?: number
  totalTokens?: number
}

const STATUS_FILTERS: Array<{ id: 'all' | RunInspectorStepStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'running', label: 'Running' },
  { id: 'completed', label: 'Completed' },
  { id: 'failed', label: 'Failed' },
]

export function RunInspector({
  title = 'Run Inspector',
  steps,
  selectedStepId: controlledSelectedId,
  onSelectStep,
  totalDurationMs,
  totalTokens,
  className,
  ...props
}: RunInspectorProps) {
  const [filter, setFilter] = useState<'all' | RunInspectorStepStatus>('all')
  const [uncontrolledSelectedId, setUncontrolledSelectedId] = useState<string | undefined>(
    () => steps[0]?.id,
  )

  const filteredSteps = useMemo(
    () => (filter === 'all' ? steps : steps.filter(s => s.status === filter)),
    [steps, filter],
  )

  const activeStepId = controlledSelectedId ?? uncontrolledSelectedId
  const selectedStep =
    filteredSteps.find(s => s.id === activeStepId) ?? filteredSteps[0] ?? null

  const computedDuration =
    totalDurationMs ?? steps.reduce((sum, s) => sum + (s.durationMs ?? 0), 0)
  const computedTokens =
    totalTokens ?? steps.reduce((sum, s) => sum + (s.tokens ?? 0), 0)
  const failedCount = steps.filter(s => s.status === 'failed').length

  const selectStep = (id: string) => {
    if (controlledSelectedId === undefined) setUncontrolledSelectedId(id)
    onSelectStep?.(id)
  }

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-run-inspector=""
      className={cn('wii-run-inspector', className)}
    >
      <header className="wii-run-inspector-head">
        <div className="wii-run-inspector-title-row">
          <strong className="wii-run-inspector-title">{title}</strong>
          <div className="wii-run-inspector-metrics">
            <span>{steps.length} steps</span>
            <span>{computedDuration}ms</span>
            {computedTokens > 0 && <span>{computedTokens} tok</span>}
            {failedCount > 0 && (
              <Badge size="sm" tone="danger" className="wii-run-inspector-fail-badge">
                {failedCount} failed
              </Badge>
            )}
          </div>
        </div>
        <div className="wii-run-inspector-filters" role="group" aria-label="Filter steps by status">
          {STATUS_FILTERS.map(item => (
            <Button
              key={item.id}
              type="button"
              size="xs"
              variant={filter === item.id ? 'secondary' : 'ghost'}
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </header>

      <div className="wii-run-inspector-body">
        <div className="wii-run-inspector-list" role="listbox" aria-label={title}>
          {filteredSteps.map(step => {
            const isSelected = selectedStep?.id === step.id
            return (
              <button
                key={step.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                data-status={step.status}
                className="wii-run-inspector-step"
                onClick={() => selectStep(step.id)}
              >
                <span className="wii-run-inspector-step-title">{step.title}</span>
                <span className="wii-run-inspector-step-meta">
                  {step.kind && <span>{step.kind}</span>}
                  <span>{step.status}</span>
                  {step.durationMs !== undefined && <span>{step.durationMs}ms</span>}
                </span>
              </button>
            )
          })}
          {filteredSteps.length === 0 && (
            <Empty title="No matching steps" variant="filtered" className="wii-run-inspector-empty" />
          )}
        </div>

        {selectedStep && (
          <div className="wii-run-inspector-detail" data-step-detail={selectedStep.id}>
            <div className="wii-run-inspector-detail-head">
              <strong>{selectedStep.title}</strong>
              <Badge
                size="sm"
                tone={selectedStep.status === 'completed' ? 'success' : selectedStep.status === 'failed' ? 'danger' : selectedStep.status === 'running' ? 'primary' : 'neutral'}
                data-status={selectedStep.status}
                className="wii-status-pill"
              >
                {selectedStep.status}
              </Badge>
            </div>
            {selectedStep.error && (
              <p role="alert" className="wii-run-inspector-error">
                {selectedStep.error}
              </p>
            )}
            {selectedStep.input && (
              <div className="wii-run-inspector-io">
                <span className="wii-run-inspector-io-label">Input</span>
                <pre>{selectedStep.input}</pre>
              </div>
            )}
            {selectedStep.output && (
              <div className="wii-run-inspector-io">
                <span className="wii-run-inspector-io-label">Output</span>
                <pre>{selectedStep.output}</pre>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
