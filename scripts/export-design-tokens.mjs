import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const themeCssPath = resolve(root, 'packages/tokens/theme.css')
const css = readFileSync(themeCssPath, 'utf8')

const dtcg = {
  $schema: 'https://tr.designtokens.org/format/',
  $description: 'Wii UI semantic design tokens generated from packages/tokens/theme.css',
  color: {
    light: {},
    dark: {},
  },
  dimension: {},
  duration: {},
  cubicBezier: {},
}

const figmaCollections = {
  collection: 'Wii UI Semantic Tokens',
  modes: ['Light', 'Dark'],
  variables: [],
}

for (const match of css.matchAll(/(--wii-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
  const name = match[1]
  const rawValue = match[2].trim()
  const shortName = name.replace(/^--wii-/, '')

  const lightDark = /^light-dark\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)$/.exec(rawValue)
  if (lightDark) {
    const lightVal = lightDark[1].trim()
    const darkVal = lightDark[2].trim()
    dtcg.color.light[shortName] = { $type: 'color', $value: lightVal }
    dtcg.color.dark[shortName] = { $type: 'color', $value: darkVal }
    figmaCollections.variables.push({
      name: `color/${shortName}`,
      type: 'COLOR',
      valuesByMode: { Light: lightVal, Dark: darkVal },
      cssVar: name,
    })
    continue
  }

  if (/^-?\d+(\.\d+)?(px|rem|em)$/.test(rawValue)) {
    dtcg.dimension[shortName] = { $type: 'dimension', $value: rawValue }
    figmaCollections.variables.push({
      name: `dimension/${shortName}`,
      type: 'FLOAT',
      valuesByMode: { Light: rawValue, Dark: rawValue },
      cssVar: name,
    })
  } else if (/^\d+ms$/.test(rawValue)) {
    dtcg.duration[shortName] = { $type: 'duration', $value: rawValue }
  } else if (rawValue.startsWith('cubic-bezier(')) {
    dtcg.cubicBezier[shortName] = { $type: 'cubicBezier', $value: rawValue }
  }
}

const dtcgPath = resolve(root, 'packages/tokens/tokens.dtcg.json')
const figmaPath = resolve(root, 'packages/tokens/figma-variables.json')

writeFileSync(dtcgPath, JSON.stringify(dtcg, null, 2) + '\n', 'utf8')
writeFileSync(figmaPath, JSON.stringify(figmaCollections, null, 2) + '\n', 'utf8')

console.log(
  `Exported ${Object.keys(dtcg.color.light).length} light/dark colors, ${Object.keys(dtcg.dimension).length} dimensions, ${figmaCollections.variables.length} Figma variables.`,
)
