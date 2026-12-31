import {readFileSync, existsSync, readdirSync} from 'node:fs'
import {resolve, dirname, relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = path => readFileSync(resolve(root, path), 'utf8')
const data = JSON.parse(read('COMPONENTS.json'))
assert.equal(data.schemaVersion, 1)
const map = new Map()
for (const line of read('COMPONENTS.md').split('\n')) {
  if (!/^\|P\d\|/.test(line)) continue
  const [, phase, family, names] = line.split('|')
  for (const name of names.split('、')) {
    assert(!map.has(name), 'Duplicate map entry: ' + name)
    map.set(name, [phase, family])
  }
}
assert(map.size > 0)
const statuses = 'planned experimental preview beta stable featured'.split(' ')
const pilots = new Set(read('docs/pilots.md').split('\n').filter(x => /^## [A-Z]\w+$/.test(x)).map(x => x.slice(3)))
for (const c of data.components) {
  assert(/^[A-Z]\w+$/.test(c.name) && /^P[1-5]$/.test(c.phase), c.name)
  assert.deepEqual(map.get(c.name), [c.phase, c.family], c.name)
  map.delete(c.name)
  assert(statuses.includes(c.status), c.name + ' status')
  if (c.spec) {
    assert(c.use && existsSync(resolve(root, c.spec)), c.name + ' spec')
    if (c.spec === 'docs/pilots.md') {
      assert(pilots.delete(c.name), c.name + ' pilot spec')
    }
  }
}
assert.equal(map.size + pilots.size, 0, 'Unmatched catalog entry or spec')
let links = 0
for (const folder of ['.', 'docs']) {
  for (const name of readdirSync(resolve(root, folder)).filter(x => x.endsWith('.md') || x === 'llms.txt')) {
    const path = resolve(root, folder, name)
    for (const [, href] of read(path).matchAll(/\]\(([^)]+)\)/g)) {
      if (/^https?:/.test(href)) continue
      const file = resolve(dirname(path), href.split('#')[0])
      assert(!relative(root, file).startsWith('..') && existsSync(file), name + ' -> ' + href)
      links++
    }
  }
}
console.log('OK:', data.components.length, 'components,', links, 'local links')
