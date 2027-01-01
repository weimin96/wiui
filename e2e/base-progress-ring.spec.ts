import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { build } from 'vite'

// Real production consumer assets: deliberately no full, workspace or
// progress-ring component stylesheet. The mock origin is fulfilled locally.
test('base-only production CSS paints ProgressRing in both themes and honors reduced motion', async ({ page }) => {
  const input = resolve(process.cwd(), 'scripts/base-progress-ring-fixture.js')
  const source = `
    import React from 'react'
    import { createRoot } from 'react-dom/client'
    import { UIProvider } from '@weimin96/wiui'
    import { ProgressRing } from '@weimin96/wiui/progress-ring'
    import '@weimin96/wiui/styles/base.css'
    const h = React.createElement
    const example = theme => h(UIProvider, { theme }, [
      h(ProgressRing, { key: 'value', label: theme+' download', value: 45, size: 24, thickness: 2.5, showValue: false }),
      h(ProgressRing, { key: 'pending', label: theme+' pending', indeterminate: true, size: 24, thickness: 2.5, showValue: false }),
    ])
    createRoot(document.getElementById('root')).render(h(React.Fragment, null, example('light'), example('dark')))
  `
  const built = await build({
    configFile: false,
    root: process.cwd(),
    logLevel: 'error',
    plugins: [{
      name: 'base-progress-ring-fixture',
      resolveId: id => id === input ? id : null,
      load: id => id === input ? source : null,
    }],
    build: { write: false, rollupOptions: { input } },
  })
  if (Array.isArray(built) || !('output' in built)) throw new Error('Expected one Vite browser output')
  const entry = built.output.find(file => file.type === 'chunk' && file.isEntry)
  const styles = built.output.filter(file => file.type === 'asset' && file.fileName.endsWith('.css'))
  expect(entry).toBeTruthy(); expect(styles).toHaveLength(1)
  await page.route('http://wiui-base.test/**', async route => {
    const path = new URL(route.request().url()).pathname.slice(1)
    if (!path) {
      await route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head>' +
        styles.map(file => `<link rel="stylesheet" href="/${file.fileName}">`).join('') +
        `</head><body><div id="root"></div><script type="module" src="/${entry!.fileName}"></script></body></html>` })
      return
    }
    const asset = built.output.find(file => file.fileName === path)
    if (!asset) { await route.fulfill({ status: 404 }); return }
    const body = asset.type === 'chunk' ? asset.code : typeof asset.source === 'string' ? asset.source : Buffer.from(asset.source)
    await route.fulfill({ contentType: path.endsWith('.css') ? 'text/css' : 'application/javascript', body })
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('http://wiui-base.test/')
  for (const theme of ['light', 'dark']) {
    const ring = page.getByRole('progressbar', { name: `${theme} download` })
    await expect(ring).toHaveAttribute('aria-valuenow', '45')
    const geometry = await ring.evaluate(el => {
      const track = getComputedStyle(el.querySelector('.wii-progress-ring-track')!)
      const value = getComputedStyle(el.querySelector('.wii-progress-ring-value')!)
      return { track: track.stroke, value: value.stroke, width: parseFloat(value.strokeWidth), rendered: el.getBoundingClientRect().width }
    })
    expect(geometry.track).not.toBe('none')
    expect(geometry.value).not.toBe('none')
    expect(geometry.value).not.toBe(geometry.track)
    expect(geometry.width).toBeGreaterThan(0)
    expect(geometry.rendered).toBe(24)
    await expect(page.getByRole('progressbar', { name: `${theme} pending` }).locator('.wii-progress-ring-value')).toHaveCSS('animation-name', 'wii-ring-spin')
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.getByRole('progressbar', { name: 'light pending' }).locator('.wii-progress-ring-value')).toHaveCSS('animation-name', 'none')
})
