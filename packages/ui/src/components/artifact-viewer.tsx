import { useState, type HTMLAttributes } from 'react'
import { CodeBlock } from './ai-workbench.js'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Badge } from './display.js'
import { NativeSelect } from './native-select.js'

export type ArtifactViewerKind = 'code' | 'markdown' | 'json' | 'table' | 'text'

export interface ArtifactVersion {
  id: string
  label: string
  content: string
  updatedAt?: string
}

export interface ArtifactViewerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onCopy'> {
  title: string
  kind?: ArtifactViewerKind
  language?: string
  content: string
  versions?: ArtifactVersion[]
  activeVersionId?: string
  onVersionChange?: (versionId: string) => void
  onCopy?: (content: string) => void
  onDownload?: (content: string, title: string) => void
}

function renderTablePreview(raw: string) {
  const lines = raw
    .trim()
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
  if (lines.length === 0) return null
  const rows = lines.map(line => line.split(',').map(cell => cell.trim()))
  const header = rows[0] ?? []
  const body = rows.slice(1)
  return (
    <table className="wii-artifact-viewer-table">
      <thead>
        <tr>
          {header.map((col, idx) => (
            <th key={idx}>{col}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {body.map((row, rIdx) => (
          <tr key={rIdx}>
            {row.map((cell, cIdx) => (
              <td key={cIdx}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function ArtifactViewer({
  title,
  kind = 'code',
  language,
  content,
  versions,
  activeVersionId,
  onVersionChange,
  onCopy,
  onDownload,
  className,
  ...rest
}: ArtifactViewerProps) {
  const [selectedId, setSelectedId] = useState(activeVersionId ?? versions?.[versions.length - 1]?.id ?? '')
  const [mode, setMode] = useState<'preview' | 'raw'>('preview')

  const currentVersionId = activeVersionId ?? selectedId
  const activeVersion = versions?.find(v => v.id === currentVersionId)
  const displayContent = activeVersion ? activeVersion.content : content

  const handleVersionSelect = (id: string) => {
    setSelectedId(id)
    onVersionChange?.(id)
  }

  let formattedJson: string | null = null
  if (kind === 'json') {
    try {
      formattedJson = JSON.stringify(JSON.parse(displayContent), null, 2)
    } catch {
      formattedJson = displayContent
    }
  }

  return (
    <section className={cn('wii-artifact-viewer', className)} aria-label={title} {...rest}>
      <header className="wii-artifact-viewer-head">
        <div className="wii-artifact-viewer-meta">
          <strong className="wii-artifact-viewer-title">{title}</strong>
          <Badge size="sm" tone="neutral" className="wii-artifact-viewer-badge">{language ?? kind}</Badge>
        </div>
        <div className="wii-artifact-viewer-actions">
          {versions && versions.length > 0 && (
            <NativeSelect
              size="sm"
              aria-label="Artifact version"
              className="wii-artifact-viewer-select"
              value={currentVersionId}
              onChange={e => handleVersionSelect(e.target.value)}
            >
              {versions.map(v => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </NativeSelect>
          )}
          <Button
            size="xs"
            variant="outline"
            className="wii-artifact-viewer-btn"
            aria-pressed={mode === 'preview'}
            onClick={() => setMode(mode === 'preview' ? 'raw' : 'preview')}
          >
            {mode === 'preview' ? 'Raw' : 'Preview'}
          </Button>
          {onCopy && (
            <Button size="xs" variant="outline" className="wii-artifact-viewer-btn" onClick={() => onCopy(displayContent)}>
              Copy
            </Button>
          )}
          {onDownload && (
            <Button size="xs" variant="outline" className="wii-artifact-viewer-btn" onClick={() => onDownload(displayContent, title)}>
              Download
            </Button>
          )}
        </div>
      </header>
      <div className="wii-artifact-viewer-body">
        {mode === 'raw' ? (
          <CodeBlock
            code={displayContent}
            language={language ?? kind}
            showHeader={false}
            showLineNumbers={false}
            className="wii-artifact-viewer-code"
          />
        ) : kind === 'table' ? (
          renderTablePreview(displayContent)
        ) : kind === 'json' ? (
          <CodeBlock
            code={formattedJson ?? displayContent}
            language={language ?? 'json'}
            showHeader={false}
            showLineNumbers={false}
            className="wii-artifact-viewer-code"
          />
        ) : (
          <CodeBlock
            code={displayContent}
            language={language ?? kind}
            showHeader={false}
            showLineNumbers={false}
            className="wii-artifact-viewer-code"
          />
        )}
      </div>
    </section>
  )
}
