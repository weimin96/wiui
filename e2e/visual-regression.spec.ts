import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { expect, test, type Page, type TestInfo } from '@playwright/test'

const BASELINE = resolve(process.cwd(), 'e2e/visual-baselines/design-system.json')
const UPDATE = process.env.UPDATE_VISUAL === '1'

// Computed font-family strings differ between macOS and Linux (for example
// BlinkMacSystemFont vs "system-ui"). Pixel baselines still run on macOS;
// the cross-platform JSON baseline compares the remaining style properties.
function normalizeSnapshot(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeSnapshot)
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => key !== 'fontFamily')
        .map(([key, item]) => [key, normalizeSnapshot(item)]),
    )
  }
  return value
}


async function settleVisualStyles(page: Page) {
  // Theme/preset/density switches use CSS transitions; under parallel load reading styles
  // immediately can capture an intermediate color. Wait for finite transitions and two frames.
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
  await page.evaluate(
    () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  )
}

async function captureStyle(page: Page, selector: string): Promise<Record<string, string>> {
  await settleVisualStyles(page)
  const locator = page.locator(`[data-preview-stage] ${selector}`).first()
  await expect(locator).toBeVisible()
  return locator.evaluate(el => {
    const style = getComputedStyle(el)
    return {
      color: style.color,
      backgroundColor: style.backgroundColor,
      borderColor: style.borderColor,
      borderWidth: style.borderWidth,
      borderRadius: style.borderRadius,
      boxShadow: style.boxShadow,
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      lineHeight: style.lineHeight,
      paddingInlineStart: style.paddingInlineStart,
      paddingInlineEnd: style.paddingInlineEnd,
      minHeight: style.minHeight,
      height: style.height,
    }
  })
}

async function captureRoot(page: Page): Promise<Record<string, string>> {
  await settleVisualStyles(page)
  return page.locator('[data-wii]').first().evaluate(el => {
    const style = getComputedStyle(el)
    return {
      direction: style.direction,
      color: style.color,
      fontVariantNumeric: style.fontVariantNumeric,
      backgroundColor: style.backgroundColor,
    }
  })
}

async function mount(page: Page, name: string) {
  await page.goto(`/?c=${name}`)
  await expect(page.locator('[data-preview-stage]')).toBeVisible()
  await expect(page.locator('.browser-demo-loading, .browser-demo-fallback')).toHaveCount(0)
}

async function choose(page: Page, trigger: RegExp, option: string) {
  const dialog = page.getByRole('dialog', { name: '外观与主题设置' })
  if (!(await dialog.isVisible())) {
    await page.getByRole('button', { name: '外观与主题设置' }).click()
    await expect(dialog).toBeVisible()
  }
  await dialog.getByRole('combobox', { name: trigger }).click()
  await page.locator('[data-wii-select-list]').getByRole('option', { name: option, exact: true }).click()
  await page.keyboard.press('Escape')
}

async function attachPreview(page: Page, testInfo: TestInfo, name: string) {
  const shot = await page.locator('[data-preview-stage]').screenshot({ animations: 'disabled' })
  await testInfo.attach(`visual-${name}.png`, { body: shot, contentType: 'image/png' })
  // The reviewed reference uses macOS system fonts. Linux still checks computed
  // styles; the separate macOS CI job enforces the pixel contract.
  if (process.platform === 'darwin') {
    const path = testInfo.snapshotPath(name + '.png')
    if (UPDATE) {
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, shot)
    } else {
      expect(existsSync(path), 'Missing reviewed screenshot: ' + path).toBe(true)
      // References are recorded on the hosted macOS runner (workflow_dispatch
      // input update_visual). CI enforces a strict budget on that image; other
      // macOS versions get extra headroom for system-font rasterization, while
      // computed styles stay exact.
      expect(shot).toMatchSnapshot(name + '.png', {
        maxDiffPixels: process.env.CI ? 25 : 5000,
        threshold: 0.1,
      })
    }
  }
}

async function scenario(page: Page, testInfo: TestInfo, name: string, build: () => Promise<Record<string, Record<string, string>>>) {
  const snapshot = await build()
  await attachPreview(page, testInfo, name)
  return { name, snapshot }
}

