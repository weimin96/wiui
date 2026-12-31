import { useEffect, useRef, useState, type ReactNode } from 'react'
import { IconButton } from './icon-button.js'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type ChatTurnRole = 'user' | 'assistant' | 'system'
export type ChatTurnStatus = 'streaming' | 'done' | 'error'
export type ChatTurnFeedback = 'up' | 'down'

export type ChatTurnAttachment = {
  id: string
  name: string
  kind?: 'image' | 'file' | 'audio'
  src?: string
  thumbnail?: string
}

export type ChatTurnProps = {
  role?: ChatTurnRole
  name?: string
  meta?: ReactNode
  avatar?: ReactNode
  status?: ChatTurnStatus
  errorMessage?: string
  children: ReactNode
  attachments?: ChatTurnAttachment[]
  actions?: ReactNode
  onCopy?: () => void
  onRetry?: () => void
  onFeedback?: (value: ChatTurnFeedback) => void
  onSpeak?: () => void
  className?: string
}

function CopyIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="6.3" y="6.3" width="8.2" height="8.2" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M11.7 6.3V5a1.8 1.8 0 0 0-1.8-1.8H5A1.8 1.8 0 0 0 3.2 5v4.9A1.8 1.8 0 0 0 5 11.7h1.3" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="m3.8 9.3 3.3 3.3 7.1-7.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function RetryIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M14.2 7.2A5.6 5.6 0 1 0 14 11M14.2 3.8v3.6h-3.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ThumbIcon({ down = false }: { down?: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true" style={{ transform: down ? 'rotate(180deg)' : undefined }}>
      <path d="M5.4 8.1 8.3 3c.5 0 1.2.3 1.2 1.2v2.9h3.3c.8 0 1.5.5 1.3 1.4l-.9 4.7c-.1.6-.6 1-1.2 1H7.4M5.4 8.1v6.1H3.2V8.1h2.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  )
}

function SpeakIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M3.2 7.2h2.3l3-2.5v8.6l-3-2.5H3.2V7.2ZM11.2 6.4a3.7 3.7 0 0 1 0 5.2M13 4.5a6.3 6.3 0 0 1 0 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SparkIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 2.6c.5 3.3 2.7 5.5 6 6-3.3.5-5.5 2.7-6 6-.5-3.3-2.7-5.5-6-6 3.3-.5 5.5-2.7 6-6Z" fill="currentColor" />
      <path d="M15.3 13.1c.2 1.2 1 2 2.2 2.2-1.2.2-2 1-2.2 2.2-.2-1.2-1-2-2.2-2.2 1.2-.2 2-1 2.2-2.2Z" fill="currentColor" opacity="0.72" />
    </svg>
  )
}

function PaperclipIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="m6.3 9.5 4.2-4.2a2 2 0 0 1 2.9 2.8l-5.6 5.6a3.2 3.2 0 0 1-4.5-4.5l5.2-5.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ChatTurn({
  role = 'assistant',
  name,
  meta,
  avatar,
  status = 'done',
  errorMessage,
  children,
  attachments,
  actions,
  onCopy,
  onRetry,
  onFeedback,
  onSpeak,
  className,
}: ChatTurnProps) {
  const text = useText()
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState<ChatTurnFeedback | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const roleLabel = role === 'user' ? text('roleYou') : role === 'system' ? text('roleSystem') : text('roleAssistant')
  const displayName = name ?? roleLabel
  const hasActions = Boolean(onCopy || onRetry || onFeedback || onSpeak || actions)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const handleCopy = () => {
    onCopy?.()
    setCopied(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), 1600)
  }

  const handleFeedback = (value: ChatTurnFeedback) => {
    const next = feedback === value ? null : value
    setFeedback(next)
    if (next) onFeedback?.(next)
  }

  if (role === 'system') {
    return (
      <div data-wii-chat-turn="" data-role="system" className={cn('wii-chat-turn', className)}>
        <p className="wii-chat-turn-system">{children}</p>
      </div>
    )
  }

  if (role === 'user') {
    return (
      <article data-wii-chat-turn="" data-role="user" className={cn('wii-chat-turn', className)} aria-label={text('messageOf', displayName)}>
        <div className="wii-chat-turn-user-bubble">
          <div className="wii-chat-turn-user-content">{children}</div>
          {attachments && attachments.length > 0 && (
            <ul className="wii-chat-turn-attachments" aria-label={text('messageAttachments')}>
              {attachments.map(attachment => (
                <li key={attachment.id} className="wii-chat-turn-attachment" data-kind={attachment.kind ?? 'file'}>
                  {attachment.kind === 'image' && (attachment.thumbnail || attachment.src) ? (
                    <img src={attachment.thumbnail ?? attachment.src} alt={attachment.name} loading="lazy" />
                  ) : (
                    <>
                      <PaperclipIcon />
                      <span>{attachment.name}</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        {(meta || hasActions) && (
          <div className="wii-chat-turn-user-footer">
            {meta && <span className="wii-chat-turn-meta">{meta}</span>}
            {actions}
          </div>
        )}
      </article>
    )
  }

  return (
    <article
      data-wii-chat-turn=""
      data-role="assistant"
      data-status={status}
      className={cn('wii-chat-turn', className)}
      aria-label={text('replyOf', displayName)}
      aria-busy={status === 'streaming' ? true : undefined}
    >
      <div className="wii-chat-turn-avatar" aria-hidden="true">
        {avatar ?? <SparkIcon />}
      </div>
      <div className="wii-chat-turn-main">
        <header className="wii-chat-turn-header">
          <span className="wii-chat-turn-name">{displayName}</span>
          {meta && <span className="wii-chat-turn-meta">{meta}</span>}
          {status === 'streaming' && <span className="wii-chat-turn-streaming-label">{text('generating')}</span>}
        </header>

        <div className="wii-chat-turn-content" data-status={status}>
          {status === 'error' && errorMessage ? (
            <div className="wii-chat-turn-error" role="alert">
              <span>{errorMessage}</span>
              {onRetry && (
                <button type="button" className="wii-chat-turn-retry-inline" onClick={onRetry}>
                  {text('retry')}
                </button>
              )}
            </div>
          ) : (
            children
          )}
        </div>

        {attachments && attachments.length > 0 && (
          <ul className="wii-chat-turn-attachments" aria-label={text('replyAttachments')}>
            {attachments.map(attachment => (
              <li key={attachment.id} className="wii-chat-turn-attachment" data-kind={attachment.kind ?? 'file'}>
                {attachment.kind === 'image' && (attachment.thumbnail || attachment.src) ? (
                  <img src={attachment.thumbnail ?? attachment.src} alt={attachment.name} loading="lazy" />
                ) : (
                  <>
                    <PaperclipIcon />
                    <span>{attachment.name}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {hasActions && status !== 'streaming' && (
          <footer className="wii-chat-turn-actions" aria-label={text('messageActions')}>
            {onCopy && (
              <IconButton
                size="xs"
                variant="ghost"
                aria-label={copied ? text('copied') : text('copyReply')}
                title={copied ? text('copied') : text('copy')}
                onClick={handleCopy}
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
              </IconButton>
            )}
            {onRetry && (
              <IconButton size="xs" variant="ghost" aria-label={text('regenerate')} title={text('regenerate')} onClick={onRetry}>
                <RetryIcon />
              </IconButton>
            )}
            {onFeedback && (
              <>
                <IconButton
                  size="xs"
                  variant="ghost"
                  aria-label={text('helpfulAria')}
                  aria-pressed={feedback === 'up'}
                  title={text('helpful')}
                  onClick={() => handleFeedback('up')}
                >
                  <ThumbIcon />
                </IconButton>
                <IconButton
                  size="xs"
                  variant="ghost"
                  aria-label={text('unhelpfulAria')}
                  aria-pressed={feedback === 'down'}
                  title={text('unhelpful')}
                  onClick={() => handleFeedback('down')}
                >
                  <ThumbIcon down />
                </IconButton>
              </>
            )}
            {onSpeak && (
              <IconButton size="xs" variant="ghost" aria-label={text('readAloudAria')} title={text('readAloud')} onClick={onSpeak}>
                <SpeakIcon />
              </IconButton>
            )}
            {actions}
          </footer>
        )}
      </div>
    </article>
  )
}
