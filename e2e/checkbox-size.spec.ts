import { expect, test, type Locator } from '@playwright/test'

test.use({ deviceScaleFactor: 2, viewport: { width: 960, height: 680 }, reducedMotion: 'reduce' })

async function geometry(checkbox: Locator) {
  return checkbox.evaluate(el => {
    const label = el.closest('label')!
    const glyph = label.querySelector<HTMLElement>('.wii-checkbox-glyph')!
    const before = getComputedStyle(glyph, '::before')
    const after = getComputedStyle(glyph, '::after')
    const native = getComputedStyle(el)
    const row = label.getBoundingClientRect()
    const text = label.querySelector('.wii-checkbox-text')?.getBoundingClientRect()
    const direction = getComputedStyle(label).direction
    return {
      markWidth: parseFloat(before.width), markHeight: parseFloat(before.height), radius: before.borderRadius,
      tickOpacity: after.opacity, tickWidth: parseFloat(after.width), tickOffset: parseFloat(after.insetInlineStart),
      tickStroke: parseFloat(after.borderBottomWidth), tickColor: after.borderBottomColor,
      nativeWidth: parseFloat(native.width), nativeHeight: parseFloat(native.height), nativeOpacity: native.opacity,
      nativeAppearance: native.appearance, markDisplay: getComputedStyle(glyph).display,
      focusShadow: before.boxShadow, fill: before.backgroundColor, rowHeight: row.height, rowWidth: row.width,
      textOffset: text ? (direction === 'rtl' ? row.right - text.right : text.left - row.left) : undefined,
      direction,
    }
  })
}

// Verify the active glyph really paints inside the compact colored square, not
// only that CSS assigned a smaller size to its pseudo-elements.
async function markPixels(checkbox: Locator, kind: 'mixed' | 'checked') {
  const metrics = await geometry(checkbox)
  const raw = (await checkbox.locator('..').locator('.wii-checkbox-glyph').screenshot({ scale: 'device', animations: 'disabled' })).toString('base64')
  return checkbox.page().evaluate(async ({ raw, metrics, kind }) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + raw
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const { data } = ctx.getImageData(0, 0, img.width, img.height)
    const scale = img.width / metrics.markWidth
    const channels = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number)
    const stroke = channels(metrics.tickColor)
    const fill = channels(metrics.fill)
    const glyph: number[][] = []
    let filled = 0
    const near = (x: number, y: number, color: number[]) => {
      const i = (y * img.width + x) * 4
      return Math.hypot(...color.map((c, k) => data[i + k]! - c)) < 25
    }
    // Only count stroke pixels bracketed by the colored fill on this scanline.
    // The page outside the rounded corners can be the same color as the mark.
    for (let y = 0; y < img.height; y++) {
      let first = img.width, last = -1
      for (let x = 0; x < img.width; x++) if (near(x, y, fill)) {
        first = Math.min(first, x)
        last = x
        filled++
      }
      for (let x = first + 1; x < last; x++) if (near(x, y, stroke)) glyph.push([x, y])
    }
    if (glyph.length < 8 || filled < 30) return { ok: false, n: glyph.length, filled, metrics }
    const xs = glyph.map(point => point[0]!)
    const ys = glyph.map(point => point[1]!)
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2
    const midY = (Math.min(...ys) + Math.max(...ys)) / 2
    return {ok: Math.abs(midX - img.width / 2) < scale * 2.5 && Math.abs(midY - img.height / 2) < scale * 2.5 &&
      (kind !== 'mixed' || Math.max(...xs) - Math.min(...xs) > Math.max(...ys) - Math.min(...ys)), n:glyph.length, filled, midX, midY, metrics}
  }, { raw, metrics, kind })
}

