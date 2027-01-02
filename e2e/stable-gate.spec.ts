import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const catalogJson = JSON.parse(
  readFileSync(new URL('../COMPONENTS.json', import.meta.url), 'utf8'),
) as { components: Array<{ name: string; status: string }> }

const STABLE_COMPONENTS = process.env.STABLE_GATE_TARGETS
  ? process.env.STABLE_GATE_TARGETS.split(',').map(s => s.trim()).filter(Boolean)
  : catalogJson.components
      .filter(entry => entry.status === 'stable')
      .map(entry => entry.name)

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function waitForPreview(page: Page) {
  await expect(page.locator('main').first()).toBeVisible()
  await expect(page.locator('[data-preview-stage]')).toBeVisible()
  await expect(page.locator('.browser-demo-loading, .browser-demo-fallback')).toHaveCount(0)
  await page
    .waitForFunction(() => {
      const animations = typeof document.getAnimations === 'function' ? document.getAnimations() : []
      return animations
        .filter(animation => {
          const timing = animation.effect?.getComputedTiming()
          return timing !== undefined && timing.iterations !== Infinity
        })
        .every(animation => animation.playState !== 'running')
    }, undefined, { timeout: 2500 })
    .catch(() => undefined)
  await page.waitForTimeout(30)
}

async function auditComponent(page: Page, name: string, theme: 'light' | 'dark') {
  const pageErrors: string[] = []
  const consoleErrors: string[] = []
  const onPageError = (err: Error) => pageErrors.push(err.message)
  const onConsole = (msg: import('@playwright/test').ConsoleMessage) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  }
  page.on('pageerror', onPageError)
  page.on('console', onConsole)

  try {
    await page.goto(`/?c=${encodeURIComponent(name)}`)
    await waitForPreview(page)
    if (theme === 'dark') {
      await page.getByRole('button', { name: '深色' }).click()
      await expect(page.locator('[data-wii-theme="dark"]').first()).toBeVisible()
      await waitForPreview(page)
    }

    const stageBox = await page.locator('[data-preview-stage]').boundingBox()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    const { violations } = await new AxeBuilder({ page })
      .include('[data-preview-stage]')
      .withTags(WCAG_TAGS)
      .analyze()

    const issues: string[] = []
    if (!stageBox || stageBox.width <= 0 || stageBox.height <= 0) {
      issues.push('empty-stage')
    }
    if (overflow > 2) {
      issues.push(`horizontal-overflow:${overflow}px`)
    }
    if (pageErrors.length > 0) {
      issues.push(`pageerror:${pageErrors.join(' | ')}`)
    }
    if (consoleErrors.length > 0) {
      issues.push(`console.error:${consoleErrors.join(' | ')}`)
    }
    for (const v of violations) {
      const summary = v.nodes[0]?.failureSummary?.split('\n')[1]?.trim() ?? v.help
      issues.push(`axe(${v.id}/${v.impact}): ${summary} [${v.nodes[0]?.target?.join(' ')}]`)
    }
    return issues
  } finally {
    page.off('pageerror', onPageError)
    page.off('console', onConsole)
  }
}

test.describe(`Stable component real-browser gate (${STABLE_COMPONENTS.length} components)`, () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Full stable gate runs in Chromium.')

  test('every stable component passes light + dark render, zero errors, zero overflow, and WCAG 2.2 AA', async ({ page }) => {
    test.setTimeout(300_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1280, height: 900 })
    const failures: Array<{ name: string; theme: 'light' | 'dark'; issues: string[] }> = []

    for (const name of STABLE_COMPONENTS) {
      for (const theme of ['light', 'dark'] as const) {
        const issues = await auditComponent(page, name, theme)
        if (issues.length > 0) {
          failures.push({ name, theme, issues })
        }
      }
    }

    expect(failures, `Stable browser gate failures (${failures.length}):\n${JSON.stringify(failures, null, 2)}`).toEqual([])
  })
})
