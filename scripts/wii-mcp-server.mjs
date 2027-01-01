import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { createInterface } from 'node:readline'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const uiVersion = JSON.parse(readFileSync(resolve(root, 'packages/ui/package.json'), 'utf8')).version
const nodeRequire = createRequire(import.meta.url)

function loadCatalog() {
  return JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8'))
}

function loadApiManifest() {
  const raw = JSON.parse(readFileSync(resolve(root, 'apps/playground/src/api-manifest.json'), 'utf8'))
  return Object.fromEntries(raw.components.map(item => [item.name, {
    ...item,
    propNames: typeof raw.propNames?.[item.name] === 'string'
      ? raw.propNames[item.name].split(' ').filter(Boolean)
      : [],
  }]))
}

function loadTokens() {
  const css = readFileSync(resolve(root, 'packages/tokens/theme.css'), 'utf8')
  const tokens = []
  for (const match of css.matchAll(/(--wii-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    tokens.push({ name: match[1], value: match[2].trim() })
  }
  return tokens
}

export const MCP_TOOLS = [
  {
    name: 'search_components',
    description: 'Search wiui components by keyword, Chinese name, use case, or family.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keyword to match against name, zhName, or use.' },
        family: { type: 'string', description: 'Optional component family filter.' },
        limit: { type: 'number', description: 'Maximum results (default 10).' },
      },
    },
  },
  {
    name: 'get_component',
    description: 'Get full catalog contract and TypeScript props manifest (including propTargetMember, parts, enumOptions, defaultValue, unit) for a wiui component.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Exact component name, e.g. DataTable.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'get_design_tokens',
    description: 'List semantic CSS design tokens defined in @weimin96/wiui-tokens/theme.css.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional substring filter.' },
      },
    },
  },
  {
    name: 'validate_usage',
    description: 'Validate component prop names (props: string[]) or prop values (props: Record<string, unknown>) against the generated @weimin96/wiui API manifest.',
    inputSchema: {
      type: 'object',
      properties: {
        component: { type: 'string', description: 'Component name, e.g. Button.' },
        props: {
          description: 'Prop name string array (legacy name check) or prop value object (rich validation).',
        },
        member: { type: 'string', description: 'Optional compound member name for rich validation.' },
      },
      required: ['component'],
    },
  },
  {
    name: 'validate_props',
    description: 'Validate prop values of a component (or a specific compound member) against API manifest types, enumOptions, required fields and min/max bounds. Unknown extra props return UNKNOWN_PROP warnings.',
    inputSchema: {
      type: 'object',
      properties: {
        component: { type: 'string', description: 'Component name, e.g. Button or Dialog.' },
        props: {
          type: 'object',
          additionalProperties: true,
          description: 'Prop values map to validate, e.g. { "variant": "primary", "size": "md" }.',
        },
        member: {
          type: 'string',
          description: 'Optional compound member short name (e.g. "Content", "Group", "Provider"). Omit to use component propTargetMember (direct components use null).',
        },
        code: {
          type: 'string',
          description: 'Optional TSX snippet to extract literal props from for basic audit (explicit props override extracted ones).',
        },
      },
      required: ['component'],
    },
  },
  {
    name: 'get_patterns',
    description: 'List production Registry Blocks and multi-component composition patterns.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional keyword filter.' },
      },
    },
  },
  {
    name: 'get_accessibility',
    description: 'Get accessibility guidelines, keyboard contracts, and WCAG 2.2 AA contrast verification summary.',
    inputSchema: {
      type: 'object',
      properties: {
        component: { type: 'string', description: 'Optional component name to inspect.' },
      },
    },
  },
  {
    name: 'get_compatibility',
    description: 'Get React peer requirements, ESM/CSS exports, SSR verification status, and platform support matrix.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'audit_code',
    description: 'Audit TSX/TS source code with the TypeScript AST for syntax errors, @weimin96/wiui import boundaries, prop values and required props, controlled/uncontrolled conflicts, and compound component context nesting.',
    inputSchema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'TSX/TS source string to audit. Parsed from memory only; filePath is never read from disk.' },
        filePath: { type: 'string', description: "Display path echoed in result and diagnostics (default 'Component.tsx')." },
      },
      required: ['code'],
    },
  },
]

const JSX_DYNAMIC = Symbol('wii-mcp-jsx-dynamic')

function splitTopLevelUnion(typeStr) {
  const parts = []
  let depth = 0
  let start = 0
  let quote = null
  for (let i = 0; i < typeStr.length; i++) {
    const ch = typeStr[i]
    if (quote) {
      if (ch === quote && typeStr[i - 1] !== '\\') quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      continue
    }
    if ('<({['.includes(ch)) depth++
    else if ('>)}]'.includes(ch)) depth = Math.max(0, depth - 1)
    else if (ch === '|' && depth === 0) {
      parts.push(typeStr.slice(start, i).trim())
      start = i + 1
    }
  }
  parts.push(typeStr.slice(start).trim())
  return parts.filter(Boolean)
}

function unwrapOuterParens(input) {
  let s = input.trim()
  while (s.startsWith('(') && s.endsWith(')')) {
    let depth = 0
    let quote = null
    let wrapsAll = true
    for (let i = 0; i < s.length; i++) {
      const ch = s[i]
      if (quote) {
        if (ch === quote && s[i - 1] !== '\\') quote = null
        continue
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        quote = ch
        continue
      }
      if (ch === '(') depth++
      else if (ch === ')') {
        depth--
        if (depth === 0 && i < s.length - 1) {
          wrapsAll = false
          break
        }
      }
    }
    if (!wrapsAll || depth !== 0) break
    s = s.slice(1, -1).trim()
  }
  return s
}

function checkSingleType(value, rawPart, depth = 0) {
  const part = rawPart.trim().replace(/^readonly\s+/, '')
  if (!part) return 'skip'
  if (part === 'any' || part === 'unknown') return 'ok'
  if (part === 'null') return value === null ? 'ok' : 'mismatch'
  if (part === 'undefined') return value === undefined ? 'ok' : 'mismatch'

  // 函数回调签名在 JSON 参数中无法直接表达，跳过函数类型强校验
  if (part.includes('=>') || part === 'Function' || /\bHandler\b/.test(part) || /Handler<.*>$/.test(part)) {
    return typeof value === 'function' ? 'ok' : 'skip'
  }
  if (part.startsWith('Ref<') || part.startsWith('RefObject<')) return 'skip'
  if (part === 'ReactNode' || part === 'ReactElement' || part.includes('ReactNode') || part.includes('JSX.')) {
    if (value === null || ['string', 'number', 'boolean'].includes(typeof value) || Array.isArray(value)) return 'ok'
    return 'reactnode'
  }
  if (part === 'string' || part.startsWith("'") || part.startsWith('"') || part.startsWith('`')) {
    return typeof value === 'string' ? 'ok' : 'mismatch'
  }
  if (part === 'number' || /^-?\d+(\.\d+)?$/.test(part)) {
    return typeof value === 'number' && Number.isFinite(value) ? 'ok' : 'mismatch'
  }
  if (part === 'boolean' || part === 'true' || part === 'false') {
    return typeof value === 'boolean' ? 'ok' : 'mismatch'
  }
  if (part === 'bigint') return 'skip'
  if (part === 'Date') return typeof value === 'string' || typeof value === 'number' ? 'ok' : 'mismatch'
  if (part.endsWith('[]') || part.startsWith('Array<') || part.startsWith('ReadonlyArray<')) {
    return Array.isArray(value) ? 'ok' : 'mismatch'
  }
  if (part.startsWith('Record<') || part.startsWith('{') || part.startsWith('Map<') || part.startsWith('Set<')) {
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? 'ok' : 'mismatch'
  }
  if (part === 'Element' || part.startsWith('HTMLElement') || part.endsWith('Element')) {
    return 'skip'
  }
  const unwrapped = unwrapOuterParens(part)
  if (unwrapped !== part && depth < 10) return checkValueType(value, unwrapped, depth + 1)
  // manifest 类型字符串截断或泛型内残留竖线无法安全拆分时跳过，避免无限递归与误报。
  if (part.includes('|')) return 'skip'
  // 其余命名接口 / 类型别名（如 SelectionState、FormSchema<T>）：JSON 调用下要求为对象结构
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? 'ok' : 'mismatch'
}

