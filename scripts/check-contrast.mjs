import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import postcss from 'postcss'

const root = fileURLToPath(new URL('../', import.meta.url))
const css = postcss.parse(readFileSync(resolve(root, 'packages/tokens/theme.css'), 'utf8'))

/** Parse light-dark(#hexLight, #hexDark) declarations from a top-level rule selector. */
function collectTokens(selector) {
  const tokens = new Map()
  css.walkRules(rule => {
    if (rule.parent.type !== 'root' || rule.selector !== selector) return
    rule.walkDecls(/^--wii-[a-z0-9-]+$/, decl => {
      const match = /^light-dark\(\s*(#[0-9a-fA-F]{6})\s*,\s*(#[0-9a-fA-F]{6})\s*\)$/.exec(decl.value.trim())
      if (match) tokens.set(decl.prop, { light: match[1], dark: match[2] })
    })
  })
  return tokens
}

const base = collectTokens('[data-wii]')
// High-contrast mode inherits any base tokens not explicitly overridden.
const highContrast = new Map([...base, ...collectTokens('[data-wii][data-wii-contrast="more"]')])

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

const baseChecks = [
  { fg: '--wii-text', bg: '--wii-surface', min: 7.0, label: 'Body text on surface' },
  { fg: '--wii-muted', bg: '--wii-surface', min: 4.5, label: 'Muted text on surface' },
  { fg: '--wii-subtle', bg: '--wii-surface', min: 4.5, label: 'Subtle text on surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface', min: 4.5, label: 'Placeholder on surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface-raised', min: 4.5, label: 'Placeholder on raised surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface-subtle', min: 4.5, label: 'Placeholder on subtle surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface-sunken', min: 4.5, label: 'Placeholder on sunken surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface-hover', min: 4.5, label: 'Placeholder on hover surface' },
  { fg: '--wii-primary', bg: '--wii-surface', min: 4.5, label: 'Primary accent on surface' },
  { fg: '--wii-on-primary', bg: '--wii-primary', min: 4.5, label: 'Text on primary button' },
  { fg: '--wii-danger', bg: '--wii-surface', min: 4.5, label: 'Danger text on surface' },
  { fg: '--wii-on-danger', bg: '--wii-danger', min: 4.5, label: 'Text on danger button' },
  { fg: '--wii-success', bg: '--wii-surface', min: 4.5, label: 'Success text on surface' },
  { fg: '--wii-warning', bg: '--wii-surface', min: 4.5, label: 'Warning text on surface' },
  { fg: '--wii-info', bg: '--wii-surface', min: 4.5, label: 'Info text on surface' },
  { fg: '--wii-control-border', bg: '--wii-surface', min: 3.0, label: 'Control border (WCAG 1.4.11)' },
]

const highContrastChecks = [
  { fg: '--wii-text', bg: '--wii-surface', min: 7.0, label: 'Body text on surface' },
  { fg: '--wii-muted', bg: '--wii-surface', min: 7.0, label: 'Muted text on surface' },
  { fg: '--wii-subtle', bg: '--wii-surface', min: 7.0, label: 'Subtle text on surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface', min: 7.0, label: 'Placeholder on surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface-raised', min: 7.0, label: 'Placeholder on raised surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface-subtle', min: 7.0, label: 'Placeholder on subtle surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface-sunken', min: 7.0, label: 'Placeholder on sunken surface' },
  { fg: '--wii-placeholder', bg: '--wii-surface-hover', min: 7.0, label: 'Placeholder on hover surface' },
  { fg: '--wii-primary', bg: '--wii-surface', min: 7.0, label: 'Primary accent on surface' },
  { fg: '--wii-on-primary', bg: '--wii-primary', min: 7.0, label: 'Text on primary button' },
  { fg: '--wii-danger', bg: '--wii-surface', min: 7.0, label: 'Danger text on surface' },
  { fg: '--wii-on-danger', bg: '--wii-danger', min: 7.0, label: 'Text on danger button' },
  { fg: '--wii-success', bg: '--wii-surface', min: 7.0, label: 'Success text on surface' },
  { fg: '--wii-warning', bg: '--wii-surface', min: 7.0, label: 'Warning text on surface' },
  { fg: '--wii-info', bg: '--wii-surface', min: 7.0, label: 'Info text on surface' },
  { fg: '--wii-control-border', bg: '--wii-surface', min: 4.5, label: 'Control border (enhanced non-text)' },
  { fg: '--wii-chart-1', bg: '--wii-surface', min: 3.0, label: 'Chart series 1 (WCAG 1.4.11)' },
  { fg: '--wii-chart-2', bg: '--wii-surface', min: 3.0, label: 'Chart series 2 (WCAG 1.4.11)' },
  { fg: '--wii-chart-3', bg: '--wii-surface', min: 3.0, label: 'Chart series 3 (WCAG 1.4.11)' },
  { fg: '--wii-chart-4', bg: '--wii-surface', min: 3.0, label: 'Chart series 4 (WCAG 1.4.11)' },
  { fg: '--wii-chart-5', bg: '--wii-surface', min: 3.0, label: 'Chart series 5 (WCAG 1.4.11)' },
  { fg: '--wii-chart-6', bg: '--wii-surface', min: 3.0, label: 'Chart series 6 (WCAG 1.4.11)' },
  { fg: '--wii-data-positive', bg: '--wii-surface', min: 4.5, label: 'Positive delta text' },
  { fg: '--wii-data-negative', bg: '--wii-surface', min: 4.5, label: 'Negative delta text' },
]

const failures = []
let passed = 0

function run(mode, tokens, checks, prefix) {
  for (const check of checks) {
    const fgToken = tokens.get(check.fg)
    const bgToken = tokens.get(check.bg)
    assert(fgToken, `Missing ${prefix} token ${check.fg}`)
    assert(bgToken, `Missing ${prefix} token ${check.bg}`)
    const ratio = contrastRatio(fgToken[mode], bgToken[mode])
    if (ratio < check.min) {
      failures.push(`[${prefix}/${mode}] ${check.label} (${check.fg} ${fgToken[mode]} vs ${check.bg} ${bgToken[mode]}): ${ratio.toFixed(2)}:1 < ${check.min}:1`)
    } else {
      passed++
    }
  }
}

for (const mode of ['light', 'dark']) {
  run(mode, base, baseChecks, 'base')
  run(mode, highContrast, highContrastChecks, 'high-contrast')
}

if (failures.length > 0) {
  console.error('WCAG 2.2 contrast check failed:\n' + failures.join('\n'))
  process.exit(1)
}

console.log(`OK: ${passed} base/high-contrast light/dark token contrast pairs meet WCAG 2.2 AA/AAA thresholds.`)
