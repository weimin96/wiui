import { expect, test, type Locator } from '@playwright/test'

test.use({ deviceScaleFactor: 2, viewport: { width: 960, height: 680 }, reducedMotion: 'reduce' })

type RGB = [number, number, number]

function rgb(css: string): RGB {
  const channels = css.match(/[\d.]+/g)?.map(Number)
  if (!channels || channels.length < 3) throw new Error('Expected RGB color: ' + css)
  return [channels[0]!, channels[1]!, channels[2]!]
}

function luminance(color: RGB): number {
  const [r, g, b] = color.map(n => {
    const v = n / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(a: RGB, b: RGB): number {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

async function colors(field: Locator) {
  return field.evaluate(el => {
    const style = getComputedStyle(el)
    const placeholder = getComputedStyle(el, '::placeholder')
    let paint: Element | null = el
    let surface = 'rgba(0, 0, 0, 0)'
    while (paint && (surface === 'rgba(0, 0, 0, 0)' || surface === 'transparent')) {
      surface = getComputedStyle(paint).backgroundColor
      paint = paint.parentElement
    }
    return { text: style.color, placeholder: placeholder.color, opacity: placeholder.opacity, surface }
  })
}

// Confirm rendered glyph pixels, not just the CSS cascade. Retina rendering
// makes matching the interior of the glyph possible despite antialiasing.
async function hasGlyphColor(field: Locator, target: RGB) {
  const data = (await field.screenshot({ caret: 'hide', scale: 'device' })).toString('base64')
  return field.page().evaluate(async ({ data, target }) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + data
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const { data: pixels } = ctx.getImageData(0, 0, img.width, img.height)
    let matches = 0
    for (let y = 4; y < img.height - 4; y++) {
      for (let x = 4; x < img.width - 4; x++) {
        const i = (y * img.width + x) * 4
        if (Math.hypot(pixels[i]! - target[0], pixels[i + 1]! - target[1], pixels[i + 2]! - target[2]) < 16) matches++
      }
    }
    return matches > 3
  }, { data, target })
}

const fields = [
  ['Input', '.wii-input'],
  ['Textarea', '.wii-textarea'],
  ['SearchInput', '.wii-search-input-field'],
  ['PasswordInput', '.wii-password-input-field'],
] as const

for (const [component, selector] of fields) {
  test(component + ' renders a distinct accessible placeholder on light/dark normal and gray surfaces without altering value color', async ({ page }) => {
    await page.goto('/?c=' + component)
    const field = page.locator('[data-preview-stage]').first().locator(selector).first()
    await field.fill('')
    await field.evaluate((el: HTMLInputElement | HTMLTextAreaElement) => { el.placeholder = '9 示例设备' })

    for (const [theme, text, secondary, placeholder, normal, gray] of [
      ['light', '#1f242d', '#4e5969', 'rgb(101, 109, 122)', '#ffffff', '#f0f2f5'],
      ['dark', '#f0f3f8', '#b4c0d0', 'rgb(146, 158, 174)', '#1b2029', '#232a36'],
    ] as const) {
      // A consuming app is allowed to customize text and surface tokens
      // without accidentally collapsing placeholder and secondary text roles.
      for (const surface of [normal, gray]) {
        await field.evaluate((el, vars) => {
          const provider = el.closest<HTMLElement>('[data-wii]')!
          provider.setAttribute('data-wii-theme', vars.theme)
          provider.style.setProperty('--wii-text', vars.text)
          provider.style.setProperty('--wii-muted', vars.secondary)
          provider.style.setProperty('--wii-subtle', vars.secondary)
          for (const token of ['--wii-surface', '--wii-surface-raised', '--wii-surface-subtle', '--wii-surface-hover', '--wii-surface-sunken']) {
            provider.style.setProperty(token, vars.surface)
          }
        }, { theme, text, secondary, surface })
        await expect.poll(async () => {
          const style = await colors(field)
          return contrast(rgb(style.placeholder), rgb(style.surface))
        }).toBeGreaterThanOrEqual(4.5)
        const current = await colors(field)
        expect(current.placeholder).toBe(placeholder)
        expect(current.opacity).toBe('1')
        expect(contrast(rgb(current.placeholder), rgb(current.surface))).toBeGreaterThanOrEqual(4.5)
        expect(contrast(rgb(current.placeholder), rgb(current.text))).toBeGreaterThanOrEqual(2)
        expect(await hasGlyphColor(field, rgb(current.placeholder))).toBe(true)
        await field.focus()
        expect((await colors(field)).placeholder).toBe(placeholder)
        await field.fill('9 示例设备')
        const entered = await colors(field)
        expect(entered.text).toBe(current.text)
        expect(await hasGlyphColor(field, rgb(entered.text))).toBe(true)
        await field.fill('')
        await field.blur()
        await expect.poll(async () => (await colors(field)).placeholder).toBe(placeholder)
      }
      // Disabled controls retain the previous muted placeholder styling.
      await field.evaluate((el: HTMLInputElement | HTMLTextAreaElement) => { el.disabled = true })
      await expect(field).toBeDisabled()
      const disabled = await colors(field)
      expect(disabled.placeholder).not.toBe(placeholder)
      await field.evaluate((el: HTMLInputElement | HTMLTextAreaElement) => { el.disabled = false })
    }
  })
}

test('high contrast placeholder color is separately verified and forced colors use the OS semantic role', async ({ page, browserName }) => {
  await page.goto('/?c=Input')
  const field = page.locator('[data-preview-stage]').first().locator('.wii-input').first()
  for (const theme of ['light', 'dark'] as const) {
    await field.evaluate((el, mode) => {
      const provider = el.closest('[data-wii]')!
      provider.setAttribute('data-wii-theme', mode)
      provider.setAttribute('data-wii-contrast', 'more')
    }, theme)
    await expect.poll(async () => {
      const style = await colors(field)
      return contrast(rgb(style.placeholder), rgb(style.surface))
    }).toBeGreaterThanOrEqual(7)
    const current = await colors(field)
    expect(contrast(rgb(current.placeholder), rgb(current.surface))).toBeGreaterThanOrEqual(7)
    expect(current.text).not.toBe(current.placeholder)
    expect(await hasGlyphColor(field, rgb(current.placeholder))).toBe(true)
  }
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' })
    const expected = await page.evaluate(() => {
      const el = document.createElement('span')
      el.style.color = 'GrayText'
      document.body.appendChild(el)
      const color = getComputedStyle(el).color
      el.remove()
      return color
    })
    await expect.poll(async () => (await colors(field)).placeholder).toBe(expected)
  }
})
