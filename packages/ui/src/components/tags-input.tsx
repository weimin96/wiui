import {
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
} from 'react'
import { assignRef, cn } from './cn.js'
import { isImeComposing } from './interaction-helpers.js'
import { useText } from './locale.js'

export type TagsInputProps = {
  id?: string
  name?: string
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (tags: string[]) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  placeholder?: string
  maxTags?: number
  allowDuplicates?: boolean
  validateTag?: (tag: string) => boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  className?: string
  ref?: Ref<HTMLInputElement>
}

export function TagsInput({
  id: providedId,
  name,
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  onBlur,
  placeholder,
  maxTags,
  allowDuplicates = false,
  validateTag,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  className,
  ref,
}: TagsInputProps) {
  const text = useText()
  const resolvedPlaceholder = placeholder ?? text('tagsPlaceholder')
  const resolvedAriaLabel = ariaLabel ?? text('tagsInputLabel')
  const autoId = useId()
  const id = providedId ?? autoId
  const [uncontrolled, setUncontrolled] = useState<string[]>(defaultValue)
  const isControlled = controlledValue !== undefined
  const tags = isControlled ? controlledValue : uncontrolled
  const [draft, setDraft] = useState('')
  const composingRef = useRef(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const commitTags = (next: string[]) => {
    if (disabled || readOnly) return
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  const addBatch = (rawTokens: string[]) => {
    if (disabled || readOnly) return
    const next = [...tags]
    for (const raw of rawTokens) {
      const token = raw.trim()
      if (!token) continue
      if (maxTags !== undefined && next.length >= maxTags) break
      if (!allowDuplicates && next.includes(token)) continue
      if (validateTag && !validateTag(token)) continue
      next.push(token)
    }
    if (next.length !== tags.length) {
      commitTags(next)
    }
  }

  const removeAt = (index: number) => {
    if (disabled || readOnly) return
    commitTags(tags.filter((_, i) => i !== index))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (composingRef.current || isImeComposing(event)) return
    if (event.key === 'Enter' || event.key === ',') {
      if (draft.trim()) {
        event.preventDefault()
        addBatch([draft])
        setDraft('')
      }
    } else if (event.key === 'Backspace' && draft === '' && tags.length > 0) {
      event.preventDefault()
      removeAt(tags.length - 1)
    }
  }

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData?.getData('text') ?? ''
    if (/[,;\n]/.test(pasted)) {
      event.preventDefault()
      addBatch(pasted.split(/[,;\n]+/))
      setDraft('')
    }
  }

  const atLimit = maxTags !== undefined && tags.length >= maxTags

  return (
    <div
      data-wii-tags-input=""
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-tags-input', className)}
      onClick={() => inputRef.current?.focus()}
    >
      {tags.map((tag, index) => (
        <span key={`${tag}-${index}`} className="wii-multi-select-chip">
          <span className="wii-multi-select-chip-label">{tag}</span>
          {!disabled && !readOnly && (
            <button
              type="button"
              className="wii-multi-select-chip-remove"
              aria-label={text('removeTagNamed', tag)}
              onClick={e => {
                e.stopPropagation()
                removeAt(index)
              }}
            >
              ×
            </button>
          )}
        </span>
      ))}
      <input
        ref={node => {
          inputRef.current = node
          assignRef(ref, node)
        }}
        id={id}
        name={name}
        type="text"
        value={draft}
        disabled={disabled}
        readOnly={readOnly || atLimit}
        required={required && tags.length === 0}
        placeholder={tags.length === 0 ? resolvedPlaceholder : atLimit ? '' : text('addMoreTags')}
        aria-label={resolvedAriaLabel}
        aria-describedby={ariaDescribedBy}
        aria-errormessage={ariaErrorMessage}
        aria-invalid={invalid || ariaInvalid || undefined}
        aria-required={required || ariaRequired || undefined}
        className="wii-tags-input-field"
        onCompositionStart={() => {
          composingRef.current = true
        }}
        onCompositionEnd={() => {
          composingRef.current = false
        }}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onBlur={e => {
          if (draft.trim()) {
            addBatch([draft])
            setDraft('')
          }
          onBlur?.(e)
        }}
      />
    </div>
  )
}