// 返回 'ok' | 'mismatch' | 'skip' | 'reactnode'
function checkValueType(value, typeStr, depth = 0) {
  if (value === JSX_DYNAMIC) return 'skip'
  if (depth > 10) return 'skip'
  const parts = splitTopLevelUnion(unwrapOuterParens(typeStr))
  if (!parts.length) return 'skip'
  const results = parts.map(p => checkSingleType(value, p, depth))
  if (results.includes('ok')) return 'ok'
  if (results.every(r => r === 'skip')) return 'skip'
  if (results.some(r => r === 'skip')) return 'skip' // 联合类型中含动态/回调分支时不误报
  if (results.includes('reactnode')) return 'reactnode'
  return 'mismatch'
}

function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function parseJsxExpression(rawExpr) {
  const expr = rawExpr.trim()
  if (expr === 'true') return true
  if (expr === 'false') return false
  if (expr === 'null') return null
  if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr)
  if ((expr.startsWith("'") && expr.endsWith("'")) || (expr.startsWith('"') && expr.endsWith('"'))) {
    return expr.slice(1, -1)
  }
  if (expr.startsWith('{') || expr.startsWith('[')) {
    try {
      return JSON.parse(expr.replace(/'/g, '"'))
    } catch {
      return { expr }
    }
  }
  return { expr }
}

// 从 TSX 片段中提取匹配组件标签的字面量 props（指定 member 时优先匹配该部件标签；动态表达式跳过类型与枚举校验）。
function extractPropsFromTsx(code, compName, preferredMember = null) {
  const escaped = compName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  let match = null
  if (preferredMember) {
    const memberEsc = preferredMember.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    match = new RegExp(`<${escaped}\\.${memberEsc}(?=[\\s/>])([^>]*?)>`, 'm').exec(code)
    if (match) match = { 1: `.${preferredMember}`, 2: match[1] }
  }
  if (!match) {
    const tagRe = new RegExp(`<${escaped}(\\.[A-Z]\\w*)?(?=[\\s/>])([^>]*?)>`, 'm')
    match = tagRe.exec(code)
  }
  if (!match) return { props: {}, memberFromTag: null, matched: false }
  const memberFromTag = match[1] ? match[1].slice(1) : null
  const attrText = match[2] ?? ''
  const props = {}
  const attrRe = /([A-Za-z_$][\w$.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|\{((?:[^{}]|\{[^{}]*\})*)\}))?/g
  for (const m of attrText.matchAll(attrRe)) {
    const key = m[1]
    if (!key || key === '...') continue
    if (m[2] !== undefined) props[key] = m[2]
    else if (m[3] !== undefined) props[key] = m[3]
    else if (m[4] !== undefined) {
      const parsed = parseJsxExpression(m[4])
      props[key] = isPlainObject(parsed) && Object.keys(parsed).length === 1 && 'expr' in parsed ? JSX_DYNAMIC : parsed
    } else {
      props[key] = true
    }
  }
  return { props, memberFromTag, matched: true }
}

function buildUnknownPropIssue(propName, nativePropNames, targetDescription) {
  // 已知原生 HTML 属性（在 propNames 可调用签名中）或 aria-/data- 透传属性不告警；其余未知属性给 warning
  if (propName.startsWith('aria-') || propName.startsWith('data-') || nativePropNames.has(propName)) return null
  return {
    prop: propName,
    code: 'UNKNOWN_PROP',
    message: `属性「${propName}」不在${targetDescription}的已知属性清单内；若用于向底层 DOM 透传请确认拼写与语义。`,
  }
}

// validate_props 与 audit_code 共用的已知属性值校验（枚举、类型、null、min/max）。
function checkPropValueIssues(propName, def, value, options = {}) {
  const includeTypeNotVerifiable = options.includeTypeNotVerifiable !== false
  const errors = []
  const warnings = []
  if (value === undefined || value === JSX_DYNAMIC) return { errors, warnings }

  if (value === null) {
    if (!def.nullable && !def.type.includes('null') && !def.type.includes('ReactNode') && def.type !== 'any' && def.type !== 'unknown') {
      errors.push({
        prop: propName,
        code: 'TYPE_MISMATCH',
        message: `属性「${propName}」期望非空类型 ${def.type}，但收到 null。`,
        expected: def.type,
        received: 'null',
      })
    }
    return { errors, warnings }
  }

  const hasEnum = Array.isArray(def.enumOptions) && def.enumOptions.length > 0
  let enumFailed = false
  if (hasEnum && !def.enumOptions.includes(value)) {
    enumFailed = true
    errors.push({
      prop: propName,
      code: 'ENUM_VALUE_INVALID',
      message: `属性「${propName}」取值 ${JSON.stringify(value)} 不在允许枚举内，可选值为：${def.enumOptions.map(o => JSON.stringify(o)).join('、')}。`,
      expected: def.enumOptions,
      received: value,
    })
  }

  if (!hasEnum) {
    const typeResult = checkValueType(value, def.type)
    if (typeResult === 'mismatch') {
      errors.push({
        prop: propName,
        code: 'TYPE_MISMATCH',
        message: `属性「${propName}」类型不符，期望类型 ${def.type}，收到 ${Array.isArray(value) ? 'array' : typeof value} 值 ${JSON.stringify(value)}。`,
        expected: def.type,
        received: Array.isArray(value) ? 'array' : typeof value,
      })
      return { errors, warnings }
    }
    if (typeResult === 'skip' && includeTypeNotVerifiable) {
      warnings.push({
        prop: propName,
        code: 'TYPE_NOT_VERIFIABLE',
        message: `属性「${propName}」期望类型为 ${def.type}（回调函数、DOM 引用或 React Ref 等），JSON 参数无法直接校验实现，已跳过该类型检查。`,
      })
    }
  } else if (enumFailed) {
    return { errors, warnings }
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    if (typeof def.min === 'number' && value < def.min) {
      errors.push({
        prop: propName,
        code: 'MIN_VALUE_EXCEEDED',
        message: `属性「${propName}」数值 ${value} 小于允许的最小值 ${def.min}。`,
        expected: `>= ${def.min}`,
        received: value,
        min: def.min,
      })
    }
    if (typeof def.max === 'number' && value > def.max) {
      errors.push({
        prop: propName,
        code: 'MAX_VALUE_EXCEEDED',
        message: `属性「${propName}」数值 ${value} 大于允许的最大值 ${def.max}。`,
        expected: `<= ${def.max}`,
        received: value,
        max: def.max,
      })
    }
  }

  return { errors, warnings }
}

function validateComponentProps(args, catalog, manifest) {
  const compName = String(args?.component ?? '')
  const errors = []
  const warnings = []

  const entry = catalog.components.find(c => c.name === compName)
  if (!entry) {
    const q = compName.toLowerCase()
    const suggestions = catalog.components
      .filter(c => q && (c.name.toLowerCase().includes(q) || c.name.toLowerCase().startsWith(q)))
      .slice(0, 5)
      .map(c => c.name)
    return {
      valid: false,
      component: compName,
      member: null,
      propTargetMember: null,
      availableMembers: [],
      errors: [{
        prop: 'component',
        code: 'UNKNOWN_COMPONENT',
        message: `未找到组件「${compName || '(空)'}」，请确认名称已收录在 COMPONENTS.json 中。`,
        ...(suggestions.length ? { suggestions } : {}),
      }],
      warnings,
    }
  }

  const api = manifest[compName] ?? {}
  const parts = Array.isArray(api.parts) ? api.parts : []
  const partMap = new Map(parts.map(p => [p.name, p]))
  const availableMembers = parts.map(p => p.name)
  const requestedMember = args?.member !== undefined && args?.member !== null && args?.member !== ''
    ? String(args.member)
    : null

  // 支持从 TSX code 中提取 props 做基础审计
  let inputProps = isPlainObject(args?.props) ? { ...args.props } : {}
  let memberFromCode = null
  if (typeof args?.code === 'string' && args.code.trim()) {
    const extracted = extractPropsFromTsx(args.code, compName, requestedMember)
    memberFromCode = extracted.memberFromTag
    inputProps = { ...extracted.props, ...inputProps }
    if (!extracted.matched) {
      warnings.push({
        prop: null,
        code: 'CODE_TAG_NOT_FOUND',
        message: `未在 code 片段中匹配到 <${compName}> 标签，仅校验显式传入的 props。`,
      })
    }
  }

  let targetMemberName = api.propTargetMember ?? null
  let targetProps = Array.isArray(api.props) ? api.props : []

  if (requestedMember !== null) {
    if (partMap.has(requestedMember)) {
      targetMemberName = requestedMember
      targetProps = partMap.get(requestedMember).props ?? []
    } else if (api.propTargetMember == null && requestedMember === compName) {
      targetMemberName = null
      targetProps = api.props ?? []
    } else {
      return {
        valid: false,
        component: compName,
        member: requestedMember,
        propTargetMember: api.propTargetMember ?? null,
        availableMembers,
        errors: [{
          prop: 'member',
          code: 'UNKNOWN_MEMBER',
          message: availableMembers.length
            ? `组件「${compName}」不存在名为「${requestedMember}」的部件，可用部件为：${availableMembers.join('、')}。`
            : `组件「${compName}」是直接函数组件，没有复合部件成员，请省略 member 参数（或传组件名本身）。`,
        }],
        warnings,
      }
    }
  } else if (memberFromCode && partMap.has(memberFromCode)) {
    targetMemberName = memberFromCode
    targetProps = partMap.get(memberFromCode).props ?? []
  }

  if (entry.family === 'blocks') {
    warnings.push({
      prop: null,
      code: 'BLOCK_SCHEMA_UNAVAILABLE',
      message: `「${compName}」是 Registry 组合模板，没有包级统一 props 类型声明，未做字段类型校验。`,
    })
    return {
      valid: true,
      component: compName,
      member: null,
      propTargetMember: null,
      availableMembers: [],
      checkedPropCount: Object.keys(inputProps).length,
      errors,
      warnings,
    }
  }

  const targetPropDefs = targetProps.filter(p => p.name !== '...props')
  const targetPropMap = new Map(targetPropDefs.map(p => [p.name, p]))
  const nativePropNames = new Set(Array.isArray(api.propNames) ? api.propNames : [])

  // 必填属性检查：children/ref 单独按语义处理，其余 required 缺失报 error
  for (const def of targetPropDefs) {
    if (!def.required) continue
    if (Object.prototype.hasOwnProperty.call(inputProps, def.name) && inputProps[def.name] !== undefined) continue
    if (def.name === 'ref') continue
    if (def.name === 'children') {
      warnings.push({
        prop: 'children',
        code: 'MISSING_CHILDREN',
        message: `成员「${compName}${targetMemberName ? `.${targetMemberName}` : ''}」在类型上要求 children 子内容；若实际在 JSX 标签内嵌套传入可忽略。`,
      })
      continue
    }
    errors.push({
      prop: def.name,
      code: 'MISSING_REQUIRED_PROP',
      message: `缺少必填属性「${def.name}」（期望类型：${def.type}）。`,
      expected: def.type,
    })
  }

  for (const [propName, value] of Object.entries(inputProps)) {
    if (propName === '...props') continue
    const def = targetPropMap.get(propName)

    if (!def) {
      const unknownIssue = buildUnknownPropIssue(
        propName,
        nativePropNames,
        targetMemberName ? `部件 ${compName}.${targetMemberName}` : `组件 ${compName}`,
      )
      if (unknownIssue) warnings.push(unknownIssue)
      continue
    }

    const checked = checkPropValueIssues(propName, def, value)
    errors.push(...checked.errors)
    warnings.push(...checked.warnings)
  }

  return {
    valid: errors.length === 0,
    component: compName,
    member: targetMemberName,
    propTargetMember: api.propTargetMember ?? null,
    availableMembers,
    checkedPropCount: Object.keys(inputProps).filter(k => k !== '...props').length,
    errors,
    warnings,
  }
}

// 组合约束来源：packages/ui/src/components/*.tsx 中 `throw new Error('... must be used inside ...')` 抛出点。
// groups 为“全部满足”的祖先组，每组内部字符串为“任一祖先即可”（React Context 沿渲染树向下传递，含 Fragment/条件/map/Portal）。
// - radio.tsx: RadioContext -> Radio.Item 要求 Radio.Group。
// - split-panel.tsx: SplitContext (useSplitContext) -> Pane / Handle / ResetButton / CollapseButton 要求 SplitPanel.Group。
// - dialog.tsx + alert-dialog.tsx: DialogContext (useDialogContext) 由 BaseDialogRoot 提供，Dialog.Root 与 AlertDialog.Root 共用该 Context，
//   错误信息为 "must be used inside Dialog.Root or AlertDialog.Root"；Trigger/Content/Title/Description/Close 及 AlertDialog.Cancel/Action 复用这些实现。
// - tabs.tsx: TabsContext -> Tabs.List / Tabs.Trigger / Tabs.Content 要求 Tabs.Root。
// - popover.tsx: PopoverContext -> Popover.Trigger / Content / Close 要求 Popover.Root。
// - tooltip.tsx: TooltipContext -> Tooltip.Trigger / Content 要求 Tooltip.Root。
// - drawer.tsx: DrawerContext -> Drawer.Trigger / Content / Title / Close 要求 Drawer.Root。
// - collapsible.tsx: CollapsibleContext -> Collapsible.Trigger / Content 要求 Collapsible.Root。
// - sidebar.tsx: SidebarContext -> 仅 Sidebar.Toggle 调用 useSidebarContext，要求 Sidebar.Root（Header/Nav/Item 不抛错，不纳入）。
// - context-menu.tsx: ContextMenuContext (useContextMenuState) -> ContextMenu.Trigger / Content / Item 要求 ContextMenu.Root。
// - dropdown-menu.tsx: MenuContext 由 DropdownMenu.Root 提供（Trigger/Content/Item/CheckboxItem/Sub 使用）；SubMenuContext 由 DropdownMenu.Sub 提供
//   （SubTrigger/SubContent 使用）；RadioItem 同时检查 MenuContext 与 MenuRadioGroupContext（需 Root 与 RadioGroup）。
// - accordion.tsx: AccordionContext + AccordionItemContext -> Item 需 Root；Trigger 同时检查 root 与 item；Content 检查 item。
// - form.tsx: FormStoreContext -> Form.FieldArray 与 Form.ErrorSummary 显式抛错要求 Form.Root（Form.Field/Control/Label/Error 等对 context 做空值容错，不纳入）。
// 注：包内复合导出（Dialog、Radio 等）均为 `{ Root/Group, ... }` 命名空间对象而非可直接调用的函数组件，因此 JSX 祖先栈以完整标签名
//（如 Dialog.Root）入栈，`<Dialog>` 不会等同于 `<Dialog.Root>`，也不会让同名 `Other.Content` 混淆 `Dialog.Content`。
const COMPOSITION_RULES = {
  'Radio.Item': {
    groups: [['Radio.Group']],
    example: '<Radio.Group><Radio.Item value="a" label="选项 A" /></Radio.Group>',
  },
  'SplitPanel.Pane': {
    groups: [['SplitPanel.Group']],
    example: '<SplitPanel.Group><SplitPanel.Pane id="left">内容</SplitPanel.Pane></SplitPanel.Group>',
  },
  'SplitPanel.Handle': {
    groups: [['SplitPanel.Group']],
    example: '<SplitPanel.Group><SplitPanel.Handle before="left" after="right" /></SplitPanel.Group>',
  },
  'SplitPanel.ResetButton': {
    groups: [['SplitPanel.Group']],
    example: '<SplitPanel.Group><SplitPanel.ResetButton /></SplitPanel.Group>',
  },
  'SplitPanel.CollapseButton': {
    groups: [['SplitPanel.Group']],
    example: '<SplitPanel.Group><SplitPanel.CollapseButton paneId="left" /></SplitPanel.Group>',
  },
  'Dialog.Trigger': {
    groups: [['Dialog.Root', 'AlertDialog.Root']],
    example: '<Dialog.Root><Dialog.Trigger><Button>打开</Button></Dialog.Trigger></Dialog.Root>',
  },
  'Dialog.Content': {
    groups: [['Dialog.Root', 'AlertDialog.Root']],
    example: '<Dialog.Root><Dialog.Content>内容</Dialog.Content></Dialog.Root>',
  },
  'Dialog.Title': {
    groups: [['Dialog.Root', 'AlertDialog.Root']],
    example: '<Dialog.Root><Dialog.Title>标题</Dialog.Title></Dialog.Root>',
  },
  'Dialog.Description': {
    groups: [['Dialog.Root', 'AlertDialog.Root']],
    example: '<Dialog.Root><Dialog.Description>说明</Dialog.Description></Dialog.Root>',
  },
  'Dialog.Close': {
    groups: [['Dialog.Root', 'AlertDialog.Root']],
    example: '<Dialog.Root><Dialog.Close><Button>关闭</Button></Dialog.Close></Dialog.Root>',
  },
  'AlertDialog.Trigger': {
    groups: [['AlertDialog.Root', 'Dialog.Root']],
    example: '<AlertDialog.Root><AlertDialog.Trigger><Button>打开</Button></AlertDialog.Trigger></AlertDialog.Root>',
  },
  'AlertDialog.Content': {
    groups: [['AlertDialog.Root', 'Dialog.Root']],
    example: '<AlertDialog.Root><AlertDialog.Content>内容</AlertDialog.Content></AlertDialog.Root>',
  },
  'AlertDialog.Title': {
    groups: [['AlertDialog.Root', 'Dialog.Root']],
    example: '<AlertDialog.Root><AlertDialog.Title>确认删除？</AlertDialog.Title></AlertDialog.Root>',
  },
  'AlertDialog.Description': {
    groups: [['AlertDialog.Root', 'Dialog.Root']],
    example: '<AlertDialog.Root><AlertDialog.Description>该操作不可撤销</AlertDialog.Description></AlertDialog.Root>',
  },
  'AlertDialog.Cancel': {
    groups: [['AlertDialog.Root', 'Dialog.Root']],
    example: '<AlertDialog.Root><AlertDialog.Cancel><Button>取消</Button></AlertDialog.Cancel></AlertDialog.Root>',
  },
  'AlertDialog.Action': {
    groups: [['AlertDialog.Root', 'Dialog.Root']],
    example: '<AlertDialog.Root><AlertDialog.Action><Button>确认</Button></AlertDialog.Action></AlertDialog.Root>',
  },
  'Tabs.List': {
    groups: [['Tabs.Root']],
    example: '<Tabs.Root><Tabs.List /></Tabs.Root>',
  },
  'Tabs.Trigger': {
    groups: [['Tabs.Root']],
    example: '<Tabs.Root><Tabs.Trigger value="tab-a">标签 A</Tabs.Trigger></Tabs.Root>',
  },
  'Tabs.Content': {
    groups: [['Tabs.Root']],
    example: '<Tabs.Root><Tabs.Content value="tab-a">内容</Tabs.Content></Tabs.Root>',
  },
  'Popover.Trigger': {
    groups: [['Popover.Root']],
    example: '<Popover.Root><Popover.Trigger><Button>打开</Button></Popover.Trigger></Popover.Root>',
  },
  'Popover.Content': {
    groups: [['Popover.Root']],
    example: '<Popover.Root><Popover.Content>内容</Popover.Content></Popover.Root>',
  },
  'Popover.Close': {
    groups: [['Popover.Root']],
    example: '<Popover.Root><Popover.Close><Button>关闭</Button></Popover.Close></Popover.Root>',
  },
  'Tooltip.Trigger': {
    groups: [['Tooltip.Root']],
    example: '<Tooltip.Root><Tooltip.Trigger><Button>悬停</Button></Tooltip.Trigger></Tooltip.Root>',
  },
  'Tooltip.Content': {
    groups: [['Tooltip.Root']],
    example: '<Tooltip.Root><Tooltip.Content>提示文本</Tooltip.Content></Tooltip.Root>',
  },
  'Drawer.Trigger': {
    groups: [['Drawer.Root']],
    example: '<Drawer.Root><Drawer.Trigger><Button>打开</Button></Drawer.Trigger></Drawer.Root>',
  },
  'Drawer.Content': {
    groups: [['Drawer.Root']],
    example: '<Drawer.Root><Drawer.Content>内容</Drawer.Content></Drawer.Root>',
  },
  'Drawer.Title': {
    groups: [['Drawer.Root']],
    example: '<Drawer.Root><Drawer.Title>抽屉标题</Drawer.Title></Drawer.Root>',
  },
  'Drawer.Close': {
    groups: [['Drawer.Root']],
    example: '<Drawer.Root><Drawer.Close><Button>关闭</Button></Drawer.Close></Drawer.Root>',
  },
  'Collapsible.Trigger': {
    groups: [['Collapsible.Root']],
    example: '<Collapsible.Root><Collapsible.Trigger>展开</Collapsible.Trigger></Collapsible.Root>',
  },
  'Collapsible.Content': {
    groups: [['Collapsible.Root']],
    example: '<Collapsible.Root><Collapsible.Content>内容</Collapsible.Content></Collapsible.Root>',
  },
  'Sidebar.Toggle': {
    groups: [['Sidebar.Root']],
    example: '<Sidebar.Root><Sidebar.Toggle /></Sidebar.Root>',
  },
  'ContextMenu.Trigger': {
    groups: [['ContextMenu.Root']],
    example: '<ContextMenu.Root><ContextMenu.Trigger><Button>右键区域</Button></ContextMenu.Trigger></ContextMenu.Root>',
  },
  'ContextMenu.Content': {
    groups: [['ContextMenu.Root']],
    example: '<ContextMenu.Root><ContextMenu.Content><ContextMenu.Item>项</ContextMenu.Item></ContextMenu.Content></ContextMenu.Root>',
  },
  'ContextMenu.Item': {
    groups: [['ContextMenu.Root']],
    example: '<ContextMenu.Root><ContextMenu.Item>菜单项</ContextMenu.Item></ContextMenu.Root>',
  },
  'DropdownMenu.Trigger': {
    groups: [['DropdownMenu.Root']],
    example: '<DropdownMenu.Root><DropdownMenu.Trigger><Button>菜单</Button></DropdownMenu.Trigger></DropdownMenu.Root>',
  },
  'DropdownMenu.Content': {
    groups: [['DropdownMenu.Root']],
    example: '<DropdownMenu.Root><DropdownMenu.Content><DropdownMenu.Item>项</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Root>',
  },
  'DropdownMenu.Item': {
    groups: [['DropdownMenu.Root']],
    example: '<DropdownMenu.Root><DropdownMenu.Item>菜单项</DropdownMenu.Item></DropdownMenu.Root>',
  },
  'DropdownMenu.CheckboxItem': {
    groups: [['DropdownMenu.Root']],
    example: '<DropdownMenu.Root><DropdownMenu.CheckboxItem checked={false} onCheckedChange={() => {}}>勾选项</DropdownMenu.CheckboxItem></DropdownMenu.Root>',
  },
  'DropdownMenu.Sub': {
    groups: [['DropdownMenu.Root']],
    example: '<DropdownMenu.Root><DropdownMenu.Sub><DropdownMenu.SubTrigger>子菜单</DropdownMenu.SubTrigger></DropdownMenu.Sub></DropdownMenu.Root>',
  },
  'DropdownMenu.SubTrigger': {
    groups: [['DropdownMenu.Sub']],
    example: '<DropdownMenu.Root><DropdownMenu.Sub><DropdownMenu.SubTrigger>子菜单</DropdownMenu.SubTrigger></DropdownMenu.Sub></DropdownMenu.Root>',
  },
  'DropdownMenu.SubContent': {
    groups: [['DropdownMenu.Sub']],
    example: '<DropdownMenu.Root><DropdownMenu.Sub><DropdownMenu.SubContent /></DropdownMenu.Sub></DropdownMenu.Root>',
  },
  'DropdownMenu.RadioItem': {
    groups: [['DropdownMenu.Root'], ['DropdownMenu.RadioGroup']],
    example: '<DropdownMenu.Root><DropdownMenu.RadioGroup value="a"><DropdownMenu.RadioItem value="a">选项</DropdownMenu.RadioItem></DropdownMenu.RadioGroup></DropdownMenu.Root>',
  },
  'Accordion.Item': {
    groups: [['Accordion.Root']],
    example: '<Accordion.Root><Accordion.Item value="item-a">内容</Accordion.Item></Accordion.Root>',
  },
  'Accordion.Trigger': {
    groups: [['Accordion.Root'], ['Accordion.Item']],
    example: '<Accordion.Root><Accordion.Item value="item-a"><Accordion.Trigger>标题</Accordion.Trigger></Accordion.Item></Accordion.Root>',
  },
  'Accordion.Content': {
    groups: [['Accordion.Item']],
    example: '<Accordion.Root><Accordion.Item value="item-a"><Accordion.Content>内容</Accordion.Content></Accordion.Item></Accordion.Root>',
  },
  'Form.FieldArray': {
    groups: [['Form.Root']],
    example: '<Form.Root><Form.FieldArray name="items">{fields => <div>{fields.items.length}</div>}</Form.FieldArray></Form.Root>',
  },
  'Form.ErrorSummary': {
    groups: [['Form.Root']],
    example: '<Form.Root><Form.ErrorSummary /></Form.Root>',
  },
}

const CONTROLLED_PAIRS = [
  ['value', 'defaultValue'],
  ['open', 'defaultOpen'],
  ['checked', 'defaultChecked'],
]
const IGNORED_JSX_PROPS = new Set(['ref', 'key'])
const AUDIT_REQUIRED_EXCLUDED = new Set(['children', 'ref', 'key', '...props'])

let runtimeExportNamesCache = null
function loadRuntimeExportNames() {
  if (!runtimeExportNamesCache) {
    // 同步加载真实 dist/index.js 运行时导出（Node 24 require(esm)，模块自身缓存），避免 stdio 响应异步乱序。
    const distModule = nodeRequire(resolve(root, 'packages/ui/dist/index.js'))
    runtimeExportNamesCache = new Set(Object.keys(distModule))
  }
  return runtimeExportNamesCache
}

let blockRegistryNamesCache = null
function loadBlockRegistrySlugs() {
  if (!blockRegistryNamesCache) {
    const registry = JSON.parse(readFileSync(resolve(root, 'registry/registry.json'), 'utf8'))
    blockRegistryNamesCache = new Map(
      (registry.items ?? []).map(item => [item.componentName, item.name]),
    )
  }
  return blockRegistryNamesCache
}

let uiExportsCache = null
function loadUiPackageExports() {
  if (!uiExportsCache) {
    const pkg = JSON.parse(readFileSync(resolve(root, 'packages/ui/package.json'), 'utf8'))
    uiExportsCache = pkg.exports ?? {}
  }
  return uiExportsCache
}

function isAllowedUiCssSubpath(subpath, exportsMap) {
  if (subpath !== 'styles.css' && !subpath.startsWith('styles/')) return false
  const exactKey = `./${subpath}`
  if (Object.prototype.hasOwnProperty.call(exportsMap, exactKey)) {
    const target = exportsMap[exactKey]
    return typeof target !== 'string' || target.endsWith('.css')
  }
  for (const [key, target] of Object.entries(exportsMap)) {
    if (!key.includes('*')) continue
    const [prefix, suffix] = key.split('*')
    if (subpath.startsWith(prefix.slice(2)) && subpath.endsWith(suffix)) {
      return typeof target !== 'string' || target.endsWith('.css')
    }
  }
  return false
}

function levenshteinDistance(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const curr = [i]
    for (let j = 1; j <= b.length; j++) {
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]
  }
  return prev[b.length]
}

