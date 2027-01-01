import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const cliRoot = resolve(__dirname, '..')
const repoRoot = resolve(cliRoot, '../..')
const sourceDir = resolve(repoRoot, 'registry/blocks')
const targetDir = resolve(cliRoot, 'templates')
const dataDir = resolve(cliRoot, 'data')

rmSync(targetDir, { recursive: true, force: true })
mkdirSync(targetDir, { recursive: true })

const files = readdirSync(sourceDir).filter(f => f.endsWith('.tsx'))
for (const file of files) {
  copyFileSync(resolve(sourceDir, file), resolve(targetDir, file))
}

rmSync(dataDir, { recursive: true, force: true })
mkdirSync(dataDir, { recursive: true })

const dataFiles = [
  ['COMPONENTS.json', 'COMPONENTS.json'],
  ['apps/playground/src/api-manifest.json', 'api-manifest.json'],
  ['packages/tokens/theme.css', 'theme.css'],
]
for (const [srcRel, dstName] of dataFiles) {
  const src = resolve(repoRoot, srcRel)
  if (!existsSync(src)) {
    throw new Error(`Missing required MCP data source: ${src}. Run "pnpm build:ui" first.`)
  }
  copyFileSync(src, resolve(dataDir, dstName))
}

console.log(`Synced ${files.length} Registry Block templates and ${dataFiles.length} MCP data assets into packages/cli/`)
