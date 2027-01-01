// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const realCliPath = fileURLToPath(new URL('../scripts/wii-cli.mjs', import.meta.url))

const REL_A = 'src/blocks/WidgetPro.tsx'
const REL_B = 'src/blocks/WidgetProHelper.ts'
const SRC_A = 'registry/blocks/WidgetPro.tsx'
const SRC_B = 'registry/blocks/WidgetProHelper.ts'

interface AddFileEntry {
  target: string
  source: string
  action: string
}

interface AddJson {
  command: string
  block: string
  dryRun: boolean
  target: string
  version: string
  dependencies: string[]
  styleImports: string[]
  files: AddFileEntry[]
  warnings: string[]
}

interface UpdateFileEntry {
  target: string
  action: string
  conflictCount?: number
  preview?: string
  reason?: string
}

interface UpdateJson {
  command: string
  block: string
  dryRun: boolean
  target: string
  files: UpdateFileEntry[]
  conflicts: number
  warnings: string[]
}

interface LockJson {
  schemaVersion: number
  blocks: Record<
    string,
    {
      blockName: string
      componentName: string
      version: string
      files: Record<string, string>
    }
  >
}

interface Fixture {
  rootDir: string
  repoDir: string
  consumerDir: string
  cliPath: string
  targetA: string
  targetB: string
  sourceA: string
  sourceB: string
  lockPath: string
  baseA: string
  baseB: string
}

const tempDirs: string[] = []

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  }
})

// Each line index (0-based) is far enough apart (>=3 lines) that non-adjacent edits merge cleanly.
function makeSource(tag: string, overrides: Record<number, string> = {}): string {
  const lines = Array.from({ length: 12 }, (_, i) => `export const ${tag}Line${i + 1} = ${i + 1}`)
  lines[11] = `// ${tag} footer line 12`
  for (const [idx, text] of Object.entries(overrides)) {
    lines[Number(idx)] = text
  }
  return `${lines.join('\n')}\n`
}

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

function writeRepoFile(repoDir: string, relPath: string, content: string) {
  const full = join(repoDir, relPath)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content, 'utf8')
}

function setRegistryVersion(repoDir: string, version: string, mutateTarget?: (target: string) => string) {
  const regPath = join(repoDir, 'registry/registry.json')
  const reg = JSON.parse(readFileSync(regPath, 'utf8')) as {
    items: Array<{ version: string; files: Array<{ source: string; target: string }> }>
  }
  const item = reg.items[0]!
  item.version = version
  if (mutateTarget) item.files = item.files.map(f => ({ ...f, target: mutateTarget(f.target) }))
  writeFileSync(regPath, `${JSON.stringify(reg, null, 2)}\n`, 'utf8')
}

