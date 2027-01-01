import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const codemodScript = resolve(process.cwd(), 'scripts/codemod.mjs')

describe('Stage 18: WiUI Codemod migration CLI', () => {
  it('lists available rules, runs dry-run without mutating files, and applies idempotent --write transforms', () => {
    const listOut = execFileSync(process.execPath, [codemodScript, '--list', '--json'], {
      encoding: 'utf8',
    })
    const rules = JSON.parse(listOut) as Array<{ id: string }>
    expect(rules.map(r => r.id)).toContain('v1-ai-explicit-completion')
    expect(rules.map(r => r.id)).toContain('v1-form-keep-dirty')

    const dir = mkdtempSync(join(tmpdir(), 'wiui-codemod-'))
    try {
      const sampleFile = join(dir, 'sample.tsx')
      const original = [
        'const rt = createAIStreamRuntime({ transport })',
        '/* @wiui-refresh */ form.reset(serverData)',
        'const bg = "var(--wii-surface-subtle)"',
      ].join('\n')
      writeFileSync(sampleFile, original, 'utf8')

      // Dry-run reports 3 changes without mutating disk
      const dryJson = execFileSync(process.execPath, [codemodScript, '--json', dir], {
        encoding: 'utf8',
      })
      const dry = JSON.parse(dryJson) as { modifiedFiles: number; write: boolean }
      expect(dry.modifiedFiles).toBe(1)
      expect(dry.write).toBe(false)
      expect(readFileSync(sampleFile, 'utf8')).toBe(original)

      // Write mode transforms cleanly
      const writeJson = execFileSync(process.execPath, [codemodScript, '--write', '--json', dir], {
        encoding: 'utf8',
      })
      const applied = JSON.parse(writeJson) as { modifiedFiles: number; write: boolean }
      expect(applied.modifiedFiles).toBe(1)
      expect(applied.write).toBe(true)

      const updated = readFileSync(sampleFile, 'utf8')
      expect(updated).toContain("completionPolicy: 'explicit'")
      expect(updated).toContain('form.reset(serverData, { keepDirtyValues: true })')
      expect(updated).toContain('var(--wii-layer-panel, var(--wii-surface-subtle))')

      // Second run is idempotent (0 modified files)
      const secondJson = execFileSync(process.execPath, [codemodScript, '--write', '--json', dir], {
        encoding: 'utf8',
      })
      const second = JSON.parse(secondJson) as { modifiedFiles: number }
      expect(second.modifiedFiles).toBe(0)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
