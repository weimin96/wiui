import { useId, useMemo, useState, type ComponentPropsWithRef } from 'react'
import { Checkbox } from './checkbox.js'
import { cn } from './cn.js'
import { Input } from './input.js'
import { useText } from './locale.js'
import { NativeSelect } from './native-select.js'
import { ColorPicker } from './pickers.js'
import { SearchInput } from './search-input.js'
import { Slider } from './slider.js'
import { Textarea } from './textarea.js'

export type PropertyFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'range'
  | 'boolean'
  | 'select'
  | 'color'
  | 'date'

export type PropertyGridField = {
  id: string
  group?: string
  label: string
  type: PropertyFieldType
  value: string | number | boolean
  defaultValue?: string | number | boolean
  mixed?: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  options?: Array<{ value: string; label: string }>
  min?: number
  max?: number
  step?: number
  unit?: string
  placeholder?: string
  description?: string
  error?: string
}

export type PropertyGridProps = Omit<ComponentPropsWithRef<'div'>, 'onChange'> & {
  fields: PropertyGridField[]
  onFieldChange?: (id: string, value: string | number | boolean) => void
  onFieldReset?: (id: string) => void
  searchable?: boolean
  /** Allow property groups to be collapsed independently. */
  collapsibleGroups?: boolean
  /** Group names collapsed on first render when `collapsibleGroups` is enabled. */
  defaultCollapsedGroups?: string[]
  emptyText?: string
}

