import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const registryPath = resolve(root, 'registry/registry.json')
const registry = JSON.parse(readFileSync(registryPath, 'utf8'))

assert.equal(registry.schemaVersion, 1)
assert(Array.isArray(registry.items) && registry.items.length > 0)

function buildSimpleDiff(currentContent, incomingContent) {
  const oldLines = currentContent.split('\n')
  const newLines = incomingContent.split('\n')
  const max = Math.max(oldLines.length, newLines.length)
  const diff = []
  for (let i = 0; i < max; i += 1) {
    if (oldLines[i] !== newLines[i]) {
      if (oldLines[i] !== undefined) diff.push(`- ${i + 1}: ${oldLines[i]}`)
      if (newLines[i] !== undefined) diff.push(`+ ${i + 1}: ${newLines[i]}`)
    }
  }
  return diff.join('\n')
}

export function previewRegistryItem(item, hostRoot) {
  const results = []
  for (const file of item.files) {
    const srcPath = resolve(root, file.source)
    assert(existsSync(srcPath), `Missing registry source: ${file.source}`)
    const incoming = readFileSync(srcPath, 'utf8')
    const targetPath = resolve(hostRoot, file.target)

    if (!existsSync(targetPath)) {
      results.push({ target: file.target, status: 'create', diff: '' })
      continue
    }

    const existing = readFileSync(targetPath, 'utf8')
    if (existing === incoming) {
      results.push({ target: file.target, status: 'unchanged', diff: '' })
      continue
    }

    // Never silently overwrite host modifications; write incoming copy to .wii-incoming
    const incomingPreviewPath = `${targetPath}.wii-incoming`
    writeFileSync(incomingPreviewPath, incoming, 'utf8')
    results.push({
      target: file.target,
      status: 'conflict',
      incomingPreviewPath,
      diff: buildSimpleDiff(existing, incoming),
    })
  }
  return results
}

// Validate every registry entry & enforce public-package-only imports
for (const item of registry.items) {
  assert(item.name && item.componentName && item.version && item.migration, `Invalid registry item: ${item.name}`)
  assert(item.dependencies.includes('@weimin96/wiui'), `${item.name} must depend on @weimin96/wiui`)
  assert(item.styleImports.includes('@weimin96/wiui/styles.css'), `${item.name} must declare @weimin96/wiui/styles.css`)
  for (const file of item.files) {
    const srcPath = resolve(root, file.source)
    assert(existsSync(srcPath), `Missing block file: ${file.source}`)
    const content = readFileSync(srcPath, 'utf8')
    const imports = Array.from(content.matchAll(/from\s+['"]([^'"]+)['"]/g)).map(m => m[1])
    for (const spec of imports) {
      assert(
        spec === 'react' || spec === '@weimin96/wiui',
        `Block ${item.name} must only import public packages (found ${spec})`,
      )
    }
  }
}

// Run non-destructive preview + conflict detection self-test in temp host directory
const tempHost = mkdtempSync(join(tmpdir(), 'wii-registry-host-'))
try {
  const sample = registry.items[0]
  const createPreview = previewRegistryItem(sample, tempHost)
  assert.equal(createPreview[0].status, 'create')

  // Simulate host installing then customizing the file
  const targetAbs = resolve(tempHost, sample.files[0].target)
  mkdirSync(dirname(targetAbs), { recursive: true })
  const hostCustom = `${readFileSync(resolve(root, sample.files[0].source), 'utf8')}\n// host-custom-change\n`
  writeFileSync(targetAbs, hostCustom, 'utf8')

  const conflictPreview = previewRegistryItem(sample, tempHost)
  assert.equal(conflictPreview[0].status, 'conflict')
  assert(conflictPreview[0].diff.includes('host-custom-change'))
  // Assert host file was NOT silently overwritten
  assert.equal(readFileSync(targetAbs, 'utf8'), hostCustom)
  assert(existsSync(conflictPreview[0].incomingPreviewPath))

  console.log(`Registry verification PASSED: ${registry.items.length} blocks, conflict protection verified`)
} finally {
  rmSync(tempHost, { recursive: true, force: true })
}
