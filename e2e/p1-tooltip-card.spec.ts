import { expect, test } from '@playwright/test'

test.describe('P1.2 Tooltip & Card', () => {
  test('shows overflow tooltip only when truncated and removes it when widened', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.2 Tooltip 与 Card' })
    const overflowText = section.locator('[data-wii-overflow-text]')

    await expect(overflowText).toHaveAttribute('data-truncated', '')
    await overflowText.focus()
    await expect(page.getByRole('tooltip')).toContainText('filesystem-readonly-config-v2.json')

    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip')).toHaveCount(0)

    await section.getByRole('button', { name: '拉宽容器' }).click()
    await expect(overflowText).not.toHaveAttribute('data-truncated', '')
  })

  test('default tooltip ignores a passing pointer and opens on settled hover or keyboard focus', async ({ page }) => {
    await page.goto('/?view=lab')
    const section = page.getByRole('region', { name: 'P1.2 Tooltip 与 Card' })
    const trigger = section.getByRole('button', { name: '卡片菜单' })
    const tooltip = page.getByRole('tooltip').filter({ hasText: '更多配置操作' })
    // A brief pass over the actual default tooltip must not leave a floating tip.
    await trigger.hover()
    await page.mouse.move(1, 1)
    await page.waitForTimeout(700)
    await expect(tooltip).toHaveCount(0)
    await trigger.hover()
    await expect(tooltip).toBeVisible()
    await page.mouse.move(1, 1)
    await expect(tooltip).toHaveCount(0)
    await trigger.focus()
    await expect(tooltip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(tooltip).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test('keeps card menu and checkbox independent from primary card action', async ({ page }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.2 Tooltip 与 Card' })
    const status = section.getByTestId('p1-2-status')

    await section.getByRole('checkbox', { name: '选择配置卡片' }).check()
    await expect(status).toHaveText('最近动作：已勾选')

    await section.getByRole('button', { name: '卡片菜单' }).click()
    await expect(status).toHaveText('最近动作：打开菜单')

    await section.locator('[data-wii-card-primary]').click()
    await expect(status).toHaveText('最近动作：进入详情')
  })
})
