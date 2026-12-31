import {
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type Ref,
} from 'react'
import { Button } from './button.js'
import { assignRef, cn } from './cn.js'
import { useText } from './locale.js'

export type DropzoneUploadHelpers = {
  /** Report upload progress in the range 0–1. */
  onProgress: (progress: number) => void
  signal: AbortSignal
}

export type DropzoneProps = {
  onUpload?: (file: File, helpers: DropzoneUploadHelpers) => Promise<void>
  /** Optional controlled file list for Form.Control integration. */
  value?: File[]
  onValueChange?: (files: File[]) => void
  onBlur?: (event: FocusEvent<HTMLButtonElement>) => void
  /** Maximum number of concurrent uploads. Defaults to 3. */
  maxConcurrent?: number
  accept?: string
  multiple?: boolean
  maxSize?: number
  maxFiles?: number
  validateFile?: (file: File) => string | undefined
  label?: string
  hint?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  id?: string
  name?: string
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  ref?: Ref<HTMLButtonElement>
}

type DropzoneEntryStatus = 'queued' | 'uploading' | 'success' | 'error' | 'cancelled'
type DropzoneEntry = {
  id: string
  file: File
  status: DropzoneEntryStatus
  progress: number
  error?: string
  previewUrl?: string
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept?.trim()) return true
  return accept.split(',').some(rawToken => {
    const token = rawToken.trim().toLowerCase()
    if (!token) return false
    if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token)
    if (token.endsWith('/*')) return file.type.toLowerCase().startsWith(token.slice(0, -1))
    return file.type.toLowerCase() === token
  })
}

function UploadIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 15.5V5.2M12 5.2 8.2 9M12 5.2 15.8 9M5 14.5v2.8A2.7 2.7 0 0 0 7.7 20h8.6a2.7 2.7 0 0 0 2.7-2.7v-2.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function FileIcon({ image = false }: { image?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {image ? (
        <>
          <rect x="2.8" y="3.8" width="14.4" height="12.4" rx="2.4" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="7.1" cy="8" r="1.2" fill="currentColor" />
          <path d="m4.3 14 3.8-3.4 2.9 2.5 2.2-1.9 3 2.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M5.2 2.8h6.1l4 4v10.4H5.2a1.7 1.7 0 0 1-1.7-1.7V4.5a1.7 1.7 0 0 1 1.7-1.7Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M11.2 2.8v4.2h4.1" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}

export function Dropzone({
  onUpload,
  onValueChange,
  onBlur,
  maxConcurrent = 3,
  accept,
  multiple = true,
  maxSize,
  maxFiles,
  validateFile,
  label,
  hint,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  id: providedId,
  name,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  ref,
}: DropzoneProps) {
  const text = useText()
  const resolvedLabel = label ?? text('uploadFiles')
  const autoId = useId()
  const inputId = providedId ?? autoId
  const inputRef = useRef<HTMLInputElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const controllersRef = useRef<Map<string, AbortController>>(new Map())
  const previewUrlsRef = useRef<Set<string>>(new Set())
  const queueRef = useRef<DropzoneEntry[]>([])
  const activeCountRef = useRef(0)
  const seqRef = useRef(0)
  const [entries, setEntries] = useState<DropzoneEntry[]>([])
  const [dragging, setDragging] = useState(false)

  const safeRevoke = (url: string) => {
    try {
      URL.revokeObjectURL?.(url)
    } catch {
      // Object URLs may be unavailable in non-browser test environments.
    }
  }

  useEffect(
    () => () => {
      queueRef.current = []
      for (const controller of controllersRef.current.values()) controller.abort()
      controllersRef.current.clear()
      for (const url of previewUrlsRef.current) safeRevoke(url)
      previewUrlsRef.current.clear()
    },
    [],
  )

  const emitFiles = (nextEntries: DropzoneEntry[]) => {
    if (!onValueChange) return
    const validFiles = nextEntries
      .filter(entry => entry.status === 'success' || entry.status === 'uploading' || entry.status === 'queued')
      .map(entry => entry.file)
    onValueChange(validFiles)
  }

  const updateEntry = (id: string, patch: Partial<DropzoneEntry>) => {
    setEntries(prev => {
      const next = prev.map(entry => (entry.id === id ? { ...entry, ...patch } : entry))
      if (patch.status === 'success' || patch.status === 'error' || patch.status === 'cancelled') {
        emitFiles(next)
      }
      return next
    })
  }

  const drainQueue = () => {
    const limit = Math.max(1, maxConcurrent)
    while (activeCountRef.current < limit && queueRef.current.length > 0) {
      const next = queueRef.current.shift()
      if (!next) break
      void runUpload(next)
    }
  }

  const runUpload = async (entry: DropzoneEntry) => {
    if (!onUpload) {
      updateEntry(entry.id, { status: 'success', progress: 100 })
      return
    }
    activeCountRef.current += 1
    const controller = new AbortController()
    controllersRef.current.set(entry.id, controller)
    updateEntry(entry.id, { status: 'uploading', progress: 0, error: undefined })
    try {
      await onUpload(entry.file, {
        signal: controller.signal,
        onProgress: value => {
          if (controller.signal.aborted) return
          const percent = value <= 1 ? value * 100 : value
          updateEntry(entry.id, { progress: Math.max(0, Math.min(100, Math.round(percent))) })
        },
      })
      if (controller.signal.aborted) updateEntry(entry.id, { status: 'cancelled' })
      else updateEntry(entry.id, { status: 'success', progress: 100 })
    } catch (error) {
      if (controller.signal.aborted) updateEntry(entry.id, { status: 'cancelled' })
      else {
        updateEntry(entry.id, {
          status: 'error',
          error: error instanceof Error && error.message ? error.message : text('uploadFailedRetry'),
        })
      }
    } finally {
      controllersRef.current.delete(entry.id)
      activeCountRef.current = Math.max(0, activeCountRef.current - 1)
      drainQueue()
    }
  }

  const enqueueEntry = (entry: DropzoneEntry) => {
    if (!onUpload) {
      updateEntry(entry.id, { status: 'success', progress: 100 })
      return
    }
    queueRef.current.push(entry)
    drainQueue()
  }

  const removeEntry = (entry: DropzoneEntry) => {
    queueRef.current = queueRef.current.filter(item => item.id !== entry.id)
    controllersRef.current.get(entry.id)?.abort()
    controllersRef.current.delete(entry.id)
    if (entry.previewUrl) {
      safeRevoke(entry.previewUrl)
      previewUrlsRef.current.delete(entry.previewUrl)
    }
    setEntries(prev => {
      const next = prev.filter(item => item.id !== entry.id)
      emitFiles(next)
      return next
    })
  }

  const addFiles = (files: File[]) => {
    if (disabled || readOnly || files.length === 0) return
    if (!multiple) {
      queueRef.current = []
      for (const controller of controllersRef.current.values()) controller.abort()
      controllersRef.current.clear()
      for (const url of previewUrlsRef.current) safeRevoke(url)
      previewUrlsRef.current.clear()
      setEntries([])
    }
    const currentCount = multiple ? entries.length : 0
    const limit = multiple ? maxFiles ?? Number.POSITIVE_INFINITY : 1
    const incoming = multiple ? files : files.slice(0, 1)
    let acceptedCount = 0
    const created: DropzoneEntry[] = []
    for (const file of incoming) {
      const id = `drop-${++seqRef.current}`
      let error: string | undefined
      if (currentCount + acceptedCount >= limit) error = text('maxFiles', maxFiles ?? 1)
      else if (!matchesAccept(file, accept)) error = text('unsupportedType')
      else if (maxSize !== undefined && file.size > maxSize) error = text('fileTooLargeMax', formatBytes(maxSize))
      else error = validateFile?.(file)
      let previewUrl: string | undefined
      if (!error && file.type.startsWith('image/') && typeof URL.createObjectURL === 'function') {
        try {
          const url = URL.createObjectURL(file)
          if (typeof url === 'string' && url) {
            previewUrl = url
            previewUrlsRef.current.add(url)
          }
        } catch {
          previewUrl = undefined
        }
      }
      if (!error) acceptedCount += 1
      created.push({
        id,
        file,
        status: error ? 'error' : onUpload ? 'queued' : 'success',
        progress: error ? 0 : onUpload ? 0 : 100,
        error,
        previewUrl,
      })
    }
    setEntries(prev => {
      const next = [...(multiple ? prev : []), ...created]
      emitFiles(next)
      return next
    })
    for (const entry of created) {
      if (!entry.error && onUpload) enqueueEntry(entry)
    }
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? Array.from(event.target.files) : []
    event.target.value = ''
    addFiles(files)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (disabled || readOnly) return
    addFiles(Array.from(event.dataTransfer.files ?? []))
  }

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    if (disabled || readOnly) return
    const files = Array.from(event.clipboardData?.files ?? [])
    if (files.length > 0) {
      event.preventDefault()
      addFiles(files)
    }
  }

  const cancelledCount = entries.filter(e => e.status === 'cancelled').length
  const summary = entries.length > 0
    ? text('uploadSummary', entries.length, entries.filter(e => e.status === 'uploading' || e.status === 'queued').length, entries.filter(e => e.status === 'success').length, entries.filter(e => e.status === 'error').length)
      + (cancelledCount > 0 ? text('uploadSummaryCancelledSuffix', cancelledCount) : '')
    : null
  const defaultHint = hint ?? text('dropHint')

  return (
    <div
      data-wii-dropzone=""
      data-dragging={dragging ? '' : undefined}
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-dropzone', className)}
      onDragEnter={event => {
        event.preventDefault()
        if (!disabled && !readOnly) setDragging(true)
      }}
      onDragOver={event => {
        event.preventDefault()
        if (event.dataTransfer) event.dataTransfer.dropEffect = disabled || readOnly ? 'none' : 'copy'
      }}
      onDragLeave={event => {
        const next = event.relatedTarget as Node | null
        if (!next || !event.currentTarget.contains(next)) setDragging(false)
      }}
      onDrop={handleDrop}
      onPaste={handlePaste}
    >
      <input
        ref={inputRef}
        id={inputId}
        name={name}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled || readOnly}
        required={required}
        className="wii-sr-only"
        aria-label={ariaLabel ?? resolvedLabel}
        onChange={handleInputChange}
      />
      <button
        ref={node => {
          triggerRef.current = node
          assignRef(ref, node)
        }}
        type="button"
        className="wii-dropzone-trigger"
        disabled={disabled}
        aria-describedby={ariaDescribedBy}
        aria-errormessage={ariaErrorMessage}
        aria-invalid={invalid || ariaInvalid || undefined}
        aria-required={required || ariaRequired || undefined}
        aria-readonly={readOnly || undefined}
        onBlur={onBlur}
        onClick={() => {
          if (!readOnly) inputRef.current?.click()
        }}
      >
        <span className="wii-dropzone-icon" aria-hidden="true"><UploadIcon /></span>
        <span className="wii-dropzone-copy">
          <strong>{resolvedLabel}</strong>
          <span>{defaultHint}</span>
        </span>
      </button>

      {summary && <p className="wii-dropzone-summary" role="status" aria-live="polite">{summary}</p>}

      {entries.length > 0 && (
        <ul className="wii-dropzone-list" aria-label={text('uploadList')}>
          {entries.map(entry => {
            const isImage = entry.file.type.startsWith('image/')
            return (
              <li key={entry.id} className="wii-dropzone-item" data-status={entry.status}>
                <span className="wii-dropzone-thumb" aria-hidden="true">
                  {entry.previewUrl ? <img src={entry.previewUrl} alt="" /> : <FileIcon image={isImage} />}
                </span>
                <div className="wii-dropzone-item-main">
                  <div className="wii-dropzone-item-head">
                    <span className="wii-dropzone-item-name">{entry.file.name}</span>
                    <span className="wii-dropzone-item-status">
                      {entry.status === 'queued' && text('statusQueued')}
                      {entry.status === 'uploading' && `${entry.progress}%`}
                      {entry.status === 'success' && text('statusUploaded')}
                      {entry.status === 'cancelled' && text('statusCancelled')}
                      {entry.status === 'error' && (entry.error ?? text('uploadFailed'))}
                    </span>
                  </div>
                  {entry.status === 'uploading' && (
                    <div className="wii-dropzone-progress" role="progressbar" aria-label={text('uploadProgress', entry.file.name)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={entry.progress}>
                      <span style={{ width: `${entry.progress}%` }} />
                    </div>
                  )}
                </div>
                <div className="wii-dropzone-item-actions">
                  {(entry.status === 'uploading' || entry.status === 'queued') && (
                    <Button size="xs" variant="ghost" aria-label={text('cancelUpload', entry.file.name)} onClick={() => {
                      queueRef.current = queueRef.current.filter(item => item.id !== entry.id)
                      controllersRef.current.get(entry.id)?.abort()
                      updateEntry(entry.id, { status: 'cancelled' })
                    }}>{text('cancel')}</Button>
                  )}
                  {(entry.status === 'error' || entry.status === 'cancelled') && (
                    <Button size="xs" variant="ghost" aria-label={text('retryUpload', entry.file.name)} onClick={() => {
                      updateEntry(entry.id, { status: 'queued', error: undefined })
                      enqueueEntry(entry)
                    }}>{text('retry')}</Button>
                  )}
                  <Button size="xs" variant="ghost" aria-label={text('removeNamed', entry.file.name)} onClick={() => removeEntry(entry)}>{text('remove')}</Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
