#!/usr/bin/env node
/**
 * Verifies consistency across:
 *  1. COMPONENTS.json counts (total, components, blocks, stable, beta)
 *  2. README.md & README.en.md catalog statistics
 *  3. Monorepo publishable package versions (@weimin96/wiui, wiui-interaction, wiui-tokens, wiui-cli)
 *  4. Bundled CLI/MCP data snapshot when present (packages/cli/data/components.json)
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'))
}

const catalog = readJson('COMPONENTS.json')
const entries = Array.isArray(catalog.components) ? catalog.components : []
const total = entries.length
const blocks = entries.filter(c => c.family === 'blocks').length
const components = total - blocks
const stable = entries.filter(c => c.status === 'stable').length
const beta = entries.filter(c => c.status === 'beta').length

const errors = []

// 1. README.md check
const readmeZh = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')
const expectedZh = `${total} 项组件与 Registry Blocks（${components} 个组件 + ${blocks} 个旗舰页面模板）`
if (!readmeZh.includes(expectedZh)) {
  errors.push(`README.md catalog count mismatch: expected "${expectedZh}"`)
}
if (!readmeZh.includes(`**${stable} 项**`)) {
  errors.push(`README.md stable count mismatch: expected "**${stable} 项**"`)
}
if (!readmeZh.includes(`**${beta} 项**`)) {
  errors.push(`README.md beta count mismatch: expected "**${beta} 项**"`)
}

// 2. README.en.md check
const readmeEn = fs.readFileSync(path.join(ROOT, 'README.en.md'), 'utf8')
const expectedEn = `${total} total entries: ${components} components + ${blocks} flagship Registry Blocks`
if (!readmeEn.includes(expectedEn)) {
  errors.push(`README.en.md catalog count mismatch: expected "${expectedEn}"`)
}

// 3. Publishable package version parity
const pkgPaths = [
  'packages/ui/package.json',
  'packages/interaction/package.json',
  'packages/tokens/package.json',
  'packages/cli/package.json',
]
const versions = pkgPaths.map(p => ({ path: p, version: readJson(p).version }))
const uniqueVersions = new Set(versions.map(v => v.version))
if (uniqueVersions.size !== 1) {
  errors.push(
    `Publishable package version mismatch: ${versions.map(v => `${v.path}=${v.version}`).join(', ')}`,
  )
}

// 4. CLI/MCP bundled catalog parity (if built)
const cliCatalogPath = path.join(ROOT, 'packages/cli/data/components.json')
if (fs.existsSync(cliCatalogPath)) {
  const cliCatalog = JSON.parse(fs.readFileSync(cliCatalogPath, 'utf8'))
  const cliCount = Array.isArray(cliCatalog.components) ? cliCatalog.components.length : 0
  if (cliCount !== total) {
    errors.push(
      `packages/cli/data/components.json count (${cliCount}) != COMPONENTS.json (${total}); run "pnpm --filter @weimin96/wiui-cli build"`,
    )
  }
}

if (errors.length > 0) {
  console.error('Docs/MCP sync check FAILED:')
  for (const err of errors) console.error(`  - ${err}`)
  process.exit(1)
}

console.log(
  `Docs/MCP sync check PASSED: ${total} entries (${components} components + ${blocks} blocks; ${stable} stable, ${beta} beta), 4 packages aligned at ${versions[0]?.version}.`,
)
