import { useId, useState, type ComponentPropsWithRef } from 'react'
import { cn } from './cn.js'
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

  const update = (next: string) => {
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  return (
    <div data-wii-color-picker="" className={cn('wii-color-picker', className)}>
      <div className="wii-color-picker-row">
        <input
          type="color"
          aria-label={ariaLabel}
          value={value}
          className="wii-color-input"
          onChange={e => update(e.target.value)}
        />
        <input
          type="text"
          aria-label={`${ariaLabel}色值`}
          value={value}
          className="wii-input wii-color-hex"
          onChange={e => update(e.target.value)}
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
              onClick={() => update(hex)}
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
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const listboxId = useId()

  const flat = flattenNodes(nodes)
  const selected = flat.find(n => n.id === value)
  const visible = query.trim()
    ? flat.filter(n => n.label.toLowerCase().includes(query.trim().toLowerCase()))
    : flat

  const select = (id: string) => {
    if (!isControlled) setUncontrolled(id)
    onValueChange?.(id)
    setOpen(false)
    setQuery('')
  }

  return (
    <div data-wii-tree-select="" className={cn('wii-tree-select', className)}>
      <button
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listboxId}
        className="wii-select-trigger"
        onClick={() => setOpen(v => !v)}
      >
        <span>{selected ? selected.label : placeholder}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="wii-tree-select-panel">
          <input
            type="search"
            aria-label={`筛选 ${ariaLabel}`}
            placeholder="筛选节点..."
            value={query}
            className="wii-input"
            onChange={e => setQuery(e.target.value)}
          />
          <ul id={listboxId} role="listbox" className="wii-tree-select-list">
            {visible.map(item => (
              <li
                key={item.id}
                role="option"
                aria-selected={item.id === value}
                className="wii-tree-select-option"
                style={{ paddingLeft: `${10 + item.depth * 14}px` }}
                onClick={() => select(item.id)}
              >
                {item.label}
              </li>
            ))}
            {visible.length === 0 && <li className="wii-combobox-empty">无匹配节点</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
