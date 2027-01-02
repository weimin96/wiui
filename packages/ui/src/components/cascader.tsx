import { useMemo, useState, type ComponentPropsWithRef } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Input } from './input.js'

export type CascaderOption = {
  value: string
  label: string
  disabled?: boolean
  children?: CascaderOption[]
}

export type CascaderProps = Omit<ComponentPropsWithRef<'div'>, 'onChange'> & {
  options: CascaderOption[]
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (path: string[], selectedOptions: CascaderOption[]) => void
  placeholder?: string
  separator?: string
  clearable?: boolean
  searchable?: boolean
  disabled?: boolean
  ariaLabel?: string
}

function resolvePathOptions(options: CascaderOption[], path: string[]): CascaderOption[] {
  const out: CascaderOption[] = []
  let list: CascaderOption[] | undefined = options
  for (const val of path) {
    const found: CascaderOption | undefined = list?.find(o => o.value === val)
    if (!found) break
    out.push(found)
    list = found.children
  }
  return out
}

function flattenLeafPaths(
  options: CascaderOption[],
  prefix: CascaderOption[] = [],
): Array<{ path: string[]; options: CascaderOption[]; label: string }> {
  const out: Array<{ path: string[]; options: CascaderOption[]; label: string }> = []
  for (const opt of options) {
    const next = [...prefix, opt]
    if (opt.children && opt.children.length > 0) {
      out.push(...flattenLeafPaths(opt.children, next))
    } else {
      out.push({
        path: next.map(o => o.value),
        options: next,
        label: next.map(o => o.label).join(' / '),
      })
    }
  }
  return out
}

export function Cascader({
  options,
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  placeholder = 'Select path...',
  separator = ' / ',
  clearable = true,
  searchable = true,
  disabled = false,
  ariaLabel = 'Cascader',
  className,
  ...props
}: CascaderProps) {
  const [uncontrolled, setUncontrolled] = useState<string[]>(defaultValue)
  const [open, setOpen] = useState(false)
  const [activePath, setActivePath] = useState<string[]>(controlledValue ?? defaultValue)
  const [query, setQuery] = useState('')

  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const selectedOpts = useMemo(() => resolvePathOptions(options, value), [options, value])
  const displayLabel = selectedOpts.map(o => o.label).join(separator)

  const columns = useMemo(() => {
    const cols: CascaderOption[][] = [options]
    let current = options
    for (const val of activePath) {
      const found = current.find(o => o.value === val)
      if (!found?.children || found.children.length === 0) break
      cols.push(found.children)
      current = found.children
    }
    return cols
  }, [options, activePath])

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return flattenLeafPaths(options).filter(item => item.label.toLowerCase().includes(q))
  }, [options, query])

  const commit = (path: string[], opts: CascaderOption[]) => {
    if (!isControlled) setUncontrolled(path)
    onValueChange?.(path, opts)
    setOpen(false)
    setQuery('')
  }

  return (
    <div
      {...props}
      data-wii-cascader=""
      data-open={open ? '' : undefined}
      className={cn('wii-cascader', className)}
    >
      <div className="wii-cascader-trigger-row">
        <button
          type="button"
          className="wii-cascader-trigger"
          aria-label={ariaLabel ? `${ariaLabel} ${displayLabel || placeholder}` : undefined}
          aria-expanded={open}
          disabled={disabled}
          onClick={() => {
            if (disabled) return
            setActivePath(value)
            setOpen(prev => !prev)
          }}
        >
          <span className={displayLabel ? 'wii-cascader-value' : 'wii-cascader-placeholder'}>
            {displayLabel || placeholder}
          </span>
          <span aria-hidden="true" className="wii-cascader-caret">▾</span>
        </button>
        {clearable && value.length > 0 && !disabled && (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            aria-label="Clear selection"
            onClick={() => commit([], [])}
          >
            ×
          </Button>
        )}
      </div>

      {open && (
        <div className="wii-cascader-panel" role="dialog" aria-label={ariaLabel}>
          {searchable && (
            <div className="wii-cascader-search-wrap">
              <Input
                type="search"
                size="sm"
                value={query}
                placeholder="Search options..."
                aria-label="Search cascader"
                className="wii-cascader-search"
                onChange={e => setQuery(e.target.value)}
              />
            </div>
          )}
          {query.trim() ? (
            <div className="wii-cascader-search-results" role="listbox">
              {searchMatches.map(item => (
                <button
                  key={item.path.join('/')}
                  type="button"
                  role="option"
                  aria-selected={item.path.join('/') === value.join('/')}
                  className="wii-cascader-option"
                  onClick={() => commit(item.path, item.options)}
                >
                  {item.label}
                </button>
              ))}
              {searchMatches.length === 0 && (
                <div className="wii-cascader-empty">No matches</div>
              )}
            </div>
          ) : (
            <div className="wii-cascader-columns">
              {columns.map((col, level) => (
                <div key={level} className="wii-cascader-column" role="listbox" aria-label={`Level ${level + 1}`}>
                  {col.map(opt => {
                    const isSelected = activePath[level] === opt.value
                    const hasKids = Boolean(opt.children && opt.children.length > 0)
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        disabled={opt.disabled}
                        aria-selected={isSelected}
                        className="wii-cascader-option"
                        onClick={() => {
                          const nextPath = [...activePath.slice(0, level), opt.value]
                          setActivePath(nextPath)
                          if (!hasKids) {
                            commit(nextPath, resolvePathOptions(options, nextPath))
                          }
                        }}
                      >
                        <span>{opt.label}</span>
                        {hasKids && <span aria-hidden="true">▸</span>}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
