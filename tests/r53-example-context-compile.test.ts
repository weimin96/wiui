import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

type ContextDiagnostic = {
  code: number
  message: string
  category: number
  file: string
  line: number
  column: number
  length: number
}

type ExampleContextResult = {
  code: string
  diagnostics: ContextDiagnostic[]
  passed: boolean
  iterations: number
  inferredVariableCount: number
  externalFunctionCount: number
  externalComponentCount: number
  metadata: {
    inferredVariableCount: number
    inferredVariables: Array<{ name: string; type: string; kind: string }>
    externalFunctionCount: number
    externalFunctions: string[]
    externalFunctionPlaceholders: string[]
    externalComponentCount: number
    externalComponents: string[]
  }
}

type InferSingleOptions = {
  rootDir?: string
  maxIterations?: number
}

type ExampleTypeContextModule = {
  inferExampleTypeContext: (code: string, options?: InferSingleOptions) => ExampleContextResult
  inferExamplesTypeContext: (
    entries: Array<string | { code: string; name?: string }>,
    options?: InferSingleOptions,
  ) => ExampleContextResult[]
}

const root = process.cwd()
const moduleUrl = pathToFileURL(resolve(root, 'scripts/example-type-context.mjs')).href
const mod = (await import(moduleUrl)) as ExampleTypeContextModule

