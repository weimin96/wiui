import { expect, test } from '@playwright/test'

test.describe('Playground P0 baseline', () => {
  test('isolates side-by-side themes and densities', async ({ page }) => {
    await page.goto('/?view=lab')

    const regionA = page.getByRole('region', { name: '预览 A' })
    const regionB = page.getByRole('region', { name: '预览 B' })

    const scopeA = regionA.locator('xpath=..')
    const scopeB = regionB.locator('xpath=..')

    await expect(scopeA).toHaveAttribute('data-wii-theme', 'light')
    await expect(scopeB).toHaveAttribute('data-wii-theme', 'dark')

    await regionA.getByRole('button', { name: '深色' }).click()
    await regionA.getByRole('button', { name: '紧凑' }).click()

    await expect(scopeA).toHaveAttribute('data-wii-theme', 'dark')
    await expect(scopeA).toHaveAttribute('data-wii-density', 'compact')
    await expect(scopeB).toHaveAttribute('data-wii-theme', 'dark')
    await expect(scopeB).toHaveAttribute('data-wii-density', 'default')

    await regionB.getByRole('button', { name: '浅色' }).click()
    await expect(scopeA).toHaveAttribute('data-wii-theme', 'dark')
    await expect(scopeB).toHaveAttribute('data-wii-theme', 'light')

    const controlCompact = await scopeA.evaluate(el =>
      getComputedStyle(el).getPropertyValue('--wii-control').trim(),
    )
    const controlDefault = await scopeB.evaluate(el =>
      getComputedStyle(el).getPropertyValue('--wii-control').trim(),
    )
    expect(controlCompact).toBe('1.75rem')
    expect(controlDefault).toBe('2.25rem')
  })

  test('handles empty filter state and recovery', async ({ page }) => {
    await page.goto('/?view=lab')

    const regionA = page.getByRole('region', { name: '预览 A' })
    const search = regionA.getByRole('searchbox', { name: '筛选文件' })

    await search.fill('不存在的条目')
    await expect(regionA.getByText('没有匹配项')).toBeVisible()

    await regionA.getByRole('button', { name: '清除筛选' }).click()
    await expect(search).toHaveValue('')
    await expect(regionA.getByText('组件设计规范')).toBeVisible()
    await expect(regionA.getByText('交互验收清单')).toBeVisible()
    await expect(regionA.getByText('主题变量表')).toBeVisible()
  })

  test('propagates theme and density to portal dialog and closes cleanly', async ({ page }) => {
    await page.goto('/?view=lab')

    const regionB = page.getByRole('region', { name: '预览 B' })
    await regionB.getByRole('button', { name: '宽松' }).click()
    await regionB.getByRole('button', { name: '查看参数' }).click()

    const dialog = page.getByRole('dialog', { name: '预览 B参数' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('主题　深色')).toBeVisible()
    await expect(dialog.getByText('密度　宽松')).toBeVisible()

    const portalScope = dialog.locator('xpath=..')
    await expect(portalScope).toHaveAttribute('data-wii-theme', 'dark')
    await expect(portalScope).toHaveAttribute('data-wii-density', 'comfortable')

    await dialog.getByRole('button', { name: '关闭' }).click()
    await expect(dialog).toBeHidden()
  })

  test('toggles reduced motion CSS variable', async ({ page }) => {
    await page.goto('/?view=lab')

    const checkbox = page.getByRole('checkbox', { name: '减少动效' })
    const rootScope = page.locator('#root > [data-wii]')

    await expect(rootScope).toHaveAttribute('data-wii-motion', 'system')
    await checkbox.check()
    await expect(rootScope).toHaveAttribute('data-wii-motion', 'reduced')

    const duration = await rootScope.evaluate(el =>
      getComputedStyle(el).getPropertyValue('--wii-duration').trim(),
    )
    expect(duration).toBe('0ms')
  })

  for (const viewport of [
    { name: 'desktop-1280', width: 1280, height: 800 },
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'narrow-320', width: 320, height: 568 },
  ]) {
    test(`has no horizontal overflow at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto('/?view=lab')

      const metrics = await page.evaluate(() => {
        const doc = document.documentElement
        const sections = Array.from(document.querySelectorAll('.sample')).map(el => ({
          label: el.getAttribute('aria-label') ?? '',
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        }))
        return {
          docScrollWidth: doc.scrollWidth,
          docClientWidth: doc.clientWidth,
          sections,
        }
      })

      expect(metrics.docScrollWidth).toBeLessThanOrEqual(metrics.docClientWidth)
      for (const section of metrics.sections) {
        expect(
          section.scrollWidth,
          `section ${section.label} overflowed horizontally`,
        ).toBeLessThanOrEqual(section.clientWidth)
      }
    })
  }
})

test('theme previews render valid shadows and provide downloadable files and clipboard feedback', async ({ page }) => {
  await page.goto('/?view=lab')
  for (const name of ['预览 A', '预览 B']) {
    const region = page.getByRole('region', { name })
    const button = region.getByRole('button', { name: '查看参数' })
    await expect(button).toBeVisible()
    expect(await button.evaluate(el => getComputedStyle(el).boxShadow)).not.toBe('none')
  }

  const preview = page.getByRole('region', { name: '预览 A' })
  const download = page.waitForEvent('download')
  await preview.getByRole('link', { name: '下载组件设计规范' }).click()
  expect((await download).suggestedFilename()).toBe('DESIGN.md')

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('denied')) },
    })
  })
  await preview.getByRole('button', { name: '复制 --wii-primary' }).click()
  await expect(page.getByRole('alert')).toContainText('剪贴板不可用')
  await expect(page.getByRole('alert')).toContainText('var(--wii-primary)')
})