function unknownImportSuggestion(importedName, runtimeExports) {
  const runtimeNames = [...runtimeExports]
  let bestName = ''
  let bestDistance = Infinity
  const lowerInput = importedName.toLowerCase()
  for (const candidate of runtimeNames) {
    const lowerCandidate = candidate.toLowerCase()
    const distance = levenshteinDistance(lowerInput, lowerCandidate)
      - (lowerCandidate.includes(lowerInput) || lowerInput.includes(lowerCandidate) ? 2 : 0)
    if (distance < bestDistance) {
      bestDistance = distance
      bestName = candidate
    }
  }
  if (bestName && bestDistance <= 3) {
    return `未在 @weimin96/wiui 运行时导出中找到「${importedName}」，是否想用「${bestName}」？请核对导出名称后修正。`
  }
  if (importedName.endsWith('Props') || importedName.endsWith('Options')) {
    return `若只需类型请改用 import type { ${importedName} } 或 import { type ${importedName} } from '@weimin96/wiui'；若需组件值请核对运行时导出名。`
  }
  return `从 '@weimin96/wiui' 命名导出中选择实际存在的组件（可用 search_components / get_component 查询 importSnippet），并核对「${importedName}」拼写。`
}

function shortEvidence(text, fallback = '源码片段') {
  const compact = String(text ?? '').replace(/\s+/g, ' ').trim()
  return (compact || fallback).slice(0, 120)
}

