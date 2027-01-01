import { useMemo, useState, type KeyboardEvent } from 'react'
import { createUndoRedoHistory } from '@weimin96/wiui-interaction'
import { Button } from './button.js'
import { cn } from './cn.js'
import { computeMixedFields, applyFieldValue, applyTargetValuesPatch, type InspectorFieldSchema } from './inspector-transactions.js'
import { isImeComposing } from './interaction-helpers.js'
import { useText } from './locale.js'
import { PropertyGrid, type PropertyFieldType } from './property-grid.js'

/** Inspector 正在编辑的目标对象（必须具有唯一 `id`）。 */
export type MultiObjectTarget = { id: string; [key: string]: unknown }

/** 一次原子属性事务的元数据。 */
export type MultiObjectChangeMeta = {
  /** 事务来源：字段编辑、撤销、重做或重置为默认值。 */
  source: 'edit' | 'undo' | 'redo' | 'reset'
  /** 本次事务涉及的字段 id。 */
  fieldId: string
  /** 本次事务实际写入的目标 id 列表（撤销/重做时为 patch 覆盖的目标 id）。 */
  targetIds: string[]
}

/** `MultiObjectChangeMeta` 的别名，兼容 `MultiObjectInspectorMeta` 命名导出。 */
export type MultiObjectInspectorMeta = MultiObjectChangeMeta

export type MultiObjectInspectorProps = {
  /** 当前选中的目标对象数组（受控）；为空时显示目标计数 0 的空态。 */
  targets: MultiObjectTarget[]
  /** 字段 schema 列表；显示值与 mixed 状态由当前 `targets` 计算。 */
  fields: InspectorFieldSchema[]
  /** 原子事务回调：一次编辑、重置、撤销或重做最多触发一次。 */
  onTargetsChange: (nextTargets: MultiObjectTarget[], meta: MultiObjectChangeMeta) => void
  /** 面板标题，默认使用本地化文案 `inspectorTitle`。 */
  title?: string
  /** 是否显示属性搜索框（透传给 PropertyGrid），默认 `true`。 */
  searchable?: boolean
  /** 是否允许分组折叠（透传给 PropertyGrid），默认 `true`。 */
  collapsibleGroups?: boolean
  /** 根容器附加 className。 */
  className?: string
}

type InspectorUndoPayload = {
  fieldId: string
  values: Record<string, unknown>
}

const COALESCING_FIELD_TYPES: ReadonlySet<PropertyFieldType> = new Set([
  'text',
  'textarea',
  'number',
  'range',
  'color',
])

/**
 * 多对象属性检查器：复用 PropertyGrid 渲染 mixed 控件，以按目标保存 before/after 值的原子事务
 * 统一处理批量编辑、默认值重置与撤销/重做。相同连续输入字段在 500ms 窗口内合并为一条撤销记录。
 */
