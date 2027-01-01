import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildBaselineSnapshot, compareApiSnapshots } from './api-compat-lib.mjs'

const rootDir = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)

function argValue(flag) {
  const idx = args.indexOf(flag)
  return idx !== -1 ? args[idx + 1] : undefined
}

const manifestPath = resolve(argValue('--manifest') ?? resolve(rootDir, 'apps/playground/src/api-manifest.json'))
const baselinePath = resolve(argValue('--baseline') ?? resolve(rootDir, 'scripts/api-baseline.json'))
const updateBaseline = args.includes('--update-baseline')

if (!existsSync(manifestPath)) {
  console.error(`API manifest not found: ${manifestPath}. Run pnpm build:ui first.`)
  process.exit(1)
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const snapshot = buildBaselineSnapshot(manifest)

if (updateBaseline) {
  writeFileSync(baselinePath, JSON.stringify(snapshot, null, 2) + '\n', 'utf8')
  console.log(`Updated API baseline: ${baselinePath} (${Object.keys(snapshot.components).length} components)`)
  process.exit(0)
}

if (!existsSync(baselinePath)) {
  console.error(`API baseline missing: ${baselinePath}. Generate it once with node scripts/check-api-compat.mjs --update-baseline`)
  process.exit(1)
}

const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
const report = compareApiSnapshots(baseline, snapshot)

if (report.breaking.length > 0) {
  console.error(`API compatibility check FAILED: ${report.breaking.length} breaking change(s):`)
  for (const item of report.breaking) {
    console.error(`  [${item.code}] ${item.detail}`)
  }
}

if (report.warnings.length > 0) {
  console.warn(`API compatibility warnings (${report.warnings.length}):`)
  for (const item of report.warnings) console.warn(`  [${item.code}] ${item.detail}`)
}

console.log(
  `API compatibility: ${Object.keys(snapshot.components).length} components checked; ` +
    `${report.breaking.length} breaking, ${report.warnings.length} warning(s), ${report.additions.length} non-breaking addition(s).`,
)

if (report.breaking.length > 0) {
  console.error('若这是有意的不兼容变更，请提供迁移说明并在确认后执行 node scripts/check-api-compat.mjs --update-baseline 更新基线。')
  process.exit(1)
}

// i18n behavior contract: only zh-CN is bundled by default; other catalogs
// must be passed explicitly and stay key-complete.
const { resolveLocaleMessages, zhCNMessages } = await import(
  pathToFileURL(resolve(rootDir, 'packages/ui/dist/components/locale.js')).href
)
const { enUS } = await import(pathToFileURL(resolve(rootDir, 'packages/ui/dist/locales/en-US.js')).href)
assert.deepEqual(Object.keys(enUS).sort(), Object.keys(zhCNMessages).sort())
assert.equal(resolveLocaleMessages('en-US').close, '关闭')
assert.equal(resolveLocaleMessages('en-US', enUS).close, 'Close')
console.log('i18n behavior contract: default zh-CN fallback and explicit en-US bundle verified.')
