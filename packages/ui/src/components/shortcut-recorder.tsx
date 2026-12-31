import { Fragment, useState, type ComponentPropsWithRef, type KeyboardEvent } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type ShortcutRecorderProps = Omit<ComponentPropsWithRef<'div'>, 'onChange'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (shortcut: string) => void
  checkConflict?: (shortcut: string) => string | null
  placeholder?: string
  disabled?: boolean
  'aria-label'?: string
}

const MODIFIER_KEYS = new Set(['Control', 'Shift', 'Alt', 'Meta'])

function formatCombo(event: KeyboardEvent<HTMLButtonElement>): string | null {
  if (MODIFIER_KEYS.has(event.key)) return null
  const parts: string[] = []
  if (event.metaKey) parts.push('Meta')
  if (event.ctrlKey) parts.push('Ctrl')
  if (event.altKey) parts.push('Alt')
  if (event.shiftKey) parts.push('Shift')
  const key = event.key.length === 1 ? event.key.toUpperCase() : event.key
  parts.push(key)
  return parts.join('+')
}

export function ShortcutRecorder({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  checkConflict,
  placeholder,
  disabled = false,
  'aria-label': ariaLabel,
  className,
  ...props
}: ShortcutRecorderProps) {
  const text = useText()
  const resolvedPlaceholder = placeholder ?? text('shortcutPlaceholder')
  const resolvedAriaLabel = ariaLabel ?? text('shortcutRecorder')
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const [recording, setRecording] = useState(false)
  const [conflict, setConflict] = useState<string | null>(null)
  const visibleContent = recording
    ? text('shortcutRecording')
    : value
      ? value.split('+').join(' ')
      : resolvedPlaceholder

  const commit = (next: string) => {
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!recording || disabled) return
    event.preventDefault()
    event.stopPropagation()

    if (event.key === 'Escape') {
      setRecording(false)
      setConflict(null)
      return
    }
    if (event.key === 'Backspace' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      commit('')
      setConflict(null)
      setRecording(false)
      return
    }

    const combo = formatCombo(event)
    if (!combo) return

    const conflictReason = checkConflict?.(combo) ?? null
    setConflict(conflictReason)
    if (!conflictReason) {
      commit(combo)
      setRecording(false)
    }
  }

  return (
    <div
      {...props}
      data-wii-shortcut-recorder=""
      data-recording={recording ? '' : undefined}
      data-conflict={conflict ? '' : undefined}
      className={cn('wii-shortcut-recorder', className)}
    >
      <div className="wii-shortcut-recorder-row">
        <button
          type="button"
          disabled={disabled}
          aria-label={text('compositeLabel', resolvedAriaLabel, visibleContent)}
          aria-pressed={recording}
          className="wii-shortcut-recorder-btn"
          onClick={() => {
            if (!disabled) {
              setConflict(null)
              setRecording(prev => !prev)
            }
          }}
          onBlur={() => setRecording(false)}
          onKeyDown={handleKeyDown}
        >
          {recording ? (
            <span className="wii-shortcut-recording-text">{text('shortcutRecording')}</span>
          ) : value ? (
            <span className="wii-shortcut-keys">
              {value.split('+').map((k, index) => (
                <Fragment key={`${k}-${index}`}>
                  {index > 0 ? ' ' : null}
                  <kbd className="wii-shortcut-kbd">{k}</kbd>
                </Fragment>
              ))}
            </span>
          ) : (
            <span className="wii-shortcut-placeholder">{resolvedPlaceholder}</span>
          )}
        </button>
        {value && !disabled && (
          <button
            type="button"
            className="wii-shortcut-clear"
            aria-label={text('clearShortcut')}
            onClick={() => {
              commit('')
              setConflict(null)
            }}
          >
            ×
          </button>
        )}
      </div>
      {conflict && (
        <p className="wii-shortcut-conflict" role="alert">
          {conflict}
        </p>
      )}
    </div>
  )
}
