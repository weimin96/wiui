import {
  useCallback,
  useEffect,
  useLayoutEffect,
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
import type { AIRole } from './ai-protocol.js'

export type StreamingTextProps = {
  text: string
  streaming?: boolean
  stopped?: boolean
  className?: string
}

export function StreamingText({
  text,
  streaming = false,
  stopped = false,
  className,
}: StreamingTextProps) {
  return (
    <div
      data-wii-streaming-text=""
      data-streaming={streaming ? '' : undefined}
      data-stopped={stopped ? '' : undefined}
      className={cn('wii-streaming-text', className)}
    >
      <span>{text}</span>
      {streaming && <span className="wii-streaming-cursor" aria-hidden="true" />}
      {stopped && <span className="wii-streaming-stopped">（已停止）</span>}
    </div>
  )
}

export type ChatMessageProps = {
  role: AIRole
  content: string
  streaming?: boolean
  stopped?: boolean
  children?: ReactNode
  className?: string
}

export function ChatMessage({
  role,
  content,
  streaming = false,
  stopped = false,
  children,
  className,
}: ChatMessageProps) {
  const roleLabel = role === 'user' ? '用户' : role === 'assistant' ? '助手' : '系统'
  return (
    <article
      aria-label={`${roleLabel}消息`}
      data-wii-chat-message=""
      data-role={role}
      data-streaming={streaming ? '' : undefined}
      className={cn('wii-chat-message', className)}
    >
      <div className="wii-chat-role">
        <span>{roleLabel}</span>
        {streaming && (
          <span className="wii-chat-streaming-badge">
            <span className="wii-chat-streaming-dot" aria-hidden="true" />
            生成中…
          </span>
        )}
      </div>
      <StreamingText text={content} streaming={streaming} stopped={stopped} />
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
}

export type ChatComposerProps = {
  value?: string
  defaultValue?: string
  onChange?: (next: string) => void
  onSend: (payload: ChatSendPayload) => void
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
  /** Accepted file types for upload/paste/drop. */
  accept?: string
  className?: string
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function ChatComposer({
  value: controlledValue,
  defaultValue = '',
  onChange,
  onSend,
  onStop,
  onAttach,
  streaming = false,
  disabled = false,
  placeholder = '输入问题，Enter 发送，Shift+Enter 换行，输入 / 唤起快捷指令…',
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
  className,
}: ChatComposerProps) {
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

  const composingRef = useRef(false)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const seqRef = useRef(0)
  const previewUrlsRef = useRef<string[]>([])

  useEffect(() => {
    const urls = previewUrlsRef.current
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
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
    if (controlledValue === undefined) setUncontrolledValue(clamped)
    onChange?.(clamped)
    setSlashDismissed(false)
    setSlashIndex(0)
  }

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
        setAttachments(prev =>
          prev.map(a => (a.id === entry.id ? { ...a, status: 'ready', error: undefined } : a)),
        )
        return
      }
      setAttachments(prev =>
        prev.map(a => (a.id === entry.id ? { ...a, status: 'uploading', error: undefined } : a)),
      )
      try {
        const res = await onAttach(entry.file)
        setAttachments(prev =>
          prev.map(a =>
            a.id === entry.id ? { ...a, status: res.status, error: res.error } : a,
          ),
        )
      } catch (err) {
        setAttachments(prev =>
          prev.map(a =>
            a.id === entry.id
              ? { ...a, status: 'failed', error: err instanceof Error ? err.message : '附件上传失败' }
              : a,
          ),
        )
      }
    },
    [onAttach],
  )

  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      if (disabled) return
      const arr = Array.from(fileList)
      if (arr.length === 0) return
      const next: ChatAttachmentItem[] = arr.map(file => {
        let previewUrl: string | undefined
        if (file.type.startsWith('image/') && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          previewUrl = URL.createObjectURL(file)
          previewUrlsRef.current.push(previewUrl)
        }
        return {
          id: `att-${++seqRef.current}`,
          file,
          status: 'uploading',
          previewUrl,
        }
      })
      setAttachments(prev => [...prev, ...next])
      for (const item of next) {
        void uploadAttachment(item)
      }
    },
    [disabled, uploadAttachment],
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

  const submit = () => {
    if (!canSend) return
    const ready = attachments.filter(a => a.status === 'ready')
    onSend({
      text: value.trim(),
      attachments: ready,
      modelId: activeModelId || undefined,
      activeModes: activeModes.length > 0 ? activeModes : undefined,
      quotedText: quotedText || undefined,
    })
    setValue('')
    setAttachments([])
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
        <div className="wii-chat-suggestions" role="group" aria-label="快捷提问建议">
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
          <ul className="wii-chat-slash-menu" role="listbox" aria-label="快捷指令">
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
              引用：{quotedText}
            </span>
            {onClearQuote && (
              <button
                type="button"
                className="wii-chat-quote-clear"
                aria-label="取消引用"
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
                  {att.status === 'uploading' && '上传中…'}
                  {att.status === 'ready' && '就绪'}
                  {att.status === 'failed' && `失败：${att.error ?? '请重试'}`}
                </span>
                {att.status === 'failed' && (
                  <Button size="xs" variant="outline" onClick={() => void uploadAttachment(att)}>
                    重试附件
                  </Button>
                )}
                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={`移除 ${att.file.name}`}
                  onClick={() => setAttachments(prev => prev.filter(a => a.id !== att.id))}
                >
                  ×
                </Button>
              </li>
            ))}
          </ul>
        )}

        <textarea
          ref={textareaRef}
          aria-label="输入消息"
          className="wii-chat-textarea"
          rows={2}
          disabled={disabled}
          maxLength={maxLength}
          placeholder={placeholder}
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
              aria-label="添加附件"
              className="wii-sr-only"
              onChange={handleFileChange}
            />
            <Button
              size="xs"
              variant="outline"
              disabled={disabled}
              onClick={() => fileRef.current?.click()}
            >
              添加附件
            </Button>

            {models && models.length > 0 && (
              <select
                aria-label="选择模型"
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
              <div className="wii-chat-modes" role="group" aria-label="能力开关">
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
                aria-label={voiceActive ? '停止语音输入' : '语音输入'}
                onClick={() => onVoiceToggle?.()}
              >
                {voiceActive ? '听写中…' : '语音'}
              </Button>
            )}
            {streaming ? (
              <Button size="sm" variant="danger" onClick={() => onStop?.()}>
                停止生成
              </Button>
            ) : (
              <Button size="sm" variant="primary" disabled={!canSend} onClick={submit}>
                发送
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
}

export function ChatTranscript({
  children,
  dependency,
  height = 280,
  className,
}: ChatTranscriptProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [follow, setFollow] = useState(true)

  const scrollToBottom = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.scrollTop = el.scrollHeight
    setFollow(true)
  }, [])

  useEffect(() => {
    if (!follow) return
    const el = ref.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [dependency, follow])

  const handleScroll = () => {
    const el = ref.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setFollow(distanceFromBottom <= 24)
  }

  return (
    <div className={cn('wii-chat-transcript-wrap', className)}>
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
          回到底部
        </Button>
      )}
    </div>
  )
}
