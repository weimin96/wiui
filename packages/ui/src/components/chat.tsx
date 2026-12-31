import {
  useCallback,
  useLayoutEffect,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { useText } from './locale.js'
import type { AIRole } from './ai-protocol.js'

export type ChatMessageStatus = 'pending' | 'streaming' | 'completed' | 'stopped' | 'failed'

export type StreamingTextProps = {
  text: string
  streaming?: boolean
  stopped?: boolean
  status?: ChatMessageStatus
  className?: string
}

function resolveMessageState(
  status: ChatMessageStatus | undefined,
  streaming: boolean | undefined,
  stopped: boolean | undefined,
) {
  if (status !== undefined) {
    return {
      status,
      isStreaming: status === 'streaming',
      isStopped: status === 'stopped',
      isFailed: status === 'failed',
    }
  }
  // Terminal state wins over legacy boolean props when both streaming and stopped are true.
  const isStopped = Boolean(stopped)
  const isStreaming = !isStopped && Boolean(streaming)
  return {
    status: undefined,
    isStreaming,
    isStopped,
    isFailed: false,
  }
}

export function StreamingText({
  text,
  streaming = false,
  stopped = false,
  status,
  className,
}: StreamingTextProps) {
  const t = useText()
  const state = resolveMessageState(status, streaming, stopped)
  return (
    <div
      data-wii-streaming-text=""
      data-streaming={state.isStreaming ? '' : undefined}
      data-stopped={state.isStopped ? '' : undefined}
      data-status={state.status}
      className={cn('wii-streaming-text', className)}
    >
      <span>{text}</span>
      {state.isStreaming && <span className="wii-streaming-cursor" aria-hidden="true" />}
      {state.isStopped && <span className="wii-streaming-stopped">{t('streamingStopped')}</span>}
      {state.isFailed && <span className="wii-streaming-failed">{t('streamingFailed')}</span>}
    </div>
  )
}

export type ChatMessageProps = {
  role: AIRole
  content: string
  streaming?: boolean
  stopped?: boolean
  status?: ChatMessageStatus
  children?: ReactNode
  className?: string
}

export function ChatMessage({
  role,
  content,
  streaming = false,
  stopped = false,
  status,
  children,
  className,
}: ChatMessageProps) {
  const text = useText()
  const roleLabel = role === 'user' ? text('roleUser') : role === 'assistant' ? text('roleAssistant') : text('roleSystem')
  const state = resolveMessageState(status, streaming, stopped)
  return (
    <article
      aria-label={text('messageAria', roleLabel)}
      data-wii-chat-message=""
      data-role={role}
      data-streaming={state.isStreaming ? '' : undefined}
      data-stopped={state.isStopped ? '' : undefined}
      data-status={state.status}
      className={cn('wii-chat-message', className)}
    >
      <div className="wii-chat-role">
        <span>{roleLabel}</span>
        {state.isStreaming && (
          <span className="wii-chat-streaming-badge">
            <span className="wii-chat-streaming-dot" aria-hidden="true" />
            {text('generatingEllipsis')}
          </span>
        )}
        {state.isFailed && <span className="wii-chat-failed-badge">{text('generationFailed')}</span>}
      </div>
      <StreamingText
        text={content}
        status={status}
        streaming={state.isStreaming}
        stopped={state.isStopped}
      />
      {children}
    </article>
  )
}

export type ChatAttachmentItem = {
  id: string
  file: File
  status: 'uploading' | 'ready' | 'failed'
  error?: string
  previewUrl?: string
}

export type ChatSlashCommand = {
  id: string
  command: string
  label: string
  description?: string
  template?: string
}

export type ChatModelOption = {
  id: string
  label: string
  badge?: string
}

export type ChatModeOption = {
  id: string
  label: string
  icon?: ReactNode
}

export type ChatSendPayload = {
  text: string
  attachments: ChatAttachmentItem[]
  modelId?: string
  activeModes?: string[]
  quotedText?: string
  /** Idempotency key for a logical message; reused across retries of the same submission. */
  submissionId?: string
}

export type ChatComposerProps = {
  value?: string
  defaultValue?: string
  onChange?: (next: string) => void
  onSend: (payload: ChatSendPayload) => void | boolean | Promise<void | boolean>
  onSendError?: (error: unknown, payload: ChatSendPayload) => void
  onStop?: () => void
  onAttach?: (file: File) => Promise<{ status: 'ready' | 'failed'; error?: string }>
  streaming?: boolean
  disabled?: boolean
  placeholder?: string
  /** Optional quick-start prompt chips shown above the composer when input is empty. */
  suggestions?: string[]
  /** Optional slash commands triggered when typing `/`. */
  slashCommands?: ChatSlashCommand[]
  onSelectCommand?: (cmd: ChatSlashCommand) => void
  /** Optional model selector list in the bottom toolbar. */
  models?: ChatModelOption[]
  modelId?: string
  defaultModelId?: string
  onModelChange?: (modelId: string) => void
  /** Optional capability toggle pills (e.g. deep thinking, web search, RAG). */
  modes?: ChatModeOption[]
  activeModes?: string[]
  defaultActiveModes?: string[]
  onActiveModesChange?: (modeIds: string[]) => void
  /** Optional quoted reference text displayed as a dismissible bar above the input. */
  quotedText?: string
  onClearQuote?: () => void
  /** Show voice dictation toggle button. */
  showVoice?: boolean
  voiceActive?: boolean
  onVoiceToggle?: () => void
  /** Optional character limit & counter display. */
  maxLength?: number
  showCount?: boolean
  /** Accepted file types for upload/paste/drop (MIME, wildcard MIME, or extensions). */
  accept?: string
  /** Maximum number of attachments retained in the composer. */
  maxFiles?: number
  /** Maximum size of a single file in bytes. */
  maxSize?: number
  onFilesRejected?: (rejected: { file: File; reason: string }[]) => void
  className?: string
}

type SendSnapshot = {
  submissionId: string
  draftText: string
  payload: ChatSendPayload
  fingerprint: string
}

type SendFailureState = {
  snapshot: SendSnapshot
  error: unknown
}

let composerInstanceSeq = 0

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

function computePayloadFingerprint(payload: ChatSendPayload): string {
  return JSON.stringify([
    payload.text,
    payload.attachments.map(a => a.id),
    payload.modelId ?? '',
    payload.activeModes ?? [],
    payload.quotedText ?? '',
  ])
}

export function ChatComposer({
  value: controlledValue,
  defaultValue = '',
  onChange,
  onSend,
  onSendError,
  onStop,
  onAttach,
  streaming = false,
  disabled = false,
  placeholder,
  suggestions,
  slashCommands,
  onSelectCommand,
  models,
  modelId: controlledModelId,
  defaultModelId,
  onModelChange,
  modes,
  activeModes: controlledModes,
  defaultActiveModes = [],
  onActiveModesChange,
  quotedText,
  onClearQuote,
  showVoice = false,
  voiceActive = false,
  onVoiceToggle,
  maxLength,
  showCount = false,
  accept,
  maxFiles,
  maxSize,
  onFilesRejected,
  className,
}: ChatComposerProps) {
  const text = useText()
  const resolvedPlaceholder = placeholder ?? text('composerPlaceholder')
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const value = controlledValue !== undefined ? controlledValue : uncontrolledValue

  const [uncontrolledModelId, setUncontrolledModelId] = useState(
    defaultModelId ?? models?.[0]?.id ?? '',
  )
  const activeModelId = controlledModelId !== undefined ? controlledModelId : uncontrolledModelId

  const [uncontrolledModes, setUncontrolledModes] = useState<string[]>(defaultActiveModes)
  const activeModes = controlledModes !== undefined ? controlledModes : uncontrolledModes

  const [attachments, setAttachments] = useState<ChatAttachmentItem[]>([])
  const [dragging, setDragging] = useState(false)
  const [slashIndex, setSlashIndex] = useState(0)
  const [slashDismissed, setSlashDismissed] = useState(false)
  const [sendFailure, setSendFailure] = useState<SendFailureState | null>(null)
  const [fileRejectionReasons, setFileRejectionReasons] = useState<string[]>([])

  const [instanceId] = useState(() => `chat-${++composerInstanceSeq}`)
  const composingRef = useRef(false)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const seqRef = useRef(0)
  const submitSeqRef = useRef(0)
  const valueRef = useRef(value)
  const attachmentsRef = useRef<ChatAttachmentItem[]>([])
  const ownedUrlsRef = useRef<Set<string>>(new Set())
  const pendingSubmissionsRef = useRef<Map<string, SendSnapshot>>(new Map())
  const pendingFingerprintsRef = useRef<Set<string>>(new Set())
  const sendFailureRef = useRef<SendFailureState | null>(null)
  const mountedRef = useRef(true)

  // Keep the synchronous ref aligned with the latest committed input value (including controlled hosts
  // that retain their value after onChange), while setValue keeps it fresh within a single tick.
  useLayoutEffect(() => {
    valueRef.current = value
  })

  useEffect(() => {
    mountedRef.current = true
    const ownedUrls = ownedUrlsRef.current
    const pendingSubmissions = pendingSubmissionsRef.current
    const pendingFingerprints = pendingFingerprintsRef.current
    return () => {
      mountedRef.current = false
      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        for (const url of ownedUrls) URL.revokeObjectURL(url)
      }
      ownedUrls.clear()
      pendingSubmissions.clear()
      pendingFingerprints.clear()
    }
  }, [])

  // Auto-resize textarea height smoothly up to 200px
  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    const nextH = Math.min(200, Math.max(44, el.scrollHeight))
    el.style.height = `${nextH}px`
  }, [value])

  const setValue = (next: string) => {
    const clamped = maxLength !== undefined ? next.slice(0, maxLength) : next
    valueRef.current = clamped
    if (controlledValue === undefined) setUncontrolledValue(clamped)
    onChange?.(clamped)
    setSlashDismissed(false)
    setSlashIndex(0)
  }

  const commitAttachments = useCallback(
    (updater: (prev: ChatAttachmentItem[]) => ChatAttachmentItem[]) => {
      const next = updater(attachmentsRef.current)
      attachmentsRef.current = next
      setAttachments(next)
    },
    [],
  )

  const commitSendFailure = useCallback((next: SendFailureState | null) => {
    sendFailureRef.current = next
    setSendFailure(next)
  }, [])

  // Only revoke internally created blob URLs that are no longer shown in the composer
  // and no longer retained by a pending or failed submission snapshot.
  const revokeUnusedUrls = useCallback(() => {
    if (typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') return
    const referenced = new Set<string>()
    for (const att of attachmentsRef.current) {
      if (att.previewUrl) referenced.add(att.previewUrl)
    }
    for (const snapshot of pendingSubmissionsRef.current.values()) {
      for (const att of snapshot.payload.attachments) {
        if (att.previewUrl) referenced.add(att.previewUrl)
      }
    }
    const failure = sendFailureRef.current
    if (failure) {
      for (const att of failure.snapshot.payload.attachments) {
        if (att.previewUrl) referenced.add(att.previewUrl)
      }
    }
    for (const url of Array.from(ownedUrlsRef.current)) {
      if (!referenced.has(url)) {
        URL.revokeObjectURL(url)
        ownedUrlsRef.current.delete(url)
      }
    }
  }, [])

  const slashQuery = useMemo(() => {
    if (!slashCommands || slashCommands.length === 0 || slashDismissed) return null
    const match = /^\/([^\s]*)$/.exec(value.trimStart())
    return match ? match[1]!.toLowerCase() : null
  }, [slashCommands, slashDismissed, value])

  const matchedCommands = useMemo(() => {
    if (slashQuery === null || !slashCommands) return []
    return slashCommands.filter(
      c =>
        c.command.toLowerCase().includes(slashQuery) ||
        c.label.toLowerCase().includes(slashQuery),
    )
  }, [slashQuery, slashCommands])

  const showSlashMenu = slashQuery !== null && matchedCommands.length > 0

  const uploadAttachment = useCallback(
    async (entry: ChatAttachmentItem) => {
      if (!onAttach) {
        commitAttachments(prev =>
          prev.map(a => (a.id === entry.id ? { ...a, status: 'ready', error: undefined } : a)),
        )
        return
      }
      commitAttachments(prev =>
        prev.map(a => (a.id === entry.id ? { ...a, status: 'uploading', error: undefined } : a)),
      )
      try {
        const res = await onAttach(entry.file)
        commitAttachments(prev =>
          prev.map(a =>
            a.id === entry.id ? { ...a, status: res.status, error: res.error } : a,
          ),
        )
      } catch (err) {
        commitAttachments(prev =>
          prev.map(a =>
            a.id === entry.id
              ? { ...a, status: 'failed', error: err instanceof Error ? err.message : text('attachmentUploadFailed') }
              : a,
          ),
        )
      }
    },
    [onAttach, commitAttachments, text],
  )

  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      if (disabled) return
      const arr = Array.from(fileList)
      if (arr.length === 0) return

      const rejected: { file: File; reason: string }[] = []
      const next: ChatAttachmentItem[] = []
      const currentCount = attachmentsRef.current.length
      let acceptedCount = 0

      for (const file of arr) {
        let reason: string | undefined
        if (!matchesAccept(file, accept)) {
          reason = text('unsupportedFileType')
        } else if (maxSize !== undefined && file.size > maxSize) {
          reason = text('exceedsMaxSize', formatBytes(maxSize))
        } else if (maxFiles !== undefined && currentCount + acceptedCount >= maxFiles) {
          reason = text('exceedsMaxFiles', maxFiles)
        }

        if (reason) {
          rejected.push({ file, reason })
          continue
        }
        acceptedCount += 1

        let previewUrl: string | undefined
        if (
          file.type.startsWith('image/') &&
          typeof URL !== 'undefined' &&
          typeof URL.createObjectURL === 'function'
        ) {
          try {
            const url = URL.createObjectURL(file)
            if (typeof url === 'string' && url) {
              previewUrl = url
              ownedUrlsRef.current.add(url)
            }
          } catch {
            previewUrl = undefined
          }
        }
        next.push({
          id: `att-${++seqRef.current}`,
          file,
          status: 'uploading',
          previewUrl,
        })
      }

      setFileRejectionReasons(Array.from(new Set(rejected.map(item => item.reason))))
      if (rejected.length > 0) {
        try {
          onFilesRejected?.(rejected)
        } catch {
          // Host notification errors must not break file intake.
        }
      }
      if (next.length === 0) return

      commitAttachments(prev => [...prev, ...next])
      for (const item of next) {
        void uploadAttachment(item)
      }
    },
    [disabled, accept, maxSize, maxFiles, onFilesRejected, uploadAttachment, commitAttachments, text],
  )

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return
    addFiles(files)
    event.target.value = ''
  }

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = event.clipboardData?.files
    if (files && files.length > 0) {
      event.preventDefault()
      addFiles(files)
    }
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return
    event.preventDefault()
    if (!dragging) setDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDragging(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (disabled) return
    const files = event.dataTransfer?.files
    if (files && files.length > 0) addFiles(files)
  }

  const toggleMode = (modeId: string) => {
    if (disabled) return
    const next = activeModes.includes(modeId)
      ? activeModes.filter(id => id !== modeId)
      : [...activeModes, modeId]
    if (controlledModes === undefined) setUncontrolledModes(next)
    onActiveModesChange?.(next)
  }

  const applyCommand = (cmd: ChatSlashCommand) => {
    onSelectCommand?.(cmd)
    setValue(cmd.template ?? `${cmd.command} `)
    setSlashDismissed(true)
    textareaRef.current?.focus()
  }

  const hasFailedAttachment = attachments.some(a => a.status === 'failed')
  const hasUploadingAttachment = attachments.some(a => a.status === 'uploading')
  const canSend =
    !disabled &&
    !streaming &&
    !hasFailedAttachment &&
    !hasUploadingAttachment &&
    (value.trim().length > 0 || attachments.some(a => a.status === 'ready'))

  const removeAttachment = (id: string) => {
    commitAttachments(prev => prev.filter(a => a.id !== id))
    revokeUnusedUrls()
  }

  const handleSendFailure = (snapshot: SendSnapshot, error: unknown) => {
    try {
      onSendError?.(error, snapshot.payload)
    } catch {
      // Host error handler failures must not become unhandled rejections.
    }
    if (!mountedRef.current) return

    const inputEmpty = valueRef.current.trim().length === 0
    if (inputEmpty) {
      setValue(snapshot.draftText)
      const restoreItems = snapshot.payload.attachments
      if (restoreItems.length > 0) {
        commitAttachments(prev => {
          const existingIds = new Set(prev.map(a => a.id))
          const missing = restoreItems.filter(a => !existingIds.has(a.id))
          return missing.length > 0 ? [...prev, ...missing] : prev
        })
      }
    }
    commitSendFailure({ snapshot, error })
  }

  const executeSend = (snapshot: SendSnapshot, isRetry: boolean) => {
    if (pendingSubmissionsRef.current.has(snapshot.submissionId)) return
    if (pendingFingerprintsRef.current.has(snapshot.fingerprint)) return

    pendingSubmissionsRef.current.set(snapshot.submissionId, snapshot)
    pendingFingerprintsRef.current.add(snapshot.fingerprint)

    // Invoke onSend synchronously (preserving legacy timing), then settle via promise
    // with full catch/finally coverage so neither sync throws nor async rejections leak.
    const run = async () => {
      try {
        const result = await onSend(snapshot.payload)
        if (!mountedRef.current) return
        if (result === false) {
          handleSendFailure(snapshot, new Error(text('sendFailed')))
          return
        }
        if (isRetry) {
          if (valueRef.current === snapshot.draftText) {
            setValue('')
          }
          const sentIds = new Set(snapshot.payload.attachments.map(a => a.id))
          commitAttachments(prev => prev.filter(a => !sentIds.has(a.id)))
        }
        if (sendFailureRef.current?.snapshot.submissionId === snapshot.submissionId) {
          commitSendFailure(null)
        }
      } catch (error) {
        handleSendFailure(snapshot, error)
      } finally {
        pendingSubmissionsRef.current.delete(snapshot.submissionId)
        pendingFingerprintsRef.current.delete(snapshot.fingerprint)
        revokeUnusedUrls()
      }
    }

    void run().catch(error => {
      pendingSubmissionsRef.current.delete(snapshot.submissionId)
      pendingFingerprintsRef.current.delete(snapshot.fingerprint)
      revokeUnusedUrls()
      try {
        onSendError?.(error, snapshot.payload)
      } catch {
        // Swallow secondary errors so no unhandled rejection ever escapes.
      }
    })
  }

  const submit = () => {
    if (disabled || streaming) return
    const currentValue = valueRef.current
    const currentAttachments = attachmentsRef.current
    const ready = currentAttachments.filter(a => a.status === 'ready')
    if (
      currentAttachments.some(a => a.status === 'failed' || a.status === 'uploading') ||
      (currentValue.trim().length === 0 && ready.length === 0)
    ) {
      return
    }

    const basePayload: ChatSendPayload = {
      text: currentValue.trim(),
      attachments: ready,
      modelId: activeModelId || undefined,
      activeModes: activeModes.length > 0 ? activeModes : undefined,
      quotedText: quotedText || undefined,
    }
    const fingerprint = computePayloadFingerprint(basePayload)
    if (pendingFingerprintsRef.current.has(fingerprint)) return

    const submissionId = `${instanceId}-sub-${++submitSeqRef.current}`
    const snapshot: SendSnapshot = {
      submissionId,
      draftText: currentValue,
      payload: { ...basePayload, submissionId },
      fingerprint,
    }

    // Optimistically clear draft so the next message can be typed while sending.
    commitSendFailure(null)
    setValue('')
    const sentIds = new Set(ready.map(a => a.id))
    commitAttachments(prev => prev.filter(a => !sentIds.has(a.id)))
    setFileRejectionReasons([])

    executeSend(snapshot, false)
  }

  const retryFailed = (failure: SendFailureState) => {
    if (disabled || streaming) return
    if (pendingSubmissionsRef.current.has(failure.snapshot.submissionId)) return
    commitSendFailure(null)
    executeSend(failure.snapshot, true)
  }

  const restoreFailedDraft = (failure: SendFailureState) => {
    if (disabled) return
    setValue(failure.snapshot.draftText)
    const restoreItems = failure.snapshot.payload.attachments
    if (restoreItems.length > 0) {
      commitAttachments(prev => {
        const existingIds = new Set(prev.map(a => a.id))
        const missing = restoreItems.filter(a => !existingIds.has(a.id))
        return missing.length > 0 ? [...prev, ...missing] : prev
      })
    }
    commitSendFailure(null)
    revokeUnusedUrls()
    textareaRef.current?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const isComposing =
      composingRef.current || event.nativeEvent.isComposing || event.keyCode === 229
    if (isComposing) return

    if (showSlashMenu) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setSlashIndex(i => (i + 1) % matchedCommands.length)
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setSlashIndex(i => (i - 1 + matchedCommands.length) % matchedCommands.length)
        return
      }
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault()
        const cmd = matchedCommands[Math.min(slashIndex, matchedCommands.length - 1)]
        if (cmd) applyCommand(cmd)
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        setSlashDismissed(true)
        return
      }
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <div className={cn('wii-chat-composer-shell', className)}>
      {suggestions && suggestions.length > 0 && value.length === 0 && (
        <div className="wii-chat-suggestions" role="group" aria-label={text('suggestions')}>
          {suggestions.map(item => (
            <button
              key={item}
              type="button"
              className="wii-chat-suggestion-chip"
              disabled={disabled}
              onClick={() => {
                setValue(item)
                textareaRef.current?.focus()
              }}
            >
              {item}
            </button>
          ))}
        </div>
      )}

      <div
        className="wii-chat-composer"
        data-wii-chat-composer=""
        data-dragging={dragging ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {showSlashMenu && (
          <ul className="wii-chat-slash-menu" role="listbox" aria-label={text('slashCommands')}>
            {matchedCommands.map((cmd, idx) => (
              <li
                key={cmd.id}
                role="option"
                aria-selected={idx === slashIndex}
                data-active={idx === slashIndex ? '' : undefined}
                className="wii-chat-slash-item"
                onMouseEnter={() => setSlashIndex(idx)}
                onMouseDown={e => {
                  e.preventDefault()
                  applyCommand(cmd)
                }}
              >
                <code className="wii-chat-slash-cmd">{cmd.command}</code>
                <span className="wii-chat-slash-label">{cmd.label}</span>
                {cmd.description && <span className="wii-chat-slash-desc">{cmd.description}</span>}
              </li>
            ))}
          </ul>
        )}

        {quotedText && (
          <div className="wii-chat-quote-bar">
            <span className="wii-chat-quote-text" title={quotedText}>
              {text('quotedPrefix', quotedText)}
            </span>
            {onClearQuote && (
              <button
                type="button"
                className="wii-chat-quote-clear"
                aria-label={text('cancelQuote')}
                onClick={onClearQuote}
              >
                ×
              </button>
            )}
          </div>
        )}

        {attachments.length > 0 && (
          <ul className="wii-chat-attachments">
            {attachments.map(att => (
              <li key={att.id} className="wii-chat-attachment" data-status={att.status}>
                {att.previewUrl && (
                  <img src={att.previewUrl} alt="" className="wii-chat-attachment-thumb" />
                )}
                <div className="wii-chat-attachment-meta">
                  <span className="wii-chat-attachment-name">{att.file.name}</span>
                  <span className="wii-chat-attachment-size">{formatBytes(att.file.size)}</span>
                </div>
                <span className="wii-chat-attachment-status">
                  {att.status === 'uploading' && text('uploading')}
                  {att.status === 'ready' && text('attachmentReady')}
                  {att.status === 'failed' && text('attachmentFailed', att.error ?? text('pleaseRetry'))}
                </span>
                {att.status === 'failed' && (
                  <Button size="xs" variant="outline" onClick={() => void uploadAttachment(att)}>
                    {text('retryAttachment')}
                  </Button>
                )}
                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={text('removeNamed', att.file.name)}
                  onClick={() => removeAttachment(att.id)}
                >
                  ×
                </Button>
              </li>
            ))}
          </ul>
        )}

        {sendFailure && (
          <div className="wii-chat-send-error" role="alert">
            <span
              className="wii-chat-send-error-text"
              title={sendFailure.error instanceof Error ? sendFailure.error.message : undefined}
            >
              {text('sendFailed')}
            </span>
            <div className="wii-chat-send-error-actions">
              <Button
                size="xs"
                variant="outline"
                disabled={disabled}
                onClick={() => retryFailed(sendFailure)}
              >
                {text('retrySend')}
              </Button>
              {value !== sendFailure.snapshot.draftText && (
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={disabled}
                  onClick={() => restoreFailedDraft(sendFailure)}
                >
                  {text('restoreDraft')}
                </Button>
              )}
            </div>
          </div>
        )}

        {fileRejectionReasons.length > 0 && (
          <div className="wii-chat-file-errors" role="alert">
            {fileRejectionReasons.map(reason => (
              <p key={reason} className="wii-chat-file-error">
                {reason}
              </p>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          aria-label={text('inputMessage')}
          className="wii-chat-textarea"
          rows={2}
          disabled={disabled}
          maxLength={maxLength}
          placeholder={resolvedPlaceholder}
          value={value}
          onChange={e => setValue(e.target.value)}
          onPaste={handlePaste}
          onCompositionStart={() => {
            composingRef.current = true
          }}
          onCompositionEnd={() => {
            composingRef.current = false
          }}
          onKeyDown={handleKeyDown}
        />

        <div className="wii-chat-composer-bar">
          <div className="wii-chat-composer-tools">
            <input
              ref={fileRef}
              type="file"
              multiple
              accept={accept}
              aria-label={text('addAttachment')}
              className="wii-sr-only"
              onChange={handleFileChange}
            />
            <Button
              size="xs"
              variant="outline"
              disabled={disabled}
              onClick={() => fileRef.current?.click()}
            >
              {text('addAttachment')}
            </Button>

            {models && models.length > 0 && (
              <select
                aria-label={text('chooseModel')}
                disabled={disabled}
                className="wii-chat-model-select"
                value={activeModelId}
                onChange={e => {
                  if (controlledModelId === undefined) setUncontrolledModelId(e.target.value)
                  onModelChange?.(e.target.value)
                }}
              >
                {models.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.label}{m.badge ? ` · ${m.badge}` : ''}
                  </option>
                ))}
              </select>
            )}

            {modes && modes.length > 0 && (
              <div className="wii-chat-modes" role="group" aria-label={text('capabilityModes')}>
                {modes.map(mode => {
                  const active = activeModes.includes(mode.id)
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      data-active={active ? '' : undefined}
                      className="wii-chat-mode-pill"
                      onClick={() => toggleMode(mode.id)}
                    >
                      {mode.icon && <span aria-hidden="true">{mode.icon}</span>}
                      <span>{mode.label}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="wii-chat-composer-actions">
            {(showCount || maxLength !== undefined) && (
              <span className="wii-chat-char-count" aria-live="polite">
                {value.length}{maxLength !== undefined ? ` / ${maxLength}` : ''}
              </span>
            )}
            {showVoice && (
              <Button
                size="xs"
                variant={voiceActive ? 'primary' : 'ghost'}
                disabled={disabled}
                aria-pressed={voiceActive}
                aria-label={voiceActive ? text('stopVoice') : text('voiceInput')}
                onClick={() => onVoiceToggle?.()}
              >
                {voiceActive ? text('dictating') : text('voice')}
              </Button>
            )}
            {streaming ? (
              <Button size="sm" variant="danger" onClick={() => onStop?.()}>
                {text('stopGenerating')}
              </Button>
            ) : (
              <Button size="sm" variant="primary" disabled={!canSend} onClick={submit}>
                {text('send')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export type ChatTranscriptProps = {
  children: ReactNode
  dependency: unknown
  height?: number
  className?: string
  /** Whether earlier history exists on the server; enables the load-earlier affordance. */
  hasEarlier?: boolean
  loadingEarlier?: boolean
  onLoadEarlier?: () => void
}

export function ChatTranscript({
  children,
  dependency,
  height = 280,
  className,
  hasEarlier = false,
  loadingEarlier = false,
  onLoadEarlier,
}: ChatTranscriptProps) {
  const text = useText()
  const ref = useRef<HTMLDivElement | null>(null)
  const [follow, setFollow] = useState(true)
  const pendingPrependRef = useRef(false)
  const previousHeightRef = useRef(0)
  const topTriggeredRef = useRef(false)

  const scrollToBottom = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.scrollTop = el.scrollHeight
    setFollow(true)
  }, [])

  const loadEarlier = useCallback(() => {
    const el = ref.current
    if (!el || !onLoadEarlier || loadingEarlier) return
    previousHeightRef.current = el.scrollHeight
    pendingPrependRef.current = true
    setFollow(false)
    onLoadEarlier()
  }, [onLoadEarlier, loadingEarlier])

  useEffect(() => {
    if (!follow) return
    const el = ref.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [dependency, follow])

  // Preserve the reading anchor when older messages are prepended.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !pendingPrependRef.current) return
    const delta = el.scrollHeight - previousHeightRef.current
    if (delta > 0.5) {
      el.scrollTop += delta
      pendingPrependRef.current = false
    }
  }, [dependency, children])

  const handleScroll = () => {
    const el = ref.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setFollow(distanceFromBottom <= 24)
    if (el.scrollTop <= 8) {
      if (hasEarlier && onLoadEarlier && !loadingEarlier && !topTriggeredRef.current) {
        topTriggeredRef.current = true
        loadEarlier()
      }
    } else if (el.scrollTop > 24) {
      topTriggeredRef.current = false
    }
  }

  return (
    <div className={cn('wii-chat-transcript-wrap', className)}>
      {hasEarlier && onLoadEarlier && (
        <div className="wii-chat-load-earlier">
          <Button
            size="xs"
            variant="ghost"
            loading={loadingEarlier}
            disabled={loadingEarlier}
            onClick={loadEarlier}
          >
            {loadingEarlier ? text('loading') : text('loadEarlierMessages')}
          </Button>
        </div>
      )}
      <div
        ref={ref}
        role="log"
        aria-live="polite"
        data-wii-chat-transcript=""
        data-following={follow ? '' : undefined}
        className="wii-chat-transcript"
        style={{ height: `${height}px` }}
        onScroll={handleScroll}
      >
        {children}
      </div>
      {!follow && (
        <Button
          size="xs"
          variant="secondary"
          className="wii-chat-jump-bottom"
          onClick={scrollToBottom}
        >
          {text('backToBottom')}
        </Button>
      )}
    </div>
  )
}
