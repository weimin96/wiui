import { useEffect, useId, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent } from 'react'
import { computeFloatingPosition, type FloatingPositionResult } from '@wii/interaction'
import { cn } from './cn.js'
import { isImeComposing, scrollOptionIntoView } from './interaction-helpers.js'
import { getOverlayIndex, isTopOverlay, popOverlay, pushOverlay } from './overlay-stack.js'
import { UIPortal } from './provider.js'
import type { TreeNode } from './tree.js'

/* ---------- DatePicker ---------- */
export type DatePickerProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'value' | 'defaultValue' | 'onChange'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  label?: string
}

export function DatePicker({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  label,
  id: providedId,
  className,
  ...props
}: DatePickerProps) {
  const autoId = useId()
  const id = providedId ?? autoId
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled

  const handleChange = (next: string) => {
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  return (
    <div data-wii-date-picker="" className={cn('wii-picker-field', className)}>
      {label && (
        <label htmlFor={id} className="wii-picker-label">
          {label}
        </label>
      )}
      <input
        {...props}
        id={id}
        type="date"
        value={value}
        className="wii-input"
        onChange={e => handleChange(e.target.value)}
      />
    </div>
  )
}

/* ---------- TimePicker ---------- */
export type TimePickerProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'value' | 'defaultValue' | 'onChange'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  label?: string
}

