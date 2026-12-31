/* global window, document */
import { build } from 'vite'
import { fileURLToPath } from 'node:url'

const rootDir = fileURLToPath(new URL('../', import.meta.url))

/** Builds the shared browser virtual-performance fixture into memory (no disk writes). */
export async function buildVirtualPerfBundle() {
  const { output } = await build({
    root: rootDir,
    configFile: false,
    logLevel: 'error',
    esbuild: { jsx: 'automatic' },
    build: { write: false, rollupOptions: { input: fileURLToPath(new URL('./perf-fixture.tsx', import.meta.url)) } },
  })
  const css = []
  const js = []
  for (const file of output) {
    if (file.type === 'asset') css.push(String(file.source))
    else js.push(file.code)
  }
  return { css, js }
}

/** Mounts the built fixture bundle into a fresh Playwright page via setContent. */
export async function mountVirtualPerfPage(page, bundle) {
  await page.setContent('<!doctype html><html><head></head><body><div id="root"></div></body></html>')
  for (const css of bundle.css) await page.addStyleTag({ content: css })
  for (const js of bundle.js) await page.addScriptTag({ content: js })
  await page.waitForFunction(() => Boolean(window.__perfShow) && Boolean(document.querySelector('[data-scenario]')))
}
