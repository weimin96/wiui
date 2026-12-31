import { expect, test } from '@playwright/test'

import AxeBuilder from '@axe-core/playwright'

// 17-item review set covered by this task: 15 default component previews
// (DiffViewer is gated separately with fix-diff-table; AdaptivePanel with fix-adaptive-panel).
const REVIEW_COMPONENTS = [
  'FloatingWindow',
  'Sidebar',
  'Resizable',
  'Table',
  'TransferList',
  'FilterBar',
  'FloatingInspector',
  'MagneticWorkspace',
  'WorkspaceTabs',
  'PromptComposer',
  'SidebarNav',
  'FlipCard',
  'DateRangePicker',
  'ShortcutRecorder',
  'WorkbenchIDE',
]

test.describe('A11y review remediation regression gate (WCAG 2.2 AA)', () => {
  for (const name of REVIEW_COMPONENTS) {
    test(`${name} preview has zero axe violations after review settle window`, async ({ page }) => {
      await page.goto(`/?c=${name}`)
      await expect(page.locator('main').first()).toBeVisible()
      await expect(page.locator('[data-preview-stage]')).toBeVisible()
      await expect(page.locator('.browser-demo-loading, .browser-demo-fallback')).toHaveCount(0)
      // Match the review's post-mount settle window (persisted layouts, async inspectors and effects).
      await page.waitForTimeout(900)

      const { violations } = await new AxeBuilder({ page })
        .include('[data-preview-stage]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(violations.map(v => [v.id, v.nodes.map(n => [n.target, n.html, n.failureSummary])])).toEqual([])
    })
  }
})
