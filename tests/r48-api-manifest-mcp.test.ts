import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const mcpPath = resolve(root, 'scripts/wii-mcp-server.mjs')

type ApiProp = {
  name: string
  type: string
  required: boolean
  description: string
  enumOptions?: Array<string | number>
  nullable?: boolean
  defaultValue?: string
  unit?: string
  min?: number
  max?: number
}

type ApiPart = {
  name: string
  exportName: string
  propsType: string | null
  props: ApiProp[]
}

type ApiEntry = {
  name: string
  family: string
  compoundMembers: string[]
  propTargetMember: string | null
  propsType: string | null
  props: ApiProp[]
  parts: ApiPart[]
}

type ValidationIssue = { prop: string | null; code: string; message: string; [key: string]: unknown }
type ValidationResult = {
  valid: boolean
  component: string
  member: string | null
  propTargetMember: string | null
  availableMembers: string[]
  errors: ValidationIssue[]
  warnings: ValidationIssue[]
}

const manifest = JSON.parse(readFileSync(resolve(root, 'apps/playground/src/api-manifest.json'), 'utf8')) as {
  count: number
  components: ApiEntry[]
  propNames: Record<string, string>
}

function getEntry(name: string): ApiEntry {
  const entry = manifest.components.find(c => c.name === name)
  expect(entry, `manifest should contain ${name}`).toBeDefined()
  return entry!
}

function propNamesOf(name: string): string[] {
  return (manifest.propNames[name] ?? '').split(' ').filter(Boolean)
}

function callMcpBatch(requests: Array<Record<string, unknown>>) {
  const input = requests.map(r => JSON.stringify(r)).join('\n') + '\n'
  const out = execFileSync(process.execPath, [mcpPath], { input, encoding: 'utf8' })
  return out
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line) as Record<string, unknown>)
}

function parseToolPayload<T>(row: Record<string, unknown>): T {
  const result = row.result as { content: Array<{ text: string }> }
  return JSON.parse(result.content[0]!.text) as T
}

function validatePropsMany(argumentList: Array<Record<string, unknown>>): ValidationResult[] {
  const rows = callMcpBatch(
    argumentList.map((args, i) => ({
      id: i + 1,
      method: 'tools/call',
      params: { name: 'validate_props', arguments: args },
    })),
  )
  expect(rows).toHaveLength(argumentList.length)
  return rows.map(r => parseToolPayload<ValidationResult>(r))
}

