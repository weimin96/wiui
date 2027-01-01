import { expect, test, type Locator } from '@playwright/test'

test.use({ deviceScaleFactor: 2, viewport: { width: 960, height: 680 }, reducedMotion: 'reduce' })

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
  await expect(plain).toHaveCount(8)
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

async function animationFrame(indicator: Locator, middle: boolean) {
  return indicator.evaluate((el, halfway) => {
    const animation = el.getAnimations().find(a => a instanceof CSSAnimation) as CSSAnimation | undefined
    if (!animation) throw new Error('Expected an opted-in CSS status animation')
    animation.pause()
    const duration = Number(animation.effect!.getTiming().duration)
    animation.currentTime = halfway ? duration / 2 : 0
    const style = getComputedStyle(el)
    const bounds = el.getBoundingClientRect()
    const parent = el.parentElement!.getBoundingClientRect()
    return { name: animation.animationName, duration, opacity: style.opacity, transform: style.transform, width: bounds.width, parentWidth: parent.width, parentHeight: parent.height }
  }, middle)
}

test('opt-in status pulse animates only its dot or replacement icon, without layout shifts, and respects motion preferences', async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?c=Badge&v=status')
  const stage = page.locator('[data-preview-stage]').first()
  const dotBadge = stage.getByText('协作中', { exact: true })
  const iconBadge = stage.getByText('在线', { exact: true })
  const dot = dotBadge.locator('.wii-badge-dot')
  const icon = iconBadge.locator('.wii-badge-indicator')
  await expect(dot).toHaveCount(1)
  await expect(icon).toHaveCount(1)
  await expect(iconBadge.locator('.wii-badge-dot')).toHaveCount(0)
  await expect(icon).toHaveAttribute('aria-hidden', 'true')
  expect(await iconBadge.evaluate(el => getComputedStyle(el, '::before').content)).toBe('none')
  await expect(stage.getByText('离线', { exact: true }).locator('.wii-badge-dot')).toHaveCSS('animation-name', 'none')
  await expect(dotBadge).toHaveCSS('animation-name', 'none')
  await expect(iconBadge).toHaveCSS('animation-name', 'none')
  const d0 = await animationFrame(dot, false)
  const d1 = await animationFrame(dot, true)
  const i0 = await animationFrame(icon, false)
  const i1 = await animationFrame(icon, true)
  expect(d0).toMatchObject({ name: 'wii-badge-dot-pulse', duration: 2800, opacity: '1' })
  expect(d1.opacity).toBe('0.78')
  expect(d1.width).toBeGreaterThan(d0.width)
  expect(d1.width).toBeLessThanOrEqual(6.7)
  expect(d1.parentWidth).toBe(d0.parentWidth)
  expect(d1.parentHeight).toBe(d0.parentHeight)
  expect(i0).toMatchObject({ name: 'wii-badge-indicator-pulse', duration: 2800, opacity: '1', transform: 'none' })
  expect(i1).toMatchObject({ opacity: '0.78', transform: 'none', width: i0.width, parentWidth: i0.parentWidth, parentHeight: i0.parentHeight })
  // The custom icon retains the same semantic tone as a standard status dot.
  expect(await icon.evaluate(el => getComputedStyle(el).color)).toBe(await dot.evaluate(el => getComputedStyle(el).backgroundColor))
  const provider = async (motion?: 'full' | 'reduced', scale?: string) => dotBadge.evaluate((el, settings) => {
    const scope = el.closest<HTMLElement>('[data-wii]')!
    if (settings.motion) scope.setAttribute('data-wii-motion', settings.motion)
    if (settings.scale === undefined) scope.style.removeProperty('--wii-motion-scale')
    else scope.style.setProperty('--wii-motion-scale', settings.scale)
  }, { motion, scale })
  await provider('full', '0.5')
  await expect(dot).toHaveCSS('animation-duration', '1.4s')
  await expect(icon).toHaveCSS('animation-duration', '1.4s')
  await provider('full', '0')
  await expect(dot).toHaveCSS('animation-duration', '0s')
  await expect(icon).toHaveCSS('animation-duration', '0s')
  await provider('reduced')
  for (const mark of [dot, icon]) {
    await expect(mark).toHaveCSS('animation-name', 'none')
    await expect(mark).toHaveCSS('opacity', '1')
    await expect(mark).toHaveCSS('transform', 'none')
  }
  await provider('full')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const mark of [dot, icon]) {
    await expect(mark).toHaveCSS('animation-name', 'none')
    await expect(mark).toHaveCSS('opacity', '1')
    await expect(mark).toHaveCSS('transform', 'none')
  }
  if (browserName === 'chromium') {
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' })
    await expect(dot).toHaveCSS('animation-name', 'none')
    await expect(icon).toHaveCSS('animation-name', 'none')
  }
})

