import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'

const root = fileURLToPath(new URL('../', import.meta.url))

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
    description: 'Search Wii UI components by keyword, Chinese name, use case, or family.',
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
    description: 'Get full catalog contract and TypeScript props manifest (including propTargetMember, parts, enumOptions, defaultValue, unit) for a Wii UI component.',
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
    description: 'List semantic CSS design tokens defined in @wii/tokens/theme.css.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional substring filter.' },
      },
    },
  },
  {
    name: 'validate_usage',
    description: 'Validate component prop names (props: string[]) or prop values (props: Record<string, unknown>) against the generated @wii/ui API manifest.',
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

function checkSingleType(value, rawPart) {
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
  if (part.includes('|')) return checkValueType(value, part)
  // 其余命名接口 / 类型别名（如 SelectionState、FormSchema<T>）：JSON 调用下要求为对象结构
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? 'ok' : 'mismatch'
}

// 返回 'ok' | 'mismatch' | 'skip' | 'reactnode'
function checkValueType(value, typeStr) {
  if (value === JSX_DYNAMIC) return 'skip'
  const parts = splitTopLevelUnion(typeStr)
  if (!parts.length) return 'skip'
  const results = parts.map(p => checkSingleType(value, p))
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
      // 已知原生 HTML 属性（在 propNames 可调用签名中）或 aria-/data- 透传属性不告警；其余未知属性给 warning（组件通常透传 ...props 到 DOM）
      if (propName.startsWith('aria-') || propName.startsWith('data-') || nativePropNames.has(propName)) continue
      warnings.push({
        prop: propName,
        code: 'UNKNOWN_PROP',
        message: `属性「${propName}」不在${targetMemberName ? `部件 ${compName}.${targetMemberName}` : `组件 ${compName}`}的已知属性清单内；若用于向底层 DOM 透传请确认拼写与语义。`,
      })
      continue
    }

    if (value === undefined) continue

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
      continue
    }

    if (value !== JSX_DYNAMIC) {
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
          continue
        }
        if (typeResult === 'skip') {
          warnings.push({
            prop: propName,
            code: 'TYPE_NOT_VERIFIABLE',
            message: `属性「${propName}」期望类型为 ${def.type}（回调函数、DOM 引用或 React Ref 等），JSON 参数无法直接校验实现，已跳过该类型检查。`,
          })
        }
      } else if (enumFailed) {
        continue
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
    }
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
    return {
      found: true,
      component: entry,
      distribution: entry.family === 'blocks' ? 'registry' : 'package',
      importSnippet: manifest[entry.name]?.importSnippet ?? null,
      propTargetMember: manifest[entry.name]?.propTargetMember ?? null,
      parts: manifest[entry.name]?.parts ?? [],
      api: manifest[entry.name] ?? null,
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
      docs: ['docs/accessibility.md', 'INTERACTION.md'],
      component: entry ? { name: entry.name, zhName: entry.zhName, use: entry.use, spec: entry.spec } : null,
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
      maturityNote: 'All 160 catalog entries are currently at preview maturity (0.0.0).',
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
        serverInfo: { name: 'wii-ui-mcp', version: '0.0.0' },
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
