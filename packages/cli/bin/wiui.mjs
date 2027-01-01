#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const CLI_VERSION = '0.1.0-beta.0'
const VALID_PRESETS = new Set(['clean', 'studio', 'expressive', 'touch'])
const BLOCKS = [
  'WorkbenchIDE',
  'ChatWorkspace',
  'DataStudio',
  'ProfessionalWorkspace',
  'Dashboard',
  'FileManager',
  'ApprovalCenter',
  'SettingsPage',
]

function parseArgs(argv) {
  const args = argv.slice(2)
  const cmd = args[0] ?? 'help'
  const positional = []
  const flags = {}
  for (let i = 1; i < args.length; i++) {
    const token = args[i]
    if (token.startsWith('--')) {
      const key = token.slice(2)
      const next = args[i + 1]
      if (next && !next.startsWith('--')) {
        flags[key] = next
        i++
      } else {
        flags[key] = true
      }
    } else {
      positional.push(token)
    }
  }
  return { cmd, positional, flags }
}

function cmdInit(flags) {
  const targetDir = resolve(process.cwd(), typeof flags.dir === 'string' ? flags.dir : '.')
  const preset = typeof flags.preset === 'string' && VALID_PRESETS.has(flags.preset) ? flags.preset : 'studio'
  const configPath = resolve(targetDir, 'wiui.config.json')
  const config = {
    $schema: 'https://weimin96.github.io/wiui/schema/wiui.config.json',
    preset,
    theme: 'light',
    density: 'default',
    locale: 'zh-CN',
    registryDir: 'src/components/wiui-blocks',
  }
  mkdirSync(targetDir, { recursive: true })
  writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8')
  const output = { ok: true, action: 'init', configPath, preset }
  console.log(flags.json ? JSON.stringify(output, null, 2) : `Initialized WiUI config at ${configPath} (preset: ${preset})`)
}

function cmdDoctor(flags) {
  const targetDir = resolve(process.cwd(), typeof flags.dir === 'string' ? flags.dir : '.')
  const pkgPath = resolve(targetDir, 'package.json')
  const configPath = resolve(targetDir, 'wiui.config.json')
  const checks = []
  const nodeMajor = Number(process.versions.node.split('.')[0])
  checks.push({
    id: 'node',
    ok: nodeMajor >= 20,
    detail: `Node.js ${process.versions.node}`,
  })
  if (existsSync(pkgPath)) {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
    const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}), ...(pkg.peerDependencies ?? {}) }
    checks.push({ id: 'react', ok: Boolean(deps.react), detail: deps.react ? `react ${deps.react}` : 'react not listed in package.json' })
    checks.push({ id: 'wiui', ok: Boolean(deps['@weimin96/wiui']), detail: deps['@weimin96/wiui'] ? `@weimin96/wiui ${deps['@weimin96/wiui']}` : '@weimin96/wiui not installed yet' })
  } else {
    checks.push({ id: 'package.json', ok: false, detail: 'package.json not found in target directory' })
  }
  checks.push({
    id: 'config',
    ok: existsSync(configPath),
    detail: existsSync(configPath) ? 'wiui.config.json found' : 'Run "wiui init" to create wiui.config.json',
  })
  const report = { ok: checks.every(c => c.ok), targetDir, checks }
  if (flags.json) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    console.log(`WiUI Doctor (${targetDir}):`)
    for (const c of checks) {
      console.log(`  [${c.ok ? 'OK' : 'WARN'}] ${c.id}: ${c.detail}`)
    }
  }
}

function cmdAdd(positional, flags) {
  const blockName = positional[0]
  if (!blockName) {
    console.error(`Usage: wiui add <BlockName> [--dir <path>]\nAvailable blocks: ${BLOCKS.join(', ')}`)
    process.exit(1)
  }
  const matched = BLOCKS.find(b => b.toLowerCase() === blockName.toLowerCase())
  if (!matched) {
    console.error(`Unknown block "${blockName}". Available blocks: ${BLOCKS.join(', ')}`)
    process.exit(1)
  }
  const targetDir = resolve(process.cwd(), typeof flags.dir === 'string' ? flags.dir : '.')
  const destDir = resolve(targetDir, 'src/components/wiui-blocks')
  const destFile = resolve(destDir, `${matched}.tsx`)
  const packagedSource = resolve(__dirname, '../templates', `${matched}.tsx`)
  const repoSource = resolve(__dirname, '../../../registry/blocks', `${matched}.tsx`)
  const sourceFile = existsSync(packagedSource) ? packagedSource : repoSource
  mkdirSync(destDir, { recursive: true })
  if (existsSync(sourceFile)) {
    copyFileSync(sourceFile, destFile)
    const result = { ok: true, action: 'add', block: matched, file: destFile }
    console.log(flags.json ? JSON.stringify(result, null, 2) : `Added ${matched} -> ${destFile}`)
  } else {
    console.error(`Registry source not found locally at ${sourceFile}. Fetch from https://weimin96.github.io/wiui/registry/${matched}.json`)
    process.exit(1)
  }
}

const { cmd, positional, flags } = parseArgs(process.argv)

if (cmd === '--version' || cmd === '-v' || cmd === 'version') {
  console.log(CLI_VERSION)
} else if (cmd === 'init') {
  cmdInit(flags)
} else if (cmd === 'doctor') {
  cmdDoctor(flags)
} else if (cmd === 'add') {
  cmdAdd(positional, flags)
} else if (cmd === 'mcp') {
  await import('./wiui-mcp.mjs')
} else {
  console.log(
    [
      `@weimin96/wiui-cli v${CLI_VERSION}`,
      '',
      'Usage:',
      '  wiui init [--dir <path>] [--preset clean|studio|expressive|touch] [--json]',
      '  wiui add <BlockName> [--dir <path>] [--json]',
      '  wiui doctor [--dir <path>] [--json]',
      '  wiui mcp                          Start standalone read-only MCP server (stdio)',
      '',
      `Available flagship blocks: ${BLOCKS.join(', ')}`,
    ].join('\n'),
  )
}
