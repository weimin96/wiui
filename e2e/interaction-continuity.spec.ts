import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 960, height: 680 }, reducedMotion: 'reduce' })

test('dialog returns focus without rewinding a scroller that moved while open', async ({ page }) => {
  await page.goto('/?view=lab')
  const section = page.locator('section[aria-label="P1.4 Dialog 与 AlertDialog"]')
  const trigger = section.getByRole('button', { name: '编辑配置名称' })
  // Exercise the real playground Dialog inside a bounded host scroller.
  await section.evaluate(el => {
    Object.assign(el.style, { display: 'block', height: '140px', overflow: 'auto' })
    const filler = el.ownerDocument.createElement('div')
    filler.style.height = '1000px'
    el.append(filler)
  })
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: '重命名配置' })).toBeVisible()
  const before = await section.evaluate(el => { el.scrollTop = 420; return el.scrollTop })
  expect(before).toBeGreaterThan(300)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  expect(await section.evaluate(el => el.scrollTop)).toBe(before)
})

test('a controlled sheet keeps input focus and caret across parent updates and resize', async ({ page }) => {
  await page.goto('/?c=BottomSheet&v=half')
  const trigger = page.locator('[data-preview-stage]').first().getByRole('button', { name: /打开底部面板/ })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: '移动端快速筛选' })
  const input = dialog.getByRole('textbox', { name: '筛选关键词' })
  await input.fill('ac')
  await expect(input).toBeFocused()
  await input.press('ArrowLeft')
  await page.setViewportSize({ width: 400, height: 600 })
  await page.keyboard.type('b')
  await expect(input).toHaveValue('abc')
  await expect(input).toBeFocused()
  await expect(dialog.getByRole('button', { name: '应用筛选' })).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})
