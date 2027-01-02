import { expect, test } from '@playwright/test'

test('composed card headers wrap without hiding actions or truncating their accessible names', async ({page, browserName}) => {
  await page.goto('/?c=Card&v=menu')
  const preview = page.getByRole('region', {name:'Card 预览'})
  const panel = preview.locator('[data-wii-card]').first()
  const header = panel.locator('[data-wii-card-header]')
  const title = header.getByRole('heading', {name:'每日构建摘要', level:3})
  await expect(title).toBeVisible()
  const action = header.getByRole('button', {name:'查看变更'})
  const more = header.getByRole('button', {name:'更多卡片操作'})
  const backgrounds = new Set<string>()
  const iconSizes: number[] = []
  for (const theme of ['light','dark'] as const) {
    await page.getByRole('button', {name: theme === 'light' ? '浅色' : '深色', exact:true}).click()
    await panel.evaluate((el, mode) => {
      el.setAttribute('dir', mode === 'light' ? 'ltr' : 'rtl')
      el.setAttribute('data-wii-density', mode === 'light' ? 'default' : 'compact')
    }, theme)
    const icon = await header.locator('.wii-card-leading svg').boundingBox()
    expect(icon!.width).toBe(icon!.height)
    iconSizes.push(icon!.width)
    backgrounds.add(await header.evaluate(el => getComputedStyle(el).backgroundColor))
    for (const width of [480,220,132]) {
      await panel.evaluate((el, w) => { el.style.inlineSize = w + 'px' }, width)
      const geometry = await header.evaluate(el => {
        const box = el.getBoundingClientRect()
        const group = el.querySelector('[data-wii-card-heading]')!.getBoundingClientRect()
        const actions = el.querySelector('[data-wii-card-actions]')!.getBoundingClientRect()
        return {
          inside: [...el.querySelectorAll('button')].every(button => {
            const r = button.getBoundingClientRect()
            return r.left >= box.left && r.right <= box.right + 1 && r.top >= box.top && r.bottom <= box.bottom + 1
          }),
          width: el.scrollWidth - el.clientWidth,
          stacked: actions.top >= group.bottom - 1,
        }
      })
      expect(geometry.inside).toBe(true)
      expect(geometry.width).toBeLessThanOrEqual(1)
      if (width !== 220) expect(geometry.stacked).toBe(width === 132)
    }
    await action.focus()
    // On macOS, WebKit's default keyboard navigation uses Option+Tab to include buttons.
    await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
    await expect(more).toBeFocused()
    await page.keyboard.press('Enter')
    const copy = page.getByRole('menuitem', { name:'复制标识' })
    await expect(copy).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(more).toBeFocused()
    await action.click()
    await expect(preview.getByText('最近操作：查看变更')).toBeVisible()
  }
  expect(backgrounds.size).toBe(2)
  expect(iconSizes[1]!).toBeLessThan(iconSizes[0]!)
  await panel.evaluate(el => {
    el.querySelector('[data-wii-card-title]')!.textContent = 'workspace_build_pipeline_'.repeat(8)
    el.querySelector('[data-wii-card-description]')!.textContent = 'refs/heads/deployment-'.repeat(8)
  })
  const titleWraps = await header.locator('[data-wii-card-title]').evaluate(el =>
    el.clientHeight > parseFloat(getComputedStyle(el).lineHeight) * 2 && el.scrollWidth <= el.clientWidth + 1)
  expect(titleWraps).toBe(true)
  const clipped = header.locator('[data-wii-card-description]')
  expect(await clipped.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
  await expect(clipped).toHaveCSS('text-overflow', 'ellipsis')
})
