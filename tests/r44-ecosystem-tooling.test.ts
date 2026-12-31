import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const root = process.cwd()
const mcpPath = resolve(root, 'scripts/wii-mcp-server.mjs')
const cliPath = resolve(root, 'scripts/wii-cli.mjs')

function callMcp(requests: Array<Record<string, unknown>>) {
  const input = requests.map(r => JSON.stringify(r)).join('\n') + '\n'
  const out = execFileSync(process.execPath, [mcpPath], { input, encoding: 'utf8' })
  return out
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line) as { result: { content: Array<{ text: string }> } })
}

describe('R44: Designer & Developer Ecosystem Tooling', () => {
  it('exports valid W3C DTCG and Figma Variables JSON token manifests', () => {
    const dtcg = JSON.parse(readFileSync(resolve(root, 'packages/tokens/tokens.dtcg.json'), 'utf8')) as {
      color: { light: Record<string, unknown>; dark: Record<string, unknown> }
      dimension: Record<string, unknown>
    }
    const figma = JSON.parse(readFileSync(resolve(root, 'packages/tokens/figma-variables.json'), 'utf8')) as {
      modes: string[]
      variables: Array<{ name: string; type: string; cssVar: string }>
    }

    expect(Object.keys(dtcg.color.light).length).toBeGreaterThanOrEqual(20)
    expect(Object.keys(dtcg.color.dark).length).toBe(Object.keys(dtcg.color.light).length)
    expect(Object.keys(dtcg.dimension).length).toBeGreaterThanOrEqual(10)
    expect(new Set(figma.variables.map(v => v.name)).size).toBe(figma.variables.length)
    expect(dtcg).toMatchObject({
      dimension: { 'radius-control': { $value: { value: 12, unit: 'px' } } },
      modes: {
        preset: { studio: { dimension: { 'radius-control': { $value: { value: 8 } } } } },
        density: { compact: { dimension: { control: { $value: { value: 1.75 } } } } },
      },
    })
    expect(figma.modes).toEqual(['Light', 'Dark', 'High Contrast Light', 'High Contrast Dark'])
    expect(figma.variables.some(v => v.cssVar === '--wii-primary')).toBe(true)
  })

  it('MCP server exposes get_patterns, get_accessibility, and get_compatibility accurately', () => {
    const responses = callMcp([
      { id: 1, method: 'tools/call', params: { name: 'get_patterns', arguments: {} } },
      { id: 2, method: 'tools/call', params: { name: 'get_accessibility', arguments: { component: 'Dialog' } } },
      { id: 3, method: 'tools/call', params: { name: 'get_compatibility', arguments: {} } },
    ])

    const patterns = JSON.parse(responses[0]!.result.content[0]!.text) as { total: number }
    const a11y = JSON.parse(responses[1]!.result.content[0]!.text) as { wcagTarget: string; component: { name: string } }
    const compat = JSON.parse(responses[2]!.result.content[0]!.text) as { ssrVerified: boolean; builtinLocales: string[] }

    expect(patterns.total).toBeGreaterThanOrEqual(6)
    expect(a11y.wcagTarget).toBe('WCAG 2.2 AA')
    expect(a11y.component.name).toBe('Dialog')
    expect(compat.ssrVerified).toBe(true)
    expect(compat.builtinLocales).toContain('ar-SA')
  })

  it('Wii UI CLI supports theme export, block add with conflict guard, and diff', () => {
    const themeOut = execFileSync(process.execPath, [cliPath, 'theme'], { encoding: 'utf8' })
    expect(themeOut).toContain('--wii-primary')

    const tempDir = mkdtempSync(join(tmpdir(), 'wii-cli-test-'))
    try {
      const addOut = execFileSync(process.execPath, [cliPath, 'add', 'approval-center', '--target', tempDir], {
        encoding: 'utf8',
      })
      const copied = join(tempDir, 'src/blocks/ApprovalCenter.tsx')
      expect(addOut).toContain('ApprovalCenter')
      expect(existsSync(copied)).toBe(true)

      const sameDiff = execFileSync(process.execPath, [cliPath, 'diff', 'approval-center', copied], {
        encoding: 'utf8',
      })
      expect(sameDiff).toContain('No differences')

      writeFileSync(copied, '// local modification\n' + readFileSync(copied, 'utf8'), 'utf8')
      const changedDiff = execFileSync(process.execPath, [cliPath, 'diff', 'approval-center', copied], {
        encoding: 'utf8',
      })
      expect(changedDiff).toContain('Total differing lines:')
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })
})
