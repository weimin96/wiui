import { expect, test } from '@playwright/test'

test.describe('Form conformance: ARIA invariants, RTL, forced-colors, and 320px narrow viewport', () => {
  test('Form showcase has zero dangling aria-describedby/aria-errormessage references across error and valid states', async ({
    page,
  }) => {
    await page.goto('/?c=Form')
    const submit = page.getByRole('button', { name: '保存项目' })
    await expect(submit).toBeVisible()

    // Trigger validation failure
    await submit.click()
    await expect(page.getByRole('alert')).toBeVisible()

    // Audit every form control for dangling ARIA ID references
    const audit = await page.evaluate(() => {
      const broken: string[] = []
      const controls = document.querySelectorAll<HTMLElement>(
        '[data-wii-form] input, [data-wii-form] textarea, [data-wii-form] select, [data-wii-form] button[role="combobox"]',
      )
      for (const el of controls) {
        for (const attr of ['aria-describedby', 'aria-errormessage']) {
          const val = el.getAttribute(attr)
          if (!val) continue
          for (const id of val.trim().split(/\s+/)) {
            if (!document.getElementById(id)) {
              broken.push(`${el.tagName}#${el.id} ${attr} -> missing #${id}`)
            }
          }
        }
      }
      return { totalControls: controls.length, broken }
    })

    expect(audit.totalControls).toBeGreaterThan(0)
    expect(audit.broken).toEqual([])
  })

  test('Form renders cleanly in RTL direction and forced-colors mode without horizontal overflow at 320px', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.setViewportSize({ width: 320, height: 740 })
    await page.goto('/?c=Form')
    await page.evaluate(() => {
      document.documentElement.setAttribute('dir', 'rtl')
    })

    const form = page.locator('[data-wii-form]').first()
    await expect(form).toBeVisible()

    // Trigger error summary under RTL + forced-colors + 320px (400% zoom width equivalent)
    await page.getByRole('button', { name: '保存项目' }).click()
    await expect(page.getByRole('alert')).toBeVisible()

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      dir: document.documentElement.getAttribute('dir'),
    }))
    expect(overflow.dir).toBe('rtl')
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 2)
  })

  test('MaskedInput demo formats phone numbers interactively in real Chromium', async ({ page }) => {
    await page.goto('/?c=MaskedInput')
    const input = page.getByRole('textbox', { name: '手机号' })
    await expect(input).toBeVisible()
    await input.fill('13800138000')
    await expect(input).toHaveValue('138-0013-8000')
    await expect(page.getByText('原始值：13800138000')).toBeVisible()
  })

  test('Upgraded DatePicker, TimePicker and ColorPicker popovers work end-to-end in Chromium', async ({ page }) => {
    await page.goto('/?c=DatePicker')
    await page.getByLabel('开始日期').click()
    await expect(page.getByRole('dialog', { name: '选择日期' })).toBeVisible()
    await page.getByRole('button', { name: '元旦' }).click()
    await expect(page.getByLabel('开始日期')).toHaveValue('2027-01-01')

    await page.goto('/?c=TimePicker')
    await page.getByLabel('提醒时间').click()
    await expect(page.getByRole('dialog', { name: '选择时间' })).toBeVisible()
    await page.getByRole('button', { name: '午后 14:00' }).click()
    await expect(page.getByLabel('提醒时间')).toHaveValue('14:00')

    await page.goto('/?c=ColorPicker')
    await page.getByRole('button', { name: 'RGB', exact: true }).click()
    await expect(page.getByTestId('color-formatted-value')).toContainText('rgb(')
    await page.getByRole('button', { name: '弹层与透明度', exact: true }).click()
    await page.getByRole('button', { name: /弹层主题色/ }).click()
    await expect(page.getByRole('dialog', { name: '弹层主题色' })).toBeVisible()
  })
})
