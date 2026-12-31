import { expect, test } from '@playwright/test'

test.describe('Phase 4 flagship components', () => {
  test('DataTable Shift range selection and VirtualList large-list keyboard navigation', async ({ page }) => {
    await page.goto('/?c=DataTable&v=selected')
    const table = page.getByRole('table', { name: '待处理事项' })
    await expect(table).toBeVisible()
    await table.getByRole('checkbox', { name: '选择行 inc-102' }).click()
    await table.getByRole('checkbox', { name: '选择行 inc-104' }).click({ modifiers: ['Shift'] })
    await expect(page.getByTestId('datatable-selection-summary')).toContainText('已选择 4 项')
    await expect(table.getByRole('checkbox', { name: '选择行 inc-104' })).toBeChecked()
    // A normal click after a Shift range selection still toggles that row back off.
    await table.getByRole('checkbox', { name: '选择行 inc-104' }).click()
    await expect(page.getByTestId('datatable-selection-summary')).toContainText('已选择 3 项')
    await expect(table.getByRole('checkbox', { name: '选择行 inc-104' })).not.toBeChecked()

    await page.goto('/?c=VirtualList&v=large')
    const listbox = page.getByRole('listbox', { name: '操作审计记录' })
    await expect(listbox).toBeVisible()
    expect(await page.locator('[data-wii-virtual-item]').count()).toBeLessThan(30)
    await listbox.focus()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    const listStatus = page.locator('p[role="status"]')
    await expect(listStatus).toContainText('共 2000 条')
    await expect(listStatus).not.toContainText('未选择')
    const lastRendered = await page.locator('[data-wii-virtual-item]').last().getAttribute('data-index')
    expect(Number(lastRendered)).toBeGreaterThan(1900)
  })

  test('Dock resizer supports keyboard resize and double-click reset', async ({ page }) => {
    await page.goto('/?c=Dock')
    const dock = page.getByRole('complementary', { name: '检查器' })
    await expect(dock).toBeVisible()
    const separator = page.getByRole('separator', { name: '调整 检查器 尺寸' })
    await expect(separator).toBeVisible()

    const before = await dock.boundingBox()
    await separator.focus()
    await page.keyboard.press('ArrowLeft')
    await expect
      .poll(async () => (await dock.boundingBox())?.width ?? 0)
      .toBeGreaterThan((before?.width ?? 0) + 8)
    const grown = await dock.boundingBox()
    expect(grown?.height).toBe(before?.height)

    await separator.dblclick()
    await expect
      .poll(async () => Math.abs(((await dock.boundingBox())?.width ?? 0) - (before?.width ?? 0)))
      .toBeLessThan(2)
  })

  test('CommandCenter fuzzy search highlights matches and exposes recent commands', async ({ page }) => {
    await page.goto('/?c=CommandCenter')
    await page.getByRole('button', { name: '打开命令中心' }).click()
    const dialog = page.getByRole('dialog', { name: '命令中心' })
    await expect(dialog).toBeVisible()
    const search = dialog.getByRole('combobox', { name: '搜索命令' })
    await search.fill('保存')
    const option = dialog.getByRole('option', { name: /保存草稿/ })
    await expect(option).toHaveAttribute('aria-selected', 'true')
    await expect(option.locator('mark')).toContainText('保存')
    await page.keyboard.press('Enter')
    await expect(page.getByText('最近执行：已保存草稿')).toBeVisible()

    await page.getByRole('button', { name: '打开命令中心' }).click()
    const reopened = page.getByRole('dialog', { name: '命令中心' })
    await expect(reopened.getByText('最近使用')).toBeVisible()
    await expect(reopened.getByRole('option').first()).toContainText('保存草稿')
    await page.keyboard.press('Escape')
    await expect(reopened).toHaveCount(0)
  })

  test('StreamingMarkdown completes a fenced code block and keeps the shell usable on mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/?c=StreamingMarkdown&v=complete')
    const markdown = page.locator('[data-wii-streaming-markdown]')
    await expect(markdown).toBeVisible()
    await expect(markdown.locator('.wii-md-code-block')).toBeVisible()
    await expect(markdown.locator('.wii-md-list li')).toHaveCount(2)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(2)
  })
})
