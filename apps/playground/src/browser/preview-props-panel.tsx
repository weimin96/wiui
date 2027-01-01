import { useMemo, useState } from 'react'
import { Button } from '@weimin96/wiui'
import { findPropConflict, type EditablePropKind } from './preview-props-context.js'

export type InspectorProp = {
  name: string
  type: string
  required: boolean
  description?: string
  enumOptions?: Array<string | number>
  defaultValue?: string
  min?: number
  max?: number
  unit?: string
}

export type EditableInspectorItem = {
  prop: InspectorProp
  editable: NonNullable<EditablePropKind>
}

export type PreviewEventLogItem = {
  id: number
  name: string
  summary: string
}

type PreviewPropsPanelProps = {
  items: EditableInspectorItem[]
  overrides: Record<string, unknown>
  onSetProp: (name: string, value: unknown) => void
  onClearProp: (name: string) => void
  onReset: () => void
  canUndo: boolean
  onUndo: () => void
  onShare: () => void
  events: PreviewEventLogItem[]
  onClearEvents: () => void
  instanceCount: number
  targetInstance: string
  onTargetInstanceChange: (next: string) => void
}

function JsonPropControl({
  id,
  label,
  value,
  hasOverride,
  expected,
  stringArray,
  onCommit,
  onClear,
}: {
  id: string
  label: string
  value: unknown
  hasOverride: boolean
  expected: 'array' | 'object'
  stringArray?: boolean
  onCommit: (next: unknown) => void
  onClear: () => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const displayValue = draft ?? (hasOverride ? JSON.stringify(value) : '')

  return (
    <div>
      <textarea
        id={id}
        rows={2}
        spellCheck={false}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        placeholder={expected === 'array' ? '["a","b"]' : '{"key":"value"}'}
        className="browser-props-inspector-control browser-props-json-input"
        value={displayValue}
        onChange={event => {
          const raw = event.target.value
          setDraft(raw)
          if (raw.trim() === '') {
            setError(null)
            onClear()
            return
          }
          let parsed: unknown
          try {
            parsed = JSON.parse(raw)
          } catch {
            setError('JSON 格式无效，未应用到预览')
            return
          }
          if (expected === 'array') {
            if (!Array.isArray(parsed) || (stringArray && !parsed.every(item => typeof item === 'string'))) {
              setError('请输入字符串数组 JSON')
              return
            }
          } else if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            setError('请输入对象 JSON')
            return
          }
          setError(null)
          onCommit(parsed)
        }}
      />
      {error && (
        <p className="browser-props-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function NumberPropControl({
  id,
  label,
  value,
  hasOverride,
  min,
  max,
  unit,
  onCommit,
  onClear,
}: {
  id: string
  label: string
  value: unknown
  hasOverride: boolean
  min?: number
  max?: number
  unit?: string
  onCommit: (next: number) => void
  onClear: () => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const displayValue = draft ?? (hasOverride ? String(value) : '')

  const errorId = `${id}-error`
  const boundsText = min !== undefined || max !== undefined ? `${min ?? '-∞'} ~ ${max ?? '+∞'}` : ''

  return (
    <div className="browser-props-number-wrap">
      <div className="browser-props-number-line">
        <input
          id={id}
          type="number"
          aria-label={label}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid && boundsText ? errorId : undefined}
          min={min}
          max={max}
          placeholder="默认"
          className="browser-props-inspector-control"
          value={displayValue}
          onFocus={() => setDraft(hasOverride ? String(value) : '')}
          onBlur={() => setDraft(null)}
          onChange={event => {
            const raw = event.target.value
            setDraft(raw)
            if (raw === '') {
              setInvalid(false)
              onClear()
              return
            }
            const num = Number(raw)
            const outOfRange =
              !Number.isFinite(num) ||
              (min !== undefined && num < min) ||
              (max !== undefined && num > max)
            if (outOfRange) {
              setInvalid(true)
              return
            }
            setInvalid(false)
            onCommit(num)
          }}
        />
        {unit && <span className="browser-props-unit">{unit}</span>}
      </div>
      {invalid && boundsText && (
        <p id={errorId} className="browser-props-error" role="alert">
          取值范围 {boundsText}
        </p>
      )}
    </div>
  )
}

function InspectorRow({
  item,
  overrides,
  onSetProp,
  onClearProp,
}: {
  item: EditableInspectorItem
  overrides: Record<string, unknown>
  onSetProp: (name: string, value: unknown) => void
  onClearProp: (name: string) => void
}) {
  const { prop, editable } = item
  const hasOverride = Object.prototype.hasOwnProperty.call(overrides, prop.name)
  const currentVal = overrides[prop.name]
  const controlId = `wii-live-prop-${prop.name}`
  const isNumericEnum =
    editable.kind === 'enum' && editable.options.every(option => typeof option === 'number')

  return (
    <div className="browser-props-inspector-row" data-prop-modified={hasOverride ? 'true' : undefined}>
      <div className="browser-props-inspector-top">
        <label className="browser-props-inspector-label" htmlFor={controlId}>
          <code>{prop.name}</code>
          {prop.required && <span className="browser-props-required">必填</span>}
        </label>
        <div className="browser-props-row-meta">
          {prop.defaultValue !== undefined && (
            <span className="browser-props-default">默认 {prop.defaultValue}</span>
          )}
          {hasOverride && (
            <button
              type="button"
              className="browser-props-reset-one"
              aria-label={`重置 ${prop.name}`}
              onClick={() => onClearProp(prop.name)}
            >
              重置
            </button>
          )}
        </div>
      </div>
      {prop.description && <p className="browser-props-inspector-desc">{prop.description}</p>}
      {editable.kind === 'boolean' ? (
        <select
          id={controlId}
          aria-label={`调试 ${prop.name}`}
          className="browser-props-inspector-control"
          value={hasOverride ? String(currentVal) : '__default__'}
          onChange={event => {
            if (event.target.value === '__default__') onClearProp(prop.name)
            else onSetProp(prop.name, event.target.value === 'true')
          }}
        >
          <option value="__default__">默认</option>
          <option value="true">true</option>
          <option value="false">false</option>
        </select>
      ) : editable.kind === 'enum' ? (
        <select
          id={controlId}
          aria-label={`调试 ${prop.name}`}
          className="browser-props-inspector-control"
          value={hasOverride ? String(currentVal) : '__default__'}
          onChange={event => {
            const selected = event.target.value
            if (selected === '__default__') {
              onClearProp(prop.name)
              return
            }
            const match = editable.options.find(opt => String(opt) === selected)
            onSetProp(prop.name, match !== undefined ? match : isNumericEnum ? Number(selected) : selected)
          }}
        >
          <option value="__default__">默认</option>
          {editable.options.map(opt => (
            <option key={String(opt)} value={String(opt)}>{String(opt)}</option>
          ))}
        </select>
      ) : editable.kind === 'json' ? (
        <JsonPropControl
          id={controlId}
          label={`调试 ${prop.name}`}
          value={currentVal}
          hasOverride={hasOverride}
          expected={editable.expected}
          stringArray={editable.stringArray}
          onCommit={next => onSetProp(prop.name, next)}
          onClear={() => onClearProp(prop.name)}
        />
      ) : editable.kind === 'number' ? (
        <NumberPropControl
          id={controlId}
          label={`调试 ${prop.name}`}
          value={currentVal}
          hasOverride={hasOverride}
          min={prop.min}
          max={prop.max}
          unit={prop.unit}
          onCommit={num => onSetProp(prop.name, num)}
          onClear={() => onClearProp(prop.name)}
        />
      ) : (
        <input
          id={controlId}
          type="text"
          aria-label={`调试 ${prop.name}`}
          placeholder="默认"
          className="browser-props-inspector-control"
          value={hasOverride ? String(currentVal) : ''}
          onChange={event => {
            if (event.target.value === '') onClearProp(prop.name)
            else onSetProp(prop.name, event.target.value)
          }}
        />
      )}
    </div>
  )
}

export function PreviewPropsPanel({
  items,
  overrides,
  onSetProp,
  onClearProp,
  onReset,
  canUndo,
  onUndo,
  onShare,
  events,
  onClearEvents,
  instanceCount,
  targetInstance,
  onTargetInstanceChange,
}: PreviewPropsPanelProps) {
  const [query, setQuery] = useState('')
  const [onlyModified, setOnlyModified] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [conflictMsg, setConflictMsg] = useState<string | null>(null)
  const overrideCount = Object.keys(overrides).length

  const handleSetProp = (name: string, value: unknown) => {
    const conflict = findPropConflict(name, { ...overrides, [name]: value })
    if (conflict) {
      setConflictMsg(`${conflict}，已保留原参数`)
      return
    }
    setConflictMsg(null)
    onSetProp(name, value)
  }

  const handleClearProp = (name: string) => {
    setConflictMsg(null)
    onClearProp(name)
  }

  const handleResetAll = () => {
    setConflictMsg(null)
    onReset()
  }

  const filteredItems = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return items.filter(item => {
      if (onlyModified && !Object.prototype.hasOwnProperty.call(overrides, item.prop.name)) return false
      if (!needle) return true
      return `${item.prop.name} ${item.prop.description ?? ''}`.toLowerCase().includes(needle)
    })
  }, [items, onlyModified, overrides, query])

  return (
    <aside className="browser-props-inspector" aria-label="实时参数面板">
      <div className="browser-props-inspector-head">
        <span>实时参数（{overrideCount > 0 ? `${overrideCount}/` : ''}{items.length}）</span>
        <div className="browser-props-head-actions">
          <Button size="xs" variant="ghost" disabled={!canUndo} onClick={onUndo}>
            撤销
          </Button>
          <Button size="xs" variant="ghost" disabled={overrideCount === 0} onClick={handleResetAll}>
            重置
          </Button>
          <Button size="xs" variant="ghost" onClick={onShare}>
            分享
          </Button>
        </div>
      </div>
      {instanceCount > 1 && (
        <div className="browser-props-instance-bar">
          <label htmlFor="wii-target-instance">目标实例</label>
          <select
            id="wii-target-instance"
            aria-label="目标实例"
            className="browser-props-inspector-control"
            value={targetInstance}
            onChange={event => onTargetInstanceChange(event.target.value)}
          >
            <option value="all">全部实例（{instanceCount}）</option>
            {Array.from({ length: instanceCount }, (_, i) => (
              <option key={i} value={String(i)}>实例 {i + 1}</option>
            ))}
          </select>
        </div>
      )}
      <div className="browser-props-toolbar">
        <input
          type="search"
          aria-label="搜索参数"
          placeholder="搜索参数"
          className="browser-props-search"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        <label className="browser-props-filter">
          <input
            type="checkbox"
            checked={onlyModified}
            onChange={event => setOnlyModified(event.target.checked)}
          />
          <span>仅已改</span>
        </label>
        <Button
          size="xs"
          variant={logOpen ? 'primary' : 'ghost'}
          aria-pressed={logOpen}
          onClick={() => setLogOpen(value => !value)}
        >
          事件{events.length > 0 ? ` (${events.length})` : ''}
        </Button>
      </div>
      {logOpen && (
        <div className="browser-props-events">
          <div className="browser-props-events-head">
            <span>最近事件</span>
            <button type="button" onClick={onClearEvents} disabled={events.length === 0}>
              清空
            </button>
          </div>
          <div role="log" aria-label="事件日志" className="browser-props-events-list">
            {events.length === 0 ? (
              <span className="browser-props-events-empty">暂无事件</span>
            ) : (
              events.map(item => (
                <div key={item.id} className="browser-props-event-row">
                  <code>{item.name}</code>
                  {item.summary && <span>{item.summary}</span>}
                </div>
              ))
            )}
          </div>
        </div>
      )}
      {conflictMsg && (
        <p className="browser-props-conflict" role="alert">
          {conflictMsg}
        </p>
      )}
      <div className="browser-props-inspector-list">
        {filteredItems.length === 0 ? (
          <p className="browser-props-no-results">无匹配参数</p>
        ) : (
          filteredItems.map(item => (
            <InspectorRow
              key={item.prop.name}
              item={item}
              overrides={overrides}
              onSetProp={handleSetProp}
              onClearProp={handleClearProp}
            />
          ))
        )}
      </div>
    </aside>
  )
}