function evaluateStaticLiteralExpression(expr) {
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
    return { static: true, value: expr.text }
  }
  if (ts.isNumericLiteral(expr)) return { static: true, value: Number(expr.text) }
  if (ts.isPrefixUnaryExpression(expr) && ts.isNumericLiteral(expr.operand)) {
    if (expr.operator === ts.SyntaxKind.MinusToken) return { static: true, value: -Number(expr.operand.text) }
    if (expr.operator === ts.SyntaxKind.PlusToken) return { static: true, value: Number(expr.operand.text) }
  }
  if (expr.kind === ts.SyntaxKind.TrueKeyword) return { static: true, value: true }
  if (expr.kind === ts.SyntaxKind.FalseKeyword) return { static: true, value: false }
  if (expr.kind === ts.SyntaxKind.NullKeyword) return { static: true, value: null }
  return { static: false }
}

function evaluateJsxAttributeValue(attr) {
  if (!attr.initializer) return { static: true, value: true }
  if (ts.isStringLiteral(attr.initializer)) return { static: true, value: attr.initializer.text }
  if (ts.isJsxExpression(attr.initializer)) {
    if (!attr.initializer.expression) return { static: false }
    return evaluateStaticLiteralExpression(attr.initializer.expression)
  }
  return { static: false }
}

