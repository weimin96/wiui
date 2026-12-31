import { useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'

export type MessageBranchItem = {
  id: string
  label?: string
  content: ReactNode
}

export type MessageBranchProps = ComponentPropsWithRef<'div'> & {
  branches: MessageBranchItem[]
  activeIndex?: number
  defaultIndex?: number
  onIndexChange?: (index: number) => void
}

export function MessageBranch({
  branches,
  activeIndex: controlledIndex,
  defaultIndex = 0,
  onIndexChange,
  className,
  ...props
}: MessageBranchProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultIndex)
  const isControlled = controlledIndex !== undefined
  const rawIndex = isControlled ? controlledIndex : uncontrolled
  const total = branches.length
  const index = total === 0 ? 0 : Math.max(0, Math.min(total - 1, rawIndex))

  const go = (next: number) => {
    if (total === 0) return
    const clamped = Math.max(0, Math.min(total - 1, next))
    if (clamped === index) return
    if (!isControlled) setUncontrolled(clamped)
    onIndexChange?.(clamped)
  }

  const current = branches[index]

  return (
    <div {...props} data-wii-message-branch="" className={cn('wii-message-branch', className)}>
      {current && <div className="wii-message-branch-body">{current.content}</div>}
      {total > 1 && (
        <div className="wii-message-branch-bar" role="navigation" aria-label="回复版本切换">
          <button
            type="button"
            className="wii-message-branch-btn"
            disabled={index <= 0}
            aria-label="上一个版本"
            onClick={() => go(index - 1)}
          >
            ‹
          </button>
          <span className="wii-message-branch-counter" aria-live="polite">
            {index + 1} / {total}
            {current?.label ? ` · ${current.label}` : ''}
          </span>
          <button
            type="button"
            className="wii-message-branch-btn"
            disabled={index >= total - 1}
            aria-label="下一个版本"
            onClick={() => go(index + 1)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  )
}
