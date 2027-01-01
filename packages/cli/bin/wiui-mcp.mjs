#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const cliRoot = resolve(__dirname, '..')
const repoRoot = resolve(cliRoot, '../..')
const pkg = JSON.parse(readFileSync(resolve(cliRoot, 'package.json'), 'utf8'))

function resolveDataFile(packagedName, repoRelative) {
  const packaged = resolve(cliRoot, 'data', packagedName)
  if (existsSync(packaged)) return packaged
  const repoPath = resolve(repoRoot, repoRelative)
  if (existsSync(repoPath)) return repoPath
  throw new Error(`WiUI MCP data file missing: ${packagedName}`)
}

const catalog = JSON.parse(readFileSync(resolveDataFile('COMPONENTS.json', 'COMPONENTS.json'), 'utf8'))
const manifestRaw = JSON.parse(
  readFileSync(resolveDataFile('api-manifest.json', 'apps/playground/src/api-manifest.json'), 'utf8'),
)
const manifestByName = Object.fromEntries(manifestRaw.components.map(item => [item.name, item]))

const themeCss = readFileSync(resolveDataFile('theme.css', 'packages/tokens/theme.css'), 'utf8')
const designTokens = []
for (const match of themeCss.matchAll(/(--wii-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
  designTokens.push({ name: match[1], value: match[2].trim() })
}

const TOOLS = [
  {
    name: 'search_components',
    description: 'Search WiUI components by keyword, Chinese name, family, or use case.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        family: { type: 'string' },
        limit: { type: 'number' },
      },
    },
  },
  {
    name: 'get_component',
    description: 'Get catalog metadata, TypeScript props manifest, compound parts, and AI usage guidance for a WiUI component.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    },
  },
  {
    name: 'get_design_tokens',
    description: 'List WiUI CSS design tokens optionally filtered by prefix or keyword.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string' }, limit: { type: 'number' } },
    },
  },
  {
    name: 'validate_props',
    description: 'Validate a props object against a WiUI component API manifest.',
    inputSchema: {
      type: 'object',
      properties: {
        component: { type: 'string' },
        props: { type: 'object' },
      },
      required: ['component', 'props'],
    },
  },
]

function callTool(name, args = {}) {
  if (name === 'search_components') {
    const q = String(args.query ?? '').trim().toLowerCase()
    const family = typeof args.family === 'string' ? args.family.trim().toLowerCase() : ''
    const limit = typeof args.limit === 'number' && args.limit > 0 ? args.limit : 15
    const matches = catalog.components
      .filter(c => {
        if (family && c.family.toLowerCase() !== family) return false
        if (!q) return true
        return (
          c.name.toLowerCase().includes(q) ||
          (c.zhName ?? '').toLowerCase().includes(q) ||
          (c.use ?? '').toLowerCase().includes(q)
        )
      })
      .slice(0, limit)
    return { total: matches.length, components: matches }
  }

  if (name === 'get_component') {
    const compName = String(args.name ?? '')
    const entry = catalog.components.find(c => c.name === compName)
    const api = manifestByName[compName] ?? null
    if (!entry && !api) {
      return { error: `Unknown WiUI component: ${compName}` }
    }
    return {
      component: entry ?? { name: compName },
      api,
      aiGuidance: {
        importPath: '@weimin96/wiui',
        status: entry?.status ?? 'preview',
        family: entry?.family ?? 'core',
        useWhen: entry?.use ?? '',
        accessibility: 'Ensure interactive controls have accessible names and wrap root app in UIProvider.',
      },
    }
  }

  if (name === 'get_design_tokens') {
    const q = String(args.query ?? '').trim().toLowerCase()
    const limit = typeof args.limit === 'number' && args.limit > 0 ? args.limit : 50
    const filtered = (q ? designTokens.filter(t => t.name.toLowerCase().includes(q)) : designTokens).slice(0, limit)
    return { total: filtered.length, tokens: filtered }
  }

  if (name === 'validate_props') {
    const compName = String(args.component ?? '')
    const api = manifestByName[compName]
    if (!api) return { valid: false, errors: [{ prop: null, message: `Unknown component: ${compName}` }] }
    const inputProps = args.props && typeof args.props === 'object' ? args.props : {}
    const propMap = new Map(api.props.map(p => [p.name, p]))
    const errors = []
    for (const key of Object.keys(inputProps)) {
      if (key === 'children' || key === 'className' || key === 'style' || key.startsWith('aria-') || key.startsWith('data-')) {
        continue
      }
      const spec = propMap.get(key)
      if (!spec) {
        errors.push({ prop: key, code: 'UNKNOWN_PROP', message: `Unknown prop "${key}" on ${compName}` })
      } else if (Array.isArray(spec.enumOptions) && spec.enumOptions.length > 0 && typeof inputProps[key] === 'string') {
        if (!spec.enumOptions.includes(inputProps[key])) {
          errors.push({
            prop: key,
            code: 'INVALID_ENUM',
            message: `Prop "${key}" must be one of: ${spec.enumOptions.join(', ')}`,
          })
        }
      }
    }
    return { valid: errors.length === 0, component: compName, errors }
  }

  throw new Error(`Unknown tool: ${name}`)
}

function respond(id, result) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n')
}

function respondError(id, code, message) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } }) + '\n')
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
rl.on('line', line => {
  const trimmed = line.trim()
  if (!trimmed) return
  let req
  try {
    req = JSON.parse(trimmed)
  } catch {
    respondError(null, -32700, 'Parse error')
    return
  }
  const { id, method, params } = req
  if (method === 'notifications/initialized') return
  try {
    if (method === 'initialize') {
      respond(id, {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: '@weimin96/wiui-cli-mcp', version: pkg.version },
      })
    } else if (method === 'tools/list') {
      respond(id, { tools: TOOLS })
    } else if (method === 'tools/call') {
      const payload = callTool(params?.name, params?.arguments)
      respond(id, { content: [{ type: 'text', text: JSON.stringify(payload) }] })
    } else {
      respondError(id, -32601, `Method not found: ${method}`)
    }
  } catch (err) {
    respondError(id, -32603, err instanceof Error ? err.message : String(err))
  }
})
