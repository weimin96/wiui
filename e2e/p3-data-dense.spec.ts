import { expect, test } from '@playwright/test'

test.describe('P3.4 Enterprise KB & MCP Suite DataTable', () => {
  test('preserves column width, filter, page and selection after row update, and returns to valid page when deleting last row', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P3 数据密集工作台' })

    // Widen name column
    const nameHeader = section.locator('th', { hasText: '数据源名称' })
    const beforeWidth = await nameHeader.evaluate(el => parseFloat(el.style.width))
    await section.getByRole('button', { name: '加宽 数据源名称 列' }).click()
    const afterWidth = await nameHeader.evaluate(el => parseFloat(el.style.width))
    expect(afterWidth).toBeGreaterThan(beforeWidth)

    // Filter + go to page 2 + select ds-3
    await section.getByRole('textbox', { name: '筛选 MCP 数据源' }).fill('MCP')
    await section.getByRole('button', { name: '下一页' }).click()
    await expect(section.getByTestId('datatable-page-info')).toHaveText('第 2 / 2 页 · 共 3 条')
    await section.getByRole('checkbox', { name: '选择行 ds-3' }).check()

    // Update single row -> preserves column width, filter, page, and selection
    await section.getByRole('button', { name: '更新 ds-3' }).click()
    await expect(section.getByText('已更新')).toBeVisible()
    expect(await nameHeader.evaluate(el => parseFloat(el.style.width))).toBe(afterWidth)
    await expect(section.getByRole('textbox', { name: '筛选 MCP 数据源' })).toHaveValue('MCP')
    await expect(section.getByTestId('datatable-page-info')).toHaveText('第 2 / 2 页 · 共 3 条')
    await expect(section.getByRole('checkbox', { name: '选择行 ds-3' })).toBeChecked()

    // Delete last row on page 2 -> clamps cleanly back to page 1
    await section.getByRole('button', { name: '删除 ds-3' }).click()
    await expect(section.getByTestId('datatable-page-info')).toHaveText('第 1 / 1 页 · 共 2 条')
  })
})
