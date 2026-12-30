import { expect, test } from '@playwright/test'

test.describe('R1.1–R1.4 Browser Regressions', () => {
  test('R1.1: Dialog keeps focus in input during character-by-character typing', async ({ page }) => {
    await page.goto('/?view=lab')
    const section = page.getByRole('region', { name: 'P1.4 Dialog 与 AlertDialog' })
    await section.getByRole('button', { name: '编辑配置名称' }).click()

    const dialog = page.getByRole('dialog', { name: '重命名配置' })
    const input = dialog.getByRole('textbox', { name: '配置名称' })
    await input.click()
    await input.press('End')
    await input.pressSequentially('abcdef', { delay: 40 })

    await expect(input).toHaveValue('工作流配置 v1abcdef')
    await expect(input).toBeFocused()
  })

  test('R1.3: DataTable filter hides ds-1 and BulkActions does not execute on hidden selection', async ({
    page,
  }) => {
    await page.goto('/?view=lab')
    const section = page.getByRole('region', { name: 'P3 数据密集工作台' })
    await section.getByRole('checkbox', { name: '选择行 ds-1' }).check()
    await expect(section.getByRole('button', { name: '批量同步' })).toBeVisible()

    await section.getByRole('textbox', { name: '筛选 MCP 数据源' }).fill('安全')
    await expect(section.getByTestId('datatable-selection-summary')).toContainText('另有 1 项被筛选隐藏')
    // BulkActions bar is no longer offering batch sync for hidden ds-1
    await expect(section.getByRole('button', { name: '批量同步' })).toHaveCount(0)
  })

  test('R1.4: FloatingWindow resize cancelled by Escape restores width and does not persist', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P2.3 空间工作台' })
    const fw = section.getByRole('region', { name: 'Modra 属性面板', exact: true })
    const resizer = fw.locator('[data-wii-resizer="se"]')

    const beforeWidth = await fw.evaluate(el => parseFloat(el.style.width))
    const box = await resizer.boundingBox()
    expect(box).not.toBeNull()

    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
    await page.mouse.down()
    await page.mouse.move(box!.x + 80, box!.y + 40)
    await page.keyboard.press('Escape')
    await page.mouse.up()

    const afterCancelWidth = await fw.evaluate(el => parseFloat(el.style.width))
    expect(afterCancelWidth).toBe(beforeWidth)

    await page.reload()
    const reloadedFw = page
      .getByRole('region', { name: 'P2.3 空间工作台' })
      .getByRole('region', { name: 'Modra 属性面板', exact: true })
    const persistedWidth = await reloadedFw.evaluate(el => parseFloat(el.style.width))
    expect(persistedWidth).toBe(beforeWidth)
  })

  test('R1.5: Touch device buttons (xs, sm, md) meet 44px minimum target height', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    })
    const page = await context.newPage()
    try {
      await page.goto('/?view=lab')
      await page.waitForSelector('.sample .wii-button[data-size="xs"]')
      const heights = await page.evaluate(() => {
        const sizes = ['xs', 'sm', 'md']
        return sizes.map(size => {
          const btn = document.querySelector(`.wii-button[data-size="${size}"]`)
          return { size, height: btn ? btn.getBoundingClientRect().height : 0 }
        })
      })
      for (const item of heights) {
        expect(item.height, `button size=${item.size} under coarse pointer`).toBeGreaterThanOrEqual(44)
      }
    } finally {
      await context.close()
    }
  })

  test('R1.7: Popover flips above trigger near bottom of viewport without clipping', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 600 })
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.5 浮层与标签页' })
    const trigger = section.getByRole('button', { name: '打开气泡' })

    // Scroll trigger right near the bottom edge of the 600px viewport
    await trigger.evaluate(el => {
      const rect = el.getBoundingClientRect()
      window.scrollBy(0, rect.bottom - (window.innerHeight - 16))
    })

    await trigger.click()
    const popover = page.locator('[data-wii-popover]')
    await expect(popover).toBeVisible()

    await expect
      .poll(async () => {
        const box = await popover.boundingBox()
        return box ? box.y + box.height <= 600 : false
      })
      .toBe(true)
  })

  test('R1.8: Dialog blocks programmatic focus escape to background button', async ({ page }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.4 Dialog 与 AlertDialog' })
    await section.getByRole('button', { name: '编辑配置名称' }).click()
    const dialog = page.getByRole('dialog', { name: '重命名配置' })
    await expect(dialog).toBeVisible()

    // Attempt to programmatically focus background popover button
    const escaped = await page.evaluate(() => {
      const bgBtn = Array.from(document.querySelectorAll('button')).find(
        b => b.textContent?.trim() === '打开气泡',
      )
      bgBtn?.focus()
      const dlg = document.querySelector('[role="dialog"]')
      return dlg ? !dlg.contains(document.activeElement) : true
    })
    expect(escaped).toBe(false)
  })
})