test.describe('Phase 3 visual regression contracts (Chromium baseline)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Visual token baselines are tracked in Chromium.')

  test('design-system computed style snapshots match committed baseline', async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
    const results: Record<string, { name: string; snapshot: Record<string, Record<string, string>> }> = {}

    results.lightClean = await scenario(page, testInfo, 'light-clean', async () => {
      await mount(page, 'Button')
      return {
        root: await captureRoot(page),
        primary: await captureStyle(page, 'button.wii-button[data-variant="primary"]'),
      }
    })

    results.darkClean = await scenario(page, testInfo, 'dark-clean', async () => {
      await mount(page, 'Card')
      await page.getByRole('button', { name: '深色' }).click()
      return {
        root: await captureRoot(page),
        card: await captureStyle(page, '.wii-card'),
      }
    })

    results.highContrast = await scenario(page, testInfo, 'high-contrast', async () => {
      await mount(page, 'Button')
      await page.getByRole('button', { name: '外观与主题设置' }).click()
      const dialog = page.getByRole('dialog', { name: '外观与主题设置' })
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: '高对比度' }).click()
      await page.keyboard.press('Escape')
      return {
        root: await captureRoot(page),
        primary: await captureStyle(page, 'button.wii-button[data-variant="primary"]'),
      }
    })

    results.studio = await scenario(page, testInfo, 'studio', async () => {
      await mount(page, 'Button')
      await choose(page, /视觉预设/, 'Studio')
      return {
        root: await captureRoot(page),
        primary: await captureStyle(page, 'button.wii-button[data-variant="primary"]'),
      }
    })

    results.touchCompact = await scenario(page, testInfo, 'touch', async () => {
      await mount(page, 'Input')
      await choose(page, /视觉预设/, 'Touch')
      return {
        root: await captureRoot(page),
        input: await captureStyle(page, '.wii-input'),
      }
    })

    results.compact = await scenario(page, testInfo, 'compact-density', async () => {
      await mount(page, 'Button')
      await choose(page, /信息密度/, '紧凑')
      return {
        primary: await captureStyle(page, 'button.wii-button[data-variant="primary"]'),
      }
    })

    results.rtl = await scenario(page, testInfo, 'rtl-arabic', async () => {
      await mount(page, 'Button')
      await choose(page, /语言与方向/, 'العربية (RTL)')
      return {
        root: await captureRoot(page),
        primary: await captureStyle(page, 'button.wii-button[data-variant="primary"]'),
      }
    })

    if (UPDATE) {
      mkdirSync(dirname(BASELINE), { recursive: true })
      writeFileSync(BASELINE, JSON.stringify(results, null, 2) + '\n')
    }
    const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')) as typeof results
    expect(normalizeSnapshot(results)).toEqual(normalizeSnapshot(baseline))
  })

  test('multi-preset, dark and RTL visual matrix renders key controls with reviewed PNG baselines', async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', err => errors.push(err.message))
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })

    await mount(page, 'Button')
    await choose(page, /视觉预设/, 'Expressive')
    await settleVisualStyles(page)
    await attachPreview(page, testInfo, 'expressive-button')

    await mount(page, 'DataGrid')
    await choose(page, /视觉预设/, 'Studio')
    await settleVisualStyles(page)
    await attachPreview(page, testInfo, 'datagrid-studio')

    await mount(page, 'WorkbenchIDE')
    await choose(page, /视觉预设/, 'Studio')
    await settleVisualStyles(page)
    await attachPreview(page, testInfo, 'workbench-ide-studio')

    await mount(page, 'ChatComposer')
    await page.getByRole('button', { name: '深色' }).click()
    await settleVisualStyles(page)
    await attachPreview(page, testInfo, 'chat-composer-dark')

    await mount(page, 'Button')
    await page.getByRole('button', { name: '深色' }).click()
    await choose(page, /语言与方向/, 'العربية (RTL)')
    const root = await captureRoot(page)
    expect(root.direction).toBe('rtl')
    expect(errors).toEqual([])
  })
})
