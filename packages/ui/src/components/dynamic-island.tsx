import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type DynamicIslandStatus = 'idle' | 'running' | 'success' | 'warning' | 'danger'

export type DynamicIslandProps = {
  status?: DynamicIslandStatus
  label: ReactNode
  meta?: ReactNode
  /** Optional 0–100 progress; rendered as a compact ring and an expanded bar. */
  progress?: number
  expanded?: boolean
  defaultExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  children?: ReactNode
  actions?: ReactNode
  /** Positions the island fixed at the top center of the viewport. */
  floating?: boolean
  className?: string
  'aria-label'?: string
}

function StatusGlyph({ status }: { status: DynamicIslandStatus }) {
  if (status === 'running') {
    return <span className="wii-island-spinner" aria-hidden="true" />
  }
  const line = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  return (
    <span className="wii-island-glyph" data-status={status} aria-hidden="true">
      {status === 'success' && (
        <svg viewBox="0 0 16 16" {...line}><path d="m3.4 8.3 2.9 2.9 6-6.3" /></svg>
      )}
      {status === 'warning' && (
        <svg viewBox="0 0 16 16" {...line}><path d="M8 3.4v5" /><path d="M8 11.5h.01" /></svg>
      )}
      {status === 'danger' && (
        <svg viewBox="0 0 16 16" {...line}><path d="m4.5 4.5 7 7M11.5 4.5l-7 7" /></svg>
      )}
      {status === 'idle' && <span className="wii-island-idle-dot" />}
    </span>
  )
}

export function DynamicIsland({
  status = 'idle',
  label,
  meta,
  progress,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onExpandedChange,
  children,
  actions,
  floating = false,
  className,
  'aria-label': ariaLabel,
}: DynamicIslandProps) {
  const text = useText()
  const [uncontrolled, setUncontrolled] = useState(defaultExpanded)
  const isControlled = controlledExpanded !== undefined
  const expanded = isControlled ? controlledExpanded : uncontrolled
  const rootRef = useRef<HTMLDivElement | null>(null)
  const pillRef = useRef<HTMLButtonElement | null>(null)
  const pillId = useId()
  const panelId = useId()
  const hasDetail = children !== undefined || actions !== undefined
  const open = expanded && hasDetail
  const clampedProgress =
    typeof progress === 'number' && Number.isFinite(progress)
      ? Math.max(0, Math.min(100, progress))
      : undefined

  const setExpanded = useCallback(
    (next: boolean, restoreFocus = false) => {
      if (next === expanded) return
      if (!isControlled) setUncontrolled(next)
      onExpandedChange?.(next)
      if (!next && restoreFocus) pillRef.current?.focus()
    },
    [expanded, isControlled, onExpandedChange],
  )

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const target = event.target as Node | null
      const root = rootRef.current
      if (root && target && !root.contains(target)) return
      event.preventDefault()
      event.stopPropagation()
      setExpanded(false, true)
    }
    const onPointerDown = (event: PointerEvent) => {
      const root = rootRef.current
      const target = event.target as Node | null
      if (root && target && !root.contains(target)) setExpanded(false)
    }
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [open, setExpanded])

  return (
    <div
      ref={rootRef}
      data-wii-dynamic-island=""
      data-status={status}
      data-expanded={open ? 'true' : 'false'}
      data-floating={floating ? '' : undefined}
      className={cn('wii-dynamic-island', className)}
    >
      <button
        ref={pillRef}
        id={pillId}
        type="button"
        className="wii-dynamic-island-pill"
        aria-label={ariaLabel}
        aria-expanded={hasDetail ? open : undefined}
        aria-controls={hasDetail ? panelId : undefined}
        disabled={!hasDetail}
        onClick={event => {
          event.currentTarget.focus({ preventScroll: true })
          setExpanded(!expanded)
        }}
      >
        <StatusGlyph status={status} />
        {clampedProgress !== undefined && (
          <span
            className="wii-island-ring"
            style={{ '--wii-island-angle': `${clampedProgress * 3.6}deg` } as CSSProperties}
            aria-hidden="true"
          >
            <span />
          </span>
        )}
        <span className="wii-dynamic-island-label">{label}</span>
        {meta !== undefined && <span className="wii-dynamic-island-meta">{meta}</span>}
        {clampedProgress !== undefined && (
          <span className="wii-dynamic-island-percent">{Math.round(clampedProgress)}%</span>
        )}
        {hasDetail && (
          <span className="wii-island-chevron" aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none">
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </button>
      {hasDetail && (
        <div
          id={panelId}
          className="wii-dynamic-island-expand"
          data-expanded={open ? 'true' : 'false'}
          aria-hidden={!open}
          inert={!open ? true : undefined}
        >
          <div className="wii-dynamic-island-expand-inner">
            <div className="wii-dynamic-island-content" role="region" aria-labelledby={pillId}>
              {clampedProgress !== undefined && (
                <div
                  className="wii-island-progress-track"
                  role="progressbar"
                  aria-label={text('taskProgress', typeof label === 'string' ? label : text('task'))}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={clampedProgress}
                >
                  <span style={{ width: `${clampedProgress}%` }} />
                </div>
              )}
              {children}
              {actions && <div className="wii-dynamic-island-actions">{actions}</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
