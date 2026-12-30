import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const catalog = JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8'))
const registry = JSON.parse(readFileSync(resolve(root, 'registry/registry.json'), 'utf8'))
const uiDts = readFileSync(resolve(root, 'packages/ui/dist/index.d.ts'), 'utf8')

// Parse exported runtime symbols from packages/ui/dist/index.d.ts
const exportedSymbols = new Set()
for (const match of uiDts.matchAll(/export\s*\{([\s\S]*?)\}\s*from/g)) {
  for (const part of match[1].split(',')) {
    const cleaned = part.trim()
    if (!cleaned || cleaned.startsWith('type ')) continue
    const symbol = cleaned.includes(' as ') ? cleaned.split(' as ')[1].trim() : cleaned
    exportedSymbols.add(symbol)
  }
}

const registryBlocks = new Set(registry.items.map(i => i.componentName))

let verifiedUi = 0
let verifiedBlocks = 0
let plannedCount = 0

for (const entry of catalog.components) {
  if (entry.status === 'planned') {
    plannedCount += 1
    assert(
      !exportedSymbols.has(entry.name),
      `Catalog drift: "${entry.name}" is marked planned in COMPONENTS.json but exported in @wii/ui/dist/index.d.ts`,
    )
    continue
  }

  if (entry.family === 'blocks') {
    assert(
      registryBlocks.has(entry.name),
      `Catalog drift: block "${entry.name}" (${entry.status}) is missing from registry/registry.json`,
    )
    verifiedBlocks += 1
  } else {
    assert(
      exportedSymbols.has(entry.name),
      `Catalog drift: "${entry.name}" (${entry.status}) is missing from packages/ui/dist/index.d.ts`,
    )
    verifiedUi += 1
  }
}

console.log(
  `Catalog-vs-types check PASSED: ${verifiedUi} @wii/ui exports, ${verifiedBlocks} registry blocks, ${plannedCount} planned`,
)
