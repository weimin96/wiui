import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const root = process.cwd()
const mcpPath = resolve(root, 'scripts/wii-mcp-server.mjs')
const cliPath = resolve(root, 'scripts/wii-cli.mjs')

function callMcpBatch(requests: Array<Record<string, unknown>>) {
  const input = requests.map(r => JSON.stringify(r)).join('\n') + '\n'
  const out = execFileSync(process.execPath, [mcpPath], {
    input,
    encoding: 'utf8',
  })
  return out
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line) as Record<string, unknown>)
}

describe('R41: Wii UI Read-Only MCP Server & CLI', () => {
  it('MCP stdio server handles initialize, tools/list, search, get_component, tokens, and validate_usage', () => {
    const responses = callMcpBatch([
      { id: 1, method: 'initialize' },
      { id: 2, method: 'tools/list' },
      { id: 3, method: 'tools/call', params: { name: 'search_components', arguments: { query: 'BottomSheet' } } },
      { id: 4, method: 'tools/call', params: { name: 'get_component', arguments: { name: 'DataTable' } } },
      { id: 5, method: 'tools/call', params: { name: 'get_design_tokens', arguments: { query: 'primary' } } },
      {
        id: 6,
        method: 'tools/call',
        params: {
          name: 'validate_usage',
          arguments: { component: 'Button', props: ['variant', 'nonExistentProp123'] },
        },
      },
    ])

    expect(responses).toHaveLength(6)

    const init = responses[0] as { result: { serverInfo: { name: string } } }
    expect(init.result.serverInfo.name).toBe('wiui-mcp')

    const list = responses[1] as { result: { tools: Array<{ name: string }> } }
    expect(list.result.tools.map(t => t.name)).toEqual([
      'search_components',
      'get_component',
      'get_design_tokens',
      'validate_usage',
      'validate_props',
      'get_patterns',
      'get_accessibility',
      'get_compatibility',
      'audit_code',
    ])

    const parseToolText = (idx: number) => {
      const res = responses[idx] as { result: { content: Array<{ text: string }> } }
      return JSON.parse(res.result.content[0]!.text) as Record<string, unknown>
    }

    const searchData = parseToolText(2) as { total: number; items: Array<{ name: string }> }
    expect(searchData.total).toBeGreaterThanOrEqual(1)
    expect(searchData.items[0]?.name).toBe('BottomSheet')

    const compData = parseToolText(3) as { found: boolean; api: { props: unknown[] } }
    expect(compData.found).toBe(true)
    expect(compData.api.props.length).toBeGreaterThan(24)

    const tokenData = parseToolText(4) as { total: number }
    expect(tokenData.total).toBeGreaterThan(0)

    const validData = parseToolText(5) as { valid: boolean; unknownProps: string[] }
    expect(validData.valid).toBe(false)
    expect(validData.unknownProps).toContain('nonExistentProp123')
  })

  it('validates native props and distinguishes Registry files from npm exports', () => {
    const results = callMcpBatch([
      { name: 'validate_usage', arguments: { component: 'Button', props: ['onFocus', 'title', 'id'] } },
      { name: 'get_component', arguments: { name: 'WorkbenchIDE' } },
      { name: 'validate_usage', arguments: { component: 'WorkbenchIDE', props: ['nonsense'] } },
    ].map((params, id) => ({ id: id + 1, method: 'tools/call', params })))
    const payloads = results.map(row => JSON.parse((row.result as { content: { text: string }[] }).content[0]!.text))
    expect(payloads[0].valid).toBe(true)
    expect(payloads[1].importSnippet).toBe('registry/blocks/WorkbenchIDE.tsx')
    expect(payloads[2]).toMatchObject({ valid: null, validation: 'unknown' })
  })

  it('Wii UI CLI executes search, info, and doctor cleanly', () => {
    const searchOut = execFileSync(process.execPath, [cliPath, 'search', 'PasswordInput'], {
      encoding: 'utf8',
    })
    expect(searchOut).toContain('PasswordInput')

    const infoOut = execFileSync(process.execPath, [cliPath, 'info', 'Accordion'], {
      encoding: 'utf8',
    })
    const parsed = JSON.parse(infoOut) as { name: string; import: string }
    expect(parsed.name).toBe('Accordion')
    expect(parsed.import).toBe("import { Accordion } from '@weimin96/wiui'")

    const doctorOut = execFileSync(process.execPath, [cliPath, 'doctor'], {
      encoding: 'utf8',
    })
    expect(doctorOut).toContain('Doctor checks passed.')
  })
})
