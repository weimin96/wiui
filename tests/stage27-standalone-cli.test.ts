import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const cliPkgDir = resolve(process.cwd(), 'packages/cli')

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
      const tgz = join(packDir, 'weimin96-wiui-cli-0.1.0-beta.0.tgz')
      expect(existsSync(tgz)).toBe(true)

      execFileSync('tar', ['-xzf', tgz, '-C', unpackedDir], { encoding: 'utf8' })
      const unpackedBin = join(unpackedDir, 'package/bin/wiui.mjs')
      expect(existsSync(unpackedBin)).toBe(true)
      expect(existsSync(join(unpackedDir, 'package/templates/DataStudio.tsx'))).toBe(true)

      writeFileSync(
        join(consumerDir, 'package.json'),
        JSON.stringify({ name: 'consumer-app', dependencies: { react: '^19.0.0', '@weimin96/wiui': '^0.1.0-beta.0' } }),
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
    } finally {
      rmSync(workDir, { recursive: true, force: true })
    }
  })
})
