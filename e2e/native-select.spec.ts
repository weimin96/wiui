import { test, expect } from '@playwright/test'

test('native select changes and resets real form state at desktop and narrow widths', async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 880 })
    await page.goto('/?c=NativeSelect')
    const stage = page.locator('[data-preview-stage]').first()
    const native = stage.getByRole('combobox', { name: '网络模式' })
    await expect(native).toBeVisible()
    await expect(native).toHaveValue('relay')
    expect(await native.evaluate(node => node.tagName)).toBe('SELECT')
    await native.focus()
    expect(await native.evaluate(node => node === document.activeElement)).toBe(true)
    await native.selectOption('direct')
    await expect(native).toHaveValue('direct')
    expect(await native.evaluate((node: HTMLSelectElement) => new FormData(node.form!).get('networkMode'))).toBe('direct')
    await stage.getByRole('button', { name: '重置' }).click()
    await expect(native).toHaveValue('relay')
    const box = await native.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.width).toBeLessThanOrEqual(width)
  }
})

// Read actual rasterized caret pixels rather than relying on a browser's
// reported native widget padding (WebKit and Chromium report this differently).
async function measureCaret(select: import('@playwright/test').Locator, rtl: boolean) {
  await expect(select).toHaveCSS('appearance', 'none')
  const color = await select.evaluate(el => getComputedStyle(el).color)
  const screenshot = (await select.screenshot({ scale: 'css' })).toString('base64')
  return select.page().evaluate(async ({ screenshot, color, rtl }) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + screenshot
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const tone = ctx.getImageData(0, 0, 1, 1).data
    ctx.drawImage(image, 0, 0)
    const { data } = ctx.getImageData(0, 0, image.width, image.height)
    const points: Array<{ x: number; y: number }> = []
    const xStart = rtl ? 3 : image.width - 28
    const xEnd = rtl ? 28 : image.width - 3
    for (let y = 4; y < image.height - 4; y++) {
      for (let x = xStart; x < xEnd; x++) {
        const offset = (y * image.width + x) * 4
        if (Math.hypot(data[offset]! - tone[0]!, data[offset + 1]! - tone[1]!, data[offset + 2]! - tone[2]!) <= 28) points.push({ x, y })
      }
    }
    if (!points.length) return null
    const minX = Math.min(...points.map(p => p.x))
    const maxX = Math.max(...points.map(p => p.x))
    const minY = Math.min(...points.map(p => p.y))
    const maxY = Math.max(...points.map(p => p.y))
    return {
      width: maxX - minX + 1,
      height: maxY - minY + 1,
      inset: rtl ? minX : image.width - 1 - maxX,
      verticalOffset: Math.abs((minY + maxY) / 2 - (image.height - 1) / 2),
      count: points.length,
    }
  }, { screenshot, color, rtl })
}

test('single-select caret has visible inline-end clearance and is centered for all visual sizes, themes and directions', async ({ page }) => {
  for (const variant of ['compact', 'default', 'large']) {
    await page.goto('/?c=NativeSelect&v=' + variant)
    const select = page.locator('[data-preview-stage]').first().getByRole('combobox', { name: '网络模式' })
    await expect(select).toBeVisible()
    // Narrow the long-label variant so actual clipping exercises the caret's reservation.
    await select.evaluate((el, size) => {
      el.style.width = size === 'large' ? '132px' : '250px'
      if (size === 'default') { el.style.height = '32px'; el.style.minHeight = '32px' }
    }, variant)
    if (variant === 'large') await select.selectOption('direct')
    for (const [direction, theme] of [['ltr', 'light'], ['ltr', 'dark'], ['rtl', 'light'], ['rtl', 'dark']] as const) {
      await select.evaluate((el, prefs) => {
        el.setAttribute('dir', prefs.direction)
        el.closest('[data-wii]')!.setAttribute('data-wii-theme', prefs.theme)
      }, { direction, theme })
      const actual = await select.evaluate(el => {
        const style = getComputedStyle(el)
        return { padding: parseFloat(style.paddingInlineEnd), repeat: style.backgroundRepeat, size: style.backgroundSize }
      })
      expect(actual.padding).toBeGreaterThanOrEqual(30)
      expect(actual.repeat).toContain('no-repeat')
      expect(actual.size).toContain('6px 6px')
      const caret = await measureCaret(select, direction === 'rtl')
      expect(caret).not.toBeNull()
      expect(caret!.inset).toBeGreaterThanOrEqual(10)
      expect(caret!.inset).toBeLessThanOrEqual(13)
      expect(caret!.width).toBeGreaterThanOrEqual(9)
      expect(caret!.width).toBeLessThanOrEqual(13)
      expect(caret!.height).toBeGreaterThanOrEqual(4)
      expect(caret!.height).toBeLessThanOrEqual(8)
      expect(caret!.verticalOffset).toBeLessThanOrEqual(1.5)
      expect(caret!.count).toBeGreaterThan(10)
    }
    await select.hover()
    expect(await select.evaluate(el => getComputedStyle(el).backgroundImage)).toContain('linear-gradient')
    await select.focus()
    await expect(select).toBeFocused()
    await expect(select).toHaveCSS('appearance', 'none')
    expect(await select.evaluate(el => getComputedStyle(el).backgroundImage)).toContain('linear-gradient')
    await select.selectOption('relay')
    await expect(select).toHaveValue('relay')
  }
})

test('native multiple-select retains its system appearance; forced colors restore the system caret', async ({ page, browserName }) => {
  await page.goto('/?c=NativeSelect&v=multiple')
  const list = page.getByRole('listbox', { name: '可用网络' })
  await expect(list).toHaveCSS('appearance', 'auto')
  await expect(list).toHaveCSS('background-image', 'none')
  await page.goto('/?c=NativeSelect&v=disabled')
  const disabled = page.getByRole('combobox', { name: '网络模式' })
  await expect(disabled).toBeDisabled()
  await expect(disabled).toHaveCSS('appearance', 'none')
  expect(await disabled.evaluate(el => getComputedStyle(el).backgroundImage)).toContain('linear-gradient')
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.goto('/?c=NativeSelect')
    const single = page.getByRole('combobox', { name: '网络模式' })
    await expect(single).toHaveCSS('appearance', 'auto')
    await expect(single).toHaveCSS('background-image', 'none')
    await single.selectOption('direct')
    await expect(single).toHaveValue('direct')
  }
})