async function staggerOpacities(badge: Locator, time: number) {
  return badge.evaluate((el, currentTime) => {
    const segments = [...el.querySelectorAll<SVGElement>('[data-wii-motion-segment]')]
    return segments.map(segment => {
      const animation = segment.getAnimations().find(a => a instanceof CSSAnimation)!
      animation.pause()
      animation.currentTime = currentTime
      return Number(getComputedStyle(segment).opacity)
    })
  }, time)
}

test('staggered indicator illuminates only marked SVG segments from the lowest index through the last, with stable geometry and motion preferences', async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?c=Badge&v=status')
  const badge = page.locator('[data-preview-stage]').first().getByText('信号在线', { exact: true })
  const segments = badge.locator('[data-wii-motion-segment]')
  await expect(segments).toHaveCount(4)
  await expect(badge.locator('.wii-badge-indicator')).toHaveCSS('animation-name', 'none')
  await expect(badge.locator('.wii-badge-dot')).toHaveCount(0)
  for (let i = 0; i < 4; i++) {
    await expect(segments.nth(i)).toHaveCSS('animation-name', 'wii-badge-segment-stagger')
    await expect(segments.nth(i)).toHaveCSS('animation-delay', `${i * 0.18}s`)
    await expect(segments.nth(i)).toHaveCSS('animation-duration', '2.4s')
  }
  const before = (await badge.boundingBox())!
  // Pause the *real* computed CSS animations on both browser engines and
  // sample elapsed-time frames, including each element's staggered delay.
  for (let visible = 1; visible <= 4; visible++) {
    const opacities = await staggerOpacities(badge, 160 + (visible - 1) * 180)
    expect(opacities.slice(0, visible)).toEqual(new Array(visible).fill(1))
    opacities.slice(visible).forEach(value => expect(value).toBeLessThan(0.4))
    const current = (await badge.boundingBox())!
    expect(current.width).toBe(before.width)
    expect(current.height).toBe(before.height)
  }
  // Opt-in must not style arbitrary unmarked SVG children.
  await badge.evaluate(el => {
    const svg = el.querySelector('svg')!
    const unmarked = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    unmarked.setAttribute('d', 'M2 22h1')
    unmarked.setAttribute('data-testid', 'unmarked')
    svg.appendChild(unmarked)
  })
  await expect(badge.getByTestId('unmarked')).toHaveCSS('animation-name', 'none')
  const configureMotion = (motion: 'system' | 'reduced', scale?: string) => badge.evaluate((el, settings) => {
    const scope = el.closest<HTMLElement>('[data-wii]')!
    scope.setAttribute('data-wii-motion', settings.motion)
    if (settings.scale === undefined) scope.style.removeProperty('--wii-motion-scale')
    else scope.style.setProperty('--wii-motion-scale', settings.scale)
  }, { motion, scale })
  await configureMotion('system', '0.5')
  await expect(segments.last()).toHaveCSS('animation-duration', '1.2s')
  await expect(segments.last()).toHaveCSS('animation-delay', '0.27s')
  await configureMotion('system', '0')
  for (const segment of await segments.all()) {
    await expect(segment).toHaveCSS('animation-duration', '0s')
    await expect(segment).toHaveCSS('opacity', '1')
  }
  await configureMotion('reduced')
  for (const segment of await segments.all()) {
    await expect(segment).toHaveCSS('animation-name', 'none')
    await expect(segment).toHaveCSS('opacity', '1')
  }
  await configureMotion('system')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const segment of await segments.all()) {
    await expect(segment).toHaveCSS('animation-name', 'none')
    await expect(segment).toHaveCSS('opacity', '1')
  }
  if (browserName === 'chromium') {
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' })
    await expect(segments.first()).toHaveCSS('animation-name', 'none')
    await expect(segments.first()).toHaveCSS('opacity', '1')
  }
})