function createFixture(options: { declareUi?: boolean } = {}): Fixture {
  const rootDir = mkdtempSync(join(tmpdir(), 'wii-r52-cli-'))
  tempDirs.push(rootDir)
  const repoDir = join(rootDir, 'repo')
  const consumerDir = join(rootDir, 'consumer')
  mkdirSync(join(repoDir, 'scripts'), { recursive: true })
  mkdirSync(consumerDir, { recursive: true })

  const cliPath = join(repoDir, 'scripts/wii-cli.mjs')
  copyFileSync(realCliPath, cliPath)

  writeRepoFile(repoDir, 'COMPONENTS.json', JSON.stringify({
    schemaVersion: 1,
    components: [{ name: 'WidgetPro', zhName: '组件专业版', phase: 'P5', family: 'blocks', status: 'preview' }],
  }))
  writeRepoFile(repoDir, 'apps/playground/src/api-manifest.json', JSON.stringify({ components: [] }))
  writeRepoFile(repoDir, 'registry/registry.json', JSON.stringify({
    schemaVersion: 1,
    items: [
      {
        name: 'widget-pro',
        componentName: 'WidgetPro',
        type: 'registry:block',
        version: '1.0.0',
        dependencies: ['@weimin96/wiui'],
        styleImports: ['@weimin96/wiui/styles.css'],
        files: [
          { source: SRC_A, target: REL_A },
          { source: SRC_B, target: REL_B },
        ],
      },
    ],
  }, null, 2))
  writeRepoFile(repoDir, SRC_A, makeSource('widget'))
  writeRepoFile(repoDir, SRC_B, makeSource('helper'))

  writeFileSync(
    join(consumerDir, 'package.json'),
    JSON.stringify(
      options.declareUi
        ? { name: 'fixture-consumer', private: true, dependencies: { '@weimin96/wiui': 'workspace:*' } }
        : { name: 'fixture-consumer', private: true, dependencies: { react: '^19.0.0' } },
      null,
      2,
    ),
    'utf8',
  )

  return {
    rootDir,
    repoDir,
    consumerDir,
    cliPath,
    targetA: join(consumerDir, REL_A),
    targetB: join(consumerDir, REL_B),
    sourceA: join(repoDir, SRC_A),
    sourceB: join(repoDir, SRC_B),
    lockPath: join(consumerDir, '.wii/registry-lock.json'),
    baseA: join(consumerDir, '.wii/registry-base/widget-pro', REL_A),
    baseB: join(consumerDir, '.wii/registry-base/widget-pro', REL_B),
  }
}

// Success-path helper uses execFileSync (throws on unexpected non-zero exit) and parses stdout JSON.
function execJson<T>(f: Fixture, args: string[]): T {
  const stdout = execFileSync(process.execPath, [f.cliPath, ...args, '--target', f.consumerDir, '--json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return JSON.parse(stdout) as T
}

// Status-sensitive helper uses spawnSync so non-zero exits, stdout and stderr are all captured.
function runCli(f: Fixture, args: string[]): { status: number | null; stdout: string; stderr: string } {
  const res = spawnSync(process.execPath, [f.cliPath, ...args, '--target', f.consumerDir], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  if (res.error) throw res.error
  return { status: res.status, stdout: res.stdout ?? '', stderr: res.stderr ?? '' }
}

function readLock(f: Fixture): LockJson {
  return JSON.parse(readFileSync(f.lockPath, 'utf8')) as LockJson
}

function findFile<T extends { target: string }>(files: T[], target: string): T {
  const found = files.find(item => item.target === target)
  expect(found, `Expected file entry for ${target}`).toBeDefined()
  return found!
}

function listRelativeFiles(dir: string, prefix = ''): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry)
    const rel = prefix ? `${prefix}/${entry}` : entry
    if (statSync(full).isDirectory()) out.push(...listRelativeFiles(full, rel))
    else out.push(rel)
  }
  return out
}

function expectNoTempFiles(f: Fixture) {
  expect(listRelativeFiles(f.consumerDir).some(p => p.includes('.tmp-'))).toBe(false)
}

