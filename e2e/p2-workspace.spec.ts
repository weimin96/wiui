import { expect, test } from '@playwright/test'

test.describe('P2.3 Workspace (FloatingWindow, Dock, Toolbar, Sidebar)', () => {
  test('persists FloatingWindow position, recovers when stage shrinks, and keeps primary actions reachable at 150% zoom', async ({
    page,
  }) => {
    // Simulate 150% zoom on a 1280px screen (~853 CSS px width)
    await page.setViewportSize({ width: 853, height: 600 })
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P2.3 空间工作台' })
    const runBtn = section.getByRole('button', { name: '执行任务' })
    await expect(runBtn).toBeVisible()
    await runBtn.click()
    await expect(section.getByTestId('p2-3-status')).toHaveText('状态：已执行同步')

    // Move FloatingWindow with keyboard & reload
    const header = section.getByRole('region', { name: 'Modra 属性面板 标题栏（方向键移动）' })
    await header.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')

    const fw = section.getByRole('region', { name: 'Modra 属性面板', exact: true })
    const movedLeft = await fw.evaluate(el => parseFloat(el.style.left))
    expect(movedLeft).toBeGreaterThan(16)

    await page.reload()
    const reloadedSection = page.getByRole('region', { name: 'P2.3 空间工作台' })
    const reloadedFw = reloadedSection.getByRole('region', { name: 'Modra 属性面板', exact: true })
    const persistedLeft = await reloadedFw.evaluate(el => parseFloat(el.style.left))
    expect(persistedLeft).toBe(movedLeft)

    // Shrink stage to simulate external monitor removal -> window stays within stage bounds
    await reloadedSection.getByRole('button', { name: '模拟外屏移除/缩窄' }).click()
    await expect
      .poll(async () => {
        const stageBox = await reloadedSection.getByTestId('p2-3-stage').boundingBox()
        const fwBox = await reloadedFw.boundingBox()
        if (!stageBox || !fwBox) return false
        return fwBox.x + fwBox.width <= stageBox.x + stageBox.width + 2
      })
      .toBe(true)

    // Reset restores default
    await reloadedFw.getByRole('button', { name: '复位' }).click()
  })
})
