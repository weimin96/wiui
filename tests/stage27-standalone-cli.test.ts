import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const cliBin = resolve(process.cwd(), 'packages/cli/bin/wiui.mjs')

describe('Stage 27: Standalone @weimin96/wiui-cli package', () => {
  it('initializes config, diagnoses project, and adds a flagship Registry Block in an isolated directory', () => {
    const dir = mkdtempSync(join(tmpdir(), 'wiui-cli-standalone-'))
    try {
      writeFileSync(
        join(dir, 'package.json'),
        JSON.stringify({ name: 'consumer-app', dependencies: { react: '^19.0.0', '@weimin96/wiui': '^0.1.0-beta.0' } }),
      )

      const initOut = JSON.parse(
        execFileSync(process.execPath, [cliBin, 'init', '--dir', dir, '--preset', 'studio', '--json'], { encoding: 'utf8' }),
      ) as { ok: boolean; preset: string; configPath: string }
      expect(initOut.ok).toBe(true)
      expect(initOut.preset).toBe('studio')
      expect(existsSync(initOut.configPath)).toBe(true)

      const doctorOut = JSON.parse(
        execFileSync(process.execPath, [cliBin, 'doctor', '--dir', dir, '--json'], { encoding: 'utf8' }),
      ) as { ok: boolean; checks: Array<{ id: string; ok: boolean }> }
      expect(doctorOut.ok).toBe(true)

      const addOut = JSON.parse(
        execFileSync(process.execPath, [cliBin, 'add', 'DataStudio', '--dir', dir, '--json'], { encoding: 'utf8' }),
      ) as { ok: boolean; block: string; file: string }
      expect(addOut.ok).toBe(true)
      expect(addOut.block).toBe('DataStudio')
      expect(existsSync(addOut.file)).toBe(true)
      expect(readFileSync(addOut.file, 'utf8')).toContain('DataStudio')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
