import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const cliRoot = resolve(__dirname, '..')
const sourceDir = resolve(cliRoot, '../../registry/blocks')
const targetDir = resolve(cliRoot, 'templates')

rmSync(targetDir, { recursive: true, force: true })
mkdirSync(targetDir, { recursive: true })

const files = readdirSync(sourceDir).filter(f => f.endsWith('.tsx'))
for (const file of files) {
  copyFileSync(resolve(sourceDir, file), resolve(targetDir, file))
}
console.log(`Synced ${files.length} Registry Block templates into packages/cli/templates/`)
