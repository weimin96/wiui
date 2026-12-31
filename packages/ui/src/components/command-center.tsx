import { useText } from './locale.js'
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { cn } from './cn.js'
import { Input } from './input.js'
import { useOverlayManager, UIPortal } from './provider.js'

export type CommandItem = {
  id: string
  label: string
  keywords?: string[]
  group?: string
  shortcut?: string
  disabled?: boolean
  onSelect: () => void
}

export type CommandCenterProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  items: CommandItem[]
  enableShortcut?: boolean
  placeholder?: string
  emptyText?: string
  className?: string
}

export function CommandCenter({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  items,
  enableShortcut = true,
  placeholder: customPlaceholder,
  emptyText: customEmptyText,
  className,
}: CommandCenterProps) {
  const text = useText()
  const emptyText = customEmptyText ?? text('commandEmpty')
  const placeholder = customPlaceholder ?? text('commandPrompt')
  const overlayManager = useOverlayManager()
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [layerIndex, setLayerIndex] = useState(0)
  const overlayId = useId()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)
  const docComposingRef = useRef(false)
  const openRef = useRef(open)
  const onOpenChangeRef = useRef(onOpenChange)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
  }, [onOpenChange])

  const setOpen = useCallback(
    (next: boolean) => {
      if (next === openRef.current) return
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChangeRef.current?.(next)
      if (next) {
        setQuery('')
        setActiveIndex(0)
      }
    },
    [isControlled],
  )

  // Track global IME composition so Cmd/Ctrl+K is NEVER hijacked while composing Chinese text
  useEffect(() => {
    if (!enableShortcut) return
    const onCompStart = () => {
      docComposingRef.current = true
    }
    const onCompEnd = () => {
      docComposingRef.current = false
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (docComposingRef.current || event.isComposing || event.keyCode === 229) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(!open)
      }
    }
    document.addEventListener('compositionstart', onCompStart, true)
    document.addEventListener('compositionend', onCompEnd, true)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('compositionstart', onCompStart, true)
      document.removeEventListener('compositionend', onCompEnd, true)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [enableShortcut, open, setOpen])

  useEffect(() => {
    if (!open) return
    prevFocusRef.current = document.activeElement as HTMLElement | null
    overlayManager.pushOverlay(overlayId)
    overlayManager.lockBodyScroll(overlayId)
    const raf = requestAnimationFrame(() => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      inputRef.current?.focus()
    })

    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKeyDown, true)
      overlayManager.popOverlay(overlayId)
      overlayManager.unlockBodyScroll(overlayId)
      const restore = prevFocusRef.current
      if (restore && restore.isConnected) restore.focus()
    }
  }, [overlayManager, open, overlayId, setOpen])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items.filter(i => !i.disabled)
    return items.filter(item => {
      if (item.disabled) return false
      const haystack = [item.label, item.group ?? '', ...(item.keywords ?? [])].join(' ').toLowerCase()
      return haystack.includes(q)
    })
  }, [items, query])

  const safeActiveIndex = filtered.length === 0 ? -1 : Math.min(activeIndex, filtered.length - 1)
  const activeItem = safeActiveIndex >= 0 ? filtered[safeActiveIndex] : undefined

  const runItem = (item: CommandItem) => {
    setOpen(false)
    item.onSelect()
  }

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (filtered.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex(i => (i + 1) % filtered.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex(i => (i - 1 + filtered.length) % filtered.length)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(filtered.length - 1)
    }
  }

  if (!open) return null

  return (
    <UIPortal>
      <div
        className="wii-dialog-backdrop"
        data-wii-command-backdrop=""
        style={{ zIndex: 120 + layerIndex * 10 }}
        onPointerDown={e => {
          if (e.target === e.currentTarget) setOpen(false)
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={text('commands')}
          data-wii-command=""
          className={cn('wii-command', className)}
        >
          <div className="wii-command-input-wrap">
            <Input
              ref={inputRef}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={activeItem ? `${listId}-${activeItem.id}` : undefined}
              aria-label={text('commandSearch')}
              placeholder={placeholder}
              value={query}
              onChange={e => {
                setQuery(e.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={handleInputKeyDown}
              onEnter={() => {
                if (activeItem) runItem(activeItem)
              }}
            />
          </div>
          <ul id={listId} role="listbox" className="wii-command-list">
            {filtered.map((item, idx) => (
              <li
                key={item.id}
                id={`${listId}-${item.id}`}
                role="option"
                aria-selected={idx === safeActiveIndex}
                data-active={idx === safeActiveIndex ? '' : undefined}
                className="wii-command-item"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => runItem(item)}
              >
                <span>{item.label}</span>
                {item.shortcut && <kbd className="wii-kbd">{item.shortcut}</kbd>}
              </li>
            ))}
            {filtered.length === 0 && <li className="wii-command-empty">{emptyText}</li>}
          </ul>
        </div>
      </div>
    </UIPortal>
  )
}
