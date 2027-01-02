import { useText } from './locale.js'
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import { returnOverlayFocus } from './overlay-stack.js'
import { cn } from './cn.js'
import { Input } from './input.js'
import { useOverlayManager, UIPortal } from './provider.js'

export type CommandItem = {
  id: string
  label: string
  description?: string
  keywords?: string[]
  group?: string
  shortcut?: string
  disabled?: boolean
  disabledReason?: string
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
  /** Track and show recently executed commands at the top of the empty-query list. */
  trackRecent?: boolean
  maxRecent?: number
  /** Controlled recent command ids. */
  recentItemIds?: string[]
  onRecentItemIdsChange?: (ids: string[]) => void
  onQueryChange?: (query: string) => void
  className?: string
}

type ScoredCommand = {
  item: CommandItem
  score: number
  indices: number[]
  order: number
}

function fuzzyMatch(text: string, token: string): { score: number; indices: number[] } | null {
  if (!token) return { score: 0, indices: [] }
  const direct = text.indexOf(token)
  if (direct !== -1) {
    let score = direct === 0 ? 400 : 250 - Math.min(direct, 60)
    if (text.length === token.length) score += 200
    if (direct === 0 || /[\s\-_/.>]/.test(text[direct - 1] ?? '')) score += 60
    const indices: number[] = []
    for (let i = 0; i < token.length; i += 1) indices.push(direct + i)
    return { score, indices }
  }
  const indices: number[] = []
  let cursor = 0
  let gaps = 0
  let last = -1
  for (const char of token) {
    const found = text.indexOf(char, cursor)
    if (found === -1) return null
    if (last !== -1) gaps += found - last - 1
    indices.push(found)
    last = found
    cursor = found + 1
  }
  return { score: Math.max(20, 80 - Math.min(gaps, 50)) + (indices.length === text.length ? 20 : 0), indices }
}

function scoreCommand(item: CommandItem, query: string, order: number): ScoredCommand | null {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return { item, score: 0, indices: [], order }
  const label = item.label.toLowerCase()
  const extras = [item.group ?? '', item.description ?? '', ...(item.keywords ?? [])]
    .filter(Boolean)
    .map(value => value.toLowerCase())
  let total = 0
  const labelIndices = new Set<number>()
  for (const token of tokens) {
    const labelMatch = fuzzyMatch(label, token)
    let extraBest = 0
    for (const extra of extras) {
      const match = fuzzyMatch(extra, token)
      if (match && match.score > extraBest) extraBest = match.score
    }
    if (labelMatch) {
      total += labelMatch.score
      for (const idx of labelMatch.indices) labelIndices.add(idx)
    } else if (extraBest > 0) {
      total += extraBest * 0.45
    } else {
      return null
    }
  }
  if (label === query.toLowerCase()) total += 1000
  else if (label.startsWith(query.toLowerCase())) total += 300
  return { item, score: total, indices: Array.from(labelIndices).sort((a, b) => a - b), order }
}

function renderHighlighted(label: string, indices: number[]): ReactNode {
  if (indices.length === 0) return label
  const set = new Set(indices)
  const parts: ReactNode[] = []
  let buffer = ''
  let marked = false
  let key = 0
  const flush = () => {
    if (!buffer) return
    parts.push(
      marked ? (
        <mark key={key++} className="wii-command-highlight">
          {buffer}
        </mark>
      ) : (
        <span key={key++}>{buffer}</span>
      ),
    )
    buffer = ''
  }
  for (let i = 0; i < label.length; i += 1) {
    const isMarked = set.has(i)
    if (isMarked !== marked) {
      flush()
      marked = isMarked
    }
    buffer += label[i]
  }
  flush()
  return parts
}

type CommandRow =
  | { kind: 'group'; key: string; label: string }
  | { kind: 'item'; key: string; item: CommandItem; enabledIndex: number; indices: number[] }