export function TimePicker({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  label,
  id: providedId,
  className,
  ...props
}: TimePickerProps) {
  const autoId = useId()
  const id = providedId ?? autoId
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled

  const handleChange = (next: string) => {
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  return (
    <div data-wii-time-picker="" className={cn('wii-picker-field', className)}>
      {label && (
        <label htmlFor={id} className="wii-picker-label">
          {label}
        </label>
      )}
      <input
        {...props}
        id={id}
        type="time"
        value={value}
        className="wii-input"
        onChange={e => handleChange(e.target.value)}
      />
    </div>
  )
}

/* ---------- ColorPicker ---------- */
const DEFAULT_SWATCHES = ['#1d4ed8', '#15803d', '#b45309', '#b91c1c', '#6d28d9', '#18181b']

export type ColorPickerProps = {
  value?: string
  defaultValue?: string
  onValueChange?: (hex: string) => void
  swatches?: string[]
  'aria-label'?: string
  className?: string
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

export function ColorPicker({
  value: controlledValue,
  defaultValue = '#1d4ed8',
  onValueChange,
  swatches = DEFAULT_SWATCHES,
  'aria-label': ariaLabel = '选择颜色',
  className,
}: ColorPickerProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const [draft, setDraft] = useState<string | null>(null)
  const displayHex = draft !== null ? draft : value
  const isInvalid = draft !== null && !HEX_COLOR_RE.test(draft)

  const commit = (next: string) => {
    if (!HEX_COLOR_RE.test(next)) return
    setDraft(null)
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  return (
    <div data-wii-color-picker="" className={cn('wii-color-picker', className)}>
      <div className="wii-color-picker-row">
        <input
          type="color"
          aria-label={ariaLabel}
          value={HEX_COLOR_RE.test(value) ? value : '#1d4ed8'}
          className="wii-color-input"
          onChange={e => commit(e.target.value)}
        />
        <input
          type="text"
          aria-label={`${ariaLabel}色值`}
          aria-invalid={isInvalid || undefined}
          data-invalid={isInvalid ? '' : undefined}
          value={displayHex}
          className="wii-input wii-color-hex"
          onChange={e => {
            const next = e.target.value
            setDraft(next)
            if (HEX_COLOR_RE.test(next)) {
              commit(next)
            }
          }}
          onBlur={() => setDraft(null)}
        />
      </div>
      {swatches.length > 0 && (
        <div className="wii-color-swatches" role="group" aria-label="预设色板">
          {swatches.map(hex => (
            <button
              key={hex}
              type="button"
              aria-label={`选择颜色 ${hex}`}
              aria-pressed={value.toLowerCase() === hex.toLowerCase()}
              className="wii-color-swatch"
              style={{ backgroundColor: hex }}
              onClick={() => commit(hex)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------- TreeSelect ---------- */
export type TreeSelectProps = {
  nodes: TreeNode[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
  placeholder?: string
  'aria-label': string
  className?: string
}

function flattenNodes(nodes: TreeNode[], depth = 0): Array<{ id: string; label: string; depth: number }> {
  const list: Array<{ id: string; label: string; depth: number }> = []
  for (const node of nodes) {
    list.push({ id: node.id, label: node.label, depth })
    if (node.children?.length) {
      list.push(...flattenNodes(node.children, depth + 1))
    }
  }
  return list
}

export function TreeSelect({
  nodes,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  placeholder = '请选择节点',
  'aria-label': ariaLabel,
  className,
}: TreeSelectProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const listboxId = useId()
  const overlayId = useId()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const composingRef = useRef(false)
  const [layerIndex, setLayerIndex] = useState(0)
  const [anchorWidth, setAnchorWidth] = useState(220)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 260,
    transformOrigin: 'top left',
  })

  const flat = flattenNodes(nodes)
  const selected = flat.find(n => n.id === value)
  const visible = query.trim()
    ? flat.filter(n => n.label.toLowerCase().includes(query.trim().toLowerCase()))
    : flat
  const safeActive = visible.length === 0 ? -1 : Math.min(activeIndex, visible.length - 1)
  const activeItem = safeActive >= 0 ? visible[safeActive] : undefined

  const close = (restoreTriggerFocus = false) => {
    setOpen(false)
    setQuery('')
    if (restoreTriggerFocus) triggerRef.current?.focus()
  }

  const select = (id: string) => {
    if (!isControlled) setUncontrolled(id)
    onValueChange?.(id)
    close(true)
  }

  useEffect(() => {
    if (!open) return
    pushOverlay(overlayId)

    const update = () => {
      setLayerIndex(getOverlayIndex(overlayId))
      const anchor = triggerRef.current?.getBoundingClientRect()
      const panel = panelRef.current?.getBoundingClientRect()
      if (!anchor) return
      setAnchorWidth(Math.max(200, Math.round(anchor.width)))
      setPos(
        computeFloatingPosition(
          anchor,
          { width: Math.max(anchor.width, panel?.width || 220), height: panel?.height || 240 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 4, padding: 8 },
        ),
      )
    }

    const raf = requestAnimationFrame(() => {
      update()
      searchInputRef.current?.focus()
    })
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (composingRef.current || isImeComposing(event)) return
      if (event.key === 'Escape' && isTopOverlay(overlayId)) {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        setQuery('')
        triggerRef.current?.focus()
      }
    }
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (target && (rootRef.current?.contains(target) || panelRef.current?.contains(target))) return
      setOpen(false)
      setQuery('')
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      popOverlay(overlayId)
    }
  }, [open, overlayId])

  // Ensure keyboard-highlighted option stays scrolled into view
  useEffect(() => {
    if (!open || !activeItem) return
    scrollOptionIntoView(listRef.current, document.getElementById(`${listboxId}-${activeItem.id}`))
  }, [open, activeItem, listboxId])

  const handleNavKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    // Protect IME composition (e.g. Chinese/Japanese/Korean input confirmation Enter)
    if (composingRef.current || isImeComposing(event)) {
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setActiveIndex(0)
      } else if (visible.length > 0) {
        setActiveIndex(i => (i + 1) % visible.length)
      }
    } else if (event.key === 'ArrowUp' && open && visible.length > 0) {
      event.preventDefault()
      setActiveIndex(i => (i - 1 + visible.length) % visible.length)
    } else if (event.key === 'Home' && open && visible.length > 0) {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End' && open && visible.length > 0) {
      event.preventDefault()
      setActiveIndex(visible.length - 1)
    } else if (event.key === 'Enter' && open && activeItem) {
      event.preventDefault()
      select(activeItem.id)
    } else if (event.key === 'Tab' && open) {
      close(false)
    }
  }

  return (
    <div ref={rootRef} data-wii-tree-select="" className={cn('wii-tree-select', className)}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={open && activeItem ? `${listboxId}-${activeItem.id}` : undefined}
        className="wii-select-trigger"
        onClick={() => {
          setOpen(v => !v)
          setActiveIndex(0)
        }}
        onKeyDown={handleNavKeyDown}
      >
        <span>{selected ? selected.label : placeholder}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <UIPortal>
          <div
            ref={panelRef}
            className="wii-tree-select-panel"
            data-side={pos.side}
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
            <input
              ref={searchInputRef}
              type="search"
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-activedescendant={open && activeItem ? `${listboxId}-${activeItem.id}` : undefined}
              aria-label={`筛选 ${ariaLabel}`}
              placeholder="筛选节点..."
              value={query}
              className="wii-input"
              onCompositionStart={() => {
                composingRef.current = true
              }}
              onCompositionEnd={() => {
                composingRef.current = false
              }}
              onChange={e => {
                setQuery(e.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={handleNavKeyDown}
            />
            <ul ref={listRef} id={listboxId} role="listbox" className="wii-tree-select-list">
              {visible.map((item, idx) => (
                <li
                  key={item.id}
                  id={`${listboxId}-${item.id}`}
                  role="option"
                  aria-selected={item.id === value}
                  data-active={idx === safeActive ? '' : undefined}
                  className="wii-tree-select-option"
                  style={{ paddingLeft: `${10 + item.depth * 14}px` }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => select(item.id)}
                >
                  {item.label}
                </li>
              ))}
              {visible.length === 0 && <li className="wii-combobox-empty">无匹配节点</li>}
            </ul>
          </div>
        </UIPortal>
      )}
    </div>
  )
}
