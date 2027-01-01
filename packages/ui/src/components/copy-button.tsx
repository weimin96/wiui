import { useClipboardCopy, type ClipboardCopyState, type ClipboardWriter } from './clipboard-copy.js'
import { Button, type ButtonProps } from './button.js'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { Tooltip } from './tooltip.js'

export type CopyButtonState = ClipboardCopyState

export type CopyButtonProps = Omit<ButtonProps, 'children' | 'onClick' | 'loading' | 'value' | 'onCopy'> & {
  /** Text (or lazy/async generator) written to the clipboard. */
  value: string | (() => string | Promise<string>)
  /** Optional HTML representation for rich-text paste alongside plain text. */
  html?: string | (() => string | Promise<string>)
  /** Optional host clipboard writer. Resolving indicates success; reject on failure. */
  writer?: ClipboardWriter
  label?: string
  copiedLabel?: string
  errorLabel?: string
  resetAfterMs?: number
  /** Set false for permanent icon mode, or change --wii-copy-label-display in a host container query. */
  showLabel?: boolean
  onCopy?: (value: string) => void
  onError?: (error: unknown) => void
}


function CopyGlyph({ state }: { state: CopyButtonState }) {
  return (
    <span className="wii-copy-icon" data-state={state} aria-hidden="true">
      {state === 'idle' && (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5.2" y="5.2" width="7.4" height="7.4" rx="1.6" />
          <path d="M3.4 10.2V4.6c0-.7.5-1.2 1.2-1.2h5.6" />
        </svg>
      )}
      {state === 'copied' && (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="wii-copy-check">
          <path pathLength="1" d="m3.2 8.4 3.1 3.1 6.5-6.9" />
        </svg>
      )}
      {state === 'error' && (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M8 3.6v5.2" />
          <circle cx="8" cy="12" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      )}
    </span>
  )
}

export function CopyButton({
  value,
  html,
  writer,
  label,
  copiedLabel,
  errorLabel,
  resetAfterMs = 1600,
  showLabel = true,
  onCopy,
  onError,
  variant = 'outline',
  size = 'sm',
  className,
  ...props
}: CopyButtonProps) {
  const text = useText()
  const resolvedLabel = label ?? text('copy')
  const resolvedCopiedLabel = copiedLabel ?? text('copied')
  const resolvedErrorLabel = errorLabel ?? text('copyFailed')
  const { state, pending, copy } = useClipboardCopy(resetAfterMs)

  const labels: Array<{ state: CopyButtonState; text: string }> = [
    { state: 'idle', text: resolvedLabel },
    { state: 'copied', text: resolvedCopiedLabel },
    { state: 'error', text: resolvedErrorLabel },
  ]
  const announcement = state === 'copied' ? text('copiedToast') : state === 'error' ? text('copyFailedToast') : ''
  const tooltipLabel = state === 'copied' ? resolvedCopiedLabel : state === 'error' ? resolvedErrorLabel : resolvedLabel

  const button = (
    <Button
      {...props}
      type="button"
      variant={state === 'error' ? 'danger' : variant}
      size={size}
      loading={pending}
      aria-label={props['aria-label'] ?? (showLabel && !pending ? tooltipLabel : resolvedLabel)}
      data-wii-copy-button=""
      data-state={state}
      data-pending={pending ? '' : undefined}
      data-icon-only={showLabel ? undefined : ''}
      className={cn('wii-copy-button', className)}
      onClick={() => void copy({ value, html, writer, onCopy, onError })}
    >
      <CopyGlyph state={state} />
      {showLabel && (
        <span className="wii-copy-label-stack">
          {labels.map(entry => (
            <span
              key={entry.state}
              className="wii-copy-label"
              data-active={state === entry.state ? '' : undefined}
              aria-hidden={state === entry.state ? undefined : true}
            >
              {entry.text}
            </span>
          ))}
        </span>
      )}
    </Button>
  )

  return (
    <>
      {showLabel ? (
        button
      ) : (
        <Tooltip.Root>
          <Tooltip.Trigger>{button}</Tooltip.Trigger>
          <Tooltip.Content>{tooltipLabel}</Tooltip.Content>
        </Tooltip.Root>
      )}
      <span className="wii-sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </>
  )
}
