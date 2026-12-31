import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const css = readFileSync(resolve(root, 'packages/tokens/theme.css'), 'utf8')

/** Parse light-dark(#hexLight, #hexDark) declarations from theme.css */
const tokens = new Map()
for (const match of css.matchAll(/(--wii-[a-z0-9-]+)\s*:\s*light-dark\(\s*(#[0-9a-fA-F]{6})\s*,\s*(#[0-9a-fA-F]{6})\s*\)/g)) {
  tokens.set(match[1], { light: match[2], dark: match[3] })
}

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(channel => {
    const s = channel / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA)
  const l2 = relativeLuminance(hexB)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

const checks = [
  { fg: '--wii-text', bg: '--wii-surface', min: 7.0, label: 'Body text on surface' },
  { fg: '--wii-muted', bg: '--wii-surface', min: 4.5, label: 'Muted text on surface' },
  { fg: '--wii-subtle', bg: '--wii-surface', min: 4.5, label: 'Subtle/placeholder text on surface' },
  { fg: '--wii-primary', bg: '--wii-surface', min: 4.5, label: 'Primary accent on surface' },
  { fg: '--wii-on-primary', bg: '--wii-primary', min: 4.5, label: 'Text on primary button' },
  { fg: '--wii-danger', bg: '--wii-surface', min: 4.5, label: 'Danger text on surface' },
  { fg: '--wii-on-danger', bg: '--wii-danger', min: 4.5, label: 'Text on danger button' },
  { fg: '--wii-success', bg: '--wii-surface', min: 4.5, label: 'Success text on surface' },
  { fg: '--wii-warning', bg: '--wii-surface', min: 4.5, label: 'Warning text on surface' },
  { fg: '--wii-info', bg: '--wii-surface', min: 4.5, label: 'Info text on surface' },
  { fg: '--wii-control-border', bg: '--wii-surface', min: 3.0, label: 'Control border (WCAG 1.4.11)' },
]

const failures = []
let passed = 0

for (const mode of ['light', 'dark']) {
  for (const check of checks) {
    const fgToken = tokens.get(check.fg)
    const bgToken = tokens.get(check.bg)
    assert(fgToken, `Missing token ${check.fg}`)
    assert(bgToken, `Missing token ${check.bg}`)
    const ratio = contrastRatio(fgToken[mode], bgToken[mode])
    if (ratio < check.min) {
      failures.push(`[${mode}] ${check.label} (${check.fg} ${fgToken[mode]} vs ${check.bg} ${bgToken[mode]}): ${ratio.toFixed(2)}:1 < ${check.min}:1`)
    } else {
      passed++
    }
  }
}

if (failures.length > 0) {
  console.error('WCAG 2.2 contrast check failed:\n' + failures.join('\n'))
  process.exit(1)
}

console.log(`OK: ${passed} light/dark token contrast pairs meet WCAG 2.2 AA thresholds.`)
