import { test, expect } from '@playwright/test'

test('native select changes and resets real form state at desktop and narrow widths', async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 880 })
    await page.goto('/?c=NativeSelect')
    const stage = page.locator('[data-preview-stage]').first()
    const native = stage.getByRole('combobox', { name: '网络模式' })
    await expect(native).toBeVisible()
    await expect(native).toHaveValue('relay')
    expect(await native.evaluate(node => node.tagName)).toBe('SELECT')
    await native.focus()
    expect(await native.evaluate(node => node === document.activeElement)).toBe(true)
    await native.selectOption('direct')
    await expect(native).toHaveValue('direct')
    expect(await native.evaluate((node: HTMLSelectElement) => new FormData(node.form!).get('networkMode'))).toBe('direct')
    await stage.getByRole('button', { name: '重置' }).click()
    await expect(native).toHaveValue('relay')
    const box = await native.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.width).toBeLessThanOrEqual(width)
  }
})