export function CommandCenter({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  items,
  enableShortcut = true,
  placeholder: customPlaceholder,
  emptyText: customEmptyText,
  trackRecent = true,
  maxRecent = 5,
  recentItemIds,
  onRecentItemIdsChange,
  onQueryChange,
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
  const [uncontrolledRecent, setUncontrolledRecent] = useState<string[]>([])
  const recentIds = recentItemIds !== undefined ? recentItemIds : uncontrolledRecent
  const overlayId = useId()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)
  const docComposingRef = useRef(false)
  const openRef = useRef(open)
  const onOpenChangeRef = useRef(onOpenChange)
  const onQueryChangeRef = useRef(onQueryChange)
  const onRecentChangeRef = useRef(onRecentItemIdsChange)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
  }, [onOpenChange])

  useEffect(() => {
    onQueryChangeRef.current = onQueryChange
  }, [onQueryChange])

  useEffect(() => {
    onRecentChangeRef.current = onRecentItemIdsChange
  }, [onRecentItemIdsChange])

  const setOpen = useCallback(
    (next: boolean) => {
      if (next === openRef.current) return
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChangeRef.current?.(next)
      // Reset the query on both open and close so a host-controlled reopen never restores stale search text.
      setQuery('')
      onQueryChangeRef.current?.('')
      setActiveIndex(0)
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
      const wasTop = overlayManager.isTopOverlay(overlayId)
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKeyDown, true)
      overlayManager.popOverlay(overlayId)
      overlayManager.unlockBodyScroll(overlayId)
      const restore = prevFocusRef.current
      if (wasTop) returnOverlayFocus(restore)
    }
  }, [overlayManager, open, overlayId, setOpen])

  const normalizedQuery = query.trim()
  const matched = useMemo(() => {
    const scored: ScoredCommand[] = []
    for (let i = 0; i < items.length; i += 1) {
      const result = scoreCommand(items[i]!, normalizedQuery, i)
      if (result) scored.push(result)
    }
    if (normalizedQuery) {
      scored.sort((a, b) => b.score - a.score || a.order - b.order)
    }
    return scored
  }, [items, normalizedQuery])

  const enabled = useMemo(() => matched.filter(entry => !entry.item.disabled), [matched])
  const enabledIndexById = useMemo(() => {
    const map = new Map<string, number>()
    enabled.forEach((entry, idx) => map.set(entry.item.id, idx))
    return map
  }, [enabled])

  const rows = useMemo<CommandRow[]>(() => {
    const result: CommandRow[] = []
    const pushEntries = (entries: ScoredCommand[], forcedLabel?: string) => {
      if (entries.length === 0) return
      const hasGroups = entries.some(entry => Boolean(entry.item.group))
      const groups = new Map<string, ScoredCommand[]>()
      for (const entry of entries) {
        const group = forcedLabel ?? entry.item.group ?? (hasGroups ? text('general') : '')
        const list = groups.get(group) ?? []
        list.push(entry)
        groups.set(group, list)
      }
      for (const [group, list] of groups) {
        if (group) result.push({ kind: 'group', key: `group:${group}`, label: group })
        for (const entry of list) {
          result.push({
            kind: 'item',
            key: entry.item.id,
            item: entry.item,
            enabledIndex: enabledIndexById.get(entry.item.id) ?? -1,
            indices: entry.indices,
          })
        }
      }
    }
    if (!normalizedQuery && trackRecent && recentIds.length > 0) {
      const recentSet = new Set(recentIds)
      const recentEntries: ScoredCommand[] = []
      for (const id of recentIds) {
        const entry = matched.find(candidate => candidate.item.id === id)
        if (entry) recentEntries.push(entry)
      }
      pushEntries(recentEntries, text('recentCommands'))
      pushEntries(matched.filter(entry => !recentSet.has(entry.item.id)))
    } else {
      pushEntries(matched)
    }
    return result
  }, [matched, normalizedQuery, trackRecent, recentIds, enabledIndexById, text])

  const safeActiveIndex = enabled.length === 0 ? -1 : Math.min(activeIndex, enabled.length - 1)
  const activeEntry = safeActiveIndex >= 0 ? enabled[safeActiveIndex] : undefined
  const activeItem = activeEntry?.item

  useEffect(() => {
    if (!open || safeActiveIndex < 0) return
    const activeEl = listRef.current?.querySelector<HTMLElement>('[data-active]')
    activeEl?.scrollIntoView?.({ block: 'nearest' })
  }, [open, safeActiveIndex, query])

  const recordRecent = (item: CommandItem) => {
    if (!trackRecent) return
    const next = [item.id, ...recentIds.filter(id => id !== item.id)].slice(0, Math.max(0, maxRecent))
    if (recentItemIds === undefined) setUncontrolledRecent(next)
    onRecentChangeRef.current?.(next)
  }

  const runItem = (item: CommandItem) => {
    if (item.disabled) return
    recordRecent(item)
    setOpen(false)
    item.onSelect()
  }

  const changeQuery = (next: string) => {
    setQuery(next)
    setActiveIndex(0)
    onQueryChangeRef.current?.(next)
  }

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (enabled.length === 0) return
    const page = 8
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex(i => (Math.min(i, enabled.length - 1) + 1) % enabled.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex(i => (Math.min(i, enabled.length - 1) - 1 + enabled.length) % enabled.length)
    } else if (event.key === 'PageDown') {
      event.preventDefault()
      setActiveIndex(i => Math.min(enabled.length - 1, Math.min(i, enabled.length - 1) + page))
    } else if (event.key === 'PageUp') {
      event.preventDefault()
      setActiveIndex(i => Math.max(0, Math.min(i, enabled.length - 1) - page))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(enabled.length - 1)
    } else if (event.key === 'Enter') {
      // Handle Enter here (instead of Input's onEnter) so preventDefault stops the same key event
      // from re-activating the opening button after focus is restored on close.
      event.preventDefault()
      if (activeItem) runItem(activeItem)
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
              onChange={e => changeQuery(e.target.value)}
              onKeyDown={handleInputKeyDown}
            />
          </div>
          <ul ref={listRef} id={listId} role="listbox" className="wii-command-list">
            {rows.map(row =>
              row.kind === 'group' ? (
                <li key={row.key} role="presentation" className="wii-command-group-label">
                  {row.label}
                </li>
              ) : (
                <li
                  key={row.key}
                  id={`${listId}-${row.item.id}`}
                  role="option"
                  aria-selected={row.enabledIndex === safeActiveIndex && !row.item.disabled}
                  aria-disabled={row.item.disabled || undefined}
                  data-active={row.enabledIndex === safeActiveIndex && !row.item.disabled ? '' : undefined}
                  data-disabled={row.item.disabled ? '' : undefined}
                  className="wii-command-item"
                  onMouseEnter={() => {
                    if (!row.item.disabled && row.enabledIndex >= 0) setActiveIndex(row.enabledIndex)
                  }}
                  onClick={() => runItem(row.item)}
                >
                  <span className="wii-command-item-body">
                    <span className="wii-command-item-label">
                      {renderHighlighted(row.item.label, row.indices)}
                    </span>
                    {row.item.description && (
                      <span className="wii-command-item-description">{row.item.description}</span>
                    )}
                    {row.item.disabled && row.item.disabledReason && (
                      <span className="wii-command-item-reason">{row.item.disabledReason}</span>
                    )}
                  </span>
                  {row.item.shortcut && <kbd className="wii-kbd">{row.item.shortcut}</kbd>}
                </li>
              ),
            )}
            {matched.length === 0 && <li className="wii-command-empty">{emptyText}</li>}
          </ul>
          <div className="wii-command-footer" aria-hidden="true">
            <span>{text('commandNavigateHint')}</span>
            <span>{text('commandRunHint')}</span>
            <span>{text('commandCloseHint')}</span>
          </div>
        </div>
      </div>
    </UIPortal>
  )
}
