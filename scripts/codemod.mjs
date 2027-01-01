import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const CODEMOD_RULES = [
  {
    id: 'v1-ai-explicit-completion',
    description: 'Add explicit completionPolicy to createAIStreamRuntime({...}) calls lacking one.',
    transform(source) {
      let count = 0
      const output = source.replace(
        /createAIStreamRuntime\(\{\s*(?![^}]*\bcompletionPolicy\b)/g,
        match => {
          count += 1
          return `${match}completionPolicy: 'explicit', `
        },
      )
      return { output, changes: count }
    },
  },
  {
    id: 'v1-form-keep-dirty',
    description: 'Upgrade /* @wiui-refresh */ form.reset(data) calls to preserve dirty fields.',
    transform(source) {
      let count = 0
      const output = source.replace(
        /\/\*\s*@wiui-refresh\s*\*\/\s*([a-zA-Z_$][\w$]*)\.reset\(([^,)]+)\)/g,
        (_full, formVar, arg) => {
          count += 1
          return `${formVar}.reset(${arg.trim()}, { keepDirtyValues: true })`
        },
      )
      return { output, changes: count }
    },
  },
  {
    id: 'v1-layer-panel-token',
    description: 'Upgrade bare var(--wii-surface-subtle) to semantic var(--wii-layer-panel, var(--wii-surface-subtle)).',
    transform(source) {
      let count = 0
      const output = source.replace(
        /(?<!var\(--wii-layer-panel,\s*)var\(--wii-surface-subtle\)/g,
        () => {
          count += 1
          return 'var(--wii-layer-panel, var(--wii-surface-subtle))'
        },
      )
      return { output, changes: count }
    },
  },
]

const ALLOWED_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css'])

function collectFiles(targets) {
  const files = []
  const visit = p => {
    const abs = resolve(p)
    const st = statSync(abs)
    if (st.isDirectory()) {
      for (const entry of readdirSync(abs)) {
        if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue
        visit(resolve(abs, entry))
      }
    } else if (ALLOWED_EXTS.has(extname(abs))) {
      files.push(abs)
    }
  }
  for (const t of targets) visit(t)
  return files
}

export function runCodemod({ targets = [], rule = 'all', write = false }) {
  const activeRules =
    rule === 'all' ? CODEMOD_RULES : CODEMOD_RULES.filter(r => r.id === rule)
  if (activeRules.length === 0) {
    throw new Error(`Unknown codemod rule: ${rule}`)
  }
  const files = collectFiles(targets)
  const report = []

  for (const file of files) {
    const original = readFileSync(file, 'utf8')
    let current = original
    const appliedRules = []
    let totalChanges = 0

    for (const r of activeRules) {
      const res = r.transform(current)
      if (res.changes > 0) {
        current = res.output
        totalChanges += res.changes
        appliedRules.push({ rule: r.id, changes: res.changes })
      }
    }

    if (totalChanges > 0) {
      if (write) writeFileSync(file, current, 'utf8')
      report.push({ file, changes: totalChanges, rules: appliedRules, written: write })
    }
  }

  return {
    scannedFiles: files.length,
    modifiedFiles: report.length,
    write,
    results: report,
  }
}

const isCli =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (isCli) {
  const args = process.argv.slice(2)
  const asJson = args.includes('--json')
  if (args.includes('--list')) {
    const list = CODEMOD_RULES.map(r => ({ id: r.id, description: r.description }))
    console.log(asJson ? JSON.stringify(list, null, 2) : list.map(r => `${r.id}: ${r.description}`).join('\n'))
    process.exit(0)
  }

  const write = args.includes('--write')
  const ruleIdx = args.indexOf('--rule')
  const rule = ruleIdx !== -1 ? (args[ruleIdx + 1] ?? 'all') : 'all'
  const targets = args.filter((a, i) => !a.startsWith('--') && (ruleIdx === -1 || i !== ruleIdx + 1))

  if (targets.length === 0) {
    console.error('Usage: node scripts/codemod.mjs [--list] [--rule <id|all>] [--write] [--json] <path...>')
    process.exit(1)
  }

  const summary = runCodemod({ targets, rule, write })
  if (asJson) {
    console.log(JSON.stringify(summary, null, 2))
  } else {
    console.log(
      `WiUI codemod (${write ? 'write' : 'dry-run'}): scanned ${summary.scannedFiles} file(s), ${summary.modifiedFiles} file(s) with changes.`,
    )
    for (const item of summary.results) {
      console.log(`  - ${item.file}: ${item.changes} change(s)`)
    }
  }
}
