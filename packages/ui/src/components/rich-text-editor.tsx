import { useRef, useState, type HTMLAttributes } from 'react'
import { cn } from './cn.js'
import { StreamingMarkdown } from './streaming-markdown.js'
import { Textarea } from './textarea.js'

export interface RichTextEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string
  defaultValue?: string
  placeholder?: string
  readOnly?: boolean
  onChange?: (value: string) => void
}

const TOOLBAR_ACTIONS: Array<{ id: string; label: string; prefix: string; suffix?: string }> = [
  { id: 'bold', label: 'B', prefix: '**', suffix: '**' },
  { id: 'italic', label: 'I', prefix: '_', suffix: '_' },
  { id: 'heading', label: 'H2', prefix: '\n## ', suffix: '' },
  { id: 'list', label: 'List', prefix: '\n- ', suffix: '' },
  { id: 'quote', label: 'Quote', prefix: '\n> ', suffix: '' },
  { id: 'code', label: 'Code', prefix: '`', suffix: '`' },
]

export function RichTextEditor({
  value,
  defaultValue = '',
  placeholder = 'Write structured content...',
  readOnly = false,
  onChange,
  className,
  ...rest
}: RichTextEditorProps) {
  const [inner, setInner] = useState(defaultValue)
  const [preview, setPreview] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const text = value ?? inner

  const update = (next: string) => {
    if (value === undefined) setInner(next)
    onChange?.(next)
  }

  const applyFormat = (prefix: string, suffix = '') => {
    if (readOnly) return
    const el = textareaRef.current
    if (!el) {
      update(`${text}${prefix}text${suffix}`)
      return
    }
    const start = el.selectionStart ?? text.length
    const end = el.selectionEnd ?? text.length
    const selected = text.slice(start, end) || 'text'
    const next = `${text.slice(0, start)}${prefix}${selected}${suffix}${text.slice(end)}`
    update(next)
  }

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0

  return (
    <section className={cn('wii-rich-text', className)} aria-label="Rich Text Editor" {...rest}>
      <header className="wii-rich-text-toolbar" role="toolbar" aria-label="Formatting">
        <div className="wii-rich-text-actions">
          {TOOLBAR_ACTIONS.map(action => (
            <button
              key={action.id}
              type="button"
              className="wii-rich-text-btn"
              disabled={readOnly || preview}
              onClick={() => applyFormat(action.prefix, action.suffix)}
            >
              {action.label}
            </button>
          ))}
        </div>
        <div className="wii-rich-text-right">
          <span className="wii-rich-text-count">{wordCount} words</span>
          <button
            type="button"
            className="wii-rich-text-btn"
            aria-pressed={preview}
            onClick={() => setPreview(p => !p)}
          >
            {preview ? 'Edit' : 'Preview'}
          </button>
        </div>
      </header>
      {preview ? (
        <div className="wii-rich-text-preview">
          <StreamingMarkdown content={text || '_Empty document_'} />
        </div>
      ) : (
        <Textarea
          ref={textareaRef}
          className="wii-rich-text-input"
          aria-label="Rich text content"
          placeholder={placeholder}
          value={text}
          readOnly={readOnly}
          rows={6}
          onChange={e => update(e.target.value)}
        />
      )}
    </section>
  )
}
