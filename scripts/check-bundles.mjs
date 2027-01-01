import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { resolve, sep } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const rootDir = fileURLToPath(new URL('../', import.meta.url))
const pkg = JSON.parse(readFileSync(new URL('../packages/ui/package.json', import.meta.url)))
const sizes = {}
const edges = {}
async function measure(name, source) {
  const input = resolve(rootDir, 'scripts/consumer-entry.js')
  const { output } = await build({
    root: rootDir,
    configFile: false, logLevel: 'error',
    plugins: [{
      name: 'consumer-entry',
      resolveId: id => id === input ? id : null,
      load: id => id === input ? source : null,
    }],
    build: {
      write: false,
      rollupOptions: {
        input, external: [/^react(\/|$)/, /^react-dom(\/|$)/],
        preserveEntrySignatures: 'strict',
      },
    },
  })
  const isCss = name.endsWith('.css')
  const files = output.filter(f => isCss ? f.fileName.endsWith('.css') : f.type === 'chunk')
  assert(files.length, 'Empty bundle: ' + name)
  sizes[name] = files.reduce((size, f) => size + gzipSync(isCss ? f.source : f.code).length, 0)
  if (!isCss) {
    edges[name] = files.flatMap(file => Object.entries(file.modules)
      .filter(([, m]) => m.renderedLength > 0)
      .map(([id]) => id.replace(rootDir.endsWith(sep) ? rootDir : rootDir + sep, '')))
  }
}
const domainStyles = [
  './styles.css',
  './styles/base.css',
  './styles/forms.css',
  './styles/data.css',
  './styles/workspace.css',
  './styles/ai.css',
  './styles/motion.css',
  './styles/rtl.css',
  './styles/a11y.css',
]
const componentStyleSamples = [
  './styles/button.css',
  './styles/async-button.css',
  './styles/input.css',
  './styles/dialog.css',
  './styles/data-table.css',
  './styles/chat-composer.css',
]
for (const path of [...domainStyles, ...componentStyleSamples]) {
  assert(path in pkg.exports, `Missing style export ${path}`)
  await measure(path, `import '@weimin96/wiui${path.slice(1)}'`)
}
const jsCases = {
  Button: `export { Button } from '@weimin96/wiui'`,
  UIProvider: `export { UIProvider } from '@weimin96/wiui'`,
  'Button+UIProvider': `export { Button, UIProvider } from '@weimin96/wiui'`,
  Dialog: `export { Dialog } from '@weimin96/wiui'`,
  DataTable: `export { DataTable } from '@weimin96/wiui'`,
  Workspace: `export { Workspace } from '@weimin96/wiui'`,
  ChatComposer: `export { ChatComposer } from '@weimin96/wiui'`,
  'Button/entry': `export { Button } from '@weimin96/wiui/button'`,
}
for (const [name, source] of Object.entries(jsCases)) await measure(name, source)
console.table(sizes)
console.log('Included JS modules', edges)

const baselinePath = fileURLToPath(new URL('./bundle-baseline.json', import.meta.url))
if (process.argv.includes('--update-baseline')) {
  const prev = JSON.parse(readFileSync(baselinePath, 'utf8'))
  console.warn('Updating bundle baseline after local measurement. Review deltas explicitly:')
  for (const [name, bytes] of Object.entries(sizes)) {
    const before = prev.sizes[name]
    const deltaPct = before ? (((bytes - before) / before) * 100).toFixed(2) : 'n/a'
    console.warn(`  ${name}: ${before ?? '(new)'} -> ${bytes} (${deltaPct}%)`)
  }
  writeFileSync(baselinePath, JSON.stringify({ sizes, edges }, null, 2) + '\n', 'utf8')
  process.exit(0)
}

// Gzip bytes, React external. Review new dependencies explicitly even if total size falls.
const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
assert.deepEqual(Object.keys(sizes).sort(), Object.keys(baseline.sizes).sort())
for (const [name, bytes] of Object.entries(sizes)) {
  const limit = Math.ceil(baseline.sizes[name] * 1.1)
  assert(bytes <= limit, name + ' exceeds gzip budget ' + limit)
}
for (const [name, ids] of Object.entries(edges)) {
  const added = ids.filter(id => !baseline.edges[name].includes(id))
  assert.deepEqual(added, [], name + ' includes new modules: ' + added.join(', '))
}
