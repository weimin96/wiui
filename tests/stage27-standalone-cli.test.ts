import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const cliPkgDir = resolve(process.cwd(), 'packages/cli')
const cliPkgVersion = (JSON.parse(readFileSync(join(cliPkgDir, 'package.json'), 'utf8')) as { version: string }).version

describe('Stage 27/30: Standalone @weimin96/wiui-cli tarball (npx-ready)', () => {
  it('packs into a standalone tarball with bundled templates and runs init/doctor/add outside the repo', () => {
    const workDir = mkdtempSync(join(tmpdir(), 'wiui-cli-npx-'))
    const packDir = join(workDir, 'pack')
    const unpackedDir = join(workDir, 'unpacked')
    const consumerDir = join(workDir, 'consumer')
    mkdirSync(packDir, { recursive: true })
    mkdirSync(unpackedDir, { recursive: true })
    mkdirSync(consumerDir, { recursive: true })

    try {
      execFileSync('pnpm', ['pack', '--pack-destination', packDir], {
        cwd: cliPkgDir,
        encoding: 'utf8',
      })
      const tgz = join(packDir, `weimin96-wiui-cli-${cliPkgVersion}.tgz`)
      expect(existsSync(tgz)).toBe(true)

      execFileSync('tar', ['-xzf', tgz, '-C', unpackedDir], { encoding: 'utf8' })
      const unpackedBin = join(unpackedDir, 'package/bin/wiui.mjs')
      expect(existsSync(unpackedBin)).toBe(true)
      expect(existsSync(join(unpackedDir, 'package/templates/DataStudio.tsx'))).toBe(true)

      writeFileSync(
        join(consumerDir, 'package.json'),
        JSON.stringify({ name: 'consumer-app', dependencies: { react: '^19.0.0', '@weimin96/wiui': `^${cliPkgVersion}` } }),
      )

      const initOut = JSON.parse(
        execFileSync(process.execPath, [unpackedBin, 'init', '--dir', consumerDir, '--preset', 'studio', '--json'], {
          cwd: consumerDir,
          encoding: 'utf8',
        }),
      ) as { ok: boolean; preset: string; configPath: string }
      expect(initOut.ok).toBe(true)
      expect(initOut.preset).toBe('studio')
      expect(existsSync(initOut.configPath)).toBe(true)

      const doctorOut = JSON.parse(
        execFileSync(process.execPath, [unpackedBin, 'doctor', '--dir', consumerDir, '--json'], {
          cwd: consumerDir,
          encoding: 'utf8',
        }),
      ) as { ok: boolean; checks: Array<{ id: string; ok: boolean }> }
      expect(doctorOut.ok).toBe(true)

      const addOut = JSON.parse(
        execFileSync(process.execPath, [unpackedBin, 'add', 'DataStudio', '--dir', consumerDir, '--json'], {
          cwd: consumerDir,
          encoding: 'utf8',
        }),
      ) as { ok: boolean; block: string; file: string }
      expect(addOut.ok).toBe(true)
      expect(addOut.block).toBe('DataStudio')
      expect(existsSync(addOut.file)).toBe(true)
      expect(readFileSync(addOut.file, 'utf8')).toContain('DataStudio')

      // Verify standalone MCP server directly from unpacked tarball outside the repo
      const unpackedMcpBin = join(unpackedDir, 'package/bin/wiui-mcp.mjs')
      expect(existsSync(unpackedMcpBin)).toBe(true)
      const mcpInput = [
        JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
        JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
        JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'search_components', arguments: { query: 'DataGrid' } } }),
        JSON.stringify({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_component', arguments: { name: 'Button' } } }),
        JSON.stringify({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'get_design_tokens', arguments: { query: '--wii-layer' } } }),
      ].join('\n') + '\n'
      const mcpLines = execFileSync(process.execPath, [unpackedMcpBin], {
        cwd: consumerDir,
        input: mcpInput,
        encoding: 'utf8',
      })
        .trim()
        .split('\n')
        .map(line => JSON.parse(line) as { id: number; result: Record<string, unknown> })

      expect(mcpLines).toHaveLength(5)
      expect((mcpLines[1]!.result.tools as unknown[]).length).toBeGreaterThanOrEqual(4)
      const searchPayload = JSON.parse((mcpLines[2]!.result.content as Array<{ text: string }>)[0]!.text) as { total: number }
      expect(searchPayload.total).toBeGreaterThanOrEqual(1)
      const btnPayload = JSON.parse((mcpLines[3]!.result.content as Array<{ text: string }>)[0]!.text) as {
        component: { name: string; status: string }
      }
      expect(btnPayload.component.name).toBe('Button')
      expect(btnPayload.component.status).toBe('stable')
      const tokenPayload = JSON.parse((mcpLines[4]!.result.content as Array<{ text: string }>)[0]!.text) as { total: number }
      expect(tokenPayload.total).toBeGreaterThanOrEqual(6)
    } finally {
      rmSync(workDir, { recursive: true, force: true })
    }
  })
})