function suggestionForPropValueIssue(issue, def) {
  if (issue.code === 'ENUM_VALUE_INVALID') {
    return `将「${issue.prop}」改为允许值之一：${def.enumOptions.map(o => JSON.stringify(o)).join('、')}。`
  }
  if (issue.code === 'MIN_VALUE_EXCEEDED') {
    return `将「${issue.prop}」调整为不小于 ${def.min} 的数值。`
  }
  if (issue.code === 'MAX_VALUE_EXCEEDED') {
    return `将「${issue.prop}」调整为不大于 ${def.max} 的数值。`
  }
  return `将「${issue.prop}」的值调整为符合类型 ${def.type} 的表达式。`
}

function resolveJsxTagInfo(tagNameNode, sourceFile) {
  const rawTag = tagNameNode.getText(sourceFile).replace(/\s+/g, '') || 'Unknown'
  const segments = rawTag.split('.')
  if (segments.length === 2 && segments[0] && segments[1]) {
    return { rawTag, canonicalTag: `${segments[0]}.${segments[1]}`, compName: segments[0], memberName: segments[1] }
  }
  return { rawTag, canonicalTag: rawTag, compName: rawTag, memberName: null }
}

function resolveJsxPropTarget(api, memberName) {
  const parts = Array.isArray(api.parts) ? api.parts : []
  const topProps = Array.isArray(api.props) ? api.props : []
  if (memberName !== null) {
    const part = parts.find(p => p.name === memberName)
    if (part) {
      return {
        targetProps: Array.isArray(part.props) ? part.props : [],
        targetMemberName: part.name,
        allowUnknownAndRequired: true,
      }
    }
    // member 不在 parts 或组件无 parts 时回退顶层 props；谨慎跳过 UNKNOWN_PROP 与必填缺失，避免对回退标签误报。
    return {
      targetProps: topProps,
      targetMemberName: api.propTargetMember ?? null,
      allowUnknownAndRequired: false,
    }
  }
  return {
    targetProps: topProps,
    targetMemberName: api.propTargetMember ?? null,
    allowUnknownAndRequired: true,
  }
}

