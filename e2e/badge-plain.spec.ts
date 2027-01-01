import { expect, test, type Locator } from '@playwright/test'

test.use({ deviceScaleFactor: 2, viewport: { width: 960, height: 680 } })

async function visualStatus(badge: Locator) {
  return badge.evaluate(el => {
    const style = getComputedStyle(el)
    const before = getComputedStyle(el, '::before')
    const dot = el.querySelector('.wii-badge-dot')
    const dotStyle = dot ? getComputedStyle(dot) : null
    const dotRect = dot?.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    const tokens: Record<string, string> = { neutral: '--wii-muted', primary: '--wii-primary', success: '--wii-success', warning: '--wii-warning', danger: '--wii-danger' }
    const tokenName = tokens[el.getAttribute('data-tone') ?? 'neutral']
    const probe = document.createElement('span')
    probe.style.color = 'var(--wii-text)'
    probe.style.backgroundColor = `var(${tokenName})`
    el.appendChild(probe)
    const expectedText = getComputedStyle(probe).color
    const expectedDot = getComputedStyle(probe).backgroundColor
    probe.remove()
    return {
      background: style.backgroundColor, border: style.borderTopWidth, padding: style.padding,
      text: style.color, expectedText, fontSize: style.fontSize, weight: style.fontWeight,
      pseudo: before.content, dot: dotStyle?.backgroundColor, expectedDot,
      dotWidth: dotRect?.width, dotHeight: dotRect?.height,
      centered: dotRect ? Math.abs(dotRect.y + dotRect.height / 2 - (rect.y + rect.height / 2)) < 1 : true,
      tabIndex: (el as HTMLElement).tabIndex,
    }
  })
}

async function dotIsPainted(badge: Locator) {
  const dot = badge.locator('.wii-badge-dot')
  const image = (await dot.screenshot({ scale: 'device' })).toString('base64')
  const color = await dot.evaluate(el => getComputedStyle(el).backgroundColor)
  return dot.page().evaluate(async ({ image, color }) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + image
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const expected = document.createElement('canvas').getContext('2d')!
    expected.fillStyle = color
    expected.fillRect(0, 0, 1, 1)
    const actual = ctx.getImageData(Math.floor(img.width / 2), Math.floor(img.height / 2), 1, 1).data
    const target = expected.getImageData(0, 0, 1, 1).data
    return Math.hypot(actual[0]! - target[0]!, actual[1]! - target[1]!, actual[2]! - target[2]!) < 12
  }, { image, color })
}

test('plain status uses neutral readable text, transparent background and one optional semantic 6px dot in light/dark/high contrast', async ({ page, browserName }) => {
  await page.goto('/?c=Badge&v=status')
  const stage = page.locator('[data-preview-stage]').first()
  const plain = stage.locator('[data-wii-badge][data-variant="plain"]')
  await expect(plain).toHaveCount(6)
  for (const [theme, contrast] of [['light', 'normal'], ['dark', 'normal'], ['light', 'more'], ['dark', 'more']] as const) {
    await plain.first().evaluate((el, settings) => {
      const provider = el.closest('[data-wii]')!
      provider.setAttribute('data-wii-theme', settings.theme)
      provider.setAttribute('data-wii-contrast', settings.contrast)
    }, { theme, contrast })
    const colors = new Set<string>()
    for (let i = 0; i < 6; i++) {
      const badge = plain.nth(i)
      const style = await visualStatus(badge)
      expect(style).toMatchObject({ background: 'rgba(0, 0, 0, 0)', border: '0px', padding: '0px', fontSize: '12px', weight: '400', pseudo: 'none', centered: true, tabIndex: -1 })
      expect(style.text).toBe(style.expectedText)
      const dot = badge.locator('.wii-badge-dot')
      if (i < 5) {
        await expect(dot).toHaveCount(1)
        await expect(dot).toHaveAttribute('aria-hidden', 'true')
        expect(style.dot).toBe(style.expectedDot)
        expect(style.dotWidth).toBe(6)
        expect(style.dotHeight).toBe(6)
        expect(await dotIsPainted(badge)).toBe(true)
        colors.add(style.dot!)
      } else {
        await expect(dot).toHaveCount(0)
      }
    }
    expect(colors.size).toBe(5)
  }
  const legacy = stage.locator('[data-wii-badge][data-variant="subtle"]').first()
  expect(await legacy.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
  expect(await legacy.evaluate(el => getComputedStyle(el, '::before').content)).not.toBe('none')
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' })
    const firstDot = plain.first().locator('.wii-badge-dot')
    await expect(firstDot).toHaveCSS('forced-color-adjust', 'none')
    expect(await dotIsPainted(plain.first())).toBe(true)
  }
})
