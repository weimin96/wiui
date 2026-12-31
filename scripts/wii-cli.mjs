import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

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
  pnpm wii doctor                           Run docs, WCAG contrast & pure-Node SSR checks`)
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

  for (const file of item.files) {
    const srcPath = resolve(root, file.source)
    const destPath = resolve(targetBase, file.target)
    if (existsSync(destPath) && !force) {
      console.error(`Conflict: ${destPath} already exists. Run "pnpm wii diff ${item.name} ${destPath}" or pass --force.`)
      process.exit(1)
    }
    mkdirSync(dirname(destPath), { recursive: true })
    copyFileSync(srcPath, destPath)
    console.log(`Added ${item.componentName} -> ${destPath}`)
  }
  process.exit(0)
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
