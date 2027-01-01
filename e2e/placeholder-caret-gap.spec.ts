import { expect, test, type Locator } from '@playwright/test'

test.use({ deviceScaleFactor: 2, viewport: { width: 960, height: 680 }, reducedMotion: 'reduce' })

type Pixels = { caretMin: number | null; caretMax: number | null; textMin: number; textMax: number }
type FocusedPixels = Pixels & { caretMin: number; caretMax: number }

async function screenshotGlyphs(field: Locator): Promise<Pixels | null> {
  const data = (await field.screenshot({ caret: 'initial', animations: 'allow', scale: 'device' })).toString('base64')
  return field.page().evaluate(async base64 => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + base64
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const { data } = ctx.getImageData(0, 0, img.width, img.height)
    const caret: number[] = []
    const text: number[] = []
    // Distinguish the actual rasterized native caret and placeholder glyphs;
    // this reads physical pixels, not only computed CSS.
    for (let y = 3; y < img.height - 3; y++) {
      for (let x = 0; x < img.width; x++) {
        const i = (y * img.width + x) * 4
        const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
        if (r > 170 && g < 75 && b < 90) caret.push(x)
        if (g > 85 && r < 65 && b < 65) text.push(x)
      }
    }
    if (!text.length) return null
    return {
      caretMin: caret.length ? Math.min(...caret) : null,
      caretMax: caret.length ? Math.max(...caret) : null,
      textMin: Math.min(...text),
      textMax: Math.max(...text),
    }
  }, data)
}

async function pixelsWithFreshCaret(field: Locator): Promise<FocusedPixels> {
  for (let attempt = 0; attempt < 4; attempt++) {
    await field.blur()
    await field.focus()
    const pixels = await screenshotGlyphs(field)
    if (pixels?.caretMin != null && pixels.caretMax != null) {
      return { ...pixels, caretMin: pixels.caretMin, caretMax: pixels.caretMax }
    }
  }
  throw new Error('Native caret/placeholder pixels not visible in fresh focus screenshot')
}

async function unfocusedPixels(field: Locator): Promise<Pixels> {
  await field.blur()
  const pixels = await screenshotGlyphs(field)
  expect(pixels).not.toBeNull()
  expect(pixels!.caretMin).toBeNull()
  return pixels!
}

const fields = [
  ['Input', '.wii-input'],
  ['Textarea', '.wii-textarea'],
  ['SearchInput', '.wii-search-input-field'],
  ['PasswordInput', '.wii-password-input-field'],
] as const

for (const [component, selector] of fields) {
  test(component + ' keeps empty placeholder glyphs stationary across focus; native caret and selection stay in place', async ({ page }) => {
    await page.goto('/?c=' + component)
    const field = page.locator('[data-preview-stage]').first().locator(selector).first()
    await expect(field).toBeVisible()
    await field.fill('')
    await page.addStyleTag({ content: `[data-preview-stage] ${selector} {caret-color:#e12630;--wii-placeholder:#008800}` })

    for (const theme of ['light', 'dark'] as const) {
      for (const dir of ['ltr', 'rtl'] as const) {
        await field.evaluate((el: HTMLInputElement | HTMLTextAreaElement, vars) => {
          el.dir = vars.dir
          el.closest('[data-wii]')!.setAttribute('data-wii-theme', vars.theme)
          el.placeholder = vars.dir === 'ltr' ? '9 位 ID 或完整 UUID' : 'معرّف الجهاز الكامل'
          // The established legacy variable remains a valid host override.
          el.style.setProperty('--wii-placeholder-focus-gap', '0px')
        }, { theme, dir })
        const original = await pixelsWithFreshCaret(field)
        const before = await field.evaluate(el => {
          const css = getComputedStyle(el)
          return { padding: css.paddingInlineStart, indent: css.textIndent }
        })
        await field.evaluate(el => el.style.removeProperty('--wii-placeholder-focus-gap'))
        const blurred = await unfocusedPixels(field)
        await expect.poll(() => field.evaluate(el => getComputedStyle(el, '::placeholder').textIndent)).toBe('5px')
        const corrected = await pixelsWithFreshCaret(field)
        const after = await field.evaluate(el => {
          const css = getComputedStyle(el)
          return { padding: css.paddingInlineStart, indent: css.textIndent }
        })
        expect(after).toEqual(before)
        expect(Math.abs(corrected.caretMin - original.caretMin)).toBeLessThanOrEqual(1)
        expect(Math.abs(corrected.caretMax - original.caretMax)).toBeLessThanOrEqual(1)

        const glyphShift = dir === 'ltr' ? corrected.textMin - original.textMin : original.textMax - corrected.textMax
        const gap = dir === 'ltr' ? corrected.textMin - corrected.caretMax - 1 : corrected.caretMin - corrected.textMax - 1
        expect(glyphShift).toBeGreaterThanOrEqual(8)
        expect(glyphShift).toBeLessThanOrEqual(12)
        expect(gap).toBeGreaterThanOrEqual(5)
        expect(Math.abs(corrected.textMin - blurred.textMin)).toBeLessThanOrEqual(1)
        expect(Math.abs(corrected.textMax - blurred.textMax)).toBeLessThanOrEqual(1)
        await expect.poll(() => field.evaluate(el => getComputedStyle(el, '::placeholder').textIndent)).toBe('5px')
        const blurredAgain = await unfocusedPixels(field)
        expect(Math.abs(corrected.textMin - blurredAgain.textMin)).toBeLessThanOrEqual(1)
        expect(Math.abs(corrected.textMax - blurredAgain.textMax)).toBeLessThanOrEqual(1)

        await field.focus()
        await page.keyboard.insertText('设备９')
        await expect(field).toHaveValue('设备９')
        const selection = await field.evaluate((el: HTMLInputElement | HTMLTextAreaElement) => {
          el.setSelectionRange(1, 2)
          return { selected: [el.selectionStart, el.selectionEnd], indent: getComputedStyle(el).textIndent, placeholder: el.matches(':placeholder-shown') }
        })
        expect(selection.selected).toEqual([1, 2])
        expect(selection.indent).toBe(before.indent)
        expect(selection.placeholder).toBe(false)
        await expect.poll(() => field.evaluate(el => getComputedStyle(el, '::placeholder').textIndent)).toBe('0px')
        await field.fill('')
        await field.blur()
        await expect.poll(() => field.evaluate(el => getComputedStyle(el, '::placeholder').textIndent)).toBe('5px')
      }
    }

    await field.evaluate((el: HTMLInputElement | HTMLTextAreaElement) => { el.readOnly = true })
    await field.focus()
    await expect.poll(() => field.evaluate(el => getComputedStyle(el, '::placeholder').textIndent)).toBe('0px')
    await field.evaluate((el: HTMLInputElement | HTMLTextAreaElement) => { el.readOnly = false; el.disabled = true })
    await expect(field).toBeDisabled()
    await expect.poll(() => field.evaluate(el => getComputedStyle(el, '::placeholder').textIndent)).toBe('0px')
    await field.evaluate((el: HTMLInputElement | HTMLTextAreaElement) => {
      el.disabled = false
      el.removeAttribute('placeholder')
    })
    await field.focus()
    expect(await field.evaluate(el => el.matches(':placeholder-shown'))).toBe(false)
    await expect.poll(() => field.evaluate(el => getComputedStyle(el, '::placeholder').textIndent)).toBe('0px')
  })
}
