import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type StepStatus = 'upcoming' | 'current' | 'complete' | 'error' | 'disabled'

export type StepperStep = {
  id: string
  title: string
  description?: ReactNode
  optional?: boolean
  status?: StepStatus
}

export type StepperProps = Omit<ComponentPropsWithRef<'ol'>, 'children'> & {
  steps: StepperStep[]
  currentStepId?: string
  orientation?: 'horizontal' | 'vertical'
  onStepClick?: (id: string, index: number) => void
  'aria-label'?: string
}

function resolveStatus(
  step: StepperStep,
  index: number,
  currentIndex: number,
): StepStatus {
  if (step.status) return step.status
  if (currentIndex === -1) return 'upcoming'
  if (index < currentIndex) return 'complete'
  if (index === currentIndex) return 'current'
  return 'upcoming'
}

function StepGlyph({ status, index }: { status: StepStatus; index: number }) {
  if (status === 'complete') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="m3.4 8.3 2.9 2.9 6-6.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (status === 'error') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M8 3.7v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="8" cy="11.8" r="0.9" fill="currentColor" />
      </svg>
    )
  }
  return <span>{index + 1}</span>
}

export function Stepper({
  steps,
  currentStepId,
  orientation = 'horizontal',
  onStepClick,
  className,
  style,
  ...props
}: StepperProps) {
  const text = useText()
  const resolvedCurrentId = currentStepId ?? steps.find(step => !step.status)?.id ?? steps[0]?.id
  const currentIndex = steps.findIndex(step => step.id === resolvedCurrentId)
  const count = Math.max(1, steps.length)

  return (
    <ol
      {...props}
      data-wii-stepper=""
      data-orientation={orientation}
      className={cn('wii-stepper', className)}
      style={{ '--wii-stepper-count': count, ...style } as CSSProperties}
    >
      {steps.map((step, index) => {
        const status = step.status ?? resolveStatus(step, index, currentIndex)
        const interactive = Boolean(onStepClick) && status !== 'disabled'
        const content = (
          <>
            <span className="wii-stepper-rail" aria-hidden="true">
              <span className="wii-stepper-marker">
                <StepGlyph status={status} index={index} />
              </span>
              {index < steps.length - 1 && <span className="wii-stepper-line" />}
            </span>
            <span className="wii-stepper-body">
              <span className="wii-stepper-title-row">
                <span className="wii-stepper-title">{step.title}</span>
                {step.optional && <span className="wii-stepper-optional">{text('optional')}</span>}
              </span>
              {step.description && <span className="wii-stepper-desc">{step.description}</span>}
            </span>
          </>
        )
        return (
          <li
            key={step.id}
            className="wii-stepper-step"
            data-status={status}
            aria-current={status === 'current' ? 'step' : undefined}
          >
            {interactive ? (
              <button
                type="button"
                className="wii-stepper-trigger"
                onClick={() => onStepClick?.(step.id, index)}
              >
                {content}
              </button>
            ) : (
              <div className="wii-stepper-trigger">{content}</div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
