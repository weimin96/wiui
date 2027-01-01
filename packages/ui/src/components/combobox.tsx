import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
} from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
import { assignRef, cn } from './cn.js'
import { isImeComposing, scrollOptionIntoView } from './interaction-helpers.js'
import { useLocale, useText } from './locale.js'
import { useOverlayManager, UIPortal } from './provider.js'

export type ComboboxOption = {
  value: string
  label: string
  keywords?: string[]
  disabled?: boolean
}

export type ComboboxProps = {
  id?: string
  name?: string
  options: ComboboxOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  placeholder?: string
  emptyText?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  className?: string
  ref?: Ref<HTMLInputElement>
}

export function Combobox({
  id,
  name,
  options,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  onBlur,
  placeholder,
  emptyText,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  className,
  ref,
}: ComboboxProps) {
  const text = useText()
  const { dir } = useLocale()
  const resolvedPlaceholder = placeholder ?? text('searchAndSelect')
  const resolvedEmptyText = emptyText ?? text('noMatchingOptions')
  const overlayManager = useOverlayManager()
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
    overlayManager.pushOverlay(overlayId)

    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchor = inputRef.current?.getBoundingClientRect()
      const list = listRef.current?.getBoundingClientRect()
      if (!anchor) return
      setAnchorWidth(Math.max(180, Math.round(anchor.width)))
      setPos(
        computeFloatingPosition(
          anchor,
          { width: Math.max(anchor.width, list?.width || 200), height: list?.height || 180 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 4, padding: 8, direction: dir },
        ),
      )
    }

    const raf = requestAnimationFrame(update)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onPointerDown = (event: PointerEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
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
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, open, overlayId, dir])

  const safeActiveIndex = filtered.length === 0 ? -1 : Math.min(activeIndex, filtered.length - 1)
  const activeOpt = safeActiveIndex >= 0 ? filtered[safeActiveIndex] : undefined

  // Ensure keyboard-highlighted aria-activedescendant option stays scrolled into view
  useEffect(() => {
    if (!open || !activeOpt) return
    scrollOptionIntoView(listRef.current, document.getElementById(`${listId}-${activeOpt.value}`))
  }, [open, activeOpt, listId])

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (composingRef.current || isImeComposing(event)) return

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
        ref={node => {
          inputRef.current = node
          assignRef(ref, node)
        }}
        id={id}
        name={name}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && activeOpt ? `${listId}-${activeOpt.value}` : undefined}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-errormessage={ariaErrorMessage}
        aria-invalid={invalid || ariaInvalid || undefined}
        aria-required={required || ariaRequired || undefined}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        placeholder={resolvedPlaceholder}
        value={displayValue}
        data-invalid={invalid ? '' : undefined}
        className="wii-input"
        onFocus={() => {
          if (!disabled && !readOnly) setOpen(true)
        }}
        onBlur={e => {
          const next = e.relatedTarget as Node | null
          if (next && (listRef.current?.contains(next) || inputRef.current?.contains(next))) {
            return
          }
          setOpen(false)
          setEditingQuery(null)
          onBlur?.(e)
        }}
        onChange={e => {
          if (readOnly) return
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
            {filtered.length === 0 && <li className="wii-command-empty">{resolvedEmptyText}</li>}
          </ul>
        </UIPortal>
      )}
    </div>
  )
}
