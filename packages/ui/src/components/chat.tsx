import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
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
}

export type ChatComposerProps = {
  value?: string
  defaultValue?: string
  onChange?: (next: string) => void
  onSend: (payload: { text: string; attachments: ChatAttachmentItem[] }) => void
  onStop?: () => void
  onAttach?: (file: File) => Promise<{ status: 'ready' | 'failed'; error?: string }>
  streaming?: boolean
  placeholder?: string
  className?: string
}

export function ChatComposer({
  value: controlledValue,
  defaultValue = '',
  onChange,
  onSend,
  onStop,
  onAttach,
  streaming = false,
  placeholder = '输入问题，Enter 发送，Shift+Enter 换行…',
  className,
}: ChatComposerProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const value = controlledValue !== undefined ? controlledValue : uncontrolledValue
  const [attachments, setAttachments] = useState<ChatAttachmentItem[]>([])
  const composingRef = useRef(false)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const seqRef = useRef(0)

  const setValue = (next: string) => {
    if (controlledValue === undefined) setUncontrolledValue(next)
    onChange?.(next)
  }

  const uploadAttachment = async (entry: ChatAttachmentItem) => {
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
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return
    const next: ChatAttachmentItem[] = Array.from(files).map(file => ({
      id: `att-${++seqRef.current}`,
      file,
      status: 'uploading',
    }))
    event.target.value = ''
    setAttachments(prev => [...prev, ...next])
    for (const item of next) {
      void uploadAttachment(item)
    }
  }

  const hasFailedAttachment = attachments.some(a => a.status === 'failed')
  const hasUploadingAttachment = attachments.some(a => a.status === 'uploading')
  const canSend =
    !streaming &&
    !hasFailedAttachment &&
    !hasUploadingAttachment &&
    (value.trim().length > 0 || attachments.some(a => a.status === 'ready'))

  const submit = () => {
    if (!canSend) return
    const ready = attachments.filter(a => a.status === 'ready')
    onSend({ text: value.trim(), attachments: ready })
    setValue('')
    setAttachments([])
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const isComposing =
      composingRef.current || event.nativeEvent.isComposing || event.keyCode === 229
    if (event.key === 'Enter' && !event.shiftKey) {
      if (isComposing) return
      event.preventDefault()
      submit()
    }
  }

  return (
    <div className={cn('wii-chat-composer', className)} data-wii-chat-composer="">
      {attachments.length > 0 && (
        <ul className="wii-chat-attachments">
          {attachments.map(att => (
            <li key={att.id} className="wii-chat-attachment" data-status={att.status}>
              <span>{att.file.name}</span>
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
        aria-label="输入消息"
        className="wii-chat-textarea"
        rows={2}
        placeholder={placeholder}
        value={value}
        onChange={e => setValue(e.target.value)}
        onCompositionStart={() => {
          composingRef.current = true
        }}
        onCompositionEnd={() => {
          composingRef.current = false
        }}
        onKeyDown={handleKeyDown}
      />
      <div className="wii-chat-composer-bar">
        <div>
          <input
            ref={fileRef}
            type="file"
            multiple
            aria-label="添加附件"
            className="wii-sr-only"
            onChange={handleFileChange}
          />
          <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
            添加附件
          </Button>
        </div>
        <div className="wii-chat-composer-actions">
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
