import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@wii/interaction'
import { cn } from './cn.js'
import {
  getOverlayIndex,
  isTopOverlay,
  popOverlay,
  pushOverlay,
} from './overlay-stack.js'
import { UIPortal } from './provider.js'

export type ComboboxOption = {
  value: string
  label: string
  keywords?: string[]
  disabled?: boolean
}

export type ComboboxProps = {
  id?: string
  options: ComboboxOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  emptyText?: string
  disabled?: boolean
  invalid?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
  className?: string
}

export function Combobox({
  id,
  options,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  placeholder = '搜索并选择…',
  emptyText = '没有匹配项',
  disabled = false,
  invalid = false,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  className,
}: ComboboxProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolledValue

  const selectedOption = options.find(o => o.value === value)
  // null means "not actively editing" -> always mirror committed selectedOption.label
  const [editingQuery, setEditingQuery] = useState<string | null>(null)
  const displayValue = editingQuery !== null ? editingQuery : (selectedOption?.label ?? '')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [layerIndex, setLayerIndex] = useState(0)
  const [anchorWidth, setAnchorWidth] = useState(220)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 260,
    transformOrigin: 'top left',
  })

  const overlayId = useId()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const composingRef = useRef(false)
  const onValueChangeRef = useRef(onValueChange)
  useEffect(() => {
    onValueChangeRef.current = onValueChange
  }, [onValueChange])

  const filtered = useMemo(() => {
    const q = (editingQuery ?? '').trim().toLowerCase()
    if (!q) return options
    return options.filter(opt => {
      const hay = [opt.label, opt.value, ...(opt.keywords ?? [])].join(' ').toLowerCase()
      return hay.includes(q)
    })
  }, [options, editingQuery])

  const commitOption = useCallback(
    (opt: ComboboxOption) => {
      if (opt.disabled) return
      if (!isControlled) setUncontrolledValue(opt.value)
      onValueChangeRef.current?.(opt.value)
      setEditingQuery(null)
      setOpen(false)
    },
    [isControlled],
  )

  useEffect(() => {
    if (!open) return
    pushOverlay(overlayId)

    const update = () => {
      setLayerIndex(getOverlayIndex(overlayId))
      const anchor = inputRef.current?.getBoundingClientRect()
      const list = listRef.current?.getBoundingClientRect()
      if (!anchor) return
      setAnchorWidth(Math.max(180, Math.round(anchor.width)))
      setPos(
        computeFloatingPosition(
          anchor,
          { width: Math.max(anchor.width, list?.width || 200), height: list?.height || 180 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 4, padding: 8 },
        ),
      )
    }

    const raf = requestAnimationFrame(update)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onPointerDown = (event: PointerEvent) => {
      if (!isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (!target) return
      if (listRef.current?.contains(target) || inputRef.current?.contains(target)) return
      setOpen(false)
      setEditingQuery(null)
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('pointerdown', onPointerDown, true)
      popOverlay(overlayId)
    }
  }, [open, overlayId])

  const safeActiveIndex = filtered.length === 0 ? -1 : Math.min(activeIndex, filtered.length - 1)
  const activeOpt = safeActiveIndex >= 0 ? filtered[safeActiveIndex] : undefined

  // Ensure keyboard-highlighted aria-activedescendant option stays scrolled into view
  useEffect(() => {
    if (!open || !activeOpt || !listRef.current) return
    const optEl = document.getElementById(`${listId}-${activeOpt.value}`)
    if (!optEl) return
    const list = listRef.current
    const optTop = optEl.offsetTop
    const optBottom = optTop + optEl.offsetHeight
    if (optTop < list.scrollTop) {
      list.scrollTop = optTop
    } else if (optBottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = optBottom - list.clientHeight
    }
    optEl.scrollIntoView?.({ block: 'nearest' })
  }, [open, activeOpt, listId])

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    const isComposing =
      composingRef.current || event.nativeEvent.isComposing || event.keyCode === 229
    if (isComposing) return

    if (event.key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      setEditingQuery(null)
      return
    }

    if (event.key === 'Tab' && open) {
      setOpen(false)
      setEditingQuery(null)
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setActiveIndex(0)
      } else if (filtered.length > 0) {
        setActiveIndex(i => (i + 1) % filtered.length)
      }
    } else if (event.key === 'ArrowUp' && open && filtered.length > 0) {
      event.preventDefault()
      setActiveIndex(i => (i - 1 + filtered.length) % filtered.length)
    } else if (event.key === 'Home' && open && filtered.length > 0) {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End' && open && filtered.length > 0) {
      event.preventDefault()
      setActiveIndex(filtered.length - 1)
    } else if (event.key === 'Enter' && open && activeOpt && !activeOpt.disabled) {
      event.preventDefault()
      commitOption(activeOpt)
    }
  }

  return (
    <div className={cn('wii-combobox', className)} data-wii-combobox="">
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && activeOpt ? `${listId}-${activeOpt.value}` : undefined}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        placeholder={placeholder}
        value={displayValue}
        data-invalid={invalid ? '' : undefined}
        className="wii-input"
        onFocus={() => {
          if (!disabled) setOpen(true)
        }}
        onBlur={e => {
          const next = e.relatedTarget as Node | null
          if (next && (listRef.current?.contains(next) || inputRef.current?.contains(next))) {
            return
          }
          setOpen(false)
          setEditingQuery(null)
        }}
        onChange={e => {
          setEditingQuery(e.target.value)
          setOpen(true)
          setActiveIndex(0)
        }}
        onCompositionStart={() => {
          composingRef.current = true
        }}
        onCompositionEnd={() => {
          composingRef.current = false
        }}
        onKeyDown={handleKeyDown}
      />

      {open && (
        <UIPortal>
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            data-wii-combobox-list=""
            data-side={pos.side}
            className="wii-select-list"
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              minWidth: `${anchorWidth}px`,
              maxHeight: `${pos.maxHeight}px`,
              transformOrigin: pos.transformOrigin,
              zIndex: 118 + layerIndex * 10,
            }}
          >
            {filtered.map((opt, idx) => (
              <li
                key={opt.value}
                id={`${listId}-${opt.value}`}
                role="option"
                aria-selected={opt.value === value}
                aria-disabled={opt.disabled || undefined}
                data-active={idx === safeActiveIndex ? '' : undefined}
                data-selected={opt.value === value ? '' : undefined}
                className="wii-select-option"
                onMouseEnter={() => {
                  if (!opt.disabled) setActiveIndex(idx)
                }}
                onMouseDown={e => {
                  // Prevent input blur before option selection
                  e.preventDefault()
                }}
                onClick={() => commitOption(opt)}
              >
                <span>{opt.label}</span>
                {opt.value === value && <span aria-hidden="true">✓</span>}
              </li>
            ))}
            {filtered.length === 0 && <li className="wii-command-empty">{emptyText}</li>}
          </ul>
        </UIPortal>
      )}
    </div>
  )
}
