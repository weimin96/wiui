import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const root = fileURLToPath(new URL('../', import.meta.url))
const packages = ['packages/tokens', 'packages/interaction', 'packages/ui', 'packages/cli']
const catalog = JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8'))
const registry = JSON.parse(readFileSync(resolve(root, 'registry/registry.json'), 'utf8'))
const blockNames = new Set(registry.items.map(item => item.componentName))

const kebab = name =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()

const versions = new Set()
let entryCount = 0
let styleCount = 0
for (const dir of packages) {
  const pkgPath = resolve(root, dir, 'package.json')
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
  assert.equal(pkg.private, undefined, `${pkg.name} must be publishable`)
  assert.equal(pkg.publishConfig?.access, 'public', `${pkg.name} must publish with public access`)
  assert.equal(pkg.license, 'Apache-2.0', `${pkg.name} must declare its license`)
  assert(pkg.repository?.url, `${pkg.name} must declare its repository`)
  versions.add(pkg.version)

  for (const file of ['README.md', 'LICENSE', 'NOTICE']) {
    assert(existsSync(resolve(root, dir, file)), `${pkg.name} missing ${file}`)
    assert(pkg.files.includes(file), `${pkg.name} files must include ${file}`)
  }
  for (const [key, target] of Object.entries(pkg.exports ?? {})) {
    assert(!key.includes('wii-source'), `${pkg.name} still exposes internal condition`)
    const targets = typeof target === 'string' ? [target] : Object.values(target)
    assert(typeof target === 'string' || !('wii-source' in target), `${pkg.name} ${key} still exposes wii-source`)
    for (const file of targets) {
      assert(!file.includes('/src/'), `${pkg.name} ${key} points at unpublished source: ${file}`)
      assert(existsSync(resolve(root, dir, file)), `${pkg.name} ${key} target missing: ${file}`)
    }
  }
}

assert.equal(versions.size, 1, `Fixed release group versions diverged: ${[...versions].join(', ')}`)
const [version] = versions

const uiDir = resolve(root, 'packages/ui')
const uiPkg = JSON.parse(readFileSync(resolve(uiDir, 'package.json'), 'utf8'))
for (const entry of catalog.components) {
  if (blockNames.has(entry.name)) continue
  const id = kebab(entry.name)
  const key = `./${id}`
  assert(uiPkg.exports[key], `Missing component entry export ${key}`)
  assert(existsSync(resolve(uiDir, `dist/entries/${id}.js`)), `Missing built entry ${id}.js`)
  assert(existsSync(resolve(uiDir, `dist/entries/${id}.d.ts`)), `Missing built entry ${id}.d.ts`)
  entryCount++
  const styleKey = `./styles/${id}.css`
  const fallbackKey = `./styles/components/${id}.css`
  assert(uiPkg.exports[styleKey] || uiPkg.exports[fallbackKey], `Missing component style export for ${id}`)
  const styleTarget = uiPkg.exports[styleKey] ?? uiPkg.exports[fallbackKey]
  assert(existsSync(resolve(uiDir, styleTarget)), `Missing component style file for ${id}`)
  styleCount++
}
for (const tag of ['zh-CN', 'en-US', 'ja-JP', 'ar-SA']) {
  const key = `./locale/${tag}`
  assert(uiPkg.exports[key], `Missing locale export ${key}`)
  assert(existsSync(resolve(uiDir, `dist/locales/${tag}.js`)), `Missing built locale ${tag}.js`)
  assert(existsSync(resolve(uiDir, `dist/locales/${tag}.d.ts`)), `Missing built locale ${tag}.d.ts`)
}

// Base is an explicitly documented foundation entry, not a synonym for the
// full stylesheet. Check its real local @import graph against the foundational
// control/feedback contract so extracted primitives cannot silently disappear.
function localStyleGraph(entry, seen = new Set()) {
  if (seen.has(entry)) return ''
  seen.add(entry)
  const source = readFileSync(entry, 'utf8')
  const imports = [...source.matchAll(/@import\s+["'](\.[^"']+)["']/g)]
  return [source, ...imports.map(([, target]) => localStyleGraph(resolve(dirname(entry), target), seen))].join('\n')
}
const baseStyle = localStyleGraph(resolve(uiDir, uiPkg.exports['./styles/base.css']))
const fullStyle = localStyleGraph(resolve(uiDir, uiPkg.exports['./styles.css']))
const foundationalStyles = {
  button: ['.wii-button'],
  input: ['.wii-input'],
  badge: ['.wii-badge'],
  progress: ['.wii-progress-track', '.wii-progress-fill'],
  spinner: ['.wii-spinner'],
  'progress-ring': ['.wii-progress-ring-track', '.wii-progress-ring-value', '@keyframes wii-ring-spin'],
}
for (const [id, markers] of Object.entries(foundationalStyles)) {
  const componentCss = readFileSync(resolve(uiDir, uiPkg.exports[`./styles/${id}.css`]), 'utf8')
  for (const marker of markers) {
    assert(baseStyle.includes(marker), `Base style is missing foundational ${id} rule: ${marker}`)
    assert(fullStyle.includes(marker), `Full style is missing ${id} rule: ${marker}`)
    assert(componentCss.includes(marker), `Independent ${id} style is missing rule: ${marker}`)
  }
}

// The component entry must stay a thin re-export, and the per-component CSS
// must be small enough to be a real on-demand option.
const buttonStyle = readFileSync(resolve(uiDir, uiPkg.exports['./styles/button.css']), 'utf8')
assert(buttonStyle.includes('.wii-button'), 'Button CSS must contain Button rules')
const buttonCssGzip = gzipSync(buttonStyle).length
assert(buttonCssGzip <= 6000, `Button CSS gzip budget exceeded: ${buttonCssGzip}`)
for (const id of ['async-button', 'chat-composer']) {
  const componentStyle = readFileSync(resolve(uiDir, uiPkg.exports[`./styles/${id}.css`]), 'utf8')
  assert(componentStyle.includes('.wii-button'), `${id} CSS must include its Button dependency`)
  assert(componentStyle.includes(`.wii-${id}`), `${id} CSS must include its own rules`)
}

console.log(
  `Publish manifest OK: v${version}, ${entryCount} component entries, ${styleCount} component CSS entries, Button CSS ${buttonCssGzip} B gzip`,
)
