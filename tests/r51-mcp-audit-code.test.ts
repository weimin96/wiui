import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const mcpPath = resolve(root, 'scripts/wii-mcp-server.mjs')

type AuditDiagnostic = {
  code: string
  rule: 'syntax' | 'import' | 'props' | 'composition'
  severity: 'error' | 'warning'
  message: string
  filePath: string
  line: number
  column: number
  tag?: string
  prop?: string
  evidence?: string
  suggestion?: string
}

type AuditResult = {
  valid: boolean
  filePath: string
  summary: { errors: number; warnings: number }
  diagnostics: AuditDiagnostic[]
}

const RULE_BY_CODE: Record<string, AuditDiagnostic['rule']> = {
  SYNTAX_ERROR: 'syntax',
  BLOCK_AS_PACKAGE: 'import',
  UNKNOWN_IMPORT: 'import',
  DEEP_IMPORT: 'import',
  ENUM_VALUE_INVALID: 'props',
  TYPE_MISMATCH: 'props',
  MIN_VALUE_EXCEEDED: 'props',
  MAX_VALUE_EXCEEDED: 'props',
  UNKNOWN_PROP: 'props',
  MISSING_REQUIRED_PROP: 'props',
  CONTROLLED_UNCONTROLLED_CONFLICT: 'props',
  INVALID_COMPOSITION: 'composition',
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

function auditMany(argumentList: Array<Record<string, unknown>>): AuditResult[] {
  const rows = callMcpBatch(
    argumentList.map((args, i) => ({
      id: i + 1,
      method: 'tools/call',
      params: { name: 'audit_code', arguments: args },
    })),
  )
  expect(rows).toHaveLength(argumentList.length)
  return rows.map(r => parseToolPayload<AuditResult>(r))
}

function auditOne(args: Record<string, unknown>): AuditResult {
  return auditMany([args])[0]!
}

function expectConsistentEnvelope(result: AuditResult, filePath: string) {
  expect(Object.keys(result).sort()).toEqual(['diagnostics', 'filePath', 'summary', 'valid'])
  expect(result.filePath).toBe(filePath)
  const errors = result.diagnostics.filter(d => d.severity === 'error').length
  const warnings = result.diagnostics.filter(d => d.severity === 'warning').length
  expect(result.summary).toEqual({ errors, warnings })
  expect(result.valid).toBe(errors === 0)
  for (const d of result.diagnostics) {
    expect(Object.keys(d).sort()).toEqual(
      [
        'code',
        'rule',
        'severity',
        'message',
        'filePath',
        'line',
        'column',
        ...(d.tag !== undefined ? ['tag'] : []),
        ...(d.prop !== undefined ? ['prop'] : []),
        ...(d.evidence !== undefined ? ['evidence'] : []),
        ...(d.suggestion !== undefined ? ['suggestion'] : []),
      ].sort(),
    )
    expect(RULE_BY_CODE[d.code], `known code ${d.code}`).toBe(d.rule)
    expect(['error', 'warning']).toContain(d.severity)
    expect(d.message.length).toBeGreaterThan(0)
    expect(d.message).toMatch(/[一-龥]/)
    expect(d.filePath).toBe(filePath)
    expect(d.line).toBeGreaterThanOrEqual(1)
    expect(d.column).toBeGreaterThanOrEqual(1)
    expect(d.evidence, `${d.code} evidence`).toBeTruthy()
    expect(d.evidence!.length).toBeLessThanOrEqual(120)
    expect(d.suggestion, `${d.code} suggestion`).toBeTruthy()
  }
  const positions = result.diagnostics.map(d => [d.line, d.column, d.code])
  const sorted = [...positions].sort((a, b) => {
    const sa = String(a[2])
    const sb = String(b[2])
    return (a[0] as number) - (b[0] as number) || (a[1] as number) - (b[1] as number) || (sa < sb ? -1 : sa > sb ? 1 : 0)
  })
  expect(positions).toEqual(sorted)
}

describe('R51: MCP audit_code AST 代码审计与组合验证', () => {
  it('exposes audit_code in tools/list with exact code/filePath schema and no duplicate alias', () => {
    const rows = callMcpBatch([{ id: 1, method: 'tools/list' }])
    const list = rows[0] as { result: { tools: Array<{ name: string; inputSchema: { properties?: Record<string, unknown>; required?: string[] } }> } }
    const tools = list.result.tools
    expect(tools.filter(t => t.name === 'audit_code')).toHaveLength(1)
    expect(tools.map(t => t.name)).not.toContain('audit_component_code')
    const tool = tools.find(t => t.name === 'audit_code')!
    expect(tool.inputSchema.required).toEqual(['code'])
    expect(Object.keys(tool.inputSchema.properties ?? {}).sort()).toEqual(['code', 'filePath'])
    expect(tool.inputSchema.properties).not.toHaveProperty('tsconfigPaths')
  })

  it('returns valid: true with zero diagnostics for legal Button/Dialog/Radio/SplitPanel compositions', () => {
    const code = [
      "import { Button, Dialog, Radio, SplitPanel, DynamicIsland } from '@weimin96/wiui'",
      "import type { ButtonProps } from '@weimin96/wiui'",
      "import { type DialogRootProps } from '@weimin96/wiui'",
      "import '@weimin96/wiui/styles.css'",
      '',
      'export function App({ open, setOpen, cond, items, rows }: any) {',
      '  const btnProps: ButtonProps = { variant: "primary" }',
      '  const rootProps: DialogRootProps = { open, onOpenChange: setOpen }',
      '  return (',
      '    <>',
      '      <Button variant="primary" size="md" shape="rounded" loading={false} disabled={true} onClick={() => {}} id="save" aria-label="保存" data-testid="save">保存</Button>',
      '      <Dialog.Root {...rootProps}>',
      '        <Dialog.Trigger><Button variant="outline">打开</Button></Dialog.Trigger>',
      '        {cond && (',
      '          <Dialog.Content animateSize={true}>',
      '            <Dialog.Title>确认保存</Dialog.Title>',
      '            <Dialog.Description>保存后生效</Dialog.Description>',
      '          </Dialog.Content>',
      '        )}',
      '      </Dialog.Root>',
      '      <Radio.Group defaultValue="a" orientation="horizontal">',
      '        {items.map((v: string) => <Radio.Item key={v} value={v} label={v} />)}',
      '        <Radio.Item value="a" label="固定 A" />',
      '      </Radio.Group>',
      '      <SplitPanel.Group orientation="horizontal">',
      '        <SplitPanel.Pane id="left" defaultSize={50}>左侧</SplitPanel.Pane>',
      '        <SplitPanel.Handle before="left" after="right" />',
      '        <SplitPanel.Pane id="right" defaultSize={50}>右侧</SplitPanel.Pane>',
      '      </SplitPanel.Group>',
      '      <DynamicIsland label="导出中" progress={rows.progress} />',
      '    </>',
      '  )',
      '}',
    ].join('\n')
    const result = auditOne({ code })
    expectConsistentEnvelope(result, 'Component.tsx')
    expect(result.diagnostics).toEqual([])
    expect(result).toEqual({
      valid: true,
      filePath: 'Component.tsx',
      summary: { errors: 0, warnings: 0 },
      diagnostics: [],
    })
  })

  it('reports exact codes, rules, positions and metadata for a multi-line problem snippet sorted by (line, column, code)', () => {
    const lines = [
      "import { Button, Dialog, DynamicIsland, Radio, Dashboard, Buton } from '@weimin96/wiui'",
      "import { Something } from '@weimin96/wiui/internal/button'",
      'export function Demo() {',
      '  return (',
      '    <>',
      '      <Button variant="bad-variant" />',
      '      <Button totallyUnknownProp={1} spinnerDelay="soon" />',
      '      <DynamicIsland label="导出" progress={120} />',
      '      <DynamicIsland label="导出" progress={-5} />',
      '      <Dialog.Root open={true} defaultOpen={false}>',
      '        <Radio.Item value="a" label="A" />',
      '      </Dialog.Root>',
      '      <Radio.Item value="b" />',
      '      <Dialog.Content />',
      '    </>',
      '  )',
      '}',
    ]
    const code = lines.join('\n')
    const filePath = 'src/features/NonexistentDir/Demo.tsx'
    const result = auditOne({ code, filePath })
    expectConsistentEnvelope(result, filePath)

    const columnOf = (line: number, token: string) => {
      const text = lines[line - 1]!
      const idx = text.indexOf(token)
      expect(idx, `token ${token} exists on line ${line}`).toBeGreaterThanOrEqual(0)
      return idx + 1
    }

    const expected = [
      { code: 'BLOCK_AS_PACKAGE', severity: 'error', line: 1, token: 'Dashboard' },
      { code: 'UNKNOWN_IMPORT', severity: 'error', line: 1, token: 'Buton' },
      { code: 'DEEP_IMPORT', severity: 'error', line: 2, token: '@weimin96/wiui/internal/button' },
      { code: 'ENUM_VALUE_INVALID', severity: 'error', line: 6, token: 'variant', prop: 'variant', tag: 'Button' },
      { code: 'UNKNOWN_PROP', severity: 'warning', line: 7, token: 'totallyUnknownProp', prop: 'totallyUnknownProp', tag: 'Button' },
      { code: 'TYPE_MISMATCH', severity: 'error', line: 7, token: 'spinnerDelay', prop: 'spinnerDelay', tag: 'Button' },
      { code: 'MAX_VALUE_EXCEEDED', severity: 'error', line: 8, token: 'progress', prop: 'progress', tag: 'DynamicIsland' },
      { code: 'MIN_VALUE_EXCEEDED', severity: 'error', line: 9, token: 'progress', prop: 'progress', tag: 'DynamicIsland' },
      { code: 'CONTROLLED_UNCONTROLLED_CONFLICT', severity: 'error', line: 10, token: 'defaultOpen', prop: 'defaultOpen', tag: 'Dialog.Root' },
      { code: 'INVALID_COMPOSITION', severity: 'error', line: 11, token: 'Radio.Item', tag: 'Radio.Item' },
      { code: 'INVALID_COMPOSITION', severity: 'error', line: 13, token: 'Radio.Item', tag: 'Radio.Item' },
      { code: 'MISSING_REQUIRED_PROP', severity: 'error', line: 13, token: 'Radio.Item', prop: 'label', tag: 'Radio.Item' },
      { code: 'INVALID_COMPOSITION', severity: 'error', line: 14, token: 'Dialog.Content', tag: 'Dialog.Content' },
    ]
      .map(e => ({
        code: e.code,
        severity: e.severity,
        line: e.line,
        column: columnOf(e.line, e.token),
        ...(e.prop !== undefined ? { prop: e.prop } : {}),
        ...(e.tag !== undefined ? { tag: e.tag } : {}),
      }))
      .sort((a, b) => a.line - b.line || a.column - b.column || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0))

    const actual = result.diagnostics.map(d => ({
      code: d.code,
      severity: d.severity,
      line: d.line,
      column: d.column,
      ...(d.prop !== undefined ? { prop: d.prop } : {}),
      ...(d.tag !== undefined ? { tag: d.tag } : {}),
    }))
    expect(actual).toEqual(expected)
    expect(result.summary).toEqual({ errors: 12, warnings: 1 })
    expect(result.valid).toBe(false)

    const blockIssue = result.diagnostics.find(d => d.code === 'BLOCK_AS_PACKAGE')!
    expect(blockIssue.message).toContain('Registry')
    expect(blockIssue.suggestion).toContain('wii add dashboard')
    expect(blockIssue.suggestion).toContain('src/blocks/')
    expect(blockIssue.suggestion).toContain('./blocks/Dashboard')

    const unknownImport = result.diagnostics.find(d => d.code === 'UNKNOWN_IMPORT')!
    expect(unknownImport.suggestion).toContain('Button')
    expect(unknownImport.evidence).toContain("from '@weimin96/wiui'")
  })

  it('checks block package imports, runtime exports and public CSS subpath exports accurately', () => {
    const code = [
      "import { Dashboard, FileManager, ChatWorkspace, SettingsPage, ApprovalCenter, WorkbenchIDE } from '@weimin96/wiui'",
      "import { Button } from '@weimin96/wiui'",
      "import type { TotallyFakeType } from '@weimin96/wiui'",
      "import { type AnotherFakeType, Button as ButtonAlias } from '@weimin96/wiui'",
      "import '@weimin96/wiui/styles.css'",
      "import '@weimin96/wiui/styles/forms.css'",
      "import '@weimin96/wiui/styles/workspace.css'",
      "import '@weimin96/wiui/internal/secret'",
      "import { helper } from '@weimin96/wiui/dist/components/button.js'",
    ].join('\n')
    const result = auditOne({ code })
    expectConsistentEnvelope(result, 'Component.tsx')

    const blockIssues = result.diagnostics.filter(d => d.code === 'BLOCK_AS_PACKAGE')
    expect(blockIssues.map(d => d.message.match(/「(\w+)」/)![1])).toEqual([
      'Dashboard',
      'FileManager',
      'ChatWorkspace',
      'SettingsPage',
      'ApprovalCenter',
      'WorkbenchIDE',
    ])
    for (const d of blockIssues) {
      expect(d.rule).toBe('import')
      expect(d.severity).toBe('error')
      expect(d.suggestion).toContain(`wii add `)
      expect(d.suggestion).toContain('./blocks/')
    }

    expect(result.diagnostics.filter(d => d.code === 'UNKNOWN_IMPORT')).toHaveLength(0)
    const deepIssues = result.diagnostics.filter(d => d.code === 'DEEP_IMPORT')
    expect(deepIssues).toHaveLength(2)
    expect(deepIssues.every(d => d.rule === 'import' && d.severity === 'error')).toBe(true)
    expect(result.valid).toBe(false)
  })

  it('does not match JSX-looking strings, template strings or comments; skips dynamic expressions and type-only imports', () => {
    const code = [
      "import { Button } from '@weimin96/wiui'",
      "import type { FakeButtonProps } from '@weimin96/wiui'",
      "import { type AlsoFakeType } from '@weimin96/wiui'",
      'const literal = \'<Button variant="bad" totallyUnknownProp />\'',
      'const template = `<Dialog.Content variant="nope" />`',
      '// <Radio.Item value="a" />',
      'const htmlText = "import { Dashboard } from \'@weimin96/wiui\'"',
      'export const view = (variant: any, delay: any, onSave: () => void) => (',
      '  <Button variant={variant} spinnerDelay={delay} leftIcon={<span>图标</span>} onClick={onSave} />',
      ')',
    ].join('\n')
    const result = auditOne({ code })
    expectConsistentEnvelope(result, 'Component.tsx')
    expect(result.diagnostics).toEqual([])
    expect(result.valid).toBe(true)
  })

  it('handles conditional, Fragment and .map JSX with ancestor stack; rejects orphan or cross-family members by full Root.Member prefix', () => {
    const [inside, outside, crossFamily, siblingNativeParts, namespaceRoot] = auditMany([
      {
        code: [
          'export const view = ({ cond, items }: any) => (',
          '  <Radio.Group>',
          '    <>',
          '      {cond && <Radio.Item value="a" label="条件 A" />}',
          '      {items.map((item: string) => <Radio.Item key={item} value={item} label={item} />)}',
          '    </>',
          '  </Radio.Group>',
          ')',
        ].join('\n'),
      },
      { code: 'const view = ({ cond }: any) => cond && <Radio.Item value="a" label="孤立" />\n' },
      { code: 'const view = <Radio.Group><DropdownMenu.RadioItem value="a" /></Radio.Group>\n' },
      { code: 'const view = <><Sidebar.Item /><Sidebar.Header /><Form.Label>标签</Form.Label><Dialog.Header className="x" id="h" title="标题" aria-label="头部" data-testid="hdr" /></>\n' },
      { code: '<Dialog><Dialog.Content>内容</Dialog.Content></Dialog>\n' },
    ]) as [AuditResult, AuditResult, AuditResult, AuditResult, AuditResult]
    for (const [r, fp] of [[inside, 'Component.tsx'], [outside, 'Component.tsx'], [crossFamily, 'Component.tsx'], [siblingNativeParts, 'Component.tsx'], [namespaceRoot, 'Component.tsx']] as const) {
      expectConsistentEnvelope(r, fp)
    }

    expect(inside.diagnostics).toEqual([])
    expect(inside.valid).toBe(true)

    expect(outside.diagnostics).toHaveLength(1)
    expect(outside.diagnostics[0]).toMatchObject({ code: 'INVALID_COMPOSITION', rule: 'composition', tag: 'Radio.Item', line: 1 })
    expect(outside.diagnostics[0]!.column).toBe('const view = ({ cond }: any) => cond && '.length + 2)

    expect(crossFamily.diagnostics).toHaveLength(1)
    expect(crossFamily.diagnostics[0]).toMatchObject({ code: 'INVALID_COMPOSITION', tag: 'DropdownMenu.RadioItem' })
    expect(crossFamily.diagnostics[0]!.message).toContain('DropdownMenu.RadioGroup')

    // 源码中不对 context 做空值抛错的部件不纳入 INVALID_COMPOSITION；复合兜底部件原生属性不刷 UNKNOWN_PROP。
    expect(siblingNativeParts.diagnostics).toEqual([])

    // Dialog 实际导出为 { Root, ... } 命名空间对象而非可调用 Root，<Dialog> 本身不提供 DialogContext。
    expect(namespaceRoot.diagnostics).toHaveLength(1)
    expect(namespaceRoot.diagnostics[0]).toMatchObject({ code: 'INVALID_COMPOSITION', tag: 'Dialog.Content' })
  })

  it('enforces required props except children/ref/on*, skips required with spread, and ignores ref/key', () => {
    const [missingLabel, withSpread, onlyChildrenRequired, unknownOnlyWarning] = auditMany([
      { code: '<Radio.Group><Radio.Item value="a" /></Radio.Group>' },
      { code: '<Radio.Group><Radio.Item {...restProps} value="a" /></Radio.Group>' },
      { code: '<><Radio.Group ref={r} key="g" /><Button ref={r} key="b" variant="ghost" /></>' },
      { code: '<Button someUnknownCustomProp="x" />' },
    ]) as [AuditResult, AuditResult, AuditResult, AuditResult]
    expectConsistentEnvelope(missingLabel, 'Component.tsx')
    expect(missingLabel.diagnostics).toHaveLength(1)
    expect(missingLabel.diagnostics[0]).toMatchObject({
      code: 'MISSING_REQUIRED_PROP',
      rule: 'props',
      severity: 'error',
      tag: 'Radio.Item',
      prop: 'label',
      line: 1,
    })
    expect(missingLabel.valid).toBe(false)

    expect(withSpread.diagnostics).toEqual([])
    expect(withSpread.valid).toBe(true)
    expect(onlyChildrenRequired.diagnostics).toEqual([])
    expect(onlyChildrenRequired.valid).toBe(true)

    expect(unknownOnlyWarning.diagnostics).toHaveLength(1)
    expect(unknownOnlyWarning.diagnostics[0]).toMatchObject({ code: 'UNKNOWN_PROP', severity: 'warning' })
    expect(unknownOnlyWarning.summary).toEqual({ errors: 0, warnings: 1 })
    expect(unknownOnlyWarning.valid).toBe(true)
  })

  it('detects controlled/uncontrolled conflicts at the later attribute regardless of attribute order', () => {
    const code = [
      '<>',
      '  <Input value="a" defaultValue="b" />',
      '  <Switch defaultChecked checked />',
      '</>',
    ].join('\n')
    const result = auditOne({ code })
    expectConsistentEnvelope(result, 'Component.tsx')
    expect(result.diagnostics.map(d => [d.code, d.prop, d.line, d.column])).toEqual([
      ['CONTROLLED_UNCONTROLLED_CONFLICT', 'defaultValue', 2, linesColumn(code, 2, 'defaultValue')],
      ['CONTROLLED_UNCONTROLLED_CONFLICT', 'checked', 3, linesColumn(code, 3, 'checked')],
    ])
  })

  it('returns complete results with SYNTAX_ERROR diagnostics on invalid syntax without throwing', () => {
    const code = [
      "import { Button, Dashboard } from '@weimin96/wiui'",
      'export function Broken() {',
      '  return <Button variant= ;',
      '}',
    ].join('\n')
    const filePath = 'src/not-on-disk/Broken.tsx'
    const result = auditOne({ code, filePath })
    expectConsistentEnvelope(result, filePath)
    expect(result.valid).toBe(false)
    const syntaxErrors = result.diagnostics.filter(d => d.code === 'SYNTAX_ERROR')
    expect(syntaxErrors.length).toBeGreaterThanOrEqual(1)
    for (const d of syntaxErrors) {
      expect(d.rule).toBe('syntax')
      expect(d.severity).toBe('error')
      expect(d.filePath).toBe(filePath)
    }
  })

  it('keeps composition rule table grounded in real component context throw sites', () => {
    const readComponent = (name: string) => readFileSync(resolve(root, `packages/ui/src/components/${name}.tsx`), 'utf8')
    expect(readComponent('radio')).toContain('Radio.Item must be used inside Radio.Group')
    expect(readComponent('split-panel')).toContain('must be used inside SplitPanel.Group')
    expect(readComponent('dialog')).toContain('must be used inside Dialog.Root or AlertDialog.Root')
    expect(readComponent('alert-dialog')).toContain('BaseDialogRoot')
    expect(readComponent('accordion')).toContain('Accordion.Item must be used inside Accordion.Root')
    expect(readComponent('accordion')).toContain('Accordion.Trigger must be used inside Accordion.Item')
    expect(readComponent('accordion')).toContain('Accordion.Content must be used inside Accordion.Item')
    expect(readComponent('dropdown-menu')).toContain('DropdownMenu.CheckboxItem must be used inside DropdownMenu.Root')
    expect(readComponent('dropdown-menu')).toContain('DropdownMenu.RadioItem must be used inside DropdownMenu.RadioGroup')
    expect(readComponent('dropdown-menu')).toContain('must be used inside DropdownMenu.Sub')
    expect(readComponent('form')).toContain('Form.FieldArray must be used inside Form.Root')
    expect(readComponent('form')).toContain('Form.ErrorSummary must be used inside Form.Root')
    expect(readComponent('collapsible')).toContain('Collapsible.Trigger must be used inside Collapsible.Root')
    expect(readComponent('tabs')).toContain('must be used inside Tabs.Root')
    expect(readComponent('tooltip')).toContain('must be used inside Tooltip.Root')
    expect(readComponent('popover')).toContain('must be used inside Popover.Root')
    expect(readComponent('drawer')).toContain('must be used inside Drawer.Root')
    expect(readComponent('context-menu')).toContain('must be used inside ContextMenu.Root')
    expect(readComponent('sidebar')).toContain('must be used inside Sidebar.Root')

    // 侧栏非抛错部件不报错，而 Sidebar.Toggle 调用 useSidebarContext 必须报错
    const toggleOutside = auditOne({ code: '<Sidebar.Toggle />' })
    expect(toggleOutside.diagnostics).toHaveLength(1)
    expect(toggleOutside.diagnostics[0]).toMatchObject({ code: 'INVALID_COMPOSITION', tag: 'Sidebar.Toggle' })
  })

  it('returns MCP JSON-RPC -32602 error responses when required code is missing or non-string', () => {
    const requests = [
      { id: 101, method: 'tools/call', params: { name: 'audit_code', arguments: {} } },
      { id: 102, method: 'tools/call', params: { name: 'audit_code', arguments: { filePath: 'X.tsx' } } },
      { id: 103, method: 'tools/call', params: { name: 'audit_code', arguments: { code: 123 } } },
    ]
    const rows = callMcpBatch(requests)
    expect(rows).toHaveLength(3)
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!
      expect(row.jsonrpc).toBe('2.0')
      expect(row.id).toBe(requests[i]!.id)
      expect(row.result).toBeUndefined()
      const error = row.error as { code: number; message: string }
      expect(error.code).toBe(-32602)
      expect(error.message).toBeTruthy()
      expect(error.message).toContain('code')
    }
  })
})

function linesColumn(code: string, line: number, token: string): number {
  const lineText = code.split('\n')[line - 1] ?? ''
  const idx = lineText.indexOf(token)
  return idx >= 0 ? idx + 1 : 1
}