export function MultiObjectInspector({
  targets,
  fields,
  onTargetsChange,
  title,
  searchable = true,
  collapsibleGroups = true,
  className,
}: MultiObjectInspectorProps) {
  const text = useText()
  const [history] = useState(() =>
    createUndoRedoHistory<InspectorUndoPayload>({
      merge: (previous, next) => ({
        label: next.label,
        before: previous.before,
        after: next.after,
        coalesceKey: next.coalesceKey,
      }),
    }),
  )
  const [, setHistoryVersion] = useState(0)
  const [announcement, setAnnouncement] = useState('')

  const mixedFields = useMemo(() => computeMixedFields(fields, targets), [fields, targets])

  const writeField = (fieldId: string, nextValue: unknown, source: 'edit' | 'reset') => {
    const field = fields.find(item => item.id === fieldId)
    const { nextTargets, changedTargetIds } = applyFieldValue(targets, fieldId, nextValue)
    if (nextTargets === targets || changedTargetIds.length === 0) return

    const beforeValues = Object.fromEntries(targets.map(target => [target.id, target[fieldId]]))
    const afterValues = Object.fromEntries(nextTargets.map(target => [target.id, target[fieldId]]))
    const coalesce =
      source === 'edit' && field !== undefined && COALESCING_FIELD_TYPES.has(field.type)

    history.push(
      {
        label: field?.label ?? fieldId,
        before: { fieldId, values: beforeValues },
        after: { fieldId, values: afterValues },
        ...(coalesce ? { coalesceKey: `field:${fieldId}` } : {}),
      },
      { coalesceMs: coalesce ? 500 : 0 },
    )
    setHistoryVersion(version => version + 1)
    onTargetsChange(nextTargets, { source, fieldId, targetIds: changedTargetIds })
    // 播报计数统一取 patch 覆盖的目标条目数（before/after values 的键数量）。
    setAnnouncement(text('inspectorUpdated', Object.keys(afterValues).length))
  }

  const handleFieldChange = (fieldId: string, value: string | number | boolean) => {
    writeField(fieldId, value, 'edit')
  }

  const handleFieldReset = (fieldId: string) => {
    const field = fields.find(item => item.id === fieldId)
    if (!field || field.defaultValue === undefined) return
    writeField(fieldId, field.defaultValue, 'reset')
  }

  const handleUndo = () => {
    const entry = history.undo()
    if (!entry) return
    const { fieldId, values } = entry.patch
    const nextTargets = applyTargetValuesPatch(targets, fieldId, values)
    const targetIds = Object.keys(values)
    setHistoryVersion(version => version + 1)
    onTargetsChange(nextTargets, { source: 'undo', fieldId, targetIds })
    setAnnouncement(text('inspectorUndone', targetIds.length))
  }

  const handleRedo = () => {
    const entry = history.redo()
    if (!entry) return
    const { fieldId, values } = entry.patch
    const nextTargets = applyTargetValuesPatch(targets, fieldId, values)
    const targetIds = Object.keys(values)
    setHistoryVersion(version => version + 1)
    onTargetsChange(nextTargets, { source: 'redo', fieldId, targetIds })
    setAnnouncement(text('inspectorRedone', targetIds.length))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isImeComposing(event)) return
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return
    const key = event.key.toLowerCase()
    const undoShortcut = key === 'z' && !event.shiftKey
    const redoShortcut = (key === 'z' && event.shiftKey) || (key === 'y' && event.ctrlKey)
    if (!undoShortcut && !redoShortcut) return
    event.preventDefault()
    event.stopPropagation()
    if (undoShortcut) handleUndo()
    else handleRedo()
  }

  return (
    <div
      data-wii-multi-inspector=""
      className={cn('wii-multi-inspector', className)}
      onKeyDown={handleKeyDown}
    >
      <div className="wii-multi-inspector-header">
        <h4 className="wii-multi-inspector-title">{title ?? text('inspectorTitle')}</h4>
        {targets.length > 0 && (
          <span className="wii-multi-inspector-count">
            {text('inspectorTargetsCount', targets.length)}
          </span>
        )}
        <Button
          type="button"
          size="xs"
          variant="outline"
          data-inspector-undo
          disabled={!history.canUndo()}
          onClick={handleUndo}
        >
          {text('undo')}
        </Button>
        <Button
          type="button"
          size="xs"
          variant="outline"
          data-inspector-redo
          disabled={!history.canRedo()}
          onClick={handleRedo}
        >
          {text('redo')}
        </Button>
      </div>
      {targets.length > 0 ? (
        <PropertyGrid
          fields={mixedFields}
          onFieldChange={handleFieldChange}
          onFieldReset={handleFieldReset}
          searchable={searchable}
          collapsibleGroups={collapsibleGroups}
        />
      ) : (
        <div className="wii-multi-inspector-empty">{text('inspectorTargetsCount', 0)}</div>
      )}
      <div role="status" aria-live="polite" className="wii-sr-only">
        {announcement}
      </div>
    </div>
  )
}
