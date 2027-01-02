import { useState, type HTMLAttributes, type KeyboardEvent } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Textarea } from './textarea.js'

export type PromptTokenKind = 'variable' | 'file' | 'command' | 'citation'

export interface PromptTokenSuggestion {
  id: string
  kind: PromptTokenKind
  label: string
  insertText: string
}

export interface PromptEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSubmit'> {
  value?: string
  defaultValue?: string
  placeholder?: string
  suggestions?: PromptTokenSuggestion[]
  submitLabel?: string
  disabled?: boolean
  onChange?: (value: string) => void
  onSubmit?: (payload: { value: string; variables: string[]; files: string[]; commands: string[] }) => void
}

function extractTokens(text: string) {
  const variables = Array.from(text.matchAll(/\{\{([\w.-]+)\}\}/g), m => m[1] ?? '').filter(Boolean)
  const files = Array.from(text.matchAll(/@([\w./-]+)/g), m => m[1] ?? '').filter(Boolean)
  const commands = Array.from(text.matchAll(/(?:^|\s)(\/[\w-]+)/g), m => m[1] ?? '').filter(Boolean)
  return { variables, files, commands }
}

export function PromptEditor({
  value,
  defaultValue = '',
  placeholder = 'Write a prompt using @file, /command, or {{variable}}...',
  suggestions = [],
  submitLabel = 'Run',
  disabled = false,
  onChange,
  onSubmit,
  className,
  ...rest
}: PromptEditorProps) {
  const [inner, setInner] = useState(defaultValue)
  const text = value ?? inner

  const update = (next: string) => {
    if (value === undefined) setInner(next)
    onChange?.(next)
  }

  const insertSuggestion = (item: PromptTokenSuggestion) => {
    const sep = text.length > 0 && !text.endsWith(' ') && !text.endsWith('\n') ? ' ' : ''
    update(`${text}${sep}${item.insertText} `)
  }

  const submit = () => {
    if (disabled || !text.trim()) return
    const parsed = extractTokens(text)
    onSubmit?.({ value: text, ...parsed })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      submit()
    }
  }

  const parsed = extractTokens(text)

  return (
    <div className={cn('wii-prompt-editor', className)} {...rest}>
      {suggestions.length > 0 && (
        <div className="wii-prompt-editor-bar" role="toolbar" aria-label="Prompt tokens">
          {suggestions.map(item => (
            <button
              key={item.id}
              type="button"
              className="wii-prompt-editor-chip"
              data-kind={item.kind}
              disabled={disabled}
              onClick={() => insertSuggestion(item)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      <Textarea
        className="wii-prompt-editor-input"
        aria-label="Prompt editor"
        placeholder={placeholder}
        value={text}
        disabled={disabled}
        rows={4}
        onChange={e => update(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <footer className="wii-prompt-editor-foot">
        <div className="wii-prompt-editor-summary">
          {parsed.files.length > 0 && <span>{parsed.files.length} file(s)</span>}
          {parsed.variables.length > 0 && <span>{parsed.variables.length} var(s)</span>}
          {parsed.commands.length > 0 && <span>{parsed.commands.length} cmd(s)</span>}
        </div>
        <Button
          size="sm"
          variant="primary"
          className="wii-prompt-editor-submit"
          disabled={disabled || !text.trim()}
          onClick={submit}
        >
          {submitLabel}
        </Button>
      </footer>
    </div>
  )
}
