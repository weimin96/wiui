import { build } from 'vite'
import { fileURLToPath } from 'node:url'
import { workspaceAliases } from './workspace-source-aliases.mjs'

const rootDir = fileURLToPath(new URL('../', import.meta.url))

/**
 * Builds the AI conversation runtime browser fixture into memory (no disk writes).
 * Uses workspace source aliases so library source is bundled directly and deduped React is shared.
 */
export async function buildAIRuntimeFixtureBundle() {
  const { output } = await build({
    root: rootDir,
    configFile: false,
    logLevel: 'error',
    esbuild: { jsx: 'automatic' },
    resolve: {
      alias: workspaceAliases,
      dedupe: ['react', 'react-dom'],
    },
    build: {
      write: false,
      rollupOptions: {
        input: fileURLToPath(new URL('../tests/fixtures/ai-runtime-browser.tsx', import.meta.url)),
      },
    },
  })
  const css = []
  const js = []
  for (const file of output) {
    if (file.type === 'asset') css.push(String(file.source))
    else js.push(file.code)
  }
  return { css, js }
}
