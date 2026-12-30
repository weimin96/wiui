import { expect, test } from '@playwright/test'

test.describe('P2.4 Sortable, CommandCenter & ContextMenu', () => {
  test('reorders via keyboard with undo, opens CommandCenter with shortcut, and opens ContextMenu via right-click', async ({
    page,
  }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P2.4 排序、命令中心与右键菜单' })

    // Keyboard reorder + Undo
    const handle1 = section.getByRole('button', { name: '排序 1. 读取索引' })
    await handle1.focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')

    const orderAfter = await section
      .locator('[data-wii-sortable-item]')
      .evaluateAll(els => els.map(el => el.getAttribute('data-item-id')))
    expect(orderAfter).toEqual(['step-2', 'step-1', 'step-3'])

    await section.getByRole('button', { name: '撤销排序' }).click()
    const orderRestored = await section
      .locator('[data-wii-sortable-item]')
      .evaluateAll(els => els.map(el => el.getAttribute('data-item-id')))
    expect(orderRestored).toEqual(['step-1', 'step-2', 'step-3'])

    // CommandCenter shortcut & run command
    await page.keyboard.press('Control+k')
    const cmdDialog = page.getByRole('dialog', { name: '命令中心' })
    await expect(cmdDialog).toBeVisible()
    await cmdDialog.getByRole('combobox', { name: '搜索命令' }).fill('清理')
    await page.keyboard.press('Enter')
    await expect(cmdDialog).toHaveCount(0)
    await expect(section.getByTestId('p2-4-cmd')).toHaveText('最近命令：清理缓存')

    // ContextMenu right-click & keyboard selection
    const ctxZone = section.getByTestId('p2-4-ctx-zone')
    await ctxZone.click({ button: 'right' })
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(ctxZone).toContainText('锁定位置')
  })
})
