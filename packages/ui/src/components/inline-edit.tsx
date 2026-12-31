import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { cn } from './cn.js'
import { IconButton } from './icon-button.js'
import { Input } from './input.js'
import { useText } from './locale.js'

export type InlineEditProps = {
  value: string
  onSave: (next: string) => Promise<void> | void
  label: string
  placeholder?: string
  validate?: (next: string) => string | undefined
  disabled?: boolean
  className?: string
}

export function InlineEdit({
  value,
  onSave,
  label,
  placeholder,
  validate,
  disabled = false,
  className,
}: InlineEditProps) {
  const text = useText()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const mountedRef = useRef(true)
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
    }
  }, [])

  useLayoutEffect(() => {
    if (!editing) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [editing])

  const beginEdit = () => {
    if (disabled) return
    setDraft(value)
    setValidationError(null)
    setSaveError(null)
    setJustSaved(false)
    setEditing(true)
  }

  const cancelEdit = () => {
    if (saving) return
    setEditing(false)
    setDraft(value)
    setValidationError(null)
    setSaveError(null)
    requestAnimationFrame(() => triggerRef.current?.focus())
  }

  const submit = async () => {
    if (saving || disabled) return
    const invalid = validate?.(draft)
    if (invalid) {
      setValidationError(invalid)
      requestAnimationFrame(() => inputRef.current?.focus())
      return
    }
    setValidationError(null)
    setSaveError(null)
    setSaving(true)
    try {
      await onSave(draft)
      if (!mountedRef.current) return
      setSaving(false)
      setEditing(false)
      setJustSaved(true)
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
      savedTimerRef.current = setTimeout(() => {
        if (mountedRef.current) setJustSaved(false)
      }, 1800)
      requestAnimationFrame(() => triggerRef.current?.focus())
    } catch (error) {
      if (!mountedRef.current) return
      setSaving(false)
      setSaveError(
        error instanceof Error && error.message
          ? error.message
          : text('saveFailedKeep'),
      )
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const native = event.nativeEvent
    if (native.isComposing || event.keyCode === 229) return
    if (event.key === 'Enter') {
      event.preventDefault()
      void submit()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      cancelEdit()
    }
  }

  const error = validationError ?? saveError

  return (
    <div
      data-wii-inline-edit=""
      data-editing={editing ? 'true' : 'false'}
      data-saving={saving ? '' : undefined}
      className={cn('wii-inline-edit', className)}
    >
      {editing ? (
        <div className="wii-inline-edit-editor">
          <div className="wii-inline-edit-field">
            <Input
              ref={inputRef}
              aria-label={label}
              value={draft}
              placeholder={placeholder}
              invalid={Boolean(error)}
              disabled={disabled || saving}
              onChange={event => {
                setDraft(event.target.value)
                if (validationError) setValidationError(null)
                if (saveError) setSaveError(null)
              }}
              onKeyDown={handleKeyDown}
            />
            <div className="wii-inline-edit-actions">
              <IconButton
                size="xs"
                variant="primary"
                aria-label={text('saveNamed', label)}
                loading={saving}
                disabled={disabled}
                onClick={() => void submit()}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="m3.4 8.3 2.9 2.9 6-6.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </IconButton>
              <IconButton
                size="xs"
                variant="ghost"
                aria-label={text('cancelEditNamed', label)}
                disabled={saving}
                onClick={cancelEdit}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </IconButton>
            </div>
          </div>
          {error && (
            <p role="alert" className="wii-form-error">
              {error}
            </p>
          )}
        </div>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          className="wii-inline-edit-trigger"
          aria-label={text('editCurrent', label, value || placeholder || text('emptyValue'))}
          disabled={disabled}
          onClick={beginEdit}
        >
          <span className="wii-inline-edit-value" data-placeholder={value ? undefined : ''}>
            {value || placeholder || '—'}
          </span>
          <span className="wii-inline-edit-pencil" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="m10.8 2.8 2.4 2.4-7.4 7.4-3 .6.6-3 7.4-7.4Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
      )}
      {justSaved && !editing && (
        <span className="wii-inline-edit-saved" role="status">
          {text('statusSaved')}
        </span>
      )}
    </div>
  )
}
