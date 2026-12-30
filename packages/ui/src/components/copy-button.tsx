import { useEffect, useRef, useState } from 'react'
import { Button, type ButtonProps } from './button.js'
import { cn } from './cn.js'

export type CopyButtonState = 'idle' | 'copied' | 'error'

export type CopyButtonProps = Omit<ButtonProps, 'children' | 'onClick' | 'loading'> & {
  /** Text written to the clipboard. */
  value: string
  label?: string
  copiedLabel?: string
  errorLabel?: string
  resetAfterMs?: number
  showLabel?: boolean
  onCopy?: (value: string) => void
  onError?: (error: unknown) => void
}

async function writeClipboard(value: string): Promise<void> {
  let clipboardError: unknown = null
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value)
      return
    } catch (error) {
      clipboardError = error
    }
  }
  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea')
    textarea.value = value
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.appendChild(textarea)
    textarea.select()
    let ok: boolean
    try {
      ok = Boolean(document.execCommand?.('copy'))
    } catch {
      ok = false
    }
    document.body.removeChild(textarea)
    if (ok) return
  }
  throw clipboardError ?? new Error('Clipboard API unavailable')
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
  label = '复制',
  copiedLabel = '已复制',
  errorLabel = '复制失败',
  resetAfterMs = 1600,
  showLabel = true,
  onCopy,
  onError,
  variant = 'outline',
  size = 'sm',
  className,
  ...props
}: CopyButtonProps) {
  const [state, setState] = useState<CopyButtonState>('idle')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const scheduleReset = (delay: number) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      if (mountedRef.current) setState('idle')
    }, Math.max(0, delay))
  }

  const handleClick = async () => {
    try {
      await writeClipboard(value)
      if (!mountedRef.current) return
      setState('copied')
      onCopy?.(value)
      if (resetAfterMs > 0) scheduleReset(resetAfterMs)
    } catch (error) {
      if (!mountedRef.current) return
      setState('error')
      onError?.(error)
      if (resetAfterMs > 0) scheduleReset(Math.max(resetAfterMs, 2200))
    }
  }

  const labels: Array<{ state: CopyButtonState; text: string }> = [
    { state: 'idle', text: label },
    { state: 'copied', text: copiedLabel },
    { state: 'error', text: errorLabel },
  ]
  const announcement = state === 'copied' ? '已复制到剪贴板' : state === 'error' ? '复制失败，请手动复制' : ''

  return (
    <>
      <Button
        {...props}
        type="button"
        variant={state === 'error' ? 'danger' : variant}
        size={size}
        aria-label={showLabel ? props['aria-label'] : (props['aria-label'] ?? label)}
        data-wii-copy-button=""
        data-state={state}
        data-icon-only={showLabel ? undefined : ''}
        className={cn('wii-copy-button', className)}
        onClick={() => void handleClick()}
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
      <span className="wii-sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </>
  )
}
