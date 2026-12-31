/* global document, requestAnimationFrame, KeyboardEvent */
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { chromium } from '@playwright/test'

const rootDir = fileURLToPath(new URL('../', import.meta.url))
const { output } = await build({
  root: rootDir,
  configFile: false,
  logLevel: 'error',
  esbuild: { jsx: 'automatic' },
  build: { write: false, rollupOptions: { input: fileURLToPath(new URL('./perf-fixture.tsx', import.meta.url)) } },
})
const browser = await chromium.launch({ args: ['--use-mock-keychain'] })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.setContent('<!doctype html><div id="root"></div>')
  for (const file of output) {
    if (file.type === 'asset') await page.addStyleTag({ content: file.source })
    else await page.addScriptTag({ content: file.code })
  }
  const table = page.locator('[data-virtualized]')
  const list = page.locator('[data-wii-virtual-list]')
  const sample = async (viewport, rowSelector, steps) => {
    const report = await viewport.evaluate(async (el, { rowSelector, steps }) => {
      const latencies = []
      let peak = 0
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      for (let i = 0; i <= steps; i++) {
        const start = performance.now()
        el.scrollTop = (el.scrollHeight - el.clientHeight) * ((i * 37) % steps) / steps
        if (i === steps) el.scrollTop = el.scrollHeight
        let visible = false
        for (let attempt = 0; attempt < 30 && !visible; attempt++) {
          await frame()
          const rect = el.getBoundingClientRect()
          const rows = Array.from(el.querySelectorAll(rowSelector))
          peak = Math.max(peak, rows.length)
          visible = rows.some(row => {
            const box = row.getBoundingClientRect()
            return box.top <= rect.top + el.clientHeight / 2 && box.bottom > rect.top + el.clientHeight / 2
          })
        }
        if (!visible) throw new Error('Empty virtual window at ' + el.scrollTop)
        if (i) latencies.push(performance.now() - start)
      }
      latencies.sort((a, b) => a - b)
      return { steps, peak, median: latencies[Math.floor(steps / 2)], p95: latencies[Math.ceil(steps * .95) - 1] }
    }, { rowSelector, steps })
    console.log(rowSelector, report)
    assert(report.peak <= 40, 'Unbounded virtual DOM')
    assert(report.p95 < 100, 'Scroll to visible row p95 exceeded 100 ms')
  }
  await sample(table, 'tr[data-row-key]', 100)
  await table.locator('[data-row-key="99999"]').waitFor()
  await page.getByText('Resize').click()
  await page.waitForFunction(() => document.querySelectorAll('tr[data-row-key]').length === 3)
  assert.equal(await table.evaluate(el => el.scrollTop), 0)
  await sample(list, '[data-index]', 200)
  await list.locator('[data-index="9999"]').waitFor()
  await list.evaluate(el => { el.scrollTop = 0 })
  const first = list.locator('[data-index="0"] > div')
  for (const height of [120, 26, 87, 30]) {
    await first.evaluate((node, value) => { node.style.height = value + 'px' }, height)
    await page.waitForFunction(h => document.querySelector('[data-index="1"]')?.offsetTop === h, height)
  }
  const cdp = await page.context().newCDPSession(page)
  const resources = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    const { jsEventListeners, nodes } = await cdp.send('Memory.getDOMCounters')
    const { usedSize } = await cdp.send('Runtime.getHeapUsage')
    return { jsEventListeners, nodes, usedSize }
  }
  const clear = async () => {
    await page.evaluate(() => document.dispatchEvent(new Event('clear-fixture')))
    await table.waitFor({ state: 'detached' })
    await page.waitForFunction(() => !document.querySelector('#root > *'))
    return resources()
  }
  const exercise = async cycles => {
    await page.evaluate(() => document.dispatchEvent(new Event('mount-fixture')))
    await table.waitFor()
    await page.evaluate(async count => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      const until = async condition => {
        for (let i = 0; i < 60; i++) {
          if (condition()) return
          await frame()
        }
        throw new Error('Nested dialog did not settle')
      }
      const button = label => Array.from(document.querySelectorAll('button')).find(b => b.textContent === label)
      const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      const layers = () => document.querySelectorAll('[role="dialog"]').length
      for (let i = 0; i < count; i++) {
        button('Outer').click()
        await until(() => button('Inner') && document.activeElement === button('Inner'))
        button('Inner').click()
        await until(() => layers() === 2 && document.activeElement.hasAttribute('data-wii-bottom-sheet'))
        escape()
        await until(() => layers() === 1 && document.activeElement === button('Inner'))
        escape()
        await until(() => layers() === 0 && document.activeElement === button('Outer'))
        if (document.body.style.overflow || document.querySelector('[inert], [data-wii-dialog-backdrop], [data-wii-bottom-sheet-backdrop]')) {
          throw new Error('Leaked modal state at cycle ' + i)
        }
      }
    }, cycles)
    return clear()
  }
  await clear()
  const warm = await exercise(3)
  const after = await exercise(100)
  console.log('Nested overlays after unmount and GC', { warm, after })
  assert(after.jsEventListeners <= warm.jsEventListeners, 'Retained event listeners')
  assert(after.nodes <= warm.nodes + 10, 'Retained DOM')
  assert(after.usedSize <= warm.usedSize + 2 * 1024 ** 2, 'Retained more than 2 MiB after unmount')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
