import { expect, test } from '@playwright/test'

test.describe('R4 Real Settings Page E2E', () => {
  test('completes full settings configuration with Select, Radio, Switch, Checkbox, Textarea, and SplitButton', async ({
    page,
  }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'R4 完整设置页验收' })

    // Select sync interval
    const select = section.getByRole('combobox', { name: '同步频率' })
    await select.click()
    await page.getByRole('option', { name: '每小时' }).click()
    await expect(select).toHaveText(/每小时/)

    // Toggle switch & radio
    const sw = section.getByRole('switch', { name: '后台自动同步' })
    await sw.click()
    await expect(section.getByText('手动同步')).toBeVisible()
    await section.getByRole('radio', { name: '紧凑' }).check()

    // Fill textarea & save via SplitButton primary action
    await section.getByRole('textbox', { name: '变更备注' }).fill('晚间维护窗口')
    await section.getByRole('button', { name: '保存设置' }).click()
    await expect(section.getByText('已保存「Wii 生产工作区」（1h）')).toBeVisible()

    // Reset via SplitButton secondary menu
    await section.getByRole('button', { name: '更多操作' }).click()
    await page.getByRole('menuitem', { name: '恢复默认值' }).click()
    await expect(section.getByText('已恢复默认设置')).toBeVisible()
    await expect(section.getByText('自动同步开启')).toBeVisible()
  })
})
