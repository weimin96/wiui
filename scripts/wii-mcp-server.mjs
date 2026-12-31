import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'

const root = fileURLToPath(new URL('../', import.meta.url))

function loadCatalog() {
  return JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8'))
}

function loadApiManifest() {
  const raw = JSON.parse(readFileSync(resolve(root, 'apps/playground/src/api-manifest.json'), 'utf8'))
  return Object.fromEntries(raw.components.map(item => [item.name, {
    ...item,
    propNames: raw.propNames?.[item.name]?.split(' '),
  }]))
}

function loadTokens() {
  const css = readFileSync(resolve(root, 'packages/tokens/theme.css'), 'utf8')
  const tokens = []
  for (const match of css.matchAll(/(--wii-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    tokens.push({ name: match[1], value: match[2].trim() })
  }
  return tokens
}

export const MCP_TOOLS = [
  {
    name: 'search_components',
    description: 'Search Wii UI components by keyword, Chinese name, use case, or family.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keyword to match against name, zhName, or use.' },
        family: { type: 'string', description: 'Optional component family filter.' },
        limit: { type: 'number', description: 'Maximum results (default 10).' },
      },
    },
  },
  {
    name: 'get_component',
    description: 'Get full catalog contract and TypeScript props manifest for a Wii UI component.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Exact component name, e.g. DataTable.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'get_design_tokens',
    description: 'List semantic CSS design tokens defined in @wii/tokens/theme.css.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional substring filter.' },
      },
    },
  },
  {
    name: 'validate_usage',
    description: 'Validate a component name and prop list against the generated @wii/ui API manifest.',
    inputSchema: {
      type: 'object',
      properties: {
        component: { type: 'string', description: 'Component name, e.g. Button.' },
        props: { type: 'array', items: { type: 'string' }, description: 'Prop names to validate.' },
      },
      required: ['component'],
    },
  },
  {
    name: 'get_patterns',
    description: 'List production Registry Blocks and multi-component composition patterns.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional keyword filter.' },
      },
    },
  },
  {
    name: 'get_accessibility',
    description: 'Get accessibility guidelines, keyboard contracts, and WCAG 2.2 AA contrast verification summary.',
    inputSchema: {
      type: 'object',
      properties: {
        component: { type: 'string', description: 'Optional component name to inspect.' },
      },
    },
  },
  {
    name: 'get_compatibility',
    description: 'Get React peer requirements, ESM/CSS exports, SSR verification status, and platform support matrix.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
]

