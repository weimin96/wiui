/**
 * Deterministic API compatibility comparison between two API manifest snapshots.
 * Used by scripts/check-api-compat.mjs and unit tests; pure data transformation only.
 */

export function buildBaselineSnapshot(manifest) {
  const components = {}
  const entries = Array.isArray(manifest?.components) ? manifest.components : []
  for (const entry of entries) {
    const props = {}
    for (const prop of entry.props ?? []) props[prop.name] = pickPropContract(prop)
    const parts = {}
    for (const part of entry.parts ?? []) {
      const partProps = {}
      for (const prop of part.props ?? []) partProps[prop.name] = pickPropContract(prop)
      parts[part.name] = { propsType: part.propsType ?? null, props: partProps }
    }
    components[entry.name] = {
      propTargetMember: entry.propTargetMember ?? null,
      propsType: entry.propsType ?? null,
      props,
      parts,
    }
  }
  return { schemaVersion: 1, components }
}

function pickPropContract(prop) {
  const out = { type: prop.type, required: Boolean(prop.required) }
  if (prop.enumOptions) out.enumOptions = [...prop.enumOptions]
  if (prop.defaultValue !== undefined) out.defaultValue = prop.defaultValue
  if (prop.nativePropsType !== undefined) out.nativePropsType = prop.nativePropsType
  if (prop.min !== undefined) out.min = prop.min
  if (prop.max !== undefined) out.max = prop.max
  return out
}

function stripOptionalUnion(typeStr) {
  return String(typeStr)
    .split('|')
    .map(part => part.trim())
    .filter(part => part && part !== 'undefined' && part !== 'null')
    .sort()
    .join(' | ')
}

function comparePropsMap(baseProps, currentProps, componentName, partName, out) {
  const target = partName ? `${componentName}.${partName}` : componentName
  for (const [propName, base] of Object.entries(baseProps)) {
    const next = currentProps[propName]
    if (!next) {
      out.breaking.push({ code: 'PROP_REMOVED', component: target, prop: propName, detail: `属性 ${target}.${propName} 已删除` })
      continue
    }
    if (!base.required && next.required) {
      out.breaking.push({ code: 'PROP_BECAME_REQUIRED', component: target, prop: propName, detail: `${target}.${propName} 由可选变为必填` })
    } else if (
      stripOptionalUnion(base.type) !== stripOptionalUnion(next.type) &&
      // Synthetic spread entries can change from a direct native type to a
      // custom alias. Match the independently verified actual native
      // attribute+ref surface, never merely the alias or presence of props.
      !(propName === '...props' && next.nativePropsType !== undefined &&
        (base.nativePropsType ?? base.type) === next.nativePropsType)
    ) {
      out.breaking.push({
        code: 'PROP_TYPE_CHANGED',
        component: target,
        prop: propName,
        detail: `${target}.${propName} 类型从 "${base.type}" 变为 "${next.type}"`,
      })
    }
    if (propName === '...props' && base.nativePropsType !== undefined &&
        base.nativePropsType !== next.nativePropsType && stripOptionalUnion(base.type) === stripOptionalUnion(next.type)) {
      out.breaking.push({ code: 'PROP_TYPE_CHANGED', component: target, prop: propName,
        detail: `${target} 原生属性合同从 "${base.nativePropsType}" 变为 "${next.nativePropsType ?? '(未声明)'}"` })
    }
    if (base.enumOptions) {
      const removed = base.enumOptions.filter(v => !next.enumOptions?.includes(v))
      if (removed.length > 0 || !next.enumOptions) {
        out.breaking.push({
          code: 'ENUM_OPTION_REMOVED',
          component: target,
          prop: propName,
          detail: `${target}.${propName} 移除了枚举可选值 ${removed.join(', ') || '(全部)'}，破坏性收窄可选值`,
        })
      }
    }
    if (base.defaultValue !== undefined && base.defaultValue !== next.defaultValue) {
      out.warnings.push({
        code: 'PROP_DEFAULT_CHANGED',
        component: target,
        prop: propName,
        detail: `${target}.${propName} 默认值从 "${base.defaultValue}" 变为 "${next.defaultValue ?? '(未声明)'}"，需确认行为兼容`,
      })
    }
  }
  for (const [propName, next] of Object.entries(currentProps)) {
    if (!baseProps[propName]) {
      if (next.required) {
        out.breaking.push({
          code: 'REQUIRED_PROP_ADDED',
          component: target,
          prop: propName,
          detail: `${target} 新增了必填属性 ${propName}，存量调用方未传将编译失败`,
        })
      } else {
        out.additions.push({
          code: 'OPTIONAL_PROP_ADDED',
          component: target,
          prop: propName,
          detail: `${target} 新增可选属性 ${propName}`,
        })
      }
    }
  }
}

export function compareApiSnapshots(baseline, current) {
  const out = { breaking: [], warnings: [], additions: [] }
  const baseComponents = baseline?.components ?? {}
  const currentComponents = current?.components ?? {}

  for (const [name, baseEntry] of Object.entries(baseComponents)) {
    const nextEntry = currentComponents[name]
    if (!nextEntry) {
      out.breaking.push({ code: 'COMPONENT_REMOVED', component: name, detail: `组件 ${name} 已从公开 API 清单中移除` })
      continue
    }
    if (baseEntry.propTargetMember !== nextEntry.propTargetMember) {
      out.warnings.push({
        code: 'PROP_TARGET_CHANGED',
        component: name,
        detail: `${name} 主调参成员从 ${baseEntry.propTargetMember ?? '(自身)'} 变为 ${nextEntry.propTargetMember ?? '(自身)'}`,
      })
    }
    comparePropsMap(baseEntry.props, nextEntry.props, name, null, out)

    for (const [partName, basePart] of Object.entries(baseEntry.parts ?? {})) {
      const nextPart = nextEntry.parts?.[partName]
      if (!nextPart) {
        out.breaking.push({
          code: 'PART_REMOVED',
          component: `${name}.${partName}`,
          detail: `复合部件 ${name}.${partName} 已移除`,
        })
        continue
      }
      comparePropsMap(basePart.props, nextPart.props, name, partName, out)
    }
    for (const partName of Object.keys(nextEntry.parts ?? {})) {
      if (!baseEntry.parts?.[partName]) {
        out.additions.push({
          code: 'PART_ADDED',
          component: `${name}.${partName}`,
          detail: `${name} 新增公开部件 ${partName}`,
        })
      }
    }
  }

  for (const name of Object.keys(currentComponents)) {
    if (!baseComponents[name]) {
      out.additions.push({ code: 'COMPONENT_ADDED', component: name, detail: `新增组件 ${name}` })
    }
  }

  for (const list of [out.breaking, out.warnings, out.additions]) {
    list.sort((a, b) => `${a.component}.${a.prop ?? ''}`.localeCompare(`${b.component}.${b.prop ?? ''}`))
  }
  return out
}
