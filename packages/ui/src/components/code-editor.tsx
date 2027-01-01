import { useState, type HTMLAttributes, type KeyboardEvent } from 'react'
import { cn } from './cn.js'

export interface CodeEditorDiagnostic {
  line: number
  severity: 'error' | 'warning'
  message: string
}

export interface CodeEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string
  defaultValue?: string
  language?: string
  filename?: string
  readOnly?: boolean
  diagnostics?: CodeEditorDiagnostic[]
  onChange?: (value: string) => void
}

export function CodeEditor({
  value,
  defaultValue = '',
  language = 'typescript',
  filename,
  readOnly = false,
  diagnostics = [],
  onChange,
  className,
  ...rest
}: CodeEditorProps) {
  const [inner, setInner] = useState(defaultValue)
  const code = value ?? inner
  const lines = code.split('\n')

  const update = (next: string) => {
    if (value === undefined) setInner(next)
    onChange?.(next)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Tab' && !readOnly) {
      event.preventDefault()
      const el = event.currentTarget
      const start = el.selectionStart
      const end = el.selectionEnd
      const next = `${code.slice(0, start)}  ${code.slice(end)}`
      update(next)
    }
  }

  const diagByLine = new Map(diagnostics.map(d => [d.line, d]))

  return (
    <section className={cn('wii-code-editor', className)} aria-label={filename ?? 'Code Editor'} {...rest}>
      <header className="wii-code-editor-head">
        <span className="wii-code-editor-file">{filename ?? 'untitled.ts'}</span>
        <div className="wii-code-editor-meta">
          <span>{language}</span>
          <span>{lines.length} lines</span>
          {diagnostics.length > 0 && <span className="wii-code-editor-diag-count">{diagnostics.length} issue(s)</span>}
        </div>
      </header>
      <div className="wii-code-editor-body">
        <div className="wii-code-editor-gutter" aria-hidden="true">
          {lines.map((_, i) => {
            const lineNum = i + 1
            const diag = diagByLine.get(lineNum)
            return (
              <div
                key={lineNum}
                className="wii-code-editor-line-num"
                data-severity={diag?.severity}
                title={diag?.message}
              >
                {lineNum}
              </div>
            )
          })}
        </div>
        <textarea
          className="wii-code-editor-input"
          aria-label={filename ?? 'Code input'}
          spellCheck={false}
          readOnly={readOnly}
          value={code}
          rows={Math.max(6, lines.length)}
          onChange={e => update(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
    </section>
  )
}
