import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, type Page } from '@playwright/test'
import {
  Button, IconButton, Input, NativeSelect, PasswordInput, SearchInput, UIProvider,
  type UIOptions,
} from '@weimin96/wiui'

const sizes = ['xs', 'sm', 'md', 'lg'] as const
const icon = h('svg', { viewBox: '0 0 16 16', 'aria-hidden': true }, h('path', { d: 'M4 8h8' }))
const css = (entry: string): string => readFileSync(entry, 'utf8').replace(
  /^@import\s+["']([^"']+)["'];/gm,
  (_, path: string) => css(path.startsWith('.') ? resolve(dirname(entry), path) : 'packages/tokens/theme.css'),
)
const entries = {
  all: css('packages/ui/styles.css'),
  consumer: css('packages/ui/styles/base.css') + ['button', 'icon-button', 'input', 'native-select', 'search-input', 'password-input']
    .map(name => css('packages/ui/styles/components/' + name + '.css')).join('\n'),
}

function fixture(options: Partial<UIOptions>, sheet = entries.all) {
  const rows = sizes.map(size => h('div', { key: size, id: size },
    h(Button, { size, leftIcon: icon }, '应用'),
    h(IconButton, { size, 'aria-label': '刷新' }, icon),
    size === 'xs' ? null : [
      h(Input, { key: 'plain', size, 'aria-label': '名称' }),
      h(Input, { key: 'shell', size, suffix: icon, 'aria-label': '带图标输入' }),
      h(NativeSelect, { key: 'select', size, 'aria-label': '模式' }, h('option', null, '自动')),
      h(SearchInput, { key: 'search', size, 'aria-label': '查找' }),
      h(PasswordInput, { key: 'password', size, 'aria-label': '密码' }),
    ],
  ))
  return '<style>' + sheet + '</style>' + renderToStaticMarkup(
    h(UIProvider, { ...options, children: rows }),
  )
}

function measure(page: Page, size: typeof sizes[number]) {
  return page.locator('#' + size).evaluate(row => {
    const items = [...row.children]
    const [button, icon] = items
    return {
      heights: items.map(el => el.getBoundingClientRect().height),
      iconWidth: icon!.getBoundingClientRect().width,
      glyphs: [button!, icon!].map(el => el.querySelector('svg')!.getBoundingClientRect().width),
      iconInset: getComputedStyle(icon!).paddingInlineStart,
    }
  })
}

test('compact text actions, square icon actions and fields resolve the same size across CSS entries', async ({ page }) => {
  for (const [entry, sheet] of Object.entries(entries)) for (const theme of ['light', 'dark'] as const) {
    const preset = entry === 'consumer' ? 'clean' : 'studio'
    await page.setContent(fixture({ density: 'compact', preset, theme, motion: 'reduced' }, sheet))
    for (const [index, size] of sizes.entries()) {
      const height = [24, 28, 32, 42][index]!
      const metrics = await measure(page, size)
      expect(metrics.heights).toEqual(Array(size === 'xs' ? 2 : 7).fill(height))
      expect(metrics.iconWidth).toBe(height)
      expect(metrics.iconInset).toBe('0px')
      expect(metrics.glyphs[0]).toBe(metrics.glyphs[1])
    }
    await page.keyboard.press('Tab')
    const action = page.locator('#md').getByRole('button', { name: '刷新' })
    await action.focus()
    await expect(action).toBeFocused()
    expect(await action.evaluate(el => getComputedStyle(el).boxShadow)).not.toBe('none')
  }
})

test('scale override is local to the row; dedicated action and field exceptions remain local', async ({ page }) => {
  await page.setContent(fixture({ density: 'compact' }))
  await page.locator('#md').evaluate(el => el.style.setProperty('--wii-control-height-md', '37px'))
  expect((await measure(page, 'md')).heights).toEqual(Array(7).fill(37))
  expect((await measure(page, 'md')).iconWidth).toBe(37)
  expect((await measure(page, 'sm')).heights).toEqual(Array(7).fill(28))
  await page.locator('#md').evaluate(el => {
    el.style.setProperty('--wii-button-height-md', '39px')
    el.style.setProperty('--wii-field-height-md', '36px')
  })
  expect((await measure(page, 'md')).heights).toEqual([39, 37, 36, 36, 36, 36, 36])
  // Nest a normal/comfortable UIProvider within compact: the outer scale must not leak in.
  for (const [density, expected] of [['default', 36], ['comfortable', 44]] as const) {
    await page.setContent('<div data-wii data-wii-density="compact">' + fixture({ density, preset: 'clean' }) + '</div>')
    expect((await measure(page, 'md')).heights.slice(0, 5)).toEqual(Array(5).fill(expected))
    expect((await measure(page, 'lg')).heights.slice(0, 5)).toEqual([42, 42, 44, 44, 44])
  }
})

test('touch preset and real coarse pointer keep compact actions and fields comfortably targetable', async ({ browser, page }) => {
  await page.setContent(fixture({ density: 'compact', preset: 'touch' }))
  for (const size of sizes) {
    const bounds = await measure(page, size)
    expect(bounds.heights.every(h => h >= 44)).toBe(true)
    expect(bounds.iconWidth).toBeGreaterThanOrEqual(44)
  }
  // Firefox does not implement Playwright's mobile emulation; preset was tested above.
  if (browser.browserType().name() === 'firefox') return
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 430, height: 800 } })
  try {
    const mobile = await context.newPage()
    await mobile.setContent(fixture({ density: 'compact', preset: 'clean' }))
    expect(await mobile.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)
    for (const size of sizes) {
      const bounds = await measure(mobile, size)
      expect(bounds.heights.every(h => h >= 44)).toBe(true)
      expect(bounds.iconWidth).toBeGreaterThanOrEqual(44)
    }
  } finally { await context.close() }
})
