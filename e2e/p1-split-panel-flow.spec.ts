import { expect, test } from '@playwright/test'

test.describe('P1.6 SplitPanel & Cross-Component Flow', () => {
  test('resizes split panel via keyboard, persists across reload, and completes card-menu rename flow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.6 SplitPanel 工作台' })
    const handle = section.getByRole('separator', { name: '调整工作区分栏' })

    const beforeVal = Number(await handle.getAttribute('aria-valuenow'))
    await handle.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')

    const afterVal = Number(await handle.getAttribute('aria-valuenow'))
    expect(afterVal).toBeGreaterThan(beforeVal)

    // Reload and verify persisted size
    await page.reload()
    const reloadedSection = page.getByRole('region', { name: 'P1.6 SplitPanel 工作台' })
    const reloadedHandle = reloadedSection.getByRole('separator', { name: '调整工作区分栏' })
    expect(Number(await reloadedHandle.getAttribute('aria-valuenow'))).toBe(afterVal)

    // Card menu -> Rename Dialog -> conflict failure -> retry succeeds
    await reloadedSection.getByRole('button', { name: '操作 mem-1' }).click()
    await page.getByRole('menuitem', { name: '重命名' }).click()

    const dialog = page.getByRole('dialog', { name: '重命名记忆条目' })
    const input = dialog.getByRole('textbox', { name: '记忆名称' })
    await input.fill('冲突名称')
    await dialog.getByRole('button', { name: '保存重命名' }).click()
    await expect(dialog.getByRole('alert')).toContainText('版本冲突，修改已保留。请重试。')
    await expect(input).toHaveValue('冲突名称')

    await input.fill('agent-memory/prod/user-preferences-v2.json')
    await dialog.getByRole('button', { name: '保存重命名' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(reloadedSection.getByTestId('p1-6-active-name')).toHaveText(
      'agent-memory/prod/user-preferences-v2.json',
    )
    await expect(page.locator('[data-wii-toast-viewport]').getByRole('status')).toContainText('记忆条目已更新')

    // Reset split layout back to default
    await reloadedSection.getByRole('button', { name: '复位分栏' }).click()
    expect(Number(await reloadedHandle.getAttribute('aria-valuenow'))).toBe(38)
  })

  test('advertises the real resize range, reaches endpoints and reacts to container size', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/?view=lab')
    const section = page.getByRole('region', { name: 'P1.6 SplitPanel 工作台' })
    const handle = section.getByRole('separator', { name: '调整工作区分栏' })
    await handle.focus()
    const min = Number(await handle.getAttribute('aria-valuemin'))
    const max = Number(await handle.getAttribute('aria-valuemax'))
    expect(min).toBeGreaterThanOrEqual(0)
    expect(max).toBeLessThanOrEqual(100)
    expect(max).toBeGreaterThan(min)
    await page.keyboard.press('Home')
    await expect(handle).toHaveAttribute('aria-valuenow', String(min))
    await page.keyboard.press('End')
    await expect(handle).toHaveAttribute('aria-valuenow', String(max))
    await section.getByRole('button', { name: '复位分栏' }).click()
    await page.setViewportSize({ width: 980, height: 900 })
    await expect(handle).not.toHaveAttribute('aria-valuemin', String(min))
    const resizedMin = await handle.getAttribute('aria-valuemin')
    await handle.focus()
    await page.keyboard.press('Home')
    await expect(handle).toHaveAttribute('aria-valuenow', resizedMin!)
  })

  test('switches SplitPanel to narrow pane tabs on 390px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.6 SplitPanel 工作台' })
    await expect(section.getByRole('tab', { name: '记忆列表' })).toBeVisible()
    await section.getByRole('tab', { name: '对象详情' }).click()
    await expect(section.getByTestId('p1-6-active-name')).toBeVisible()
  })
})
