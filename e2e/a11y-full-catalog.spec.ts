import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const catalogJson = JSON.parse(
  readFileSync(new URL('../COMPONENTS.json', import.meta.url), 'utf8'),
) as { components?: Array<{ name: string }> } | Array<{ name: string }>
const COMPONENT_NAMES: string[] = (Array.isArray(catalogJson) ? catalogJson : catalogJson.components ?? []).map(
  entry => entry.name,
)

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function waitForPreview(page: Page) {
  await expect(page.locator('main').first()).toBeVisible()
  await expect(page.locator('[data-preview-stage]')).toBeVisible()
  await expect(page.locator('.browser-demo-loading, .browser-demo-fallback')).toHaveCount(0)
}

async function auditStage(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .include('[data-preview-stage]')
    .withTags(WCAG_TAGS)
    .analyze()
  return violations.map(violation => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map(node => ({
      target: node.target,
      html: node.html,
      summary: node.failureSummary,
    })),
  }))
}

function summarizeFailures(failures: Array<{ name: string; violations: unknown[] }>) {
  return failures.map(failure => ({
    name: failure.name,
    violations: (failure.violations as Array<{
      id: string
      nodes: Array<{ summary: string; target: unknown[] }>
    }>).map(violation => ({
      id: violation.id,
      nodes: violation.nodes.map(node => ({
        target: node.target,
        summary: node.summary.split('\n')[1] ?? node.summary,
      })),
    })),
  }))
}

async function scanCatalog(page: Page, theme: 'light' | 'dark') {
  const failures: Array<{ name: string; violations: unknown[] }> = []
  for (const name of COMPONENT_NAMES) {
    await page.goto(`/?c=${encodeURIComponent(name)}`)
    await waitForPreview(page)
    if (theme === 'dark') {
      await page.getByRole('button', { name: '深色' }).click()
      await expect(page.locator('[data-wii-theme="dark"]').first()).toBeVisible()
    }
    // Let finite entry animations finish before measuring rendered contrast; infinite loops are ignored.
    await page
      .waitForFunction(() => {
        const animations = typeof document.getAnimations === 'function' ? document.getAnimations() : []
        return animations
          .filter(animation => {
            const timing = animation.effect?.getComputedTiming()
            return timing !== undefined && timing.iterations !== Infinity
          })
          .every(animation => animation.playState !== 'running')
      }, undefined, { timeout: 3000 })
      .catch(() => undefined)
    await page.waitForTimeout(40)
    const violations = await auditStage(page)
    if (violations.length > 0) failures.push({ name, violations })
  }
  return failures
}

test.describe('Cross-browser core accessibility matrix (Chromium, Firefox, WebKit)', () => {
  test('core primitives and flagship surfaces have zero axe violations across all browsers', async ({ page }) => {
    const core = [
      'Button',
      'Input',
      'Dialog',
      'DataGrid',
      'ChatComposer',
      'WorkbenchIDE',
      'ApprovalCard',
      'PropertyGrid',
      'ExecutionPlan',
      'QueryBuilder',
      'SchemaForm',
      'TreeGrid',
      'EditableTable',
      'ButtonGroup',
      'StatusIndicator',
      'FileList',
      'DiffViewer',
      'WorkspaceTabs',
    ]
    for (const name of core) {
      await page.goto(`/?c=${name}`)
      await waitForPreview(page)
      const violations = await auditStage(page)
      expect(violations, `${name} axe violations`).toEqual([])
    }
  })
})

test.describe('R60 full-catalog accessibility coverage (WCAG 2.2 AA)', () => {
  test.skip(
    ({ browserName }) => browserName !== 'chromium' && process.env.FULL_A11Y_ALL_BROWSERS !== '1',
    'Full 202-component axe scans run in Chromium by default (set FULL_A11Y_ALL_BROWSERS=1 for all browsers).',
  )

  test('all component previews have zero axe violations in light theme', async ({ page }) => {
    test.setTimeout(600_000)
    const failures = await scanCatalog(page, 'light')
    expect(summarizeFailures(failures)).toEqual([])
  })

  test('all component previews have zero axe violations in dark theme after animations settle', async ({ page }) => {
    test.setTimeout(600_000)
    const failures = await scanCatalog(page, 'dark')
    expect(summarizeFailures(failures)).toEqual([])
  })

  test('key interactive states keep zero axe violations (selected mode and open command palette)', async ({ page }) => {
    await page.goto('/?c=ChatComposer')
    await waitForPreview(page)
    const modes = page.getByRole('group', { name: '能力开关' })
    await modes.getByRole('button', { name: '联网搜索' }).click()
    await expect(modes.getByRole('button', { name: '联网搜索' })).toHaveAttribute('aria-pressed', 'true')
    await expect(modes.getByRole('button', { name: '深度思考' })).toHaveAttribute('aria-pressed', 'true')
    await page.waitForTimeout(120)
    expect(await auditStage(page)).toEqual([])

    await page.goto('/?c=CommandCenter')
    await waitForPreview(page)
    await page.getByRole('button', { name: '打开命令中心' }).click()
    const dialog = page.getByRole('dialog', { name: '命令中心' })
    await expect(dialog).toBeVisible()
    await page.waitForTimeout(120)
    const { violations } = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .withTags(WCAG_TAGS)
      .analyze()
    expect(
      violations.map(violation => ({
        id: violation.id,
        nodes: violation.nodes.map(node => [node.target, node.failureSummary]),
      })),
    ).toEqual([])
  })
})
