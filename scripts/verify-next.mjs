import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const host = new URL('../tests/next-host/', import.meta.url)
const next = createRequire(new URL('package.json', host)).resolve('next/dist/bin/next')
const server = spawn(process.execPath, [next, 'start', '--hostname', '127.0.0.1', '-p', '0'], {
  cwd: fileURLToPath(host),
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NO_COLOR: '1' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const url = await new Promise((resolve, reject) => {
    let log = ''
    const timer = setTimeout(() => reject(new Error('Next startup timeout: ' + log)), 30000)
    server.once('error', reject)
    server.once('exit', code => {
      clearTimeout(timer)
      reject(new Error('Next exited before ready: ' + code))
    })
    server.stdout.on('data', chunk => {
      log += chunk.toString()
      const origin = log.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
      if (origin && log.includes('Ready')) {
        clearTimeout(timer)
        resolve(origin)
      }
    })
  })
  browser = await chromium.launch({ args: ['--use-mock-keychain'] })
  const staticPage = await browser.newPage({ javaScriptEnabled: false })
  await staticPage.goto(url)
  await staticPage.getByRole('cell', { name: '项目目录', exact: true }).waitFor()
  await staticPage.close()

  const page = await browser.newPage()
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  await page.goto(url)
  const button = name => page.getByRole('button', { name, exact: true })
  await button('计数 0').click()
  await button('计数 1').waitFor()
  await button('打开').click()
  await button('关闭').click()
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  const flight = page.waitForResponse(res => res.ok() && res.url().includes('view=detail') &&
    res.headers()['content-type']?.includes('text/x-component'))
  await page.getByRole('link', { name: '查看详情' }).click()
  await flight
  await page.getByRole('cell', { name: '版本记录', exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('Next.js App Router: server HTML, hydration, modal interaction and RSC navigation passed')
} finally {
  await browser?.close()
  if (server.exitCode === null && server.signalCode === null) {
    const exited = once(server, 'exit')
    server.kill('SIGTERM')
    const graceful = await Promise.race([
      exited.then(() => true),
      new Promise(resolve => setTimeout(() => resolve(false), 5000)),
    ])
    if (!graceful && server.exitCode === null && server.signalCode === null) {
      server.kill('SIGKILL')
      await once(server, 'exit')
    }
  }
}
