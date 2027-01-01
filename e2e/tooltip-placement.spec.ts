import { expect, test, type Locator } from '@playwright/test'

async function inViewport(tooltip: Locator, minWidth = 0) {
  await expect(tooltip).toBeVisible()
  await expect.poll(async () => {
    const box = await tooltip.boundingBox()
    const viewport = await tooltip.page().evaluate(() => {
      const v = visualViewport
      return { x: v?.offsetLeft ?? 0, y: v?.offsetTop ?? 0, w: v?.width ?? innerWidth, h: v?.height ?? innerHeight }
    })
    return Boolean(box && box.x >= viewport.x + 6 && box.y >= viewport.y + 6 &&
      box.x + box.width <= viewport.x + viewport.w - 6 &&
      box.y + box.height <= viewport.y + viewport.h - 6 && box.width >= minWidth)
  }).toBe(true)
}

test('top-right narrow-window tooltip gets intrinsic width, flips, and follows a moving anchor', async ({ page }) => {
  for (const [width, height] of [[960, 680], [720, 520], [320, 480]] as const) {
    await page.setViewportSize({ width, height })
    await page.goto('/?c=Tooltip&v=placement')
    const anchor = page.getByTestId('edge-anchor')
    await anchor.evaluate(el => {
      Object.assign(el.style, { position: 'fixed', top: '8px', right: '8px', left: 'auto', bottom: 'auto', zIndex: '40' })
    })
    await anchor.focus()
    const tip = page.getByRole('tooltip').filter({ hasText: 'MacBook-Pro-Backend' })
    await inViewport(tip, Math.min(width - 20, 210))
    await expect(tip).toHaveAttribute('data-side', 'bottom')
    expect((await tip.boundingBox())!.width).toBeLessThanOrEqual(301)
    const below = (await tip.boundingBox())!.y
    expect(below).toBeGreaterThan((await anchor.boundingBox())!.y + (await anchor.boundingBox())!.height)
    // Focus keeps the tooltip anchored while this position-only move occurs.
    await anchor.evaluate(el => {
      Object.assign(el.style, { top: 'auto', right: 'auto', left: '8px', bottom: '8px' })
    })
    await expect(tip).toHaveAttribute('data-side', 'top')
    await inViewport(tip, Math.min(width - 20, 210))
    expect((await tip.boundingBox())!.y + (await tip.boundingBox())!.height).toBeLessThan((await anchor.boundingBox())!.y)
    await page.keyboard.press('Escape')
    await expect(tip).toHaveCount(0)
    await expect(anchor).toBeFocused()
  }
})

test('scoped translated/scaled portal follows scroll, hides when anchor is clipped, and returns when visible', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 680 })
  await page.goto('/?c=Tooltip&v=placement')
  const anchor = page.getByRole('button', { name: '局部容器提示' })
  const scroll = page.getByTestId('tooltip-scroll-container')
  const host = page.getByTestId('local-tooltip-portal')
  await anchor.focus()
  const tip = page.getByRole('tooltip').filter({ hasText: '滚动区域内的说明' })
  await inViewport(tip, 120)
  await expect(host.locator('[data-wii-tooltip]')).toHaveCount(1)
  const a = (await anchor.boundingBox())!
  const b = (await tip.boundingBox())!
  // A transformed portal must not add its own origin to viewport positioning.
  expect(Math.abs((a.x + a.width / 2) - (b.x + b.width / 2))).toBeLessThan(2)
  await scroll.evaluate(el => { el.scrollTop = 320 })
  await expect(host.locator('[data-wii-tooltip]')).toHaveCSS('visibility', 'hidden')
  await scroll.evaluate(el => { el.scrollTop = 0 })
  await inViewport(tip, 120)
  await anchor.evaluate(el => { el.style.visibility = 'hidden' })
  await expect.poll(async () => {
    const current = host.locator('[data-wii-tooltip]')
    return (await current.count()) === 0 || await current.evaluate(el => getComputedStyle(el).visibility === 'hidden')
  }).toBe(true)
})

test('very narrow zoomed RTL tooltip stays inside the visual viewport, wrapping long unbroken names', async ({ page }) => {
  await page.setViewportSize({ width: 240, height: 320 })
  await page.goto('/?c=Tooltip&v=placement')
  const anchor = page.getByTestId('edge-anchor')
  await page.evaluate(() => {
    document.documentElement.style.zoom = '1.25'
    document.documentElement.dir = 'rtl'
  })
  await anchor.evaluate(el => {
    Object.assign(el.style, { position: 'fixed', top: '8px', right: '8px', zIndex: '40' })
  })
  await anchor.focus()
  const tip = page.getByRole('tooltip').filter({ hasText: 'MacBook-Pro-Backend' })
  await inViewport(tip, 110)
  const box = (await tip.boundingBox())!
  expect(box.height).toBeLessThanOrEqual(256)
  expect(await tip.evaluate(el => el.clientWidth >= el.scrollWidth - 1)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(tip).toHaveCount(0)
})

test('hoverable, non-interactive tooltip does not intercept clicking an adjacent covered control', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 680 })
  await page.goto('/?c=Tooltip&v=focus')
  const stage = page.locator('[data-preview-stage]').first()
  const anchor = stage.getByRole('button', { name: '查看快捷键' })
  const adjacent = stage.getByRole('button', { name: '更多说明' })
  await anchor.evaluate(el => Object.assign(el.style, { position: 'fixed', top: '180px', left: '360px', zIndex: '20' }))
  await anchor.hover()
  const tip = page.getByRole('tooltip').filter({ hasText: '打开命令面板' })
  await inViewport(tip)
  await expect(tip).toHaveCSS('pointer-events', 'none')
  const box = (await tip.boundingBox())!
  await adjacent.evaluate((el, point) => {
    Object.assign(el.style, { position: 'fixed', left: `${point.x}px`, top: `${point.y}px`, zIndex: '20' })
  }, { x: box.x + 8, y: box.y + 2 })
  const covered = (await adjacent.boundingBox())!
  const center = { x: covered.x + covered.width / 2, y: covered.y + covered.height / 2 }
  expect(center.x).toBeGreaterThan(box.x)
  expect(center.x).toBeLessThan(box.x + box.width)
  expect(center.y).toBeGreaterThan(box.y)
  expect(center.y).toBeLessThan(box.y + box.height)
  expect(await page.evaluate(point => document.elementFromPoint(point.x, point.y)?.closest('[data-wii-tooltip]') === null, center)).toBe(true)
  // The tooltip is visually above the next control; a normal click must
  // still reach it. Moving onto the tooltip itself keeps it readable.
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2)
  await page.waitForTimeout(160)
  await expect(tip).toBeVisible()
  await page.mouse.move(1, 1)
  await expect(tip).toHaveCount(0)
  await anchor.hover()
  await inViewport(tip)
  await adjacent.click({ timeout: 2000 })
  await expect(page.getByRole('menu')).toBeVisible()
  await expect(tip).toHaveCount(0)
})
