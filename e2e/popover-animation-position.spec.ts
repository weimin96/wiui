import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 720, height: 520 }, reducedMotion: 'no-preference' })

for (const direction of ['ltr', 'rtl'] as const) test(`popover stays within the viewport during and after its scaled entrance (${direction})`, async ({ page }) => {
  if (direction === 'rtl') await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/?c=Popover')
  if (direction === 'rtl') {
    await page.getByRole('button', { name: '外观与主题设置' }).click()
    const dialog = page.getByRole('dialog', { name: '外观与主题设置' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('combobox', { name: /语言与方向/ }).click()
    await page.getByRole('option', { name: 'العربية (RTL)', exact: true }).click()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(page.locator('[data-wii][dir=rtl]').first()).toBeVisible()
    await page.setViewportSize({ width: 720, height: 520 })
  }
  const trigger = page.locator('[data-preview-stage]').first().getByRole('button', { name: '筛选条件' })
  await expect(trigger).toBeVisible()
  // Recreate a compact settings action at the lower right of the viewport.
  await trigger.evaluate((el, dir) => Object.assign(el.style, {
    position: 'fixed', [dir === 'rtl' ? 'left' : 'right']: '12px', bottom: '24px', zIndex: '100',
  }), direction)
  // Slower easing makes the scale difference deterministic in either browser.
  // Enter animation remains the library's real wii-popover-in keyframes.
  await page.addStyleTag({ content: '.wii-popover { width: 320px !important; box-sizing: border-box; animation-duration: 400ms !important; animation-timing-function: linear !important; }' })
  const anchor = (await trigger.boundingBox())!
  if (direction === 'ltr') expect(anchor.x + anchor.width).toBeGreaterThan(690)
  else expect(anchor.x).toBeLessThan(30)
  expect(anchor.y + anchor.height).toBeGreaterThan(470)
  await trigger.focus()
  await page.keyboard.press('Enter')
  const content = page.locator('[data-wii-popover]:not(.browser-token-popover)')
  await expect(content).toBeVisible()
  await expect(content).toHaveAttribute('data-side', 'top')
  const result = await content.evaluate(async el => {
    const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    const samples = []
    const end = performance.now() + 470
    do {
      await frame()
      const rect = el.getBoundingClientRect()
      samples.push({ left: parseFloat(el.style.left), top: parseFloat(el.style.top),
        width: rect.width, right: rect.right, bottom: rect.bottom, layoutWidth: (el as HTMLElement).offsetWidth,
        opacity: parseFloat(getComputedStyle(el).opacity) })
    } while (performance.now() < end)
    return samples
  })
  expect(result.some(frame => frame.width < frame.layoutWidth - 1)).toBe(true)
  const end = result.at(-1)!
  expect(end.width).toBeCloseTo(320, 0)
  expect(end.opacity).toBeCloseTo(1)
  expect(end.right).toBeLessThanOrEqual(712.5)
  expect(end.left).toBe(direction === 'rtl' ? 8 : 392)
  for (const frame of result) {
    expect(frame.right).toBeLessThanOrEqual(712.5)
    expect(frame.bottom).toBeLessThanOrEqual(anchor.y - 5)
    expect(frame.left).toBe(end.left)
    expect(frame.top).toBe(end.top)
  }
  await page.keyboard.press('Escape')
  await expect(content).toHaveCount(0)
  await expect(trigger).toBeFocused()
})
