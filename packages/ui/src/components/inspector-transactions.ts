import type { PropertyFieldType, PropertyGridField } from './property-grid.js'

/**
 * Inspector 字段描述：保留 label/type/group/defaultValue/min/max/options 等配置，
 * 不含由目标集合计算出的 `value` 与 `mixed`。
 */
export type InspectorFieldSchema = Omit<PropertyGridField, 'value' | 'mixed'>

function defaultPrimitive(type: PropertyFieldType): string | number | boolean {
  if (type === 'number' || type === 'range') return 0
  if (type === 'boolean') return false
  return ''
}

function primitiveOrFallback(value: unknown, type: PropertyFieldType): string | number | boolean {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value
  }
  return defaultPrimitive(type)
}

/**
 * 计算多目标 PropertyGrid 字段的显示值与 mixed 状态。
 *
 * 约定：
 * - `targets` 为空时返回 `[]`（空态与目标计数 0 由外层 MultiObjectInspector 渲染）。
 * - 非空时读取 `target[f.id]`：缺失键与 `undefined` 视为同一值 `undefined` 参与 `Object.is`
 *   逐一比较，不使用 `defaultValue` 改写比较（`defaultValue` 原样保留在返回字段上供重置使用）。
 * - 全部相等时 `mixed: false`，`value` 为该值（非 primitive 时用类型默认值兜底）。
 * - 任一不等时 `mixed: true`，`value` 仅作类型占位：首目标原始 primitive，否则
 *   `number`/`range` 为 0、`boolean` 为 false、其余为 `''`；真实显示由 PropertyGrid 的 `mixed` 分支控制。
 */
export function computeMixedFields(
  schema: readonly InspectorFieldSchema[],
  targets: readonly Record<string, unknown>[],
): PropertyGridField[] {
  if (targets.length === 0) return []

  return schema.map(field => {
    const firstValue = targets[0]?.[field.id]
    let mixed = false
    for (let index = 1; index < targets.length; index += 1) {
      if (!Object.is(targets[index]?.[field.id], firstValue)) {
        mixed = true
        break
      }
    }
    return {
      ...field,
      value: primitiveOrFallback(firstValue, field.type),
      mixed,
    }
  })
}

/**
 * 对全部 `targets` 写入 `[fieldId] = nextValue`：
 * `Object.is(t[fieldId], nextValue)` 已相同的对象保持原引用且不进入 `changedTargetIds`，
 * 变化对象返回浅拷贝新对象；全部无变化时返回的 `nextTargets` 与入参 `targets` 为同一引用。
 */
export function applyFieldValue<T extends { id: string } & Record<string, unknown>>(
  targets: readonly T[],
  fieldId: string,
  nextValue: unknown,
): { nextTargets: T[]; changedTargetIds: string[] } {
  let changed = false
  const changedTargetIds: string[] = []
  const mapped = targets.map(target => {
    if (Object.is(target[fieldId], nextValue)) return target
    changed = true
    changedTargetIds.push(target.id)
    return { ...target, [fieldId]: nextValue }
  })

  return {
    nextTargets: changed ? (mapped as T[]) : (targets as T[]),
    changedTargetIds,
  }
}

/**
 * 按目标 id 应用 before/after 值映射（用于 undo/redo）：
 * 只更新当前 `targets` 中 `id` 作为 `valuesByTarget` 自有键出现的对象，
 * 不复活已被外部删除的对象，也不覆盖不在 map 中的新增对象；无变化时返回原数组引用。
 */
export function applyTargetValuesPatch<T extends { id: string } & Record<string, unknown>>(
  targets: readonly T[],
  fieldId: string,
  valuesByTarget: Readonly<Record<string, unknown>>,
): T[] {
  let changed = false
  const mapped = targets.map(target => {
    if (!Object.prototype.hasOwnProperty.call(valuesByTarget, target.id)) return target
    const nextValue = valuesByTarget[target.id]
    if (Object.is(target[fieldId], nextValue)) return target
    changed = true
    return { ...target, [fieldId]: nextValue }
  })

  return changed ? (mapped as T[]) : (targets as T[])
}