function auditCode(args, catalog, manifest) {
  if (!args || typeof args.code !== 'string') {
    throw new Error('audit_code 参数 code 必填且必须为字符串。')
  }
  const code = args.code
  const filePath = args.filePath !== undefined ? String(args.filePath) : 'Component.tsx'
  // filePath 仅用于回显与行号归属；固定按 TSX 语法在内存中解析，不读宿主文件、不做路径访问。
  const sourceFile = ts.createSourceFile(filePath || 'Component.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const diagnostics = []

  const positionOf = posInput => {
    const rawPos = (() => {
      try {
        return typeof posInput === 'number' ? posInput : posInput.getStart(sourceFile)
      } catch {
        return typeof posInput?.pos === 'number' ? posInput.pos : 0
      }
    })()
    const safePos = Math.min(Math.max(rawPos ?? 0, 0), code.length)
    const { line, character } = sourceFile.getLineAndCharacterOfPosition(safePos)
    return { line: line + 1, column: character + 1 }
  }

  const pushDiagnostic = item => {
    const { line, column } = positionOf(item.pos)
    const diag = {
      code: item.code,
      rule: item.rule,
      severity: item.severity,
      message: item.message,
      filePath,
      line,
      column,
    }
    if (item.tag !== undefined) diag.tag = item.tag
    if (item.prop !== undefined) diag.prop = item.prop
    diag.evidence = shortEvidence(item.evidence, item.message)
    diag.suggestion = item.suggestion || '请按 wiui 公共导出与组件契约修正后重新运行 audit_code。'
    diagnostics.push(diag)
  }

  // 1. 语法诊断：TypeScript 语法错误不会阻断审计，仍返回完整结果。
  for (const parseDiag of sourceFile.parseDiagnostics ?? []) {
    const start = typeof parseDiag.start === 'number' ? parseDiag.start : 0
    const end = Math.min(code.length, start + Math.max(parseDiag.length ?? 0, 1))
    const detail = ts.flattenDiagnosticMessageText(parseDiag.messageText, '\n')
    pushDiagnostic({
      code: 'SYNTAX_ERROR',
      rule: 'syntax',
      severity: 'error',
      message: `语法错误：${detail}`,
      pos: start,
      evidence: code.slice(start, end) || sourceFile.text.slice(Math.max(0, start - 10), start + 20) || detail,
      suggestion: '检查括号、JSX 开闭标签、属性引号与表达式语法是否配对完整。',
    })
  }

  const catalogByName = new Map(catalog.components.map(c => [c.name, c]))
  const blockNames = new Set(catalog.components.filter(c => c.family === 'blocks').map(c => c.name))
  const runtimeExports = loadRuntimeExportNames()
  const uiExports = loadUiPackageExports()
  const blockSlugs = loadBlockRegistrySlugs()

  // 2. 导入检查：仅处理 AST ImportDeclaration。
  for (const stmt of sourceFile.statements) {
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteralLike(stmt.moduleSpecifier)) continue
    const spec = stmt.moduleSpecifier.text
    if (spec === '@weimin96/wiui') {
      const clause = stmt.importClause
      if (!clause || clause.isTypeOnly || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings)) continue
      for (const element of clause.namedBindings.elements) {
        if (element.isTypeOnly) continue
        const importedNode = element.propertyName ?? element.name
        const importedName = importedNode.text
        if (blockNames.has(importedName)) {
          const slug = blockSlugs.get(importedName) ?? importedName
          pushDiagnostic({
            code: 'BLOCK_AS_PACKAGE',
            rule: 'import',
            severity: 'error',
            message: `组合模板「${importedName}」属于 Registry Block（family: blocks），不从 '@weimin96/wiui' npm 包导出。`,
            pos: importedNode,
            evidence: stmt.getText(sourceFile),
            suggestion: `先执行 wii add ${slug} 将源码安装到 src/blocks/，再改为 import { ${importedName} } from './blocks/${importedName}'。`,
          })
        } else if (!runtimeExports.has(importedName)) {
          pushDiagnostic({
            code: 'UNKNOWN_IMPORT',
            rule: 'import',
            severity: 'error',
            message: `命名导入「${importedName}」不在 '@weimin96/wiui' 的实际运行时导出（packages/ui/dist/index.js）中。`,
            pos: importedNode,
            evidence: stmt.getText(sourceFile),
            suggestion: unknownImportSuggestion(importedName, runtimeExports),
          })
        }
      }
    } else if (spec.startsWith('@weimin96/wiui/')) {
      const subpath = spec.slice('@weimin96/wiui/'.length)
      if (!isAllowedUiCssSubpath(subpath, uiExports)) {
        pushDiagnostic({
          code: 'DEEP_IMPORT',
          rule: 'import',
          severity: 'error',
          message: `不允许从内部子路径「${spec}」深导入 '@weimin96/wiui'（不在 package.json exports 的公开 CSS 出口内）。`,
          pos: stmt.moduleSpecifier.getStart(sourceFile) + 1,
          evidence: stmt.getText(sourceFile),
          suggestion: "组件改用 import { ... } from '@weimin96/wiui'；样式使用 '@weimin96/wiui/styles.css' 或 package.json exports 声明的 '@weimin96/wiui/styles/*.css'。",
        })
      }
    }
  }

  const checkJsxOpening = (opening, tagInfo) => {
    const api = manifest[tagInfo.compName]
    const catalogEntry = catalogByName.get(tagInfo.compName)
    // 仅校验 manifest 收录的非 Block 组件；原生 HTML 标签、本地业务组件、Block 源码模板不刷属性告警。
    if (api && catalogEntry && catalogEntry.family !== 'blocks') {
      const { targetProps, targetMemberName, allowUnknownAndRequired } = resolveJsxPropTarget(api, tagInfo.memberName)
      const targetPropDefs = targetProps.filter(p => p.name !== '...props')
      const targetPropMap = new Map(targetPropDefs.map(p => [p.name, p]))
      const nativePropNames = new Set(Array.isArray(api.propNames) ? api.propNames : [])
      const targetDescription = targetMemberName
        ? `部件 ${tagInfo.compName}.${targetMemberName}`
        : `组件 ${tagInfo.compName}`

      const attrByName = new Map()
      let hasSpread = false
      for (const propNode of opening.attributes.properties) {
        if (ts.isJsxSpreadAttribute(propNode)) {
          hasSpread = true
          continue
        }
        if (!ts.isJsxAttribute(propNode)) continue
        const propName = propNode.name.getText(sourceFile)
        if (!attrByName.has(propName)) attrByName.set(propName, propNode)
        if (IGNORED_JSX_PROPS.has(propName)) continue

        const def = targetPropMap.get(propName)
        if (!def) {
          if (allowUnknownAndRequired) {
            const unknownIssue = buildUnknownPropIssue(propName, nativePropNames, targetDescription)
            if (unknownIssue) {
              pushDiagnostic({
                code: unknownIssue.code,
                rule: 'props',
                severity: 'warning',
                message: unknownIssue.message,
                pos: propNode.name,
                tag: tagInfo.canonicalTag,
                prop: propName,
                evidence: propNode.getText(sourceFile),
                suggestion: `删除「${propName}」或改用 ${targetDescription} 支持的属性（可用 validate_props / get_component 核对）；若确为 DOM 透传属性请确认拼写。`,
              })
            }
          }
          continue
        }

        const evaluated = evaluateJsxAttributeValue(propNode)
        // 动态表达式（标识符、回调、JSX 节点、条件表达式等）无法静态求值时跳过值类型/枚举检查。
        if (!evaluated.static) continue
        const checked = checkPropValueIssues(propName, def, evaluated.value, { includeTypeNotVerifiable: false })
        for (const issue of checked.errors) {
          pushDiagnostic({
            code: issue.code,
            rule: 'props',
            severity: 'error',
            message: issue.message,
            pos: propNode.name,
            tag: tagInfo.canonicalTag,
            prop: propName,
            evidence: propNode.getText(sourceFile),
            suggestion: suggestionForPropValueIssue(issue, def),
          })
        }
      }

      // 有 spread（{...rest}）时必填属性可能由展开对象提供，为避免误报跳过必填缺失检查。
      if (allowUnknownAndRequired && !hasSpread) {
        for (const def of targetPropDefs) {
          if (!def.required || AUDIT_REQUIRED_EXCLUDED.has(def.name) || def.name.startsWith('on')) continue
          if (attrByName.has(def.name)) continue
          pushDiagnostic({
            code: 'MISSING_REQUIRED_PROP',
            rule: 'props',
            severity: 'error',
            message: `缺少必填属性「${def.name}」（期望类型：${def.type}）。`,
            pos: opening.tagName,
            tag: tagInfo.canonicalTag,
            prop: def.name,
            evidence: opening.getText(sourceFile),
            suggestion: `为 <${tagInfo.canonicalTag}> 补充必填属性 ${def.name}（${def.type}），或通过 {...props} 传入。`,
          })
        }
      }

      // 受控/非受控属性对互斥：定位源码中后出现的那个属性。
      for (const [controlledName, defaultName] of CONTROLLED_PAIRS) {
        const controlledAttr = attrByName.get(controlledName)
        const defaultAttr = attrByName.get(defaultName)
        if (!controlledAttr || !defaultAttr) continue
        const controlledStart = controlledAttr.getStart(sourceFile)
        const laterIsControlled = controlledStart > defaultAttr.getStart(sourceFile)
        const laterAttr = laterIsControlled ? controlledAttr : defaultAttr
        const laterName = laterIsControlled ? controlledName : defaultName
        const otherName = laterIsControlled ? defaultName : controlledName
        pushDiagnostic({
          code: 'CONTROLLED_UNCONTROLLED_CONFLICT',
          rule: 'props',
          severity: 'error',
          message: `属性「${controlledName}」与「${defaultName}」互斥，不能在同一组件上同时显式传入受控值与非受控初始值。`,
          pos: laterAttr.name,
          tag: tagInfo.canonicalTag,
          prop: laterName,
          evidence: laterAttr.getText(sourceFile),
          suggestion: `二选一保留：受控模式保留「${controlledName}」并删除「${defaultName}」，或非受控模式保留「${defaultName}」并删除「${controlledName}」（当前可优先处理后出现的「${laterName}」，与「${otherName}」只留其一）。`,
        })
      }
    }

    // 组合嵌套检查：比较完整 Root.Member 标签名，使用调用方传入的外层祖先栈。
    const rule = COMPOSITION_RULES[tagInfo.canonicalTag]
    if (rule) {
      const ancestorSet = new Set(tagInfo.ancestors ?? [])
      const missingGroups = rule.groups.filter(group => !group.some(ancestor => ancestorSet.has(ancestor)))
      if (missingGroups.length) {
        const missingText = missingGroups.map(group => group.map(a => `<${a}>`).join(' 或 ')).join('，且需 ')
        pushDiagnostic({
          code: 'INVALID_COMPOSITION',
          rule: 'composition',
          severity: 'error',
          message: `部件「${tagInfo.canonicalTag}」缺少必需的祖先上下文（需要 ${missingText}），脱离对应 Root/Group/Provider 运行时会抛出 context 错误。`,
          pos: opening.tagName,
          tag: tagInfo.canonicalTag,
          evidence: opening.getText(sourceFile),
          suggestion: `将 <${tagInfo.canonicalTag}> 放入所需祖先上下文内，例如：${rule.example}`,
        })
      }
    }
  }

  // 3. JSX 递归遍历：显式传递祖先栈参数，条件渲染、Fragment、.map 回调内的 JSX 均保留外层祖先栈。
  const visit = (node, ancestors) => {
    if (ts.isJsxSelfClosingElement(node)) {
      const tagInfo = { ...resolveJsxTagInfo(node.tagName, sourceFile), ancestors }
      checkJsxOpening(node, tagInfo)
      const nextAncestors = [...ancestors, tagInfo.canonicalTag]
      for (const propNode of node.attributes.properties) {
        if (ts.isJsxAttribute(propNode) && propNode.initializer && ts.isJsxExpression(propNode.initializer) && propNode.initializer.expression) {
          visit(propNode.initializer.expression, nextAncestors)
        } else if (ts.isJsxSpreadAttribute(propNode)) {
          visit(propNode.expression, nextAncestors)
        }
      }
      return
    }
    if (ts.isJsxElement(node)) {
      const opening = node.openingElement
      const tagInfo = { ...resolveJsxTagInfo(opening.tagName, sourceFile), ancestors }
      checkJsxOpening(opening, tagInfo)
      const nextAncestors = [...ancestors, tagInfo.canonicalTag]
      for (const propNode of opening.attributes.properties) {
        if (ts.isJsxAttribute(propNode) && propNode.initializer && ts.isJsxExpression(propNode.initializer) && propNode.initializer.expression) {
          visit(propNode.initializer.expression, nextAncestors)
        } else if (ts.isJsxSpreadAttribute(propNode)) {
          visit(propNode.expression, nextAncestors)
        }
      }
      for (const child of node.children) visit(child, nextAncestors)
      return
    }
    ts.forEachChild(node, child => visit(child, ancestors))
  }
  visit(sourceFile, [])

  diagnostics.sort((a, b) => a.line - b.line || a.column - b.column || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0))
  const errors = diagnostics.filter(d => d.severity === 'error').length
  const warnings = diagnostics.filter(d => d.severity === 'warning').length
  return {
    valid: errors === 0,
    filePath,
    summary: { errors, warnings },
    diagnostics,
  }
}

