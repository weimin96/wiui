import { expect, test, type Locator } from '@playwright/test'

test.use({ viewport: { width: 960, height: 680 }, reducedMotion: 'no-preference' })

const animations = (glyph: Locator) => glyph.evaluate(el => el.getAnimations().length)
async function animationSample(glyph: Locator, fraction: number) {
  return glyph.evaluate((el, progress) => {
    const animation = el.getAnimations()[0]
    if (!animation) throw new Error('Expected real activation animation')
    animation.pause()
    const duration = Number(animation.effect!.getTiming().duration)
    animation.currentTime = duration * progress
    const style = getComputedStyle(el)
    return { duration, rotate: style.rotate, transform: style.transform, playState: animation.playState }
  }, fraction)
}

async function visibleFeedback(glyph: Locator) {
  await expect.poll(() => animations(glyph)).toBe(1)
  const start = await animationSample(glyph, 0)
  const mid = await animationSample(glyph, 0.25)
  expect(start.duration).toBe(520)
  expect(Number.parseFloat(start.rotate)).toBeCloseTo(0, 1)
  const angle = Number.parseFloat(mid.rotate)
  expect(angle).toBeGreaterThan(30)
  expect(angle).toBeLessThan(355)
  expect(mid.transform).toBe(start.transform)
}

test('real text-button activation rotates just its marked glyph without loading, layout shift, or delaying its action', async ({ page, browserName }) => {
  await page.goto('/?c=Button&v=outline')
  const stage = page.locator('[data-preview-stage]').first()
  const button = stage.getByRole('button', { name: '刷新记录' })
  const glyph = button.locator('[data-wii-feedback-icon]')
  await expect(button).toHaveAttribute('data-feedback', 'rotate')
  // An existing icon transform is preserved by the individual rotate property.
  await glyph.evaluate(el => { (el as SVGElement).style.transform = 'scale(0.9)' })
  const original = (await button.boundingBox())!
  await button.hover()
  await button.focus()
  expect(await animations(glyph)).toBe(0)
  await button.click()
  await expect(stage.getByText('刷新 1 次', { exact: true })).toBeVisible()
  await expect(button).toBeEnabled()
  await expect(button).not.toHaveAttribute('aria-busy', 'true')
  await visibleFeedback(glyph)
  expect((await button.boundingBox())!.width).toBe(original.width)
  expect((await button.boundingBox())!.height).toBe(original.height)
  expect(await button.evaluate(el => getComputedStyle(el).rotate)).toBe('none')
  expect(await button.locator('.wii-button-content').evaluate(el => getComputedStyle(el).rotate)).toBe('none')
  const previous = await glyph.evaluateHandle(el => el.getAnimations()[0]!)
  await button.click()
  await expect(stage.getByText('刷新 2 次', { exact: true })).toBeVisible()
  await expect(button).toBeEnabled()
  expect(await glyph.evaluate((el, old) => ({ fresh: el.getAnimations()[0] !== old, old: old.playState, count: el.getAnimations().length }), previous)).toEqual({ fresh: true, old: 'idle', count: 1 })
  await previous.dispose()
  // Enter performs the real native activation as well; focus itself doesn't.
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(stage.getByText('刷新 3 次', { exact: true })).toBeVisible()
  expect(await animations(glyph)).toBe(1)
  const fullTurn = await glyph.evaluateHandle(el => el.getAnimations()[0]!)
  await expect.poll(() => animations(glyph)).toBe(0)
  expect(await fullTurn.evaluate(a => a.playState)).toBe('finished')
  expect(await fullTurn.evaluate(a => Number(a.currentTime))).toBeCloseTo(520, 1)
  await fullTurn.dispose()
  await expect(glyph).toHaveCSS('rotate', 'none')
  expect(await glyph.evaluate(el => getComputedStyle(el).transform)).toContain('0.9')
  // Motion scaling and dynamic OS preference changes do not affect the action.
  await button.evaluate(el => el.closest<HTMLElement>('[data-wii]')!.style.setProperty('--wii-motion-scale', '0.5'))
  await button.click()
  expect((await animationSample(glyph, 0.2)).duration).toBe(260)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => animations(glyph)).toBe(0)
  await button.click()
  await expect(stage.getByText('刷新 5 次', { exact: true })).toBeVisible()
  expect(await animations(glyph)).toBe(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await button.evaluate(el => {
    const scope = el.closest<HTMLElement>('[data-wii]')!
    scope.style.removeProperty('--wii-motion-scale')
    scope.setAttribute('data-wii-motion', 'reduced')
  })
  await button.click()
  await expect(stage.getByText('刷新 6 次', { exact: true })).toBeVisible()
  expect(await animations(glyph)).toBe(0)
  if (browserName === 'chromium') {
    await button.evaluate(el => el.closest<HTMLElement>('[data-wii]')!.setAttribute('data-wii-motion', 'system'))
    await page.emulateMedia({ forcedColors: 'active' })
    await button.click()
    await expect(stage.getByText('刷新 7 次', { exact: true })).toBeVisible()
    expect(await animations(glyph)).toBe(0)
  }
})

test('IconButton inherits the one-shot feedback and hands off to the real pending spinner without simultaneous glyph rotation', async ({ page }) => {
  await page.goto('/?c=IconButton&v=outline')
  const stage = page.locator('[data-preview-stage]').first()
  const quick = stage.getByRole('button', { name: '刷新列表' })
  const pending = stage.getByRole('button', { name: '后台刷新' })
  const quickGlyph = quick.locator('[data-wii-feedback-icon]')
  const pendingGlyph = pending.locator('[data-wii-feedback-icon]')
  await quick.click()
  await expect(stage.getByText('已刷新 1 次', { exact: true })).toBeVisible()
  await visibleFeedback(quickGlyph)
  await expect(quick).not.toHaveAttribute('aria-busy', 'true')
  await pending.click()
  await expect(pending).toHaveAttribute('aria-busy', 'true')
  await expect(pending).toBeDisabled()
  // Even a genuinely pending operation must show the full original turn
  // before the spinner takes over. The native busy state is already active.
  const turn = await pendingGlyph.evaluateHandle(el => el.getAnimations()[0]!)
  expect(await turn.evaluate(a => a.effect!.getTiming().duration)).toBe(520)
  await expect(pending.locator('[data-wii-spinner]')).toBeVisible()
  expect(await turn.evaluate(a => a.playState)).toBe('finished')
  expect(await turn.evaluate(a => Number(a.currentTime))).toBeCloseTo(520, 1)
  await turn.dispose()
  expect(await animations(pendingGlyph)).toBe(0)
  await expect(pending.locator('.wii-button-content')).toHaveCSS('visibility', 'hidden')
  await expect(stage.getByText('已刷新 2 次', { exact: true })).toBeVisible()
  await expect(pending).not.toHaveAttribute('aria-busy', 'true')
  await expect(pending).toBeEnabled()
  await expect(pending.locator('[data-wii-spinner]')).toHaveCount(0)
  expect(await animations(pendingGlyph)).toBe(0)
  await expect(pending.locator('.wii-button-content')).toHaveCSS('visibility', 'visible')
})
