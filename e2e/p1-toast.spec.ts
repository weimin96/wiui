import { expect, test } from '@playwright/test'

test.describe('P1.3 Toast', () => {
  test('updates async task toast by id, retries on failure, and merges duplicate errors', async ({
    page,
  }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.3 Toast 通知' })
    await section.getByRole('button', { name: '启动异步任务' }).click()

    await expect(page.getByRole('alert')).toContainText('同步失败')
    await page.getByRole('button', { name: '立即重试' }).click()
    await expect(page.locator('[data-wii-toast-viewport]').getByRole('status')).toContainText('重试同步成功')
    await expect(section.getByTestId('p1-3-retried')).toHaveText('已重试：1')

    await section.getByRole('button', { name: '触发 10 次同错' }).click()
    await expect(page.getByRole('alert')).toHaveCount(1)
    await expect(page.getByTestId('toast-count')).toHaveText('×10')
  })
})
