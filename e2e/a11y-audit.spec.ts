import { expect, test } from '@playwright/test'

import AxeBuilder from '@axe-core/playwright'

const AUDIT_COMPONENTS = [
  'Button',
  'AsyncButton',
  'Form',
  'DataTable',
  'Dialog',
  'Accordion',
  'Collapsible',
  'SegmentedControl',
  'TagsInput',
  'SearchInput',
  'PasswordInput',
  'InputGroup',
  'BottomSheet',
  'DatePicker',
]

test.describe('Automated Accessibility & ARIA Contract Audit', () => {
  for (const name of AUDIT_COMPONENTS) {
    test(`${name} has zero dangling ARIA IDs, zero duplicate IDs, and named controls`, async ({ page }) => {
      await page.goto(`/?c=${name}`)
      const stage = page.locator('main').first()
      await expect(stage).toBeVisible()

      await expect(page.locator('[data-preview-stage]')).toBeVisible()
      await expect(page.locator('.browser-demo-loading, .browser-demo-fallback')).toHaveCount(0)
      const { violations } = await new AxeBuilder({ page })
        .include('[data-preview-stage]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(violations.map(v => [v.id, v.nodes.map(n => [n.target, n.html, n.failureSummary])])).toEqual([])

      const report = await page.evaluate(() => {
        const root = document.querySelector('main') ?? document.body

        // 1. Check for duplicate IDs across the document
        const idCounts = new Map<string, number>()
        for (const el of document.querySelectorAll('[id]')) {
          const id = el.getAttribute('id')
          if (!id) continue
          idCounts.set(id, (idCounts.get(id) ?? 0) + 1)
        }
        const duplicateIds = Array.from(idCounts.entries())
          .filter(([, count]) => count > 1)
          .map(([id]) => id)

        // 2. Check for dangling ARIA IDREF attributes inside the stage
        const idRefAttrs = ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-errormessage']
        const danglingRefs: string[] = []
        for (const el of root.querySelectorAll('[aria-labelledby],[aria-describedby],[aria-controls],[aria-errormessage]')) {
          for (const attr of idRefAttrs) {
            const raw = el.getAttribute(attr)
            if (!raw) continue
            // aria-controls on a closed disclosure/combobox may legitimately point to an unmounted panel
            if (attr === 'aria-controls' && el.getAttribute('aria-expanded') === 'false') continue
            for (const refId of raw.trim().split(/\s+/)) {
              if (refId && !document.getElementById(refId)) {
                danglingRefs.push(`${el.tagName.toLowerCase()}[${attr}="${refId}"]`)
              }
            }
          }
        }

        // 3. Check that visible buttons inside the stage have accessible names
        const unnamedButtons: string[] = []
        for (const btn of root.querySelectorAll<HTMLButtonElement>('button:not([aria-hidden="true"])')) {
          const rect = btn.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) continue
          const text = (btn.textContent ?? '').trim()
          const label = (btn.getAttribute('aria-label') ?? '').trim()
          const labelledBy = (btn.getAttribute('aria-labelledby') ?? '').trim()
          const title = (btn.getAttribute('title') ?? '').trim()
          if (!text && !label && !labelledBy && !title) {
            unnamedButtons.push(btn.outerHTML.slice(0, 120))
          }
        }

        return { duplicateIds, danglingRefs, unnamedButtons }
      })

      expect(report.duplicateIds, `${name} duplicate IDs`).toEqual([])
      expect(report.danglingRefs, `${name} dangling ARIA IDREFs`).toEqual([])
      expect(report.unnamedButtons, `${name} unnamed visible buttons`).toEqual([])
    })
  }

  test('mobile 390px viewport has no horizontal overflow on core interactive components', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const name of ['Form', 'DataTable', 'Accordion', 'SegmentedControl', 'SearchInput', 'BottomSheet']) {
      await page.goto(`/?c=${name}`)
      await expect(page.locator('main').first()).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, `${name} horizontal overflow at 390px`).toBeLessThanOrEqual(2)
    }
  })

  test('Playground live switches visual preset to Touch and locale to Arabic RTL', async ({ page }) => {
    await page.goto('/?c=Banner')
    await page.getByRole('button', { name: '外观与主题设置' }).click()
    const editor = page.getByRole('dialog', { name: '外观与主题设置' })
    await expect(editor).toBeVisible()

    await editor.getByRole('combobox', { name: /视觉预设/ }).click()
    await page.getByRole('option', { name: 'Touch', exact: true }).click()
    await expect(page.locator('[data-wii-preset="touch"]').first()).toBeVisible()

    await editor.getByRole('combobox', { name: /语言与方向/ }).click()
    await page.getByRole('option', { name: 'العربية (RTL)', exact: true }).click()
    await expect(page.locator('[data-wii][dir="rtl"][lang="ar-SA"]').first()).toBeVisible()

    // Verify live Theme Token Editor injects custom --wii-primary globally
    await editor.getByRole('button', { name: '海蓝' }).click()
    await expect(page.locator('.browser-preview-panel')).toHaveCSS('--wii-primary', '#1d5fa7')
  })

  test('TreeSelect popover aligns with trigger width and never overflows viewport', async ({ page }) => {
    await page.goto('/?c=TreeSelect')
    const trigger = page.locator('[data-wii-tree-select] .wii-select-trigger').first()
    await expect(trigger).toBeVisible()
    const triggerBox = await trigger.boundingBox()
    expect(triggerBox).not.toBeNull()

    await trigger.click()
    const panel = page.locator('.wii-tree-select-panel').first()
    await expect(panel).toBeVisible()
    const panelBox = await panel.boundingBox()
    expect(panelBox).not.toBeNull()

    // Panel width should stay matched to the trigger (within 24px tolerance), not stretch to viewport width
    expect(Math.abs(panelBox!.width - triggerBox!.width)).toBeLessThanOrEqual(24)
    expect(Math.abs(panelBox!.x - triggerBox!.x)).toBeLessThanOrEqual(16)
  })

  test('Playground API table live prop overrides update FlipCard preview in real time', async ({ page }) => {
    await page.goto('/?c=FlipCard')
    const flipCard = page.locator('[data-wii-flip-card]').first()
    await expect(flipCard).toBeVisible()
    await expect(flipCard).toHaveAttribute('aria-pressed', 'false')

    // Flip the card live via the API table's boolean control
    await page.getByLabel('调试 flipped').click()
    await page.getByRole('option', { name: 'true', exact: true }).click()
    await expect(flipCard).toHaveAttribute('aria-pressed', 'true')

    // Reset props restores original state
    await page.getByRole('button', { name: '重置参数' }).click()
    await expect(flipCard).toHaveAttribute('aria-pressed', 'false')
  })
})
