import { useState, type ComponentPropsWithRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from './cn.js'
import { useLocale, useText } from './locale.js'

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
  const text = useText()
  const { dir } = useLocale()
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
    <div
      {...props}
      data-wii-message-branch=""
      className={cn('wii-message-branch', className)}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        const target = event.target as HTMLElement | null
        if (
          target &&
          target.closest(
            'input, textarea, select, a, [contenteditable="true"], button:not(.wii-message-branch-btn), [role="slider"], [role="listbox"]',
          )
        ) {
          return
        }
        if (event.key === 'ArrowLeft') {
          event.preventDefault()
          go(index + (dir === 'rtl' ? 1 : -1))
        } else if (event.key === 'ArrowRight') {
          event.preventDefault()
          go(index + (dir === 'rtl' ? -1 : 1))
        } else if (event.key === 'Home') {
          event.preventDefault()
          go(0)
        } else if (event.key === 'End') {
          event.preventDefault()
          go(total - 1)
        }
      }}
    >
      {current && <div className="wii-message-branch-body">{current.content}</div>}
      {total > 1 && (
        <div className="wii-message-branch-bar" role="navigation" aria-label={text('branchNav')}>
          <button
            type="button"
            className="wii-message-branch-btn"
            disabled={index <= 0}
            aria-label={text('previousVersion')}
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
            aria-label={text('nextVersion')}
            onClick={() => go(index + 1)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  )
}
