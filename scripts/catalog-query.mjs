import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

function loadCatalog() {
  return JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8'))
}

export function searchComponents({ query = '', phase, family, status } = {}) {
  const q = query.trim().toLowerCase()
  return loadCatalog().components.filter(c => {
    if (phase && c.phase !== phase) return false
    if (family && c.family !== family) return false
    if (status && c.status !== status) return false
    if (!q) return true
    return `${c.name} ${c.zhName ?? ''} ${c.family} ${c.use ?? ''}`.toLowerCase().includes(q)
  })
}

export function getComponent(name) {
  return loadCatalog().components.find(c => c.name.toLowerCase() === String(name).toLowerCase()) ?? null
}

export function getDesignTokens() {
  const css = readFileSync(resolve(root, 'packages/tokens/theme.css'), 'utf8')
  return Array.from(css.matchAll(/(--wii-[a-z-]+)\s*:\s*([^;]+);/g)).map(m => ({
    token: m[1],
    value: m[2].trim(),
  }))
}
