import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'

const root = fileURLToPath(new URL('../', import.meta.url))
const catalog = JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8'))
const rawManifest = JSON.parse(readFileSync(resolve(root, 'apps/playground/src/api-manifest.json'), 'utf8'))
const manifest = Object.fromEntries((rawManifest.components ?? []).map(item => [item.name, item]))
const catalogMap = new Map(catalog.components.map(c => [c.name, c]))

const [, , cmd, ...rest] = process.argv

function walkSourceFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry.startsWith('.')) continue
    const full = join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) walkSourceFiles(full, out)
    else if (['.ts', '.tsx', '.js', '.jsx'].includes(extname(full))) out.push(full)
  }
  return out
}

function sha256Hex(content) {
  return createHash('sha256').update(content, 'utf8').digest('hex')
}

// Strictly inside baseDir: rejects both sibling escapes ("../x") and baseDir itself.
function isStrictlyInside(baseDir, targetPath) {
  const rel = relative(resolve(baseDir), resolve(targetPath))
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)
}

function assertSafeTargetPath(targetBase, relTarget, label) {
  const baseAbs = resolve(targetBase)
  const destPath = resolve(baseAbs, relTarget)
  if (!isStrictlyInside(baseAbs, destPath)) {
    console.error(`Unsafe ${label} path outside target directory: ${relTarget}`)
    process.exit(1)
  }
  return destPath
}

// Atomic write in the same directory (temp file + rename) avoids half-written JSON/content.
function atomicWriteFileSync(filePath, content) {
  mkdirSync(dirname(filePath), { recursive: true })
  const tmpPath = `${filePath}.tmp-${process.pid}`
  try {
    writeFileSync(tmpPath, content, 'utf8')
    renameSync(tmpPath, filePath)
  } finally {
    if (existsSync(tmpPath)) rmSync(tmpPath, { force: true })
  }
}

function findNearestPackageJson(startDir) {
  let dir = resolve(startDir)
  for (;;) {
    const candidate = join(dir, 'package.json')
    if (existsSync(candidate)) return candidate
    const parent = dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

// Dependency presence check is advisory only (never blocks add/update); any version range
// (workspace:*, file:, semver) counts as declared.
function collectDependencyWarnings(item, targetBase) {
  const deps = item.dependencies ?? []
  const warnings = []
  const pkgPath = findNearestPackageJson(targetBase)
  if (!pkgPath) {
    warnings.push(
      `package.json not found from ${targetBase} upward; could not verify block dependencies: ${deps.join(', ') || '(none)'}`,
    )
    return warnings
  }
  let pkg
  try {
    pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
  } catch (err) {
    warnings.push(`Failed to parse ${pkgPath}: ${err instanceof Error ? err.message : String(err)}`)
    return warnings
  }
  const declared = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ])
  for (const dep of deps) {
    if (!declared.has(dep)) {
      warnings.push(
        `Block "${item.name}" requires dependency "${dep}" which is not declared in ${pkgPath} (dependencies/devDependencies/peerDependencies).`,
      )
    }
  }
  return warnings
}

function lockFilePath(targetBase) {
  return resolve(targetBase, '.wii/registry-lock.json')
}

function baseDirForItem(targetBase, itemName) {
  const baseRoot = resolve(targetBase, '.wii/registry-base')
  const dir = resolve(baseRoot, itemName)
  if (!isStrictlyInside(baseRoot, dir)) {
    console.error(`Unsafe registry block name for snapshot directory: ${itemName}`)
    process.exit(1)
  }
  return dir
}

function baseSnapshotPath(itemBaseDir, relTarget) {
  const snap = resolve(itemBaseDir, relTarget)
  if (!isStrictlyInside(itemBaseDir, snap)) {
    console.error(`Unsafe base snapshot path: ${relTarget}`)
    process.exit(1)
  }
  return snap
}

