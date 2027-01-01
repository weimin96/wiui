import { expect, test } from '@playwright/test'

test('fixed headers expose only sort controls to keyboard and retain actual row sorting', async ({ page, browserName }) => {
  await page.goto('/?c=DataTable&v=simple')
  const table = page.getByRole('table', { name: '发布文档列表' })
  const title = table.getByRole('button', { name: '文档标题', exact: true })
  const updated = table.getByRole('button', { name: '更新时间', exact: true })
  await expect(table.locator('.wii-table-resize-btn')).toHaveCount(0)
  await expect(table.getByRole('columnheader')).toHaveCount(4)
  await title.focus()
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
  await expect(updated).toBeFocused()
  const updatedHeader = table.getByRole('columnheader', { name: '更新时间', exact: true })
  await expect(updatedHeader).toHaveAttribute('aria-sort', 'none')
  await page.keyboard.press('Enter')
  await expect(updatedHeader).toHaveAttribute('aria-sort', 'ascending')
  await expect(table.locator('tbody tr').first()).toContainText('灰度发布检查清单')
})

test('one column can resize within a fixed table; the adjacent sticky header keeps its measured offset', async ({ page, browserName }) => {
  await page.goto('/?c=DataTable&v=mixed')
  const table = page.getByRole('table', { name: '发布文档列表' })
  const title = table.getByRole('columnheader', { name: /文档标题/ })
  const owner = table.getByRole('columnheader', { name: '负责人' })
  const knob = table.getByRole('button', { name: '加宽 文档标题 列' })
  await expect(table.locator('.wii-table-resize-btn')).toHaveCount(1)
  // Narrow the scroll container to exercise actual sticky columns and horizontal overflow.
  await table.evaluate(el => { (el.parentElement as HTMLElement).style.width = '440px' })
  await expect(title).toHaveAttribute('data-pinned', 'left')
  await expect(owner).toHaveAttribute('data-pinned', 'left')
  await table.getByRole('button', { name: '文档标题', exact: true }).focus()
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
  await expect(knob).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(title).toHaveCSS('min-width', '216px')
  await expect.poll(async () => {
    const width = (await title.boundingBox())!.width
    const offset = await owner.evaluate(el => parseFloat(getComputedStyle(el).insetInlineStart))
    return Math.abs(width - offset)
  }).toBeLessThan(1)
  await page.keyboard.press('ArrowLeft')
  await expect(title).toHaveCSS('min-width', '200px')

  const handle = (await knob.boundingBox())!
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle.x + handle.width / 2 + 28, handle.y + handle.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect.poll(() => title.evaluate(el => parseFloat(el.style.minWidth))).toBeGreaterThanOrEqual(224)
  await expect.poll(async () => {
    const width = (await title.boundingBox())!.width
    const offset = await owner.evaluate(el => parseFloat(getComputedStyle(el).insetInlineStart))
    return Math.abs(width - offset)
  }).toBeLessThan(1)
  await expect(table.locator('.wii-table-resize-btn')).toHaveCount(1)
})
