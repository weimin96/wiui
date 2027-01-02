import { expect, test } from '@playwright/test'

async function ensureAppearanceOpen(page: import('@playwright/test').Page) {
  const dialog = page.getByRole('dialog', { name: '外观与主题设置' })
  if (!(await dialog.isVisible())) {
    await page.getByRole('button', { name: '外观与主题设置' }).click()
    await expect(dialog).toBeVisible()
  }
  return dialog
}

async function selectMenuOption(page: import('@playwright/test').Page, trigger: RegExp, option: string) {
  const dialog = await ensureAppearanceOpen(page)
  await dialog.getByRole('combobox', { name: trigger }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
  await page.keyboard.press('Escape')
}

test.describe('Phase 3: internationalization, RTL, presets and high contrast', () => {
  test('switches component defaults across Japanese and Arabic RTL and mirrors directional icons', async ({ page }) => {
    await page.goto('/?c=DatePicker')
    await expect(page.locator('[data-preview-stage]')).toBeVisible()
    await selectMenuOption(page, /语言与方向/, '日本語')
    await expect(page.locator('[data-wii][lang="ja-JP"]').first()).toBeVisible()

    await selectMenuOption(page, /语言与方向/, 'العربية (RTL)')
    await expect(page.locator('[data-wii][dir="rtl"]').first()).toBeVisible()

    const trigger = page.locator('[data-preview-stage] .wii-picker-input').first()
    await expect(trigger).toBeVisible()
    await trigger.click()
    const nav = page.locator('.wii-date-range-nav').first()
    await expect(nav).toBeVisible()
    const transform = await nav.locator('svg').evaluate(el => getComputedStyle(el).transform)
    expect(transform).toBe('matrix(-1, 0, 0, 1, 0, 0)')

    // Localized aria-label follows the active locale on a component with a built-in default label.
    await page.goto('/?c=FileTree')
    await expect(page.locator('[data-preview-stage] [role="tree"]').first()).toBeVisible()
    await expect(page.locator('[data-preview-stage] [role="tree"]').first()).toHaveAttribute('aria-label', '文件目录树')
    await selectMenuOption(page, /语言与方向/, '日本語')
    await expect(page.locator('[data-preview-stage] [role="tree"]').first()).toHaveAttribute('aria-label', 'ファイルツリー')
    await selectMenuOption(page, /语言与方向/, 'العربية (RTL)')
    await expect(page.locator('[data-preview-stage] [role="tree"]').first()).toHaveAttribute('aria-label', 'شجرة الملفات')
  })

  test('applies high contrast tokens, Studio geometry and Touch target sizing live', async ({ page }) => {
    await page.goto('/?c=Button')
    await expect(page.locator('[data-preview-stage]')).toBeVisible()
    const primary = page.locator('[data-preview-stage] button.wii-button[data-variant="primary"]').first()
    await expect(primary).toHaveCSS('background-color', 'rgb(11, 127, 99)')

    const dialog = await ensureAppearanceOpen(page)
    await dialog.getByRole('button', { name: '高对比度' }).click()
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-wii][data-wii-contrast="more"]').first()).toBeVisible()
    await expect(primary).toHaveCSS('background-color', 'rgb(7, 84, 63)')
    const root = page.locator('[data-wii]').first()
    const highContrastText = await root.evaluate(el => getComputedStyle(el).color)
    expect(highContrastText).toBe('rgb(11, 14, 12)')

    await selectMenuOption(page, /视觉预设/, 'Studio')
    await expect(page.locator('[data-wii][data-wii-preset="studio"]').first()).toBeVisible()
    await expect(primary).toHaveCSS('border-radius', '8px')
    const numeric = await root.evaluate(el => getComputedStyle(el).fontVariantNumeric)
    expect(numeric).toBe('tabular-nums')

    await selectMenuOption(page, /视觉预设/, 'Touch')
    await expect(page.locator('[data-wii][data-wii-preset="touch"]').first()).toBeVisible()
    const box = await primary.boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
  })

  test('keeps RTL pages free of horizontal overflow at mobile width', async ({ page }) => {
    for (const name of ['Form', 'DataTable', 'Accordion', 'DatePicker', 'WorkspaceTabs']) {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(`/?c=${name}`)
      await expect(page.locator('[data-preview-stage]')).toBeVisible()
      await selectMenuOption(page, /语言与方向/, 'العربية (RTL)')
      await expect(page.locator('[data-wii][dir="rtl"]').first()).toBeVisible()
      await page.setViewportSize({ width: 390, height: 844 })
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, `${name} RTL horizontal overflow at 390px`).toBeLessThanOrEqual(2)
    }
  })
})