// Records upstream content into base snapshots and updates this block's lock entry atomically,
// preserving other blocks already recorded in the lock file. No timestamps -> deterministic.
function writeLockAndBase(item, targetBase, itemBaseDir, upstreamByTarget) {
  const filesHash = {}
  for (const file of item.files) {
    const content = upstreamByTarget.get(file.target)
    atomicWriteFileSync(baseSnapshotPath(itemBaseDir, file.target), content)
    filesHash[file.target] = sha256Hex(content)
  }

  const lockPath = lockFilePath(targetBase)
  let lock = { schemaVersion: 1, blocks: {} }
  if (existsSync(lockPath)) {
    try {
      const parsed = JSON.parse(readFileSync(lockPath, 'utf8'))
      if (parsed && parsed.schemaVersion === 1 && parsed.blocks && typeof parsed.blocks === 'object') {
        lock = { schemaVersion: 1, blocks: { ...parsed.blocks } }
      }
    } catch {
      // Corrupt lock file is rebuilt for known blocks rather than crashing after files are written.
    }
  }
  lock.blocks[item.name] = {
    blockName: item.name,
    componentName: item.componentName,
    version: item.version ?? '0.0.0',
    files: filesHash,
  }
  atomicWriteFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`)
}

// Real three-way merge via system git; runs in an isolated temp dir (outside any repo) and
// always removes it. Returns { content, conflictCount } or throws on merge execution errors.
function mergeThreeWay(localText, baseText, upstreamText) {
  const tmpDir = mkdtempSync(join(tmpdir(), 'wii-merge-'))
  try {
    const localFile = join(tmpDir, 'local')
    const baseFile = join(tmpDir, 'base')
    const upstreamFile = join(tmpDir, 'upstream')
    writeFileSync(localFile, localText, 'utf8')
    writeFileSync(baseFile, baseText, 'utf8')
    writeFileSync(upstreamFile, upstreamText, 'utf8')

    const res = spawnSync(
      'git',
      ['-c', 'merge.conflictStyle=merge', 'merge-file', '-p', '-L', 'local', '-L', 'base', '-L', 'upstream', localFile, baseFile, upstreamFile],
      { cwd: tmpDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    )
    if (res.error) throw res.error
    if (res.status === null) throw new Error(`git merge-file terminated by signal ${res.signal}`)
    const stdout = res.stdout ?? ''
    const stderr = (res.stderr ?? '').trim()
    // Line-anchored markers avoid counting literal "<<<<<<<" strings inside source code.
    const conflictCount = (stdout.match(/^<<<<<<< /gm) ?? []).length
    if (res.status === 0 && conflictCount === 0) return { content: stdout, conflictCount: 0 }
    // git merge-file exits with the number of conflict hunks (1..N), so status >= 1 with markers is a conflict.
    if (res.status >= 1 && res.status < 128 && conflictCount > 0) {
      return { content: stdout, conflictCount }
    }
    throw new Error(`git merge-file exited with status ${res.status}${stderr ? `: ${stderr}` : ''}`)
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
}

if (!cmd || cmd === 'help' || cmd === '--help') {
  console.log(`Wii UI CLI
Usage:
  pnpm wii search <query>                   Search components in COMPONENTS.json
  pnpm wii info <Component>                 Inspect component metadata & public props
  pnpm wii list [--family <f>]              List registered components
  pnpm wii add <block> [--target <dir>]     Copy a Registry Block source file (with conflict check)
  pnpm wii diff <block> <local-file>        Compare a local Block file against registry upstream
  pnpm wii theme [--out <file>]             Export a starter Wii UI custom theme CSS override
  pnpm wii audit <dir>                      Audit @wii/ui imports in a source directory
  pnpm wii doctor                           Run docs, WCAG contrast & pure-Node SSR checks
  pnpm wii update <block> [options]         Three-way merge upgrade of an installed Registry Block
Options for add / update:
  --target <dir>  Target base directory (default: current working directory)
  --dry-run       Preview actions without writing files, lock file, or base snapshots
  --json          Print machine-readable JSON to stdout
  --force         add: overwrite existing files; update: overwrite local edits with upstream`)
  process.exit(0)
}

if (cmd === 'search') {
  const q = (rest[0] ?? '').toLowerCase()
  const matches = catalog.components.filter(
    c =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.zhName.toLowerCase().includes(q) ||
      String(c.use ?? '').toLowerCase().includes(q),
  )
  for (const c of matches) {
    console.log(`${c.name} (${c.zhName}) [${c.family}/${c.status}] — ${c.use ?? ''}`)
  }
  console.log(`Matched ${matches.length} / ${catalog.components.length} components.`)
  process.exit(0)
}

if (cmd === 'list') {
  const famIdx = rest.indexOf('--family')
  const family = famIdx !== -1 ? rest[famIdx + 1] : null
  const items = family ? catalog.components.filter(c => c.family === family) : catalog.components
  for (const c of items) {
    console.log(`${c.name}\t${c.zhName}\t${c.family}\t${c.status}`)
  }
  process.exit(0)
}

if (cmd === 'info') {
  const name = rest[0]
  const entry = name ? catalogMap.get(name) : null
  if (!entry) {
    console.error(`Component not found: ${name ?? '(empty)'}`)
    process.exit(1)
  }
  const api = manifest[name]
  console.log(JSON.stringify({ ...entry, import: api?.importSnippet ?? null, propCount: api?.props?.length ?? 0, props: api?.props ?? [] }, null, 2))
  process.exit(0)
}

if (cmd === 'audit') {
  const targetDir = resolve(process.cwd(), rest[0] ?? '.')
  const files = walkSourceFiles(targetDir)
  const issues = []
  let importsFound = 0

  for (const file of files) {
    const src = readFileSync(file, 'utf8')
    for (const match of src.matchAll(/from\s+['"](@wii\/ui\/[^'"]+)['"]/g)) {
      const sub = match[1]
      if (!sub.endsWith('.css')) {
        issues.push(`${file}: deep internal import "${sub}" (prefer "@wii/ui")`)
      }
    }
    for (const match of src.matchAll(/import\s+(?!type\s)\{([^}]+)\}\s+from\s+['"]@wii\/ui['"]/g)) {
      importsFound++
      const names = match[1]
        .split(',')
        .map(s => s.trim())
        .filter(s => s && !s.startsWith('type '))
        .map(s => s.split(/\s+as\s+/)[0]?.trim())
        .filter(Boolean)
      for (const n of names) {
        if (catalogMap.get(n)?.family === 'blocks') {
          issues.push(`${file}: "${n}" is a registry block, not a package export`)
        }
        if (/^[A-Z]/.test(n) && !catalogMap.has(n) && !['UIProvider', 'UIPortal', 'LocaleProvider', 'Slot', 'OverflowTooltip', 'AvatarGroup', 'ChatTranscript', 'FormSubmitError'].includes(n) && !n.endsWith('Props') && !n.endsWith('Option') && !n.endsWith('Item') && !n.endsWith('State') && !n.endsWith('Event') && !n.endsWith('Value') && !n.endsWith('Config') && !n.endsWith('Schema') && !n.endsWith('Messages') && !n.endsWith('Manager')) {
          issues.push(`${file}: uncataloged @wii/ui symbol "${n}"`)
        }
      }
    }
  }

  console.log(`Audited ${files.length} files (${importsFound} @wii/ui import statements). Issues: ${issues.length}`)
  for (const issue of issues) console.log(`  - ${issue}`)
  process.exit(issues.length > 0 ? 1 : 0)
}

if (cmd === 'add') {
  const blockArg = (rest[0] ?? '').toLowerCase()
  const registry = JSON.parse(readFileSync(resolve(root, 'registry/registry.json'), 'utf8'))
  const item = (registry.items ?? []).find(
    i => i.name.toLowerCase() === blockArg || i.componentName.toLowerCase() === blockArg,
  )
  if (!item) {
    console.error(`Registry block not found: ${rest[0] ?? '(empty)'}. Available: ${(registry.items ?? []).map(i => i.name).join(', ')}`)
    process.exit(1)
  }
  const targetIdx = rest.indexOf('--target')
  const targetBase = targetIdx !== -1 && rest[targetIdx + 1] ? resolve(process.cwd(), rest[targetIdx + 1]) : process.cwd()
  const force = rest.includes('--force')
  const dryRun = rest.includes('--dry-run')
  const json = rest.includes('--json')
  const version = item.version ?? '0.0.0'
  const dependencies = item.dependencies ?? []
  const styleImports = item.styleImports ?? []
  const itemBaseDir = baseDirForItem(targetBase, item.name)

  // Validate every target path before reading/writing anything so traversal fails atomically.
  const planned = item.files.map(file => {
    const destPath = assertSafeTargetPath(targetBase, file.target, 'add target')
    const srcPath = resolve(root, file.source)
    if (!existsSync(srcPath)) {
      console.error(`Registry source file missing: ${srcPath}`)
      process.exit(1)
    }
    return { file, srcPath, destPath }
  })
  const warnings = collectDependencyWarnings(item, targetBase)

  if (dryRun) {
    // Dry-run never touches target files, .wii lock, or base snapshots; conflicts are informational (exit 0).
    const files = planned.map(({ file, destPath }) => ({
      target: file.target,
      source: file.source,
      action: !existsSync(destPath) ? 'create' : force ? 'overwrite' : 'conflict',
    }))
    for (const w of warnings) console.error(`Warning: ${w}`)
    if (json) {
      process.stdout.write(`${JSON.stringify({ command: 'add', block: item.name, dryRun: true, target: targetBase, version, dependencies, styleImports, files, warnings }, null, 2)}\n`)
    } else {
      console.log(`Add plan (dry-run): ${item.name} (${item.componentName}) version ${version}`)
      console.log(`Target directory: ${targetBase}`)
      console.log(`Dependencies: ${dependencies.join(', ') || '(none)'}`)
      console.log(`Style imports: ${styleImports.join(', ') || '(none)'}`)
      for (const f of files) console.log(`  ${f.action}: ${f.source} -> ${f.target}`)
    }
    process.exit(0)
  }

  // Preserve historical conflict protection (exit 1 without --force), checked upfront so a
  // multi-file block never half-installs on conflict.
  if (!force) {
    for (const { destPath } of planned) {
      if (existsSync(destPath)) {
        console.error(`Conflict: ${destPath} already exists. Run "pnpm wii diff ${item.name} ${destPath}" or pass --force.`)
        process.exit(1)
      }
    }
  }

  const upstreamByTarget = new Map()
  const filesResult = []
  for (const { file, srcPath, destPath } of planned) {
    const existed = existsSync(destPath)
    const content = readFileSync(srcPath, 'utf8')
    mkdirSync(dirname(destPath), { recursive: true })
    writeFileSync(destPath, content, 'utf8')
    upstreamByTarget.set(file.target, content)
    // Keep legacy console line on stdout (or stderr when stdout is reserved for JSON).
    const message = `Added ${item.componentName} -> ${destPath}`
    if (json) console.error(message)
    else console.log(message)
    filesResult.push({ target: file.target, source: file.source, action: existed ? 'overwrite' : 'create' })
  }
  writeLockAndBase(item, targetBase, itemBaseDir, upstreamByTarget)
  for (const w of warnings) console.error(`Warning: ${w}`)
  if (json) {
    process.stdout.write(`${JSON.stringify({ command: 'add', block: item.name, dryRun: false, target: targetBase, version, dependencies, styleImports, files: filesResult, warnings }, null, 2)}\n`)
  }
  process.exit(0)
}

if (cmd === 'update') {
  const blockArg = (rest[0] ?? '').toLowerCase()
  const registry = JSON.parse(readFileSync(resolve(root, 'registry/registry.json'), 'utf8'))
  const item = (registry.items ?? []).find(
    i => i.name.toLowerCase() === blockArg || i.componentName.toLowerCase() === blockArg,
  )
  if (!item) {
    console.error(`Registry block not found: ${rest[0] ?? '(empty)'}. Available: ${(registry.items ?? []).map(i => i.name).join(', ')}`)
    process.exit(1)
  }
  const targetIdx = rest.indexOf('--target')
  const targetBase = targetIdx !== -1 && rest[targetIdx + 1] ? resolve(process.cwd(), rest[targetIdx + 1]) : process.cwd()
  const force = rest.includes('--force')
  const dryRun = rest.includes('--dry-run')
  const json = rest.includes('--json')
  const version = item.version ?? '0.0.0'
  const itemBaseDir = baseDirForItem(targetBase, item.name)
  const warnings = collectDependencyWarnings(item, targetBase)

  // Phase 1: compute the entire merge plan in memory (no target/lock/base writes here).
  const plans = item.files.map(file => {
    const destPath = assertSafeTargetPath(targetBase, file.target, 'update target')
    const srcPath = resolve(root, file.source)
    if (!existsSync(srcPath)) {
      console.error(`Registry source file missing: ${srcPath}`)
      process.exit(1)
    }
    const snapPath = baseSnapshotPath(itemBaseDir, file.target)
    const upstream = readFileSync(srcPath, 'utf8')
    const localExists = existsSync(destPath)
    const local = localExists ? readFileSync(destPath, 'utf8') : null
    const base = existsSync(snapPath) ? readFileSync(snapPath, 'utf8') : null

    let action
    let writeContent = null
    let conflictCount = 0
    let preview
    let reason

    if (!localExists) {
      action = force ? 'forced' : 'updated'
      writeContent = upstream
      if (dryRun) preview = upstream
    } else if (local === upstream) {
      action = 'up-to-date'
    } else if (force) {
      action = 'forced'
      writeContent = upstream
      if (dryRun) preview = upstream
      warnings.push(`Local changes in ${file.target} were explicitly overwritten by upstream because --force was passed.`)
    } else if (base === null) {
      // Legacy installs without a baseline snapshot cannot be three-way merged safely.
      action = 'needs-baseline'
      reason = 'No baseline snapshot recorded; refusing to overwrite local file without --force.'
      warnings.push(
        `No baseline snapshot for ${file.target}. Re-run "pnpm wii add ${item.name}" to record a baseline (without overwriting: move/remove the local copy first), or run "pnpm wii update ${item.name} --force" to explicitly overwrite with upstream.`,
      )
    } else if (upstream === base) {
      action = 'up-to-date-local'
    } else if (local === base) {
      action = 'updated'
      writeContent = upstream
      if (dryRun) preview = upstream
    } else {
      let merged
      try {
        merged = mergeThreeWay(local, base, upstream)
      } catch (err) {
        console.error(`git merge-file failed for ${file.target}: ${err instanceof Error ? err.message : String(err)}`)
        process.exit(1)
      }
      if (merged.conflictCount > 0) {
        action = 'conflict'
        conflictCount = merged.conflictCount
        preview = merged.content
      } else {
        action = 'merged'
        writeContent = merged.content
        preview = merged.content
      }
    }

    return { file, destPath, action, writeContent, upstream, conflictCount, preview, reason }
  })

  const conflicts = plans.reduce((sum, p) => sum + p.conflictCount, 0)
  const hasConflict = plans.some(p => p.action === 'conflict')
  const hasNeedsBaseline = plans.some(p => p.action === 'needs-baseline')
  const blocked = hasConflict || hasNeedsBaseline

  // Phase 2: transactional write — if ANY file conflicts or lacks a baseline, nothing is written
  // (no target files, no lock update, no base snapshot change). Dry-run never writes either.
  if (!dryRun && !blocked) {
    const upstreamByTarget = new Map()
    for (const p of plans) {
      upstreamByTarget.set(p.file.target, p.upstream)
      if (p.writeContent !== null) {
        mkdirSync(dirname(p.destPath), { recursive: true })
        writeFileSync(p.destPath, p.writeContent, 'utf8')
      }
    }
    writeLockAndBase(item, targetBase, itemBaseDir, upstreamByTarget)
  }

  const filesOut = plans.map(p => {
    const entry = { target: p.file.target, action: p.action }
    if (p.action === 'conflict') {
      entry.conflictCount = p.conflictCount
      entry.preview = p.preview
    } else if (p.preview !== undefined) {
      entry.preview = p.preview
    }
    if (p.reason !== undefined) entry.reason = p.reason
    return entry
  })

  // Human-readable diagnostics go to stderr in JSON mode so stdout stays parseable JSON.
  for (const p of plans) {
    if (p.action === 'conflict') {
      console.error(`Conflict in ${p.destPath}: ${p.conflictCount} conflict block(s). Target file and lock/base were not modified.`)
      console.error(
        `  Recovery: run "pnpm wii update ${item.name} --dry-run" to preview conflict markers, resolve the conflicts manually and re-run, or pass --force to overwrite local changes with upstream.`,
      )
    } else if (p.action === 'needs-baseline') {
      console.error(`Needs baseline for ${p.destPath}: local file and lock/base were not modified.`)
    }
  }
  for (const w of warnings) console.error(`Warning: ${w}`)

  if (json) {
    process.stdout.write(`${JSON.stringify({ command: 'update', block: item.name, dryRun, target: targetBase, files: filesOut, conflicts, warnings }, null, 2)}\n`)
  } else {
    console.log(`Update ${item.name} (${item.componentName}) version ${version} -> ${targetBase}${dryRun ? ' [dry-run]' : ''}`)
    for (const f of filesOut) {
      const extra = f.conflictCount !== undefined ? ` (conflicts: ${f.conflictCount})` : ''
      console.log(`  ${f.action}: ${f.target}${extra}`)
    }
    console.log(`Conflicts: ${conflicts}`)
  }

  // Exit matrix: dry-run always 0 (previewable); non-dry-run returns 1 on conflict or needs-baseline.
  process.exit(dryRun || !blocked ? 0 : 1)
}

if (cmd === 'diff') {
  const blockArg = (rest[0] ?? '').toLowerCase()
  const localFile = rest[1] ? resolve(process.cwd(), rest[1]) : null
  const registry = JSON.parse(readFileSync(resolve(root, 'registry/registry.json'), 'utf8'))
  const item = (registry.items ?? []).find(
    i => i.name.toLowerCase() === blockArg || i.componentName.toLowerCase() === blockArg,
  )
  if (!item || !localFile || !existsSync(localFile)) {
    console.error('Usage: pnpm wii diff <block-name> <existing-local-file>')
    process.exit(1)
  }
  const upstream = readFileSync(resolve(root, item.files[0].source), 'utf8').split('\n')
  const local = readFileSync(localFile, 'utf8').split('\n')
  let diffs = 0
  const maxLen = Math.max(upstream.length, local.length)
  for (let i = 0; i < maxLen; i++) {
    if (upstream[i] !== local[i]) {
      diffs++
      if (local[i] !== undefined) console.log(`- L${i + 1}: ${local[i]}`)
      if (upstream[i] !== undefined) console.log(`+ L${i + 1}: ${upstream[i]}`)
    }
  }
  console.log(diffs === 0 ? `No differences with registry block "${item.name}".` : `Total differing lines: ${diffs}`)
  process.exit(0)
}

if (cmd === 'theme') {
  const template = `/* Custom Wii UI Theme Override */
[data-wii] {
  --wii-primary: light-dark(#0b7f63, #46d6aa);
  --wii-radius-control: 10px;
  --wii-radius-container: 14px;
}
`
  const outIdx = rest.indexOf('--out')
  if (outIdx !== -1 && rest[outIdx + 1]) {
    const outPath = resolve(process.cwd(), rest[outIdx + 1])
    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, template, 'utf8')
    console.log(`Wrote starter theme override to ${outPath}`)
  } else {
    process.stdout.write(template)
  }
  process.exit(0)
}

if (cmd === 'doctor') {
  execFileSync(process.execPath, [resolve(root, 'scripts/check-docs.mjs')], { stdio: 'inherit' })
  execFileSync(process.execPath, [resolve(root, 'scripts/check-contrast.mjs')], { stdio: 'inherit' })
  execFileSync(process.execPath, [resolve(root, 'scripts/verify-ssr.mjs')], { stdio: 'inherit' })
  console.log('Doctor checks passed.')
  process.exit(0)
}

console.error(`Unknown command: ${cmd}`)
process.exit(1)
