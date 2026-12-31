import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Button } from './button.js'
import { IconButton } from './icon-button.js'
import { DropdownMenu } from './dropdown-menu.js'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type PromptTool = {
  id: string
  label: string
  icon?: ReactNode
  active?: boolean
  disabled?: boolean
}

export type PromptModel = {
  id: string
  label: string
  description?: string
  icon?: ReactNode
}

export type PromptAttachment = {
  id: string
  name: string
  kind?: 'image' | 'file' | 'audio'
  thumbnail?: string
  onRemove?: () => void
}

export type PromptComposerProps = {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  /** Called when the user submits; the host controls whether/when to clear `value`. */
  onSubmit?: (value: string) => void
  onStop?: () => void
  streaming?: boolean
  placeholder?: string
  label?: string
  disabled?: boolean
  maxLength?: number
  maxHeight?: number
  tools?: PromptTool[]
  onToolToggle?: (id: string) => void
  models?: PromptModel[]
  modelId?: string
  onModelChange?: (id: string) => void
  attachments?: PromptAttachment[]
  onAttach?: () => void
  voiceActive?: boolean
  onVoiceToggle?: () => void
  footer?: ReactNode
  className?: string
}

function PaperclipIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="m7.2 10.9 4.9-4.9a2.4 2.4 0 1 1 3.4 3.4l-6.6 6.6a3.9 3.9 0 0 1-5.5-5.5l6.2-6.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function MicIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="7.2" y="2.7" width="5.6" height="9.2" rx="2.8" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4.2 9.7a5.8 5.8 0 0 0 11.6 0M10 15.5v2.1M7.3 17.6h5.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function ArrowUpIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 16V4M10 4 5 9M10 4l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function StopIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <rect x="5" y="5" width="10" height="10" rx="2.5" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m3.4 8.3 2.9 2.9 6-6.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function PromptComposer({
  value: controlledValue,
  defaultValue = '',
  onChange,
  onSubmit,
  onStop,
  streaming = false,
  placeholder,
  label,
  disabled = false,
  maxLength,
  maxHeight = 180,
  tools,
  onToolToggle,
  models,
  modelId,
  onModelChange,
  attachments,
  onAttach,
  voiceActive = false,
  onVoiceToggle,
  footer,
  className,
}: PromptComposerProps) {
  const text = useText()
  const resolvedPlaceholder = placeholder ?? text('promptPlaceholder')
  const resolvedLabel = label ?? text('promptLabel')
  const [innerValue, setInnerValue] = useState(defaultValue)
  const value = controlledValue !== undefined ? controlledValue : innerValue
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(48, Math.min(el.scrollHeight, maxHeight))}px`
  }, [value, maxHeight])

  const setValue = (next: string) => {
    if (controlledValue === undefined) setInnerValue(next)
    onChange?.(next)
  }

  const canSend = value.trim().length > 0 && !disabled
  const currentModel = models?.find(model => model.id === modelId) ?? models?.[0]

  const submit = () => {
    if (streaming || !canSend) return
    onSubmit?.(value)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const native = event.nativeEvent
    if (native.isComposing || event.keyCode === 229) return
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <div
      data-wii-prompt-composer=""
      data-streaming={streaming ? '' : undefined}
      data-voice={voiceActive ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-prompt-composer', className)}
    >
      {attachments && attachments.length > 0 && (
        <ul className="wii-prompt-attachments" aria-label={text('promptAttachments')}>
          {attachments.map(attachment => (
            <li key={attachment.id} className="wii-prompt-attachment" data-kind={attachment.kind ?? 'file'}>
              {attachment.kind === 'image' && attachment.thumbnail ? (
                <img className="wii-prompt-attachment-thumb" src={attachment.thumbnail} alt="" width={26} height={26} />
              ) : (
                <span className="wii-prompt-attachment-icon" aria-hidden="true">
                  <PaperclipIcon />
                </span>
              )}
              <span className="wii-prompt-attachment-name">{attachment.name}</span>
              {attachment.onRemove && (
                <button
                  type="button"
                  className="wii-prompt-attachment-remove"
                  aria-label={text('removeAttachmentName', attachment.name)}
                  onClick={attachment.onRemove}
                  disabled={disabled}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <textarea
        ref={textareaRef}
        className="wii-prompt-textarea"
        aria-label={resolvedLabel}
        placeholder={resolvedPlaceholder}
        value={value}
        rows={1}
        maxLength={maxLength}
        disabled={disabled}
        style={{ maxHeight: `${maxHeight}px` } as CSSProperties}
        onChange={event => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
      />

      {voiceActive && (
        <div className="wii-prompt-listening" role="status">
          <span className="wii-prompt-listening-bars" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          {text('promptDictating')}
        </div>
      )}

      <div className="wii-prompt-bar">
        <div className="wii-prompt-tools">
          {onAttach && (
            <Button
              variant="ghost"
              size="sm"
              className="wii-prompt-icon-action"
              aria-label={text('addAttachment')}
              disabled={disabled}
              onClick={onAttach}
            >
              <PaperclipIcon />
            </Button>
          )}
          {tools?.map(tool => (
            <button
              key={tool.id}
              type="button"
              className="wii-prompt-tool"
              data-active={tool.active ? '' : undefined}
              aria-pressed={Boolean(tool.active)}
              disabled={disabled || tool.disabled}
              onClick={() => onToolToggle?.(tool.id)}
            >
              {tool.icon && (
                <span className="wii-prompt-tool-icon" aria-hidden="true">
                  {tool.icon}
                </span>
              )}
              {tool.label}
            </button>
          ))}
        </div>

        <div className="wii-prompt-actions">
          {models && models.length > 0 && currentModel && (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger>
                <Button
                  variant="ghost"
                  size="sm"
                  className="wii-prompt-model"
                  aria-label={text('chooseModelLabel', currentModel.label)}
                  disabled={disabled}
                >
                  {currentModel.icon && (
                    <span className="wii-prompt-model-icon" aria-hidden="true">
                      {currentModel.icon}
                    </span>
                  )}
                  <span className="wii-prompt-model-name">{currentModel.label}</span>
                  <ChevronIcon />
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content className="wii-prompt-model-menu">
                {models.map(model => (
                  <DropdownMenu.Item
                    key={model.id}
                    onSelect={() => onModelChange?.(model.id)}
                  >
                    <span className="wii-prompt-model-option">
                      {model.icon && (
                        <span className="wii-prompt-model-icon" aria-hidden="true">
                          {model.icon}
                        </span>
                      )}
                      <span className="wii-prompt-model-copy">
                        <span>{model.label}</span>
                        {model.description && <small>{model.description}</small>}
                      </span>
                    </span>
                    {currentModel.id === model.id && (
                      <span className="wii-prompt-model-check" aria-hidden="true">
                        <CheckIcon />
                      </span>
                    )}
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          )}

          {onVoiceToggle && (
            <IconButton
              size="sm"
              variant={voiceActive ? 'primary' : 'ghost'}
              className="wii-prompt-voice"
              aria-label={voiceActive ? text('stopVoice') : text('startVoice')}
              aria-pressed={voiceActive}
              disabled={disabled}
              onClick={onVoiceToggle}
            >
              <MicIcon />
            </IconButton>
          )}

          {streaming && onStop ? (
            <Button
              variant="secondary"
              size="md"
              className="wii-prompt-send"
              aria-label={text('stopGenerating')}
              onClick={onStop}
            >
              <StopIcon />
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              className="wii-prompt-send"
              aria-label={text('send')}
              disabled={!canSend || streaming}
              onClick={submit}
            >
              <ArrowUpIcon />
            </Button>
          )}
        </div>
      </div>

      {footer && <div className="wii-prompt-footer">{footer}</div>}
    </div>
  )
}
