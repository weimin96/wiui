import { useMemo, useState, type ComponentPropsWithRef } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type PropertyFieldType = 'text' | 'number' | 'boolean' | 'select' | 'color'

export type PropertyGridField = {
  id: string
  group?: string
  label: string
  type: PropertyFieldType
  value: string | number | boolean
  defaultValue?: string | number | boolean
  mixed?: boolean
  disabled?: boolean
  options?: Array<{ value: string; label: string }>
  min?: number
  max?: number
  step?: number
  unit?: string
}

export type PropertyGridProps = Omit<ComponentPropsWithRef<'div'>, 'onChange'> & {
  fields: PropertyGridField[]
  onFieldChange?: (id: string, value: string | number | boolean) => void
  onFieldReset?: (id: string) => void
  searchable?: boolean
  emptyText?: string
}

export function PropertyGrid({
  fields,
  onFieldChange,
  onFieldReset,
  searchable = true,
  emptyText,
  className,
  ...props
}: PropertyGridProps) {
  const text = useText()
  const resolvedEmptyText = emptyText ?? text('noMatchingProperties')
  const [query, setQuery] = useState('')

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = q
      ? fields.filter(
          f =>
            f.label.toLowerCase().includes(q) ||
            f.id.toLowerCase().includes(q) ||
            (f.group ?? '').toLowerCase().includes(q),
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

  return (
    <div {...props} data-wii-property-grid="" className={cn('wii-property-grid', className)}>
      {searchable && (
        <div className="wii-property-grid-search">
          <input
            type="search"
            value={query}
            placeholder={text('filterPropertiesPlaceholder')}
            aria-label={text('filterProperties')}
            className="wii-property-grid-search-input"
            onChange={e => setQuery(e.target.value)}
          />
        </div>
      )}
      {grouped.length === 0 ? (
        <div className="wii-property-grid-empty">{resolvedEmptyText}</div>
      ) : (
        grouped.map(([groupName, groupFields]) => (
          <section key={groupName} className="wii-property-grid-group" aria-label={groupName}>
            <h4 className="wii-property-grid-group-title">{groupName}</h4>
            <div className="wii-property-grid-rows">
              {groupFields.map(field => {
                const isModified =
                  field.defaultValue !== undefined &&
                  !field.mixed &&
                  field.value !== field.defaultValue
                return (
                  <div key={field.id} className="wii-property-grid-row" data-modified={isModified ? '' : undefined}>
                    <label className="wii-property-grid-label" htmlFor={`wii-pg-${field.id}`}>
                      <span>{field.label}</span>
                      {field.mixed && <span className="wii-property-grid-mixed">{text('mixedValue')}</span>}
                    </label>
                    <div className="wii-property-grid-editor">
                      {field.type === 'boolean' ? (
                        <input
                          id={`wii-pg-${field.id}`}
                          type="checkbox"
                          checked={Boolean(field.value)}
                          disabled={field.disabled}
                          onChange={e => onFieldChange?.(field.id, e.target.checked)}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          id={`wii-pg-${field.id}`}
                          value={field.mixed ? '' : String(field.value)}
                          disabled={field.disabled}
                          className="wii-property-grid-input"
                          onChange={e => onFieldChange?.(field.id, e.target.value)}
                        >
                          {field.mixed && <option value="">{text('multipleValues')}</option>}
                          {(field.options ?? []).map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      ) : field.type === 'number' ? (
                        <div className="wii-property-grid-num">
                          <input
                            id={`wii-pg-${field.id}`}
                            type="number"
                            value={field.mixed ? '' : Number(field.value)}
                            placeholder={field.mixed ? text('mixedValue') : undefined}
                            min={field.min}
                            max={field.max}
                            step={field.step}
                            disabled={field.disabled}
                            className="wii-property-grid-input"
                            onChange={e => {
                              const num = Number(e.target.value)
                              if (!Number.isNaN(num)) onFieldChange?.(field.id, num)
                            }}
                          />
                          {field.unit && <span className="wii-property-grid-unit">{field.unit}</span>}
                        </div>
                      ) : field.type === 'color' ? (
                        <input
                          id={`wii-pg-${field.id}`}
                          type="color"
                          value={typeof field.value === 'string' && field.value.startsWith('#') ? field.value : '#0b7f63'}
                          disabled={field.disabled}
                          className="wii-property-grid-color"
                          onChange={e => onFieldChange?.(field.id, e.target.value)}
                        />
                      ) : (
                        <input
                          id={`wii-pg-${field.id}`}
                          type="text"
                          value={field.mixed ? '' : String(field.value)}
                          placeholder={field.mixed ? text('multipleDifferentValues') : undefined}
                          disabled={field.disabled}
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
                  </div>
                )
              })}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