function callTool(name, args = {}) {
  const catalog = loadCatalog()
  const manifest = loadApiManifest()

  if (name === 'search_components') {
    const q = String(args.query ?? '').trim().toLowerCase()
    const family = args.family ? String(args.family).toLowerCase() : ''
    const limit = typeof args.limit === 'number' && args.limit > 0 ? Math.min(args.limit, 50) : 10
    const matches = catalog.components.filter(c => {
      if (family && c.family.toLowerCase() !== family) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.zhName.toLowerCase().includes(q) ||
        String(c.use ?? '').toLowerCase().includes(q) ||
        c.family.toLowerCase().includes(q)
      )
    })
    return { total: matches.length, items: matches.slice(0, limit) }
  }

  if (name === 'get_component') {
    const target = String(args.name ?? '')
    const entry = catalog.components.find(c => c.name === target)
    if (!entry) {
      return { found: false, error: `Unknown component: ${target}` }
    }
    return {
      found: true,
      component: entry,
      distribution: entry.family === 'blocks' ? 'registry' : 'package',
      importSnippet: manifest[entry.name]?.importSnippet ?? null,
      api: manifest[entry.name] ?? null,
    }
  }

  if (name === 'get_design_tokens') {
    const q = String(args.query ?? '').trim().toLowerCase()
    const tokens = loadTokens().filter(t => !q || t.name.toLowerCase().includes(q) || t.value.toLowerCase().includes(q))
    return { total: tokens.length, tokens: tokens.slice(0, 80) }
  }

  if (name === 'validate_usage') {
    const compName = String(args.component ?? '')
    const entry = catalog.components.find(c => c.name === compName)
    if (!entry) {
      return { valid: false, errors: [`Component "${compName}" is not registered in COMPONENTS.json.`] }
    }
    const api = manifest[compName]
    if (!api?.propNames?.length || entry.family === 'blocks') {
      return { valid: null, validation: 'unknown', reason: 'No callable package props for this item', component: compName }
    }
    const knownProps = new Set(api.propNames)
    const inputProps = Array.isArray(args.props) ? args.props.map(String) : []
    const unknownProps = knownProps.size > 0
      ? inputProps.filter(p => !knownProps.has(p) && !p.startsWith('aria-') && !p.startsWith('data-'))
      : []
    return {
      validation: unknownProps.length ? 'invalid' : 'valid',
      valid: unknownProps.length === 0,
      component: compName,
      status: entry.status,
      unknownProps,
      knownPropCount: knownProps.size,
    }
  }

  if (name === 'get_patterns') {
    const registry = JSON.parse(readFileSync(resolve(root, 'registry/registry.json'), 'utf8'))
    const q = String(args.query ?? '').trim().toLowerCase()
    const items = (registry.items ?? []).filter(
      item =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.componentName.toLowerCase().includes(q) ||
        String(item.description ?? '').toLowerCase().includes(q),
    )
    return { total: items.length, patterns: items }
  }

  if (name === 'get_accessibility') {
    const compName = args.component ? String(args.component) : null
    const entry = compName ? catalog.components.find(c => c.name === compName) : null
    return {
      wcagTarget: 'WCAG 2.2 AA',
      automatedChecks: ['pnpm check:contrast (22 light/dark token pairs)', 'e2e/a11y-audit.spec.ts (Chromium, Firefox and WebKit: axe on 14 preview examples, ARIA IDREF, duplicate IDs, named controls and 390px overflow)'],
      docs: ['docs/accessibility.md', 'INTERACTION.md'],
      component: entry ? { name: entry.name, zhName: entry.zhName, use: entry.use, spec: entry.spec } : null,
    }
  }

  if (name === 'get_compatibility') {
    const uiPkg = JSON.parse(readFileSync(resolve(root, 'packages/ui/package.json'), 'utf8'))
    return {
      peerDependencies: uiPkg.peerDependencies,
      moduleFormat: uiPkg.type,
      exports: Object.keys(uiPkg.exports ?? {}),
      ssrVerified: true,
      ssrCommand: 'pnpm check:ssr',
      ssrScope: '28 core components in Node. RTL table hydration tested in jsdom.',
      browserTests: ['chromium', 'firefox', 'webkit'],
      supportedPresets: ['clean', 'studio', 'expressive', 'touch'],
      builtinLocales: ['zh-CN', 'en-US', 'ja-JP', 'ar-SA'],
      maturityNote: 'All 160 catalog entries are currently at preview maturity (0.0.0).',
    }
  }

  throw new Error(`Unknown tool: ${name}`)
}

export function handleMcpRequest(req) {
  const { id = null, method, params = {} } = req ?? {}
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'wii-ui-mcp', version: '0.0.0' },
      },
    }
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } }
  }
  if (method === 'tools/call') {
    try {
      const data = callTool(params.name, params.arguments ?? {})
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        },
      }
    } catch (error) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32602, message: error instanceof Error ? error.message : String(error) },
      }
    }
  }
  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
  rl.on('line', line => {
    const trimmed = line.trim()
    if (!trimmed) return
    try {
      const req = JSON.parse(trimmed)
      if (req.id === undefined) return // notification
      process.stdout.write(JSON.stringify(handleMcpRequest(req)) + '\n')
    } catch (error) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: error instanceof Error ? error.message : 'Parse error' },
        }) + '\n',
      )
    }
  })
}
