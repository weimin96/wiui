import { expect, test } from '@playwright/test'

function p95(samples: number[]): number {
  if (samples.length === 0) return 0
  const sorted = [...samples].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
  return sorted[idx] ?? 0
}

test.describe('Real-browser performance benchmarks (Chromium)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Performance budgets are calibrated on Chromium.')

  test('DataGrid keeps bounded DOM nodes and sub-150ms P95 interaction latency', async ({ page }) => {
    await page.goto('/?c=DataGrid')
    await expect(page.locator('[data-preview-stage]')).toBeVisible()
    const grid = page.locator('[data-preview-stage] [role="grid"]').first()
    await expect(grid).toBeVisible()

    const cellCount = await grid.locator('[role="gridcell"]').count()
    expect(cellCount).toBeGreaterThan(0)
    expect(cellCount).toBeLessThan(800)

    const samples: number[] = []
    const firstCell = grid.locator('[role="gridcell"]').first()
    await firstCell.click()
    for (let i = 0; i < 12; i++) {
      const t0 = performance.now()
      await page.keyboard.press(i % 2 === 0 ? 'ArrowDown' : 'ArrowRight')
      await page.evaluate(() => new Promise<void>(r => requestAnimationFrame(() => r())))
      samples.push(performance.now() - t0)
    }
    expect(p95(samples)).toBeLessThan(150)
  })

  test('VirtualList keeps bounded DOM nodes during rapid scrolling', async ({ page }) => {
    await page.goto('/?c=VirtualList')
    await expect(page.locator('[data-preview-stage]')).toBeVisible()

    const scroller = page.locator('[data-preview-stage] [data-wii-virtual-list], [data-preview-stage] [role="list"]').first()
    await expect(scroller).toBeVisible()
    for (let i = 1; i <= 5; i++) {
      await scroller.evaluate((el, step) => {
        el.scrollTop = step * 400
      }, i)
      await page.evaluate(() => new Promise<void>(r => requestAnimationFrame(() => r())))
    }
    const renderedItems = await page.locator('[data-preview-stage] [role="listitem"]').count()
    expect(renderedItems).toBeLessThan(200)
  })

  test('Dialog repeated open/close cycles do not leak DOM nodes', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?c=Dialog')
    await expect(page.locator('[data-preview-stage]')).toBeVisible()
    const trigger = page.locator('[data-preview-stage] button').first()

    const baselineNodes = await page.evaluate(() => document.querySelectorAll('*').length)
    const latencies: number[] = []
    for (let i = 0; i < 15; i++) {
      const t0 = performance.now()
      await trigger.click()
      await expect(page.locator('[role="dialog"]').first()).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.locator('[role="dialog"]')).toHaveCount(0)
      latencies.push(performance.now() - t0)
    }
    const afterNodes = await page.evaluate(() => document.querySelectorAll('*').length)
    expect(afterNodes - baselineNodes).toBeLessThanOrEqual(20)
    expect(p95(latencies)).toBeLessThan(350)
  })

  test('WorkbenchIDE adapts cleanly at 390px narrow viewport with usable primary area and no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/?c=WorkbenchIDE')
    await expect(page.locator('[data-preview-stage]')).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(2)
    const primaryBox = await page.locator('[data-workbench-primary]').first().boundingBox()
    expect(primaryBox?.width ?? 0).toBeGreaterThanOrEqual(240)
  })

  test('DataGrid renders visible headers and cells in RTL mode', async ({ page }) => {
    await page.goto('/?c=DataGrid&dir=rtl')
    await expect(page.locator('[data-preview-stage]')).toBeVisible()
    const grid = page.locator('[data-preview-stage] [role="grid"]').first()
    await expect(grid).toBeVisible()
    const headers = await grid.locator('[role="columnheader"]').count()
    const cells = await grid.locator('[role="gridcell"]').count()
    expect(headers).toBeGreaterThan(0)
    expect(cells).toBeGreaterThan(0)
  })

  test('DataGrid sustains smooth frame pacing under rapid multi-step scroll & keyboard navigation', async ({ page }) => {
    await page.goto('/?c=DataGrid')
    await expect(page.locator('[data-preview-stage]')).toBeVisible()
    const grid = page.locator('[data-preview-stage] [role="grid"]').first()
    await expect(grid).toBeVisible()

    const frameSamples: number[] = []
    for (let step = 1; step <= 10; step++) {
      const t0 = performance.now()
      await grid.evaluate((el, s) => {
        el.scrollTop = s * 120
      }, step)
      await page.evaluate(() => new Promise<void>(r => requestAnimationFrame(() => r())))
      frameSamples.push(performance.now() - t0)
    }
    expect(p95(frameSamples)).toBeLessThan(120)
    const renderedCells = await grid.locator('[role="gridcell"]').count()
    expect(renderedCells).toBeLessThan(800)
  })
})
