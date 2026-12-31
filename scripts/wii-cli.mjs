import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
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
  pnpm wii search <query>       Search components in COMPONENTS.json
  pnpm wii info <Component>     Inspect component metadata & public props
  pnpm wii list [--family <f>]  List registered components
  pnpm wii audit <dir>          Audit @wii/ui imports in a source directory
  pnpm wii doctor               Run docs & WCAG contrast health checks`)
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
  console.log(JSON.stringify({ ...entry, import: `import { ${entry.name} } from '@wii/ui'`, propCount: api?.props?.length ?? 0, props: api?.props ?? [] }, null, 2))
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

if (cmd === 'doctor') {
  execFileSync(process.execPath, [resolve(root, 'scripts/check-docs.mjs')], { stdio: 'inherit' })
  execFileSync(process.execPath, [resolve(root, 'scripts/check-contrast.mjs')], { stdio: 'inherit' })
  console.log('Doctor checks passed.')
  process.exit(0)
}

console.error(`Unknown command: ${cmd}`)
process.exit(1)