describe('R52: Registry CLI add/update lock, baseline & three-way merge', () => {
  it('a. add --dry-run writes nothing; real add records lock/base and dependency warnings; repeat add conflicts', () => {
    const f = createFixture() // consumer package.json does NOT declare @weimin96/wiui

    const dry = execJson<AddJson>(f, ['add', 'widget-pro', '--dry-run'])
    expect(dry.command).toBe('add')
    expect(dry.block).toBe('widget-pro')
    expect(dry.dryRun).toBe(true)
    expect(dry.target).toBe(f.consumerDir)
    expect(dry.version).toBe('1.0.0')
    expect(dry.dependencies).toEqual(['@weimin96/wiui'])
    expect(dry.styleImports).toEqual(['@weimin96/wiui/styles.css'])
    expect(dry.files).toHaveLength(2)
    expect(dry.files.map(x => x.action)).toEqual(['create', 'create'])
    expect(dry.warnings.length).toBeGreaterThan(0)
    expect(dry.warnings.join('\n')).toContain('@weimin96/wiui')

    // Dry-run created no files at all: no target files, no .wii lock, no base snapshots.
    expect(listRelativeFiles(f.consumerDir)).toEqual(['package.json'])
    expect(existsSync(f.consumerDir + '/.wii')).toBe(false)

    // Human-readable dry-run includes block, version, dependencies, styleImports, paths, actions.
    const textDry = runCli(f, ['add', 'widget-pro', '--dry-run'])
    expect(textDry.status).toBe(0)
    for (const needle of ['widget-pro', '1.0.0', '@weimin96/wiui', '@weimin96/wiui/styles.css', SRC_A, REL_A, 'create']) {
      expect(textDry.stdout).toContain(needle)
    }
    expect(listRelativeFiles(f.consumerDir)).toEqual(['package.json'])

    // Real add writes files + deterministic lock + base snapshots.
    const added = execJson<AddJson>(f, ['add', 'widget-pro'])
    expect(added.dryRun).toBe(false)
    expect(added.warnings.some(w => w.includes('@weimin96/wiui'))).toBe(true)
    const v1A = makeSource('widget')
    const v1B = makeSource('helper')
    expect(readFileSync(f.targetA, 'utf8')).toBe(v1A)
    expect(readFileSync(f.targetB, 'utf8')).toBe(v1B)
    expect(readFileSync(f.baseA, 'utf8')).toBe(v1A)
    expect(readFileSync(f.baseB, 'utf8')).toBe(v1B)

    const lock = readLock(f)
    expect(lock.schemaVersion).toBe(1)
    const entry = lock.blocks['widget-pro']!
    expect(entry).toEqual({
      blockName: 'widget-pro',
      componentName: 'WidgetPro',
      version: '1.0.0',
      files: { [REL_A]: sha256(v1A), [REL_B]: sha256(v1B) },
    })
    expectNoTempFiles(f)

    // Legacy non-json add format is preserved when adding with --force on fresh component names / stdout lines.
    const addForceText = runCli(f, ['add', 'widget-pro', '--force'])
    expect(addForceText.status).toBe(0)
    expect(addForceText.stdout).toContain(`Added WidgetPro -> ${f.targetA}`)

    // Repeat non-force add must fail with exit 1 (existing r44/check:registry contract).
    const repeat = runCli(f, ['add', 'widget-pro'])
    expect(repeat.status).toBe(1)
    expect(repeat.stderr).toContain('already exists')
    expect(readLock(f).blocks['widget-pro']!.version).toBe('1.0.0')

    // Dry-run over existing files reports conflict (exit 0) or overwrite with --force, still writing nothing.
    const lockBefore = readFileSync(f.lockPath, 'utf8')
    const dryConflict = execJson<AddJson>(f, ['add', 'widget-pro', '--dry-run'])
    expect(dryConflict.files.map(x => x.action)).toEqual(['conflict', 'conflict'])
    const dryOverwrite = execJson<AddJson>(f, ['add', 'widget-pro', '--dry-run', '--force'])
    expect(dryOverwrite.files.map(x => x.action)).toEqual(['overwrite', 'overwrite'])
    expect(readFileSync(f.lockPath, 'utf8')).toBe(lockBefore)

    // Declared dependency (workspace:* in devDependencies) produces no warning.
    const f2 = createFixture({ declareUi: true })
    writeFileSync(
      join(f2.consumerDir, 'package.json'),
      JSON.stringify({ name: 'fixture-consumer', devDependencies: { '@weimin96/wiui': 'workspace:*' } }),
    )
    const cleanAdd = execJson<AddJson>(f2, ['add', 'widget-pro'])
    expect(cleanAdd.warnings).toEqual([])
  })

  it('b. update: up-to-date-local, updated, clean merged, and up-to-date actions with lock/base sync', () => {
    const f = createFixture({ declareUi: true })
    execJson<AddJson>(f, ['add', 'widget-pro'])
    const v1A = makeSource('widget')

    // 1) Pure local modification, upstream unchanged -> up-to-date-local, local preserved verbatim.
    const localOnlyA = makeSource('widget', { 2: 'export const localOnlyLine = "local-mod"' })
    writeFileSync(f.targetA, localOnlyA)
    const localDry = execJson<UpdateJson>(f, ['update', 'widget-pro', '--dry-run'])
    expect(localDry.dryRun).toBe(true)
    expect(findFile(localDry.files, REL_A).action).toBe('up-to-date-local')
    expect(findFile(localDry.files, REL_B).action).toBe('up-to-date')
    expect(readFileSync(f.targetA, 'utf8')).toBe(localOnlyA)

    const localRes = execJson<UpdateJson>(f, ['update', 'widget-pro'])
    expect(findFile(localRes.files, REL_A).action).toBe('up-to-date-local')
    expect(readFileSync(f.targetA, 'utf8')).toBe(localOnlyA)

    // 2) Pure upstream change on B, local B unchanged -> updated directly to upstream (version bump synced).
    const v2B = makeSource('helper', { 4: 'export const helperUpstreamOnly = 42' })
    writeFileSync(f.sourceB, v2B)
    setRegistryVersion(f.repoDir, '1.1.0')
    const upOnly = execJson<UpdateJson>(f, ['update', 'widget-pro'])
    expect(findFile(upOnly.files, REL_B).action).toBe('updated')
    expect(findFile(upOnly.files, REL_A).action).toBe('up-to-date-local')
    expect(readFileSync(f.targetB, 'utf8')).toBe(v2B)
    expect(readFileSync(f.baseB, 'utf8')).toBe(v2B)
    expect(readLock(f).blocks['widget-pro']!.version).toBe('1.1.0')
    expect(readLock(f).blocks['widget-pro']!.files[REL_B]).toBe(sha256(v2B))
    expect(readFileSync(f.targetA, 'utf8')).toBe(localOnlyA)

    // 3) Both changed different lines of A -> real git merge-file clean merge ('merged'), both edits kept.
    const v2A = makeSource('widget', { 9: 'export const widgetUpstreamLine = "upstream-new"' })
    writeFileSync(f.sourceA, v2A)
    setRegistryVersion(f.repoDir, '1.2.0')
    const dryMerged = execJson<UpdateJson>(f, ['update', 'widget-pro', '--dry-run'])
    expect(dryMerged.conflicts).toBe(0)
    const dryEntryA = findFile(dryMerged.files, REL_A)
    expect(dryEntryA.action).toBe('merged')
    expect(dryEntryA.preview).toContain('localOnlyLine')
    expect(dryEntryA.preview).toContain('widgetUpstreamLine')
    // Dry-run merge did not write target or lock/base.
    expect(readFileSync(f.targetA, 'utf8')).toBe(localOnlyA)
    expect(readFileSync(f.baseA, 'utf8')).toBe(v1A)
    expect(readLock(f).blocks['widget-pro']!.version).toBe('1.1.0')

    const merged = execJson<UpdateJson>(f, ['update', 'widget-pro'])
    expect(merged.conflicts).toBe(0)
    expect(findFile(merged.files, REL_A).action).toBe('merged')
    const afterLocal = readFileSync(f.targetA, 'utf8')
    expect(afterLocal).toContain('export const localOnlyLine = "local-mod"')
    expect(afterLocal).toContain('export const widgetUpstreamLine = "upstream-new"')
    // Base snapshot tracks upstream (not merged local); lock hash tracks upstream content.
    expect(readFileSync(f.baseA, 'utf8')).toBe(v2A)
    expect(readLock(f).blocks['widget-pro']!.files[REL_A]).toBe(sha256(v2A))

    // 4) local === upstream -> up-to-date (refreshes lock/base if needed).
    writeFileSync(f.targetA, v2A)
    const uptodate = execJson<UpdateJson>(f, ['update', 'widget-pro'])
    expect(findFile(uptodate.files, REL_A).action).toBe('up-to-date')
    expectNoTempFiles(f)
  })

  it('c. update conflict: exit 1, byte-identical target & unpolluted lock/base, JSON preview & dry-run exit 0', () => {
    const f = createFixture({ declareUi: true })
    execJson<AddJson>(f, ['add', 'widget-pro'])

    const localA = makeSource('widget', { 5: 'export const widgetLine6 = "LOCAL-EDIT"' })
    const upA = makeSource('widget', { 5: 'export const widgetLine6 = "UPSTREAM-EDIT"' })
    writeFileSync(f.targetA, localA)
    writeFileSync(f.sourceA, upA)
    setRegistryVersion(f.repoDir, '2.0.0')

    const beforeLocal = readFileSync(f.targetA)
    const beforeLock = readFileSync(f.lockPath)
    const beforeBase = readFileSync(f.baseA, 'utf8')

    const res = runCli(f, ['update', 'widget-pro', '--json'])
    expect(res.status).toBe(1)
    const data = JSON.parse(res.stdout) as UpdateJson
    expect(data.command).toBe('update')
    expect(data.dryRun).toBe(false)
    expect(data.conflicts).toBeGreaterThanOrEqual(1)
    const entryA = findFile(data.files, REL_A)
    expect(entryA.action).toBe('conflict')
    expect(entryA.conflictCount).toBeGreaterThanOrEqual(1)
    expect(entryA.preview).toBeDefined()
    expect(entryA.preview!).toContain('<<<<<<<')
    expect(entryA.preview!).toContain('LOCAL-EDIT')
    expect(entryA.preview!).toContain('UPSTREAM-EDIT')
    expect(entryA.preview!).toContain('=======')
    expect(entryA.preview!).toContain('>>>>>>>')
    expect(res.stderr).toContain(f.targetA)
    expect(res.stderr).toContain('--force')

    // Byte-identical checks (Buffer equality) on target and lock/base.
    expect(readFileSync(f.targetA).equals(beforeLocal)).toBe(true)
    expect(readFileSync(f.lockPath).equals(beforeLock)).toBe(true)
    expect(readFileSync(f.baseA, 'utf8')).toBe(beforeBase)
    expect(readLock(f).blocks['widget-pro']!.version).toBe('1.0.0')
    expect(readFileSync(f.targetB, 'utf8')).toBe(makeSource('helper'))

    // Text mode also reports conflict path, count and recovery hints and exits 1.
    const textRes = runCli(f, ['update', 'widget-pro'])
    expect(textRes.status).toBe(1)
    const combined = textRes.stdout + textRes.stderr
    expect(combined).toContain(f.targetA)
    expect(combined).toContain('--dry-run')
    expect(combined).toContain('--force')
    expect(readFileSync(f.targetA).equals(beforeLocal)).toBe(true)

    // Dry-run on conflict returns exit 0 with JSON conflicts > 0 and preview, and writes nothing.
    const dry = runCli(f, ['update', 'widget-pro', '--dry-run', '--json'])
    expect(dry.status).toBe(0)
    const dryData = JSON.parse(dry.stdout) as UpdateJson
    expect(dryData.dryRun).toBe(true)
    expect(dryData.conflicts).toBeGreaterThan(0)
    expect(findFile(dryData.files, REL_A).action).toBe('conflict')
    expect(findFile(dryData.files, REL_A).preview).toContain('<<<<<<<')
    expect(readFileSync(f.targetA).equals(beforeLocal)).toBe(true)
    expect(readFileSync(f.lockPath).equals(beforeLock)).toBe(true)
  })

  it('d. multi-file transactional safety: one clean file + one conflict/needs-baseline file writes neither', () => {
    const f = createFixture({ declareUi: true })
    execJson<AddJson>(f, ['add', 'widget-pro'])

    // File A cleanly mergeable (different lines); File B conflicting on the same line.
    const localA = makeSource('widget', { 1: 'export const localAlpha = 111' })
    const upA = makeSource('widget', { 8: 'export const upTheta = 888' })
    const localB = makeSource('helper', { 5: 'export const helperLine6 = "B-LOCAL"' })
    const upB = makeSource('helper', { 5: 'export const helperLine6 = "B-UPSTREAM"' })
    writeFileSync(f.targetA, localA)
    writeFileSync(f.sourceA, upA)
    writeFileSync(f.targetB, localB)
    writeFileSync(f.sourceB, upB)
    setRegistryVersion(f.repoDir, '3.0.0')

    const snap = {
      localA: readFileSync(f.targetA),
      localB: readFileSync(f.targetB),
      lock: readFileSync(f.lockPath),
      baseA: readFileSync(f.baseA),
      baseB: readFileSync(f.baseB),
    }

    const res = runCli(f, ['update', 'widget-pro', '--json'])
    expect(res.status).toBe(1)
    const data = JSON.parse(res.stdout) as UpdateJson
    expect(findFile(data.files, REL_B).action).toBe('conflict')
    expect(data.conflicts).toBeGreaterThanOrEqual(1)

    // Whole update is atomic: even the cleanly-merged File A was NOT written, lock/base untouched.
    expect(readFileSync(f.targetA).equals(snap.localA)).toBe(true)
    expect(readFileSync(f.targetB).equals(snap.localB)).toBe(true)
    expect(readFileSync(f.lockPath).equals(snap.lock)).toBe(true)
    expect(readFileSync(f.baseA).equals(snap.baseA)).toBe(true)
    expect(readFileSync(f.baseB).equals(snap.baseB)).toBe(true)

    // Also verify mixed updated + needs-baseline blocks all writes.
    execJson<AddJson>(f, ['add', 'widget-pro', '--force'])
    writeFileSync(f.sourceA, makeSource('widget', { 8: 'export const upTheta = 999' }))
    rmSync(f.baseB) // simulate missing baseline only on file B
    writeFileSync(f.targetB, makeSource('helper', { 3: 'export const customB = 1' }))
    const beforeMixedA = readFileSync(f.targetA)
    const beforeMixedLock = readFileSync(f.lockPath)
    const mixed = runCli(f, ['update', 'widget-pro', '--json'])
    expect(mixed.status).toBe(1)
    expect(findFile(JSON.parse(mixed.stdout).files as UpdateFileEntry[], REL_B).action).toBe('needs-baseline')
    expect(readFileSync(f.targetA).equals(beforeMixedA)).toBe(true)
    expect(readFileSync(f.lockPath).equals(beforeMixedLock)).toBe(true)
    expect(existsSync(f.baseB)).toBe(false)
  })

  it('d2. missing baseline (legacy/manual copy) requires --force; --force overwrites conflicts and refreshes lock/base', () => {
    const f = createFixture({ declareUi: true })
    // Manual legacy copy WITHOUT .wii lock or base snapshots.
    const v1A = makeSource('widget')
    const v1B = makeSource('helper')
    mkdirSync(dirname(f.targetA), { recursive: true })
    writeFileSync(f.targetA, v1A)
    writeFileSync(f.targetB, v1B)

    // local === upstream and no baseline -> up-to-date, backfills lock/base on real run.
    const backfill = execJson<UpdateJson>(f, ['update', 'widget-pro'])
    expect(backfill.files.map(x => x.action)).toEqual(['up-to-date', 'up-to-date'])
    expect(existsSync(f.lockPath)).toBe(true)
    expect(readFileSync(f.baseA, 'utf8')).toBe(v1A)

    // Divergent local without baseline -> needs-baseline (exit 1 non-dry, exit 0 dry-run), local untouched.
    const divergentA = makeSource('widget', { 2: 'export const manualLocalEdit = true' })
    writeFileSync(f.targetA, divergentA)
    rmSync(join(f.consumerDir, '.wii'), { recursive: true, force: true })
    const beforeLockExists = existsSync(f.lockPath)

    const dry = runCli(f, ['update', 'widget-pro', '--dry-run', '--json'])
    expect(dry.status).toBe(0)
    const dryData = JSON.parse(dry.stdout) as UpdateJson
    const nbEntry = findFile(dryData.files, REL_A)
    expect(nbEntry.action).toBe('needs-baseline')
    expect(nbEntry.reason).toBeTruthy()

    const real = runCli(f, ['update', 'widget-pro', '--json'])
    expect(real.status).toBe(1)
    expect(findFile((JSON.parse(real.stdout) as UpdateJson).files, REL_A).action).toBe('needs-baseline')
    expect(readFileSync(f.targetA, 'utf8')).toBe(divergentA)
    expect(existsSync(f.lockPath)).toBe(beforeLockExists)

    // --force explicitly overwrites with upstream, refreshes lock/base and emits warnings.
    const forced = execJson<UpdateJson>(f, ['update', 'widget-pro', '--force'])
    expect(forced.files.map(x => x.action)).toEqual(['forced', 'up-to-date'])
    expect(forced.warnings.some(w => w.includes('--force'))).toBe(true)
    expect(readFileSync(f.targetA, 'utf8')).toBe(v1A)
    expect(readFileSync(f.baseA, 'utf8')).toBe(v1A)
    expect(readLock(f).blocks['widget-pro']!.files[REL_A]).toBe(sha256(v1A))

    // --force on conflicting 3-way inputs overwrites instead of producing conflict markers.
    writeFileSync(f.targetA, makeSource('widget', { 5: 'export const widgetLine6 = "FORCE-LOCAL"' }))
    writeFileSync(f.sourceA, makeSource('widget', { 5: 'export const widgetLine6 = "FORCE-UPSTREAM"' }))
    const forcedConflict = execJson<UpdateJson>(f, ['update', 'widget-pro', '--force'])
    expect(forcedConflict.conflicts).toBe(0)
    expect(findFile(forcedConflict.files, REL_A).action).toBe('forced')
    expect(readFileSync(f.targetA, 'utf8')).toBe(makeSource('widget', { 5: 'export const widgetLine6 = "FORCE-UPSTREAM"' }))
  })

  it('e. path traversal in file.target is rejected for add/update (including dry-run) without writing outside', () => {
    for (const cmd of ['add', 'update']) {
      for (const dryArgs of [[], ['--dry-run']]) {
        const f = createFixture({ declareUi: true })
        // Put valid file first and traversal entry second to prove upfront validation blocks partial writes.
        setRegistryVersion(f.repoDir, '1.0.0', target => (target === REL_B ? '../escape.txt' : target))
        const escapePath = join(f.rootDir, 'escape.txt')

        const res = runCli(f, [cmd, 'widget-pro', ...dryArgs, '--json'])
        expect(res.status).not.toBe(0)
        expect(existsSync(escapePath)).toBe(false)
        expect(existsSync(f.targetA)).toBe(false)
        expect(existsSync(join(f.consumerDir, '.wii'))).toBe(false)
      }
    }
  })

  it('help appends update and new flags after existing lines without removing legacy commands', () => {
    const f = createFixture()
    const out = execFileSync(process.execPath, [f.cliPath, '--help'], { encoding: 'utf8' })
    expect(out).toContain('pnpm wii doctor')
    expect(out).toContain('pnpm wii add <block>')
    expect(out.indexOf('pnpm wii update')).toBeGreaterThan(out.indexOf('pnpm wii doctor'))
    expect(out).toContain('--dry-run')
    expect(out).toContain('--json')
    expect(out).toContain('--force')
  })
})
