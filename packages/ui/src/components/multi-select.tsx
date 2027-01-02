import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
import { assignRef, cn } from './cn.js'
import { Input } from './input.js'
import { isImeComposing } from './interaction-helpers.js'
import { useLocale, useText } from './locale.js'
import { returnOverlayFocus } from './overlay-stack.js'
import { useOverlayManager, UIPortal } from './provider.js'
import { scrollOffsetToIndex, virtualRange } from './virtualizer.js'

export type MultiSelectOption = {
  value: string
  label: string
  description?: string
  group?: string
  disabled?: boolean
}

export type MultiSelectProps = {
  options: MultiSelectOption[]
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  onBlur?: (event: FocusEvent<HTMLButtonElement>) => void
  /** Optional async search. Results replace the visible option list while keeping prior selections. */
  onSearch?: (query: string) => MultiSelectOption[] | Promise<MultiSelectOption[]>
  searchable?: boolean
  clearable?: boolean
  creatable?: boolean
  createLabel?: (query: string) => string
  onCreateOption?: (label: string) => void
  hasMore?: boolean
  loadingMore?: boolean
  onLoadMore?: () => void | Promise<void>
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  loadingText?: string
  maxSelected?: number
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

const ROW_HEIGHT = 38

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="8.1" cy="8.1" r="4.7" stroke="currentColor" strokeWidth="1.5" />
      <path d="m11.7 11.7 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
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

function CloseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function MultiSelect({
  options,
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  onBlur,
  onSearch,
  searchable = true,
  clearable = true,
  creatable = false,
  createLabel,
  onCreateOption,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  placeholder,
  searchPlaceholder,
  emptyText,
  loadingText,
  maxSelected,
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
}: MultiSelectProps) {
  const text = useText()
  const { dir } = useLocale()
  const resolvedPlaceholder = placeholder ?? text('selectPlaceholder')
  const resolvedSearchPlaceholder = searchPlaceholder ?? text('searchOptionsPlaceholder')
  const resolvedEmptyText = emptyText ?? text('noMatchingItems')
  const resolvedLoadingText = loadingText ?? text('loadingText')
  const resolvedCreateLabel = createLabel ?? ((q: string) => text('createOption', q))
  const overlayManager = useOverlayManager()
  const autoId = useId()
  const id = providedId ?? autoId
  const listId = useId()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const overlayId = useId()
  const [uncontrolled, setUncontrolled] = useState<string[]>(defaultValue)
  const isControlled = controlledValue !== undefined
  const selected = isControlled ? controlledValue : uncontrolled
  const [knownLabels, setKnownLabels] = useState<Record<string, string>>(() => Object.fromEntries(options.map(option => [option.value, option.label])))
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [remoteOptions, setRemoteOptions] = useState<MultiSelectOption[]>([])
  const [loading, setLoading] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [layerIndex, setLayerIndex] = useState(0)
  const [scrollTop, setScrollTop] = useState(0)
  const [controlWidth, setControlWidth] = useState(260)
  const [pos, setPos] = useState<FloatingPositionResult>({ top: 8, left: 8, side: 'bottom', maxHeight: 280, transformOrigin: 'top left' })
  const listMaxHeight = Math.max(80, Math.min(252, pos.maxHeight - (searchable ? 48 : 0)))
  const [viewportHeight, setViewportHeight] = useState(listMaxHeight)
  const composingRef = useRef(false)

  const displayOptions = onSearch ? remoteOptions : options
  const filtered = useMemo(() => {
    if (onSearch) return displayOptions
    const needle = query.trim().toLowerCase()
    if (!needle) return displayOptions
    return displayOptions.filter(option =>
      `${option.label} ${option.value} ${option.description ?? ''}`.toLowerCase().includes(needle),
    )
  }, [displayOptions, onSearch, query])

  const getLabel = useCallback((value: string) => {
    const direct = options.find(option => option.value === value)?.label
    return knownLabels[value] ?? direct ?? value
  }, [knownLabels, options])

  const commit = (next: string[]) => {
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  const closePanel = useCallback((restoreFocus = false) => {
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
    setSearchError(null)
    if (restoreFocus) requestAnimationFrame(() => returnOverlayFocus(triggerRef.current))
  }, [])

  const openPanel = () => {
    if (disabled) return
    setOpen(true)
    setQuery('')
    setActiveIndex(0)
    setScrollTop(0)
  }

  const toggleValue = (option: MultiSelectOption) => {
    const existing = selected.includes(option.value)
    if (!existing && maxSelected !== undefined && selected.length >= maxSelected) return
    if (!existing) setKnownLabels(prev => ({ ...prev, [option.value]: option.label }))
    commit(existing ? selected.filter(item => item !== option.value) : [...selected, option.value])
  }

  const nextEnabledIndex = (start: number, delta: number) => {
    if (filtered.length === 0) return 0
    let index = start
    for (let count = 0; count < filtered.length; count += 1) {
      index = (index + delta + filtered.length) % filtered.length
      if (!filtered[index]?.disabled) return index
    }
    return start
  }

  const setActive = (index: number) => {
    setActiveIndex(index)
    const list = listRef.current
    if (!list) return
    const target = scrollOffsetToIndex(index, ROW_HEIGHT, list.clientHeight || viewportHeight, list.scrollTop, 'auto')
    const topPadding = list.clientHeight > 0 ? Number.parseFloat(getComputedStyle(list).paddingTop) || 0 : 0
    list.scrollTop = target > 0 ? target + topPadding : 0
    setScrollTop(list.scrollTop)
  }

  useEffect(() => {
    if (!open) return
    overlayManager.pushOverlay(overlayId)
    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchor = rootRef.current?.getBoundingClientRect()
      if (!anchor) return
      setControlWidth(Math.max(260, Math.round(anchor.width)))
      setPos(
        computeFloatingPosition(
          anchor,
          { width: Math.max(anchor.width, 260), height: 320 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 6, padding: 8, direction: dir },
        ),
      )
    }
    const raf = requestAnimationFrame(() => {
      update()
      searchRef.current?.focus()
    })
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (rootRef.current?.contains(target) || (target && (target as Element).closest?.('[data-wii-multi-select-panel]'))) return
      closePanel(false)
    }
    const onDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !overlayManager.isTopOverlay(overlayId)) return
      event.preventDefault()
      event.stopPropagation()
      closePanel(true)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onDocumentKeyDown, true)
    return () => {
      cancelAnimationFrame(raf)
      overlayManager.popOverlay(overlayId)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onDocumentKeyDown, true)
    }
  }, [overlayManager, open, overlayId, closePanel, dir])

  useEffect(() => {
    if (!open || !onSearch) return
    let alive = true
    const timer = setTimeout(async () => {
      setLoading(true)
      setSearchError(null)
      try {
        const results = await onSearch(query)
        if (!alive) return
        setRemoteOptions(results)
        setKnownLabels(prev => {
          const next = { ...prev }
          for (const option of results) next[option.value] = option.label
          return next
        })
        setActiveIndex(0)
        if (listRef.current) listRef.current.scrollTop = 0
        setScrollTop(0)
      } catch (error) {
        if (!alive) return
        setRemoteOptions([])
        setSearchError(error instanceof Error && error.message ? error.message : text('optionsLoadFailed'))
      } finally {
        if (alive) setLoading(false)
      }
    }, query ? 220 : 0)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [open, query, onSearch, text])

  // Track the real listbox viewport height so virtual windows adapt to zoom and layout changes.
  useEffect(() => {
    if (!open || typeof ResizeObserver === 'undefined') return
    const list = listRef.current
    if (!list) return
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const h = Math.round(entry.target.getBoundingClientRect().height)
        if (h > 0) setViewportHeight(h)
      }
    })
    ro.observe(list)
    return () => {
      ro.disconnect()
    }
  }, [open])

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (composingRef.current || isImeComposing(event)) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive(nextEnabledIndex(activeIndex, 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive(nextEnabledIndex(activeIndex, -1))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActive(nextEnabledIndex(-1, 1))
    } else if (event.key === 'End') {
      event.preventDefault()
      setActive(nextEnabledIndex(0, -1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const option = filtered[activeIndex]
      if (option && !option.disabled) toggleValue(option)
    } else if (event.key === 'Backspace' && query === '' && selected.length > 0 && !composingRef.current) {
      commit(selected.slice(0, -1))
    } else if (event.key === 'Tab') {
      closePanel(false)
    }
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) openPanel()
    }
  }

  const activeOption = filtered[activeIndex]
  const trimmedQuery = query.trim()
  const canCreate =
    creatable &&
    trimmedQuery.length > 0 &&
    !filtered.some(
      opt => opt.label.toLowerCase() === trimmedQuery.toLowerCase() || opt.value.toLowerCase() === trimmedQuery.toLowerCase(),
    )
  const hasGroups = filtered.some(opt => Boolean(opt.group))
  const virtualize = !hasGroups && filtered.length > 60
  const { startIndex, endIndex } = virtualize
    ? virtualRange(filtered.length, ROW_HEIGHT, viewportHeight, scrollTop, 3)
    : { startIndex: 0, endIndex: filtered.length }
  const visibleOptions = filtered.slice(startIndex, endIndex)

  const handleCreate = () => {
    if (!canCreate || disabled || readOnly) return
    const nextOpt: MultiSelectOption = { value: trimmedQuery, label: trimmedQuery }
    onCreateOption?.(trimmedQuery)
    toggleValue(nextOpt)
    setQuery('')
  }

  const renderOption = (option: MultiSelectOption, visibleIndex: number) => {
    const index = startIndex + visibleIndex
    const prevGroup = visibleIndex > 0 ? visibleOptions[visibleIndex - 1]?.group : undefined
    const showGroupHeader = hasGroups && option.group && option.group !== prevGroup
    const checked = selected.includes(option.value)
    const limitReached = maxSelected !== undefined && !checked && selected.length >= maxSelected
    const optionDisabled = Boolean(option.disabled) || limitReached
    return (
      <li key={option.value} role="none" style={{ display: 'contents' }}>
        {showGroupHeader && (
          <div className="wii-multi-select-group" role="presentation">
            {option.group}
          </div>
        )}
        <div
          id={`${listId}-opt-${option.value}`}
          role="option"
          aria-selected={checked}
          aria-disabled={optionDisabled || undefined}
          data-active={index === activeIndex ? '' : undefined}
          data-selected={checked ? '' : undefined}
          className="wii-multi-select-option"
          style={{ height: `${ROW_HEIGHT}px` }}
          onMouseEnter={() => {
            if (!optionDisabled) setActiveIndex(index)
          }}
          onMouseDown={event => event.preventDefault()}
          onClick={() => {
            if (!optionDisabled) toggleValue(option)
          }}
        >
          <span className="wii-multi-select-checkbox" aria-hidden="true">
            {checked && (
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                <path d="m2.8 7.2 2.5 2.5 5.8-6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
          <span className="wii-multi-select-option-copy">
            <span className="wii-multi-select-option-label">{option.label}</span>
            {option.description && <span className="wii-multi-select-option-desc">{option.description}</span>}
          </span>
        </div>
      </li>
    )
  }

  return (
    <div
      ref={rootRef}
      data-wii-multi-select=""
      data-disabled={disabled ? '' : undefined}
      data-invalid={invalid ? '' : undefined}
      data-open={open ? '' : undefined}
      className={cn('wii-multi-select', className)}
    >
      <div className="wii-multi-select-control" data-invalid={invalid ? '' : undefined} data-disabled={disabled ? '' : undefined}>
        <div className="wii-multi-select-values">
          {selected.length === 0 ? (
            <span className="wii-multi-select-placeholder">{resolvedPlaceholder}</span>
          ) : (
            selected.map(item => {
              const label = getLabel(item)
              return (
                <span key={item} className="wii-multi-select-chip">
                  <span className="wii-multi-select-chip-label">{label}</span>
                  {!disabled && !readOnly && (
                    <button
                      type="button"
                      className="wii-multi-select-chip-remove"
                      aria-label={text('removeNamed', label)}
                      onClick={() => toggleValue({ value: item, label })}
                    >
                      <CloseIcon />
                    </button>
                  )}
                </span>
              )
            })
          )}
        </div>
        {clearable && selected.length > 0 && !disabled && !readOnly && (
          <button type="button" className="wii-multi-select-clear" aria-label={text('clearSelection')} onClick={() => commit([])}>
            <CloseIcon />
          </button>
        )}
        <span className="wii-multi-select-caret" aria-hidden="true">
          <ChevronIcon />
        </span>
        <button
          ref={node => {
            triggerRef.current = node
            assignRef(ref, node)
          }}
          id={id}
          name={name}
          type="button"
          className="wii-multi-select-trigger"
          aria-label={ariaLabel ? text('selectedCountWithLabel', ariaLabel, selected.length) : text('selectedCountAria', selected.length)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-describedby={ariaDescribedBy}
          aria-errormessage={ariaErrorMessage}
          aria-invalid={invalid || ariaInvalid || undefined}
          aria-required={required || ariaRequired || undefined}
          aria-readonly={readOnly || undefined}
          disabled={disabled}
          onBlur={onBlur}
          onClick={() => {
            if (readOnly) return
            if (open) closePanel(false)
            else openPanel()
          }}
          onKeyDown={event => {
            if (readOnly) return
            handleTriggerKeyDown(event)
          }}
        >
          <span className="wii-sr-only">{resolvedPlaceholder}</span>
        </button>
      </div>

      {open && (
        <UIPortal>
          <div
            data-wii-multi-select-panel=""
            data-side={pos.side}
            className="wii-multi-select-panel"
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              width: `${controlWidth}px`,
              maxHeight: `${pos.maxHeight}px`,
              transformOrigin: pos.transformOrigin,
              zIndex: 118 + layerIndex * 10,
            }}
          >
            {searchable && (
              <div className="wii-multi-select-search">
                <SearchIcon />
                <Input
                  ref={searchRef}
                  size="sm"
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={activeOption ? `${listId}-opt-${activeOption.value}` : undefined}
                  aria-label={resolvedSearchPlaceholder}
                  placeholder={resolvedSearchPlaceholder}
                  value={query}
                  onChange={event => {
                    setQuery(event.target.value)
                    setActiveIndex(0)
                    if (listRef.current) listRef.current.scrollTop = 0
                    setScrollTop(0)
                  }}
                  onCompositionStart={() => { composingRef.current = true }}
                  onCompositionEnd={() => { composingRef.current = false }}
                  onKeyDown={handleSearchKeyDown}
                />
              </div>
            )}
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              aria-multiselectable="true"
              aria-label={ariaLabel ?? text('optionsList')}
              className="wii-multi-select-list"
              style={{
                maxHeight: `${listMaxHeight}px`,
              } as CSSProperties}
              onScroll={event => {
                if (virtualize) setScrollTop(event.currentTarget.scrollTop)
              }}
            >
              {loading && filtered.length === 0 && (
                <li className="wii-multi-select-empty" role="presentation">{resolvedLoadingText}</li>
              )}
              {!loading && searchError && (
                <li className="wii-multi-select-empty" role="alert">{searchError}</li>
              )}
              {!loading && !searchError && filtered.length === 0 && (
                <li className="wii-multi-select-empty" role="presentation">{resolvedEmptyText}</li>
              )}
              {virtualize && startIndex > 0 && (
                <li
                  role="presentation"
                  aria-hidden="true"
                  data-virtual-spacer="top"
                  style={{ height: `${startIndex * ROW_HEIGHT}px` }}
                />
              )}
              {visibleOptions.map(renderOption)}
              {virtualize && filtered.length - endIndex > 0 && (
                <li
                  role="presentation"
                  aria-hidden="true"
                  data-virtual-spacer="bottom"
                  style={{ height: `${Math.max(0, filtered.length - endIndex) * ROW_HEIGHT}px` }}
                />
              )}
              {canCreate && (
                <li role="presentation" className="wii-multi-select-footer-row">
                  <button
                    type="button"
                    className="wii-multi-select-create"
                    onMouseDown={event => event.preventDefault()}
                    onClick={handleCreate}
                  >
                    + {resolvedCreateLabel(trimmedQuery)}
                  </button>
                </li>
              )}
              {hasMore && onLoadMore && (
                <li role="presentation" className="wii-multi-select-footer-row">
                  <button
                    type="button"
                    className="wii-multi-select-load-more"
                    disabled={loadingMore}
                    onMouseDown={event => event.preventDefault()}
                    onClick={() => void onLoadMore()}
                  >
                    {loadingMore ? resolvedLoadingText : text('loadMore')}
                  </button>
                </li>
              )}
            </ul>
          </div>
        </UIPortal>
      )}
    </div>
  )
}