describe('r53 example host-context strict type inference', () => {
  it('infers Form schema contextual type so version: 1 stays literal 1 and validate values is not implicit any', () => {
    const snippet = [
      'const schema = {',
      "  '~standard': {",
      '    version: 1,',
      "    vendor: 'app',",
      '    validate: values => ({ value: values, issues: validateIssues(values) }),',
      '  },',
      '}',
      '<Form.Root defaultValues={defaults} schema={schema} validateOn="blur" onSubmit={async (values, { idempotencyKey, signal }) => {',
      '  await saveProject(values, { idempotencyKey, signal })',
      '}}>',
      '  <Form.FieldArray name="members">',
      '    {array => array.items.map((_, index) => <MemberRow key={index} index={index} />)}',
      '  </Form.FieldArray>',
      '</Form.Root>',
    ].join('\n')

    const result = mod.inferExampleTypeContext(snippet)
    expect(result.diagnostics).toEqual([])
    expect(result.passed).toBe(true)
    expect(result.code).toContain("import { Form } from '@weimin96/wiui'")
    expect(result.code).toMatch(/const schema: .+ = \{/s)
    expect(result.metadata.inferredVariables.some(v => v.name === 'schema')).toBe(true)
    expect(result.metadata.externalFunctions).toEqual(expect.arrayContaining(['saveProject', 'validateIssues']))
    expect(result.metadata.externalComponents).toContain('MemberRow')
    expect(result.metadata.externalFunctionCount).toBeGreaterThanOrEqual(2)
    expect(result.metadata.externalComponentCount).toBeGreaterThanOrEqual(1)
  })

  it('negative: reports real TS2322 when schema version is 2 instead of literal 1', () => {
    const snippet = [
      'const schema = {',
      "  '~standard': {",
      '    version: 2,',
      "    vendor: 'app',",
      '    validate: values => ({ value: values, issues: [] }),',
      '  },',
      '}',
      '<Form.Root schema={schema} />',
    ].join('\n')

    const result = mod.inferExampleTypeContext(snippet)
    expect(result.passed).toBe(false)
    expect(result.diagnostics.some(d => d.code === 2322 && d.message.includes("'2' is not assignable to type '1'"))).toBe(true)
  })

  it('negative: reports real prop type errors for invalid literals and mismatched local variables (not a rubber stamp)', () => {
    const invalidVariant = mod.inferExampleTypeContext('<Button variant="definitely-invalid">确定</Button>')
    expect(invalidVariant.passed).toBe(false)
    expect(invalidVariant.diagnostics.some(d => d.code === 2322)).toBe(true)

    // @weimin96/wiui Input value comes from native input attributes (string | number | readonly string[]),
    // so object values and non-function onChange are genuine TS2322 errors while number is allowed.
    const invalidInput = mod.inferExampleTypeContext('<Input value={{}} onChange={123} />')
    expect(invalidInput.passed).toBe(false)
    expect(invalidInput.diagnostics.filter(d => d.code === 2322).length).toBeGreaterThanOrEqual(2)

    const localMismatch = mod.inferExampleTypeContext("const localText = 'abc'\n<Textarea rows={localText} />")
    expect(localMismatch.passed).toBe(false)
    expect(localMismatch.diagnostics.some(d => d.code === 2322)).toBe(true)

    const invalidHandler = mod.inferExampleTypeContext('<Button onClick="not-a-handler">保存</Button>')
    expect(invalidHandler.passed).toBe(false)
    expect(invalidHandler.diagnostics.some(d => d.code === 2322)).toBe(true)
  })

  it('shadows DOM window.open with inferred boolean host variable instead of resolving to window.open', () => {
    const snippet =
      '<Dialog.Root open={open} onOpenChange={setOpen}>\n  <Dialog.Trigger><Button>编辑同步规则</Button></Dialog.Trigger>\n</Dialog.Root>'
    const result = mod.inferExampleTypeContext(snippet)
    expect(result.diagnostics).toEqual([])
    expect(result.passed).toBe(true)
    const openBinding = result.metadata.inferredVariables.find(v => v.name === 'open')
    expect(openBinding).toBeDefined()
    expect(openBinding?.type).toBe('boolean')
    expect(result.code).toMatch(/const open\s*=.*boolean/)
  })

  it('handles setCount functional updater and Input value/onChange host bindings without implicit any', () => {
    const counterResult = mod.inferExampleTypeContext(
      '<div>\n  <Button onClick={() => setCount(c => c + 1)}>增加 {count}</Button>\n</div>',
    )
    expect(counterResult.diagnostics).toEqual([])
    expect(counterResult.passed).toBe(true)
    const countBinding = counterResult.metadata.inferredVariables.find(v => v.name === 'count')
    const setCountBinding = counterResult.metadata.inferredVariables.find(v => v.name === 'setCount')
    expect(countBinding?.type).toBe('number')
    expect(setCountBinding?.type).toContain('prev: number')

    const inputResult = mod.inferExampleTypeContext('<Input value={value} onChange={e => setValue(e.target.value)} />')
    expect(inputResult.diagnostics).toEqual([])
    expect(inputResult.passed).toBe(true)
    expect(inputResult.metadata.inferredVariables.some(v => v.name === 'value' && !v.type.includes('any'))).toBe(true)
    expect(inputResult.metadata.inferredVariables.some(v => v.name === 'setValue')).toBe(true)
  })

  it('passes every catalog variant through verify-demo-examples.mjs --no-render and cleans temporary directories', () => {
    const output = execFileSync(process.execPath, [resolve(root, 'scripts/verify-demo-examples.mjs'), '--no-render'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 60000,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const loaded = output.match(/Loaded (\d+) variants across (\d+) catalog items\./)
    const standalone = output.match(/Standalone module examples \(可运行示例 \/ Registry 模板\) typechecked with tsc: (\d+) \(errors: 0\)/)
    const snippets = output.match(/API snippets context-inferred strict tsc: (\d+)\/(\d+) passed \(context-inferred bindings \d+, external function placeholders \d+, external component placeholders \d+\)/)
    const totals = output.match(/Total variants passing strict tsc semantic check: (\d+)\/(\d+)/)
    expect(loaded && standalone && snippets && totals).not.toBeNull()
    const variantCount = Number(loaded![1])
    expect(variantCount).toBeGreaterThan(0)
    expect(Number(standalone![1])).toBeGreaterThan(0)
    expect(Number(snippets![1])).toBeGreaterThan(0)
    expect(Number(snippets![1])).toBe(Number(snippets![2]))
    expect(Number(standalone![1])+Number(snippets![1])).toBe(variantCount)
    expect(Number(totals![1])).toBe(variantCount)
    expect(Number(totals![2])).toBe(variantCount)
    expect(existsSync(resolve(root, 'apps/playground/node_modules/.cache/wii-example-check'))).toBe(false)
    expect(existsSync(resolve(root, 'node_modules/.cache/wii-consumer-check'))).toBe(false)
  }, 60000)
})
