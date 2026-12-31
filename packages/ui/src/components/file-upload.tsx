import { useRef, useState, type ChangeEvent } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type UploadOutcome = {
  status: 'success' | 'skipped' | 'failed'
  message?: string
}

export type UploadEntry = {
  id: string
  file: File
  status: 'uploading' | 'success' | 'skipped' | 'failed'
  message?: string
}

export type FileUploadProps = {
  accept?: string
  multiple?: boolean
  onUpload: (file: File) => Promise<UploadOutcome>
  label?: string
  className?: string
}

export function FileUpload({
  accept,
  multiple = true,
  onUpload,
  label,
  className,
}: FileUploadProps) {
  const text = useText()
  const resolvedLabel = label ?? text('chooseFilesUpload')
  const [entries, setEntries] = useState<UploadEntry[]>([])
  const [busy, setBusy] = useState(false)
  const seqRef = useRef(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const runUploadList = async (targets: UploadEntry[]) => {
    if (targets.length === 0) return
    setBusy(true)
    try {
      for (const entry of targets) {
        setEntries(prev =>
          prev.map(item =>
            item.id === entry.id ? { ...item, status: 'uploading', message: undefined } : item,
          ),
        )
        try {
          const outcome = await onUpload(entry.file)
          setEntries(prev =>
            prev.map(item =>
              item.id === entry.id
                ? { ...item, status: outcome.status, message: outcome.message }
                : item,
            ),
          )
        } catch (err) {
          const message = err instanceof Error ? err.message : text('uploadFailedShort')
          setEntries(prev =>
            prev.map(item =>
              item.id === entry.id ? { ...item, status: 'failed', message } : item,
            ),
          )
        }
      }
    } finally {
      setBusy(false)
    }
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files
    if (!fileList || fileList.length === 0) return
    const nextEntries: UploadEntry[] = Array.from(fileList).map(file => ({
      id: `upload-${++seqRef.current}`,
      file,
      status: 'uploading',
    }))
    event.target.value = ''
    setEntries(prev => [...prev, ...nextEntries])
    void runUploadList(nextEntries)
  }

  const failedEntries = entries.filter(e => e.status === 'failed')
  const successCount = entries.filter(e => e.status === 'success').length
  const skippedCount = entries.filter(e => e.status === 'skipped').length

  return (
    <div className={cn('wii-upload', className)} data-wii-file-upload="">
      <div className="wii-upload-bar">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          aria-label={resolvedLabel}
          className="wii-sr-only"
          onChange={handleChange}
        />
        <Button
          variant="outline"
          size="sm"
          loading={busy}
          onClick={() => inputRef.current?.click()}
        >
          {resolvedLabel}
        </Button>
        {failedEntries.length > 0 && (
          <Button
            variant="primary"
            size="sm"
            loading={busy}
            onClick={() => void runUploadList(failedEntries)}
          >
            {text('retryFailedOnly', failedEntries.length)}
          </Button>
        )}
      </div>

      {entries.length > 0 && (
        <>
          <p className="wii-upload-summary" role="status" aria-live="polite" data-testid="upload-summary">
            {text('uploadResultSummary', entries.length, successCount, skippedCount, failedEntries.length)}
          </p>
          <ul className="wii-upload-list">
            {entries.map(entry => (
              <li key={entry.id} className="wii-upload-item" data-status={entry.status}>
                <span>{entry.file.name}</span>
                <span className="wii-upload-item-meta">
                  {entry.status === 'uploading' && text('uploading')}
                  {entry.status === 'success' && text('statusSuccess')}
                  {entry.status === 'skipped' && (entry.message ? text('skippedWithReason', entry.message) : text('statusSkipped'))}
                  {entry.status === 'failed' && (entry.message ? text('failedWithReason', entry.message) : text('statusFailed'))}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