function callTool(name, args = {}) {
  const catalog = loadCatalog()
  const manifest = loadApiManifest()

  if (name === 'search_components') {
    const q = String(args.query ?? '').trim().toLowerCase()
    const family = args.family ? String(args.family).toLowerCase() : ''
    const limit = typeof args.limit === 'number' && args.limit > 0 ? Math.min(args.limit, 50) : 10
    const matches = catalog.components.filter(c => {
      if (family && c.family.toLowerCase() !== family) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.zhName.toLowerCase().includes(q) ||
        String(c.use ?? '').toLowerCase().includes(q) ||
        c.family.toLowerCase().includes(q)
      )
    })
    return { total: matches.length, items: matches.slice(0, limit) }
  }

  if (name === 'get_component') {
    const target = String(args.name ?? '')
    const entry = catalog.components.find(c => c.name === target)
    if (!entry) {
      return { found: false, error: `Unknown component: ${target}` }
    }
    const apiEntry = manifest[entry.name] ?? null
    const performanceNotes =
      entry.name === 'DataGrid'
        ? 'Supports 2D row + column virtualization (auto-enabled above 12 columns) and rowId/columnId edit identity.'
        : entry.name === 'StreamingMarkdown'
          ? 'Caches completed leading blocks incrementally so streaming appends only re-parse the trailing block.'
          : entry.name === 'Form'
            ? 'Uses field-level subscriptions via useFormField/useFormSelector to avoid full-form re-renders; supports reset(next, { keepDirtyValues: true }).'
            : entry.family === 'data'
              ? 'Use fixed rowHeight or virtualized modes for >1,000 rows.'
              : null
    const compositionTips =
      apiEntry?.parts?.length > 0
        ? `Compound component (${apiEntry.parts.map(p => p.name).join(', ')}); keep sub-parts inside ${entry.name}.Root.`
        : entry.family === 'overlay'
          ? 'Coordinates z-index, Escape order, and focus restoration through UIProvider overlay stack.'
          : null
    return {
      found: true,
      component: entry,
      distribution: entry.family === 'blocks' ? 'registry' : 'package',
      importSnippet: apiEntry?.importSnippet ?? null,
      propTargetMember: apiEntry?.propTargetMember ?? null,
      parts: apiEntry?.parts ?? [],
      api: apiEntry,
      aiGuidance: {
        maturity: entry.status,
        whenToUse: entry.use ?? null,
        performanceNotes,
        compositionTips,
      },
    }
  }

  if (name === 'get_design_tokens') {
    const q = String(args.query ?? '').trim().toLowerCase()
    const tokens = loadTokens().filter(t => !q || t.name.toLowerCase().includes(q) || t.value.toLowerCase().includes(q))
    return { total: tokens.length, tokens: tokens.slice(0, 80) }
  }

  if (name === 'validate_props' || name === 'validate_component_props') {
    return validateComponentProps(args, catalog, manifest)
  }

  if (name === 'audit_code') {
    return auditCode(args, catalog, manifest)
  }

  if (name === 'validate_usage') {
    const compName = String(args.component ?? '')
    // 向后兼容：props 为字符串数组时保持原有属性名清单校验行为
    if (Array.isArray(args.props) || args.props === undefined) {
      if (args.member !== undefined) {
        return validateComponentProps({ ...args, props: {} }, catalog, manifest)
      }
      const entry = catalog.components.find(c => c.name === compName)
      if (!entry) {
        return { valid: false, errors: [`Component "${compName}" is not registered in COMPONENTS.json.`] }
      }
      const api = manifest[compName]
      if (!api?.propNames?.length || entry.family === 'blocks') {
        return { valid: null, validation: 'unknown', reason: 'No callable package props for this item', component: compName }
      }
      const knownProps = new Set(api.propNames)
      const inputProps = Array.isArray(args.props) ? args.props.map(String) : []
      const unknownProps = knownProps.size > 0
        ? inputProps.filter(p => !knownProps.has(p) && !p.startsWith('aria-') && !p.startsWith('data-'))
        : []
      return {
        validation: unknownProps.length ? 'invalid' : 'valid',
        valid: unknownProps.length === 0,
        component: compName,
        status: entry.status,
        unknownProps,
        knownPropCount: knownProps.size,
      }
    }
    return validateComponentProps(args, catalog, manifest)
  }

  if (name === 'get_patterns') {
    const registry = JSON.parse(readFileSync(resolve(root, 'registry/registry.json'), 'utf8'))
    const q = String(args.query ?? '').trim().toLowerCase()
    const items = (registry.items ?? []).filter(
      item =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.componentName.toLowerCase().includes(q) ||
        String(item.description ?? '').toLowerCase().includes(q),
    )
    return { total: items.length, patterns: items }
  }

  if (name === 'get_accessibility') {
    const compName = args.component ? String(args.component) : null
    const entry = compName ? catalog.components.find(c => c.name === compName) : null
    return {
      wcagTarget: 'WCAG 2.2 AA',
      automatedChecks: ['pnpm check:contrast (22 light/dark token pairs)', 'e2e/a11y-audit.spec.ts (Chromium, Firefox and WebKit: axe on 14 preview examples, ARIA IDREF, duplicate IDs, named controls and 390px overflow)'],
      component: entry ? { name: entry.name, zhName: entry.zhName, use: entry.use } : null,
    }
  }

  if (name === 'get_compatibility') {
    const uiPkg = JSON.parse(readFileSync(resolve(root, 'packages/ui/package.json'), 'utf8'))
    return {
      peerDependencies: uiPkg.peerDependencies,
      moduleFormat: uiPkg.type,
      exports: Object.keys(uiPkg.exports ?? {}),
      ssrVerified: true,
      ssrCommand: 'pnpm check:ssr',
      ssrScope: '28 core components in Node. RTL table hydration tested in jsdom.',
      browserTests: ['chromium', 'firefox', 'webkit'],
      supportedPresets: ['clean', 'studio', 'expressive', 'touch'],
      builtinLocales: ['zh-CN', 'en-US', 'ja-JP', 'ar-SA'],
      maturityNote: `All 162 catalog entries are currently at preview maturity (${uiVersion}).`,
    }
  }

  throw new Error(`Unknown tool: ${name}`)
}

export function handleMcpRequest(req) {
  const { id = null, method, params = {} } = req ?? {}
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'wiui-mcp', version: uiVersion },
      },
    }
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } }
  }
  if (method === 'tools/call') {
    try {
      const data = callTool(params.name, params.arguments ?? {})
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        },
      }
    } catch (error) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32602, message: error instanceof Error ? error.message : String(error) },
      }
    }
  }
  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
  rl.on('line', line => {
    const trimmed = line.trim()
    if (!trimmed) return
    try {
      const req = JSON.parse(trimmed)
      if (req.id === undefined) return // notification
      process.stdout.write(JSON.stringify(handleMcpRequest(req)) + '\n')
    } catch (error) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: error instanceof Error ? error.message : 'Parse error' },
        }) + '\n',
      )
    }
  })
}