export function PropertyGrid({
  fields,
  onFieldChange,
  onFieldReset,
  searchable = true,
  collapsibleGroups = false,
  defaultCollapsedGroups,
  emptyText,
  className,
  ...props
}: PropertyGridProps) {
  const text = useText()
  const baseId = useId()
  const resolvedEmptyText = emptyText ?? text('noMatchingProperties')
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState<Set<string>>(
    () => new Set(collapsibleGroups ? (defaultCollapsedGroups ?? []) : []),
  )

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = q
      ? fields.filter(
          f =>
            f.label.toLowerCase().includes(q) ||
            f.id.toLowerCase().includes(q) ||
            (f.group ?? '').toLowerCase().includes(q) ||
            (f.description ?? '').toLowerCase().includes(q),
        )
      : fields

    const map = new Map<string, PropertyGridField[]>()
    for (const field of filtered) {
      const groupName = field.group ?? text('general')
      const list = map.get(groupName) ?? []
      list.push(field)
      map.set(groupName, list)
    }
    return Array.from(map.entries())
  }, [fields, query, text])

  const toggleGroup = (groupName: string) => {
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(groupName)) next.delete(groupName)
      else next.add(groupName)
      return next
    })
  }

  const clampNumber = (field: PropertyGridField, raw: number) => {
    let next = raw
    if (field.min !== undefined) next = Math.max(field.min, next)
    if (field.max !== undefined) next = Math.min(field.max, next)
    return next
  }

  return (
    <div {...props} data-wii-property-grid="" className={cn('wii-property-grid', className)}>
      {searchable && (
        <div className="wii-property-grid-search">
          <SearchInput
            size="sm"
            value={query}
            placeholder={text('filterPropertiesPlaceholder')}
            aria-label={text('filterProperties')}
            className="wii-property-grid-search-input"
            onValueChange={setQuery}
          />
        </div>
      )}
      {grouped.length === 0 ? (
        <div className="wii-property-grid-empty">{resolvedEmptyText}</div>
      ) : (
        grouped.map(([groupName, groupFields]) => {
          const isCollapsed = collapsibleGroups && collapsed.has(groupName) && !query.trim()
          return (
            <section key={groupName} className="wii-property-grid-group" aria-label={groupName}>
              <h4 className="wii-property-grid-group-title">
                {collapsibleGroups ? (
                  <button
                    type="button"
                    className="wii-property-grid-group-toggle"
                    aria-expanded={!isCollapsed}
                    aria-label={text(isCollapsed ? 'expandNamed' : 'collapseNamed', groupName)}
                    onClick={() => toggleGroup(groupName)}
                  >
                    <span>{groupName}</span>
                    <span aria-hidden="true">{isCollapsed ? '▸' : '▾'}</span>
                  </button>
                ) : (
                  groupName
                )}
              </h4>
              {!isCollapsed && (
                <div className="wii-property-grid-rows">
                  {groupFields.map(field => {
                    const isModified =
                      field.defaultValue !== undefined &&
                      !field.mixed &&
                      field.value !== field.defaultValue
                    const controlId = `${baseId}-${field.id}`
                    const hintId = `${controlId}-hint`
                    const errorId = `${controlId}-error`
                    const describedBy = [field.description ? hintId : undefined, field.error ? errorId : undefined]
                      .filter(Boolean)
                      .join(' ') || undefined
                    const disabled = field.disabled || field.readOnly
                    return (
                      <div
                        key={field.id}
                        className="wii-property-grid-row"
                        data-modified={isModified ? '' : undefined}
                        data-invalid={field.error ? '' : undefined}
                      >
                        <label className="wii-property-grid-label" htmlFor={controlId}>
                          <span>{field.label}</span>
                          {field.required && <span className="wii-sr-only">{text('requiredSuffix')}</span>}
                          {field.mixed && <span className="wii-property-grid-mixed">{text('mixedValue')}</span>}
                        </label>
                        <div className="wii-property-grid-editor">
                          {field.type === 'boolean' ? (
                            <Checkbox
                              id={controlId}
                              size="sm"
                              checked={Boolean(field.value)}
                              indeterminate={Boolean(field.mixed)}
                              aria-checked={field.mixed ? 'mixed' : undefined}
                              disabled={disabled}
                              required={field.required}
                              invalid={Boolean(field.error)}
                              aria-describedby={describedBy}
                              onCheckedChange={checked => onFieldChange?.(field.id, checked)}
                            />
                          ) : field.type === 'select' ? (
                            <NativeSelect
                              id={controlId}
                              size="sm"
                              value={field.mixed ? '' : String(field.value)}
                              disabled={disabled}
                              required={field.required}
                              invalid={Boolean(field.error)}
                              aria-describedby={describedBy}
                              className="wii-property-grid-input"
                              onChange={e => onFieldChange?.(field.id, e.target.value)}
                            >
                              {field.mixed && <option value="">{text('multipleValues')}</option>}
                              {(field.options ?? []).map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </NativeSelect>
                          ) : field.type === 'number' ? (
                            <div className="wii-property-grid-num">
                              <Input
                                id={controlId}
                                type="number"
                                size="sm"
                                value={field.mixed ? '' : Number(field.value)}
                                placeholder={
                                  field.placeholder ?? (field.mixed ? text('mixedValue') : undefined)
                                }
                                min={field.min}
                                max={field.max}
                                step={field.step}
                                disabled={disabled}
                                required={field.required}
                                invalid={Boolean(field.error)}
                                aria-describedby={describedBy}
                                className="wii-property-grid-input"
                                onChange={e => {
                                  const num = Number(e.target.value)
                                  if (!Number.isNaN(num)) onFieldChange?.(field.id, num)
                                }}
                                onBlur={e => {
                                  const num = Number(e.target.value)
                                  if (Number.isNaN(num)) return
                                  const clamped = clampNumber(field, num)
                                  if (clamped !== num) onFieldChange?.(field.id, clamped)
                                }}
                              />
                              {field.unit && <span className="wii-property-grid-unit">{field.unit}</span>}
                            </div>
                          ) : field.type === 'range' ? (
                            <div className="wii-property-grid-range">
                              <Slider
                                id={controlId}
                                showValue={false}
                                value={field.mixed ? (field.min ?? 0) : Number(field.value)}
                                min={field.min ?? 0}
                                max={field.max ?? 100}
                                step={field.step ?? 1}
                                disabled={disabled}
                                invalid={Boolean(field.error)}
                                aria-describedby={describedBy}
                                onValueChange={next => onFieldChange?.(field.id, clampNumber(field, next))}
                              />
                              <output className="wii-property-grid-range-value" htmlFor={controlId}>
                                {field.mixed ? text('mixedValue') : `${field.value}${field.unit ?? ''}`}
                              </output>
                            </div>
                          ) : field.type === 'color' ? (
                            <ColorPicker
                              id={controlId}
                              triggerMode="popover"
                              value={
                                typeof field.value === 'string' && field.value.startsWith('#')
                                  ? field.value
                                  : '#0b7f63'
                              }
                              disabled={disabled}
                              invalid={Boolean(field.error)}
                              aria-describedby={describedBy}
                              className="wii-property-grid-color"
                              onValueChange={next => onFieldChange?.(field.id, next)}
                            />
                          ) : field.type === 'textarea' ? (
                            <Textarea
                              id={controlId}
                              rows={3}
                              value={field.mixed ? '' : String(field.value)}
                              placeholder={
                                field.placeholder ??
                                (field.mixed ? text('multipleDifferentValues') : undefined)
                              }
                              disabled={disabled}
                              required={field.required}
                              readOnly={field.readOnly}
                              invalid={Boolean(field.error)}
                              aria-describedby={describedBy}
                              className="wii-property-grid-input wii-property-grid-textarea"
                              onChange={e => onFieldChange?.(field.id, e.target.value)}
                            />
                          ) : (
                            <Input
                              id={controlId}
                              type={field.type === 'date' ? 'date' : 'text'}
                              size="sm"
                              value={field.mixed ? '' : String(field.value)}
                              placeholder={
                                field.placeholder ??
                                (field.mixed ? text('multipleDifferentValues') : undefined)
                              }
                              disabled={disabled}
                              required={field.required}
                              readOnly={field.readOnly}
                              invalid={Boolean(field.error)}
                              aria-describedby={describedBy}
                              className="wii-property-grid-input"
                              onChange={e => onFieldChange?.(field.id, e.target.value)}
                            />
                          )}
                          {isModified && onFieldReset && (
                            <button
                              type="button"
                              className="wii-property-grid-reset"
                              aria-label={text('resetField', field.label)}
                              onClick={() => onFieldReset(field.id)}
                            >
                              ↺
                            </button>
                          )}
                        </div>
                        {field.description && (
                          <p id={hintId} className="wii-property-grid-hint">{field.description}</p>
                        )}
                        {field.error && (
                          <p id={errorId} role="alert" className="wii-property-grid-error">{field.error}</p>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )
        })
      )}
    </div>
  )
}