describe('R48: API manifest quality, enumOptions, compound parts and MCP validation', () => {
  it('retains native forwarding when intrinsic content gains a custom prop; non-DOM roots do not claim it', () => {
    for (const name of ['Accordion', 'Collapsible']) {
      const entry = getEntry(name)
      const content = entry.parts.find(part => part.name === 'Content')!
      expect(content.props.map(prop => prop.name)).toEqual(expect.arrayContaining(['keepMounted', '...props']))
    }
    const root = getEntry('Dialog').parts.find(part => part.name === 'Root')!
    expect(root.props.map(prop => prop.name)).not.toContain('...props')
  })

  it('generates non-empty Chinese descriptions without placeholders on top-level and part props', () => {
    const catalogCount = JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8')).components.length
    expect(manifest.count).toBe(catalogCount)
    expect(manifest.components).toHaveLength(catalogCount)

    let topPropCount = 0
    for (const entry of manifest.components) {
      for (const p of entry.props) {
        topPropCount++
        expect(p.description, `${entry.name}.${p.name} description`).toBeTruthy()
        expect(p.description).not.toContain('配置参数')
        expect(p.description).toMatch(/[\u4e00-\u9fff]/)
        expect(p.description).not.toMatch(/^(on[A-Z]\w* 事件回调函数|控制 \w+ 开关状态)/)
        expect(p.type.length).toBeGreaterThan(0)
        expect(p.type.length).toBeLessThanOrEqual(120)
      }
      for (const part of entry.parts) {
        expect(part.exportName).toBe(`${entry.name}.${part.name}`)
        for (const p of part.props) {
          expect(p.description).toBeTruthy()
          expect(p.description).not.toContain('配置参数')
          expect(p.description).toMatch(/[\u4e00-\u9fff]/)
        }
      }
    }
    expect(topPropCount).toBeGreaterThanOrEqual(1265)
  })

  it('resolves string and numeric literal unions into enumOptions and exposes verified metadata', () => {
    const button = getEntry('Button')
    const byName = new Map(button.props.map(p => [p.name, p]))

    expect(byName.get('variant')?.enumOptions).toEqual(['danger', 'ghost', 'outline', 'primary', 'secondary', 'soft'])
    expect(byName.get('size')?.enumOptions).toEqual(['lg', 'md', 'sm', 'xs'])
    expect(byName.get('shape')?.enumOptions).toEqual(['pill', 'rounded', 'square'])
    expect(byName.get('type')?.enumOptions).toEqual(['button', 'reset', 'submit'])

    // spinnerDelay 按 button.tsx 源码核实：默认 150ms、<=0 时下一轮任务尽快显示、loading 期间即阻止激活
    const spinnerDelay = byName.get('spinnerDelay')!
    expect(spinnerDelay.defaultValue).toBe('150')
    expect(spinnerDelay.unit).toBe('ms')
    expect(spinnerDelay.description).toContain('150')
    expect(spinnerDelay.description).toContain('延迟')
    expect(spinnerDelay.description).toContain('loading')

    expect(byName.get('leftIcon')?.description).toContain('图标')
    expect(byName.get('rightIcon')?.description).toContain('图标')

    const chat = getEntry('ChatComposer')
    const chatProps = new Map(chat.props.map(p => [p.name, p]))
    expect(chatProps.get('modelId')?.description).toContain('模型')
    expect(chatProps.get('activeModes')?.description).toContain('能力模式')

    // number literal union also yields numeric enumOptions
    const weekStartsOn = getEntry('DatePicker').props.find(p => p.name === 'weekStartsOn')!
    expect(weekStartsOn.enumOptions).toEqual([0, 1])

    const enumPropCount = manifest.components.reduce(
      (sum, e) => sum + e.props.filter(p => Array.isArray(p.enumOptions) && p.enumOptions.length > 0).length,
      0,
    )
    expect(enumPropCount).toBeGreaterThan(50)
  })

  it('selects accurate propTargetMember and parts for non-Root compound components', () => {
    const direct = getEntry('Button')
    expect(direct.propTargetMember).toBeNull()
    expect(direct.parts).toEqual([])

    const dialog = getEntry('Dialog')
    expect(dialog.propTargetMember).toBe('Root')
    const partNames = dialog.parts.map(p => p.name)
    for (const expected of ['Root', 'Trigger', 'Content', 'Header', 'Title', 'Description', 'Footer', 'Close']) {
      expect(partNames).toContain(expected)
    }
    const content = dialog.parts.find(p => p.name === 'Content')!
    expect(content.exportName).toBe('Dialog.Content')
    expect(content.propsType).toBeTruthy()
    expect(content.props.map(p => p.name)).toContain('animateSize')
    expect(content.props.find(p => p.name === 'animateSize')?.description).toContain('高度')

    const expectations: Array<[string, string, string[]]> = [
      ['Toast', 'Provider', ['maxVisible', 'defaultDuration']],
      ['SplitPanel', 'Group', ['orientation', 'storageKey']],
      ['Radio', 'Group', ['value', 'disabled']],
      ['TaskNotifications', 'Provider', ['maxVisible', 'successDuration']],
      ['ShortcutHints', 'Provider', ['enabled']],
    ]
    for (const [name, member, requiredNames] of expectations) {
      const entry = getEntry(name)
      expect(entry.propTargetMember, `${name} propTargetMember`).toBe(member)
      for (const propName of requiredNames) {
        expect(entry.props.map(p => p.name), `${name} props contains ${propName}`).toContain(propName)
        expect(propNamesOf(name), `${name} propNames contains ${propName}`).toContain(propName)
      }
      expect(entry.parts.map(p => p.name)).toContain(member)
      for (const part of entry.parts) expect(entry.compoundMembers).toContain(part.name)
    }

    // 源码事实：SplitPanel 的 defaultSize 定义在 Pane 上，Group 上承载 orientation
    const split = getEntry('SplitPanel')
    const panePart = split.parts.find(p => p.name === 'Pane')!
    expect(panePart.props.map(p => p.name)).toContain('defaultSize')
    expect(panePart.exportName).toBe('SplitPanel.Pane')

    // ShortcutHints.Hint 与 Radio.Item 的真实子部件 props
    expect(getEntry('ShortcutHints').parts.find(p => p.name === 'Hint')?.props.map(p => p.name)).toContain('keys')
    expect(getEntry('Radio').parts.find(p => p.name === 'Item')?.props.map(p => p.name)).toEqual(
      expect.arrayContaining(['value', 'label']),
    )
  })

  it('MCP tools/list and get_component expose new manifest fields and validate_props schema', () => {
    const rows = callMcpBatch([
      { id: 1, method: 'tools/list' },
      { id: 2, method: 'tools/call', params: { name: 'get_component', arguments: { name: 'Button' } } },
      { id: 3, method: 'tools/call', params: { name: 'get_component', arguments: { name: 'Dialog' } } },
    ])
    const list = rows[0] as { result: { tools: Array<{ name: string; inputSchema: Record<string, unknown> }> } }
    const names = list.result.tools.map(t => t.name)
    expect(names).toContain('validate_props')
    expect(names.filter(n => n === 'audit_code')).toHaveLength(1)
    const audit = list.result.tools.find(t => t.name === 'audit_code')!
    expect(audit.inputSchema.required).toEqual(['code'])
    expect(Object.keys(audit.inputSchema.properties as Record<string, unknown>).sort()).toEqual(['code', 'filePath'])
    const vp = list.result.tools.find(t => t.name === 'validate_props')!
    expect(vp.inputSchema.required).toEqual(['component'])
    expect(Object.keys(vp.inputSchema.properties as Record<string, unknown>).sort()).toEqual(
      expect.arrayContaining(['component', 'props', 'member', 'code']),
    )

    const btn = parseToolPayload<{
      propTargetMember: string | null
      parts: unknown[]
      api: { props: ApiProp[]; parts: ApiPart[]; propTargetMember: string | null }
    }>(rows[1]!)
    expect(btn.propTargetMember).toBeNull()
    expect(btn.api.propTargetMember).toBeNull()
    expect(btn.api.props.find(p => p.name === 'variant')?.enumOptions).toContain('primary')
    expect(btn.api.props.find(p => p.name === 'spinnerDelay')).toMatchObject({ defaultValue: '150', unit: 'ms' })

    const dlg = parseToolPayload<{ parts: ApiPart[]; api: { parts: ApiPart[] } }>(rows[2]!)
    expect(dlg.parts.map(p => p.name)).toContain('Content')
    expect(dlg.api.parts.map(p => p.name)).toContain('Content')
  })

  it('validate_props passes valid props (incl. native HTML pass-through) and rejects invalid enum/type values', () => {
    const [ok, enumErr, typeErr, arrErr, memberTypeErr] = validatePropsMany([
      {
        component: 'Button',
        props: {
          variant: 'primary',
          size: 'md',
          shape: 'pill',
          loading: true,
          spinnerDelay: 200,
          fullWidth: false,
          disabled: true,
          id: 'save-btn',
          className: 'custom',
          'aria-label': '保存',
        },
      },
      { component: 'Button', props: { variant: 'not-a-variant' } },
      { component: 'Button', props: { spinnerDelay: 'soon', fullWidth: 'yes' } },
      { component: 'DataTable', props: { rows: 'not-an-array', columns: [], getRowKey: 'rowKeyFn' } },
      { component: 'Radio', member: 'Item', props: { value: 123, label: '选项 A' } },
    ])

    expect(ok!.valid).toBe(true)
    expect(ok!.errors).toEqual([])
    expect(ok!.warnings).toEqual([])

    expect(enumErr!.valid).toBe(false)
    const enumIssue = enumErr!.errors.find(e => e.code === 'ENUM_VALUE_INVALID')!
    expect(enumIssue.prop).toBe('variant')
    expect(enumIssue.message).toContain('primary')
    expect(enumIssue.expected).toContain('primary')

    expect(typeErr!.valid).toBe(false)
    expect(typeErr!.errors.filter(e => e.code === 'TYPE_MISMATCH').map(e => e.prop).sort()).toEqual([
      'fullWidth',
      'spinnerDelay',
    ])

    expect(arrErr!.valid).toBe(false)
    expect(arrErr!.errors.some(e => e.code === 'TYPE_MISMATCH' && e.prop === 'rows')).toBe(true)

    expect(memberTypeErr!.valid).toBe(false)
    expect(memberTypeErr!.member).toBe('Item')
    expect(memberTypeErr!.errors.some(e => e.code === 'TYPE_MISMATCH' && e.prop === 'value')).toBe(true)
  })

  it('validate_props checks required fields (children handled as semantic warning) and min/max bounds', () => {
    const [missingItem, missingTable, groupChildren, rangeHigh, rangeLow, rangeOk] = validatePropsMany([
      { component: 'Radio', member: 'Item', props: {} },
      { component: 'DataTable', props: {} },
      { component: 'Radio', member: 'Group', props: {} },
      { component: 'DynamicIsland', props: { label: '导出中', progress: 180 } },
      { component: 'DynamicIsland', props: { label: '导出中', progress: -10 } },
      { component: 'DynamicIsland', props: { label: '导出中', progress: 45 } },
    ])

    expect(missingItem!.valid).toBe(false)
    expect(missingItem!.errors.filter(e => e.code === 'MISSING_REQUIRED_PROP').map(e => e.prop).sort()).toEqual([
      'label',
      'value',
    ])
    expect(missingTable!.valid).toBe(false)
    expect(missingTable!.errors.some(e => e.code === 'MISSING_REQUIRED_PROP' && e.prop === 'rows')).toBe(true)

    // children 必填不直接报硬错误，而以警告提示
    expect(groupChildren!.valid).toBe(true)
    expect(groupChildren!.errors).toEqual([])
    expect(groupChildren!.warnings.some(w => w.code === 'MISSING_CHILDREN' && w.prop === 'children')).toBe(true)

    expect(rangeHigh!.valid).toBe(false)
    expect(rangeHigh!.errors.some(e => e.code === 'MAX_VALUE_EXCEEDED' && e.prop === 'progress')).toBe(true)
    expect(rangeLow!.errors.some(e => e.code === 'MIN_VALUE_EXCEEDED' && e.prop === 'progress')).toBe(true)
    expect(rangeOk!.valid).toBe(true)
  })

  it('validate_props reports unknown component/member errors and warns on unknown extra props', () => {
    const [unknownComp, unknownMember, directMember, unknownProp] = validatePropsMany([
      { component: 'NotARealComponent999', props: {} },
      { component: 'Dialog', member: 'GhostPart', props: {} },
      { component: 'Button', member: 'Content', props: {} },
      { component: 'Button', props: { variant: 'ghost', totallyBogusProp: 1, 'data-testid': 'b' } },
    ])

    expect(unknownComp!.valid).toBe(false)
    expect(unknownComp!.errors[0]).toMatchObject({ prop: 'component', code: 'UNKNOWN_COMPONENT' })
    expect(unknownComp!.errors[0]!.message).toMatch(/[\u4e00-\u9fff]/)

    expect(unknownMember!.valid).toBe(false)
    expect(unknownMember!.errors[0]).toMatchObject({ prop: 'member', code: 'UNKNOWN_MEMBER' })
    expect(unknownMember!.availableMembers).toContain('Root')
    expect(unknownMember!.availableMembers).toContain('Content')
    expect(unknownMember!.errors[0]!.message).toContain('Content')

    expect(directMember!.valid).toBe(false)
    expect(directMember!.errors[0]!.code).toBe('UNKNOWN_MEMBER')

    // 未知额外属性定义为 warning，不阻断 valid（组件透传 ...props 到 DOM），但需明确提示
    expect(unknownProp!.valid).toBe(true)
    expect(unknownProp!.warnings.some(w => w.code === 'UNKNOWN_PROP' && w.prop === 'totallyBogusProp')).toBe(true)
    expect(unknownProp!.warnings.some(w => w.prop === 'data-testid')).toBe(false)
  })

  it('validate_props supports member scoping, TSX code extraction and backward-compatible validate_usage', () => {
    const rows = callMcpBatch([
      {
        id: 1,
        method: 'tools/call',
        params: {
          name: 'validate_props',
          arguments: { component: 'Dialog', member: 'Content', code: '<Dialog.Content animateSize={true} />' },
        },
      },
      {
        id: 2,
        method: 'tools/call',
        params: {
          name: 'validate_props',
          arguments: {
            component: 'Button',
            code: '<Button variant="bogus-from-code" spinnerDelay={200} />',
            props: { variant: 'primary' },
          },
        },
      },
      {
        id: 3,
        method: 'tools/call',
        params: { name: 'validate_component_props', arguments: { component: 'Button', props: { size: 'xxl' } } },
      },
      {
        id: 4,
        method: 'tools/call',
        params: { name: 'validate_usage', arguments: { component: 'Button', props: { variant: 'bad' } } },
      },
      {
        id: 5,
        method: 'tools/call',
        params: { name: 'validate_usage', arguments: { component: 'Button', props: ['variant', 'notAProp'] } },
      },
    ])
    const payloads = rows.map(r => parseToolPayload<Record<string, unknown>>(r!))
    const scopedOk = payloads[0]!
    const scopedOverride = payloads[1]!
    const aliasCall = payloads[2]!
    const legacyObject = payloads[3]!
    const legacyArray = payloads[4]!

    expect(scopedOk.valid).toBe(true)
    expect(scopedOk.member).toBe('Content')

    // 显式 props 覆盖 code 提取的同名属性：code 中的错误 variant 被 props.variant='primary' 覆盖后通过
    expect(scopedOverride.valid).toBe(true)
    expect(scopedOverride.errors).toEqual([])
    expect(aliasCall.valid).toBe(false)
    expect((aliasCall.errors as ValidationIssue[])[0]!.code).toBe('ENUM_VALUE_INVALID')
    expect(legacyObject.valid).toBe(false)
    expect(Array.isArray(legacyObject.warnings)).toBe(true)
    expect(legacyArray).toMatchObject({ valid: false, unknownProps: ['notAProp'] })
  })
})
