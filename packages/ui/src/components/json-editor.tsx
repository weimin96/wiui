import { useMemo, useState, type ComponentPropsWithRef } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Badge } from './display.js'
import { Textarea } from './textarea.js'

export type JSONEditorProps = Omit<ComponentPropsWithRef<'section'>, 'onChange'> & {
  title?: string
  value?: string
  defaultValue?: string
  onChange?: (raw: string) => void
  onValidJsonChange?: (parsed: unknown) => void
  readOnly?: boolean
  rows?: number
}

function parseJsonSafe(raw: string): { ok: true; data: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, data: JSON.parse(raw) }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' }
  }
}

export function JSONEditor({
  title = 'JSON Editor',
  value: controlledValue,
  defaultValue = '{}',
  onChange,
  onValidJsonChange,
  readOnly = false,
  rows = 8,
  className,
  ...props
}: JSONEditorProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled

  const parsed = useMemo(() => parseJsonSafe(value), [value])

  const update = (next: string) => {
    if (!isControlled) setUncontrolled(next)
    onChange?.(next)
    const check = parseJsonSafe(next)
    if (check.ok) onValidJsonChange?.(check.data)
  }

  const formatJson = () => {
    if (!parsed.ok) return
    update(JSON.stringify(parsed.data, null, 2))
  }

  const minifyJson = () => {
    if (!parsed.ok) return
    update(JSON.stringify(parsed.data))
  }

  return (
    <section
      {...props}
      aria-label={title}
      data-wii-json-editor=""
      data-invalid={!parsed.ok ? '' : undefined}
      className={cn('wii-json-editor', className)}
    >
      <header className="wii-json-editor-head">
        <div className="wii-json-editor-title-row">
          <strong>{title}</strong>
          <Badge
            size="sm"
            tone={parsed.ok ? 'success' : 'danger'}
            className="wii-json-editor-badge"
            data-valid={parsed.ok ? 'true' : 'false'}
          >
            {parsed.ok ? 'Valid JSON' : 'Syntax Error'}
          </Badge>
        </div>
        {!readOnly && (
          <div className="wii-json-editor-actions">
            <Button type="button" size="xs" variant="outline" disabled={!parsed.ok} onClick={formatJson}>
              Format
            </Button>
            <Button type="button" size="xs" variant="ghost" disabled={!parsed.ok} onClick={minifyJson}>
              Minify
            </Button>
          </div>
        )}
      </header>

      <Textarea
        aria-label={title}
        invalid={!parsed.ok}
        className="wii-json-editor-input"
        rows={rows}
        readOnly={readOnly}
        spellCheck={false}
        value={value}
        onChange={e => update(e.target.value)}
      />

      {!parsed.ok && (
        <div role="alert" className="wii-json-editor-error">
          {parsed.error}
        </div>
      )}
    </section>
  )
}
