import { expect, test } from '@playwright/test'

test.describe('P1.4 Dialog & AlertDialog', () => {
  test('handles dirty draft nested Escape order, save failure recovery, and focus return', async ({
    page,
  }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.4 Dialog 与 AlertDialog' })
    const trigger = section.getByRole('button', { name: '编辑配置名称' })
    await trigger.click()

    const dialog = page.getByRole('dialog', { name: '重命名配置' })
    await expect(dialog).toBeVisible()

    const input = dialog.getByRole('textbox', { name: '配置名称' })
    await input.fill('版本冲突草稿')

    // Save failure preserves draft
    await dialog.getByRole('button', { name: '保存修改' }).click()
    await expect(dialog.getByRole('alert')).toContainText('保存失败，修改已保留。请重试。')
    await expect(input).toHaveValue('版本冲突草稿')

    // First Escape opens AlertDialog; parent Dialog stays mounted in DOM (isolated behind AlertDialog via inert)
    await page.keyboard.press('Escape')
    const alertDialog = page.getByRole('alertdialog', { name: '放弃未保存的修改？' })
    await expect(alertDialog).toBeVisible()
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Second Escape closes ONLY AlertDialog
    await page.keyboard.press('Escape')
    await expect(alertDialog).toHaveCount(0)
    await expect(dialog).toBeVisible()
    await expect(input).toHaveValue('版本冲突草稿')

    // Fix value and save successfully -> closes dialog and restores focus to trigger
    await input.fill('工作流配置 v2')
    await dialog.getByRole('button', { name: '保存修改' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(section.getByTestId('p1-4-saved')).toHaveText('当前名称：工作流配置 v2')
    await expect(trigger).toBeFocused()
  })
})
