import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import postcss from 'postcss'

const dir = new URL('../packages/tokens/', import.meta.url)
const css = postcss.parse(readFileSync(new URL('theme.css', dir), 'utf8'))
const dtcg = {
  $description: 'Wii UI defaults and per-mode overrides from theme.css',
  color: { light: {}, dark: {} },
  dimension: {},
  duration: {},
  cubicBezier: {},
  modes: {},
}
const figma = { collection: 'Wii UI Semantic Tokens', modes: ['Light', 'Dark'], variables: [] }

function color(value) {
  const hex = /^#([a-f0-9]{6})$/i.exec(value)
  const rgb = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(value)
  assert(hex || rgb, 'Unsupported color: ' + value)
  const channels = hex ? hex[1].match(/../g).map(x => parseInt(x, 16)) : rgb.slice(1, 4).map(Number)
  return { colorSpace: 'srgb', components: channels.map(x => x / 255), alpha: rgb ? Number(rgb[4]) : 1 }
}

css.walkDecls(/^--wii-/, decl => {
  const { prop, value, parent } = decl
  const key = prop.slice('--wii-'.length)
  const scope = /^\[data-wii-(preset|density|motion)="([^"]+)"\]$/.exec(parent.selector.replace('[data-wii][', '['))
  // The media rule mirrors the explicit reduced-motion mode.
  if (parent.parent.type !== 'root') return
  assert(scope || parent.selector === '[data-wii]', 'Unmapped selector ' + parent.selector)
  const pair = /^light-dark\(([^,]+),\s*(.+)\)$/.exec(value)
  if (pair) {
    const light = color(pair[1])
    const dark = color(pair[2])
    dtcg.color.light[key] = { $type: 'color', $value: light }
    dtcg.color.dark[key] = { $type: 'color', $value: dark }
    figma.variables.push({ name: 'color/' + key, type: 'COLOR', valuesByMode: { Light: light, Dark: dark }, cssVar: prop })
    return
  }
  const quantity = /^(-?[\d.]+)(px|rem|ms)$/.exec(value)
  const curve = /^cubic-bezier\((.+)\)$/.exec(value)
  const alias = /^var\(--wii-(ease-[a-z-]+)\)$/.exec(value)
  if (!quantity && !curve && !alias) return
  const type = quantity ? (quantity[2] === 'ms' ? 'duration' : 'dimension') : 'cubicBezier'
  const data = quantity ? { value: Number(quantity[1]), unit: quantity[2] }
    : curve ? curve[1].split(',').map(Number) : '{cubicBezier.' + alias[1] + '}'
  const token = { $type: type, $value: data }
  let prefix = ''
  if (scope) {
    const [, axis, mode] = scope
    const modes = dtcg.modes[axis] ??= {}
    const overrides = modes[mode] ??= {}
    const group = overrides[type] ??= {}
    group[key] = token
    prefix = axis + '/' + mode + '/'
    if (axis === 'density' && mode === 'default') dtcg[type][key] = token
  } else {
    dtcg[type][key] = token
  }
  if (quantity) {
    const numeric = data.value * (data.unit === 'rem' ? 16 : 1)
    figma.variables.push({ name: prefix + type + '/' + key, type: 'FLOAT',
      valuesByMode: { Light: numeric, Dark: numeric }, cssVar: prop })
  }
})
assert.equal(new Set(figma.variables.map(v => v.name)).size, figma.variables.length)
for (const [file, data] of [['tokens.dtcg.json', dtcg], ['figma-variables.json', figma]]) {
  const url = new URL(file, dir)
  const json = JSON.stringify(data, null, 2) + '\n'
  if (process.argv.includes('--check')) {
    assert(readFileSync(url, 'utf8') === json, file + ' stale. Run pnpm tokens:export')
  } else {
    writeFileSync(url, json)
  }
}
console.log('Verified', figma.variables.length, 'unique variables and scoped tokens')