test('sm checkbox in a real compact group paints 14px square and centered glyphs while retaining hit targets in both themes and directions', async ({ page }) => {
  await page.goto('/?c=Checkbox&v=group')
  const stage = page.locator('[data-preview-stage]').first()
  const mixed = stage.getByRole('checkbox', { name: '全选' })
  const checked = stage.getByRole('checkbox', { name: '设计规范' })
  const unchecked = stage.getByRole('checkbox', { name: '变更记录' })
  await expect(mixed).toHaveJSProperty('indeterminate', true)
  await expect(checked).toBeChecked()
  await expect(unchecked).not.toBeChecked()
  for (const theme of ['light', 'dark']) for (const direction of ['ltr', 'rtl']) {
    await mixed.evaluate((el, settings) => {
      const provider = el.closest('[data-wii]')!
      provider.setAttribute('data-wii-theme', settings.theme)
      provider.setAttribute('dir', settings.direction)
    }, { theme, direction })
    for (const checkbox of [mixed, checked, unchecked]) {
      const g = await geometry(checkbox)
      expect(g.markWidth).toBe(14)
      expect(g.markHeight).toBe(14)
      expect(g.nativeWidth).toBe(18)
      expect(g.nativeHeight).toBe(18)
      expect(g.rowHeight).toBeGreaterThanOrEqual(28)
      expect(g.nativeOpacity).toBe('0')
      expect(g.textOffset).toBeCloseTo(22, 0)
      expect(g.direction).toBe(direction)
    }
    expect(await markPixels(mixed, 'mixed')).toMatchObject({ ok: true })
    expect(await markPixels(checked, 'checked')).toMatchObject({ ok: true })
    expect((await geometry(unchecked)).tickOpacity).toBe('0')
  }
  // The separate text label is still an activation target; Space works on the
  // native checkbox and the label paints the visible keyboard-focus ring.
  await unchecked.locator('..').locator('.wii-checkbox-text').click()
  await expect(unchecked).toBeChecked()
  // WebKit on macOS may skip native controls in sequential tabbing by OS
  // preference. Move focus explicitly after keyboard modality, then use Space.
  await page.keyboard.press('Tab')
  await unchecked.focus()
  await expect(unchecked).toBeFocused()
  await page.keyboard.press('Space')
  await expect(unchecked).not.toBeChecked()
  await expect.poll(() => unchecked.evaluate(el => el.matches(':focus-visible'))).toBe(true)
  expect((await geometry(unchecked)).focusShadow).not.toBe('none')
})

test('checked and mixed marks stay in the square of a padded, top-aligned multiline label', async ({ page }) => {
  await page.goto('/?c=Checkbox&v=group')
  const stage = page.locator('[data-preview-stage]').first()
  for (const [name, kind] of [['全选', 'mixed'], ['设计规范', 'checked']] as const) {
    const checkbox = stage.getByRole('checkbox', { name })
    if (kind === 'mixed') await expect(checkbox).toHaveJSProperty('indeterminate', true)
    else await expect(checkbox).toBeChecked()
    const row = checkbox.locator('..')
    await row.evaluate(el => {
      Object.assign(el.style, { alignItems: 'flex-start', padding: '8px 12px' })
      el.setAttribute('data-size', 'md')
      const note = document.createElement('span')
      note.style.display = 'block'
      note.textContent = '本次连接可读取授权目录'
      el.querySelector('.wii-checkbox-text')!.append(note)
    })
    const rowBox = (await row.boundingBox())!
    const glyphBox = (await row.locator('.wii-checkbox-glyph').boundingBox())!
    expect(glyphBox.y - rowBox.y).toBeCloseTo(8, 0)
    expect(rowBox.height / 2 - (glyphBox.y - rowBox.y + glyphBox.height / 2)).toBeGreaterThan(6)
    expect(await markPixels(checkbox, kind)).toMatchObject({ ok: true })
  }
})

test('default and large glyph geometry, disabled small glyph, and native forced-color fallback', async ({ page, browserName }) => {
  await page.goto('/?c=Checkbox&v=single')
  let checkbox = page.locator('[data-preview-stage]').first().getByRole('checkbox')
  expect(await geometry(checkbox)).toMatchObject({ markWidth: 18, markHeight: 18, nativeWidth: 18 })
  // Large uses the same public size-to-data-attribute mapping (covered by the
  // component unit test); confirm its independent CSS geometry in the browser.
  await checkbox.locator('..').evaluate(el => el.setAttribute('data-size', 'lg'))
  expect(await geometry(checkbox)).toMatchObject({ markWidth: 22, markHeight: 22, nativeWidth: 22 })
  await checkbox.check()
  await expect.poll(() => markPixels(checkbox, 'checked')).toMatchObject({ ok: true })
  await page.goto('/?c=Checkbox&v=disabled')
  checkbox = page.locator('[data-preview-stage]').first().getByRole('checkbox')
  await expect(checkbox).toBeDisabled()
  await expect(checkbox).toBeChecked()
  expect(await geometry(checkbox)).toMatchObject({ markWidth: 14, markHeight: 14, tickOpacity: '1' })
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' })
    expect(await geometry(checkbox)).toMatchObject({ markDisplay: 'none', nativeWidth: 14, nativeHeight: 14, nativeOpacity: '1', nativeAppearance: 'auto' })
    await expect(checkbox).toBeChecked()
    await expect(checkbox).toBeDisabled()
  }
})
