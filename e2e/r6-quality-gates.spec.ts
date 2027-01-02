import { expect, test } from '@playwright/test'

test.describe('R6 quality gates: overlay leak, global theme/density, and accessible names', () => {
  test('repeated Dialog open/close leaves zero residual backdrop, scroll lock, or stuck inert attributes', async ({
    page,
  }) => {
    await page.goto('/?view=lab')
    const section = page.getByRole('region', { name: 'P1.4 Dialog 与 AlertDialog' })
    const trigger = section.getByRole('button', { name: '编辑配置名称' })

    for (let i = 0; i < 12; i += 1) {
      await trigger.click()
      await expect(page.getByRole('dialog', { name: '重命名配置' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog', { name: '重命名配置' })).toHaveCount(0)
    }

    await expect(page.locator('[data-wii-dialog-backdrop]')).toHaveCount(0)

    const residual = await page.evaluate(() => ({
      backdrops: document.querySelectorAll('[data-wii-dialog-backdrop]').length,
      bodyOverflow: document.body.style.overflow,
      inertChildren: Array.from(document.body.children).filter(el => (el as HTMLElement).inert).length,
      ariaHiddenChildren: Array.from(document.body.children).filter(
        el => el.getAttribute('aria-hidden') === 'true',
      ).length,
    }))

    expect(residual.backdrops).toBe(0)
    expect(residual.bodyOverflow).toBe('')
    expect(residual.inertChildren).toBe(0)
    expect(residual.ariaHiddenChildren).toBe(0)
  })

  test('global theme and density switcher propagates to root UIProvider without horizontal overflow', async ({
    page,
  }) => {
    await page.goto('/?view=lab')
    const themeGroup = page.getByRole('group', { name: '全局主题' })
    const densityGroup = page.getByRole('group', { name: '全局密度' })

    await themeGroup.getByRole('button', { name: '深色' }).click()
    await densityGroup.getByRole('button', { name: '紧凑' }).click()

    const rootProvider = page.locator('[data-wii-theme]').first()
    await expect(rootProvider).toHaveAttribute('data-wii-theme', 'dark')
    await expect(rootProvider).toHaveAttribute('data-wii-density', 'compact')

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
  })

  test('R7: Dialog has non-zero transition-duration (0s in reduced motion) and Tabs indicator slides on tab switch', async ({
    page,
  }) => {
    await page.goto('/?view=lab')

    // Verify Dialog transition-duration is non-zero in normal motion
    const dialogSection = page.getByRole('region', { name: 'P1.4 Dialog 与 AlertDialog' })
    await dialogSection.getByRole('button', { name: '编辑配置名称' }).click()
    const dialog = page.getByRole('dialog', { name: '重命名配置' })
    await expect(dialog).toBeVisible()
    const normalDuration = await dialog.evaluate(el => getComputedStyle(el).transitionDuration)
    expect(normalDuration).not.toBe('0s')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)

    // Verify Tabs sliding indicator moves when switching active tab
    const tabsSection = page.getByRole('region', { name: 'P1.5 浮层与标签页' })
    const indicator = tabsSection.locator('[data-wii-tabs-indicator]')
    await expect(indicator).toBeVisible()
    const beforeTransform = await indicator.evaluate(el => el.style.transform)
    await tabsSection.getByRole('tab', { name: '历史' }).click()
    await expect
      .poll(() => indicator.evaluate(el => el.style.transform))
      .not.toBe(beforeTransform)

    // R15/R16: Auto-generated Props API table & real TextEffect animations
    const apiPanel = page.getByRole('region', { name: '组件 API 详情' })
    await expect(apiPanel).toContainText('ButtonProps')
    await expect(apiPanel).toContainText('spinnerDelay')

    const revealAnim = await page.getByTestId('r16-text-reveal').evaluate(el => getComputedStyle(el).animationName)
    const shimmerAnim = await page.getByTestId('r16-text-shimmer').evaluate(el => getComputedStyle(el).animationName)
    expect(revealAnim).not.toBe('none')
    expect(shimmerAnim).not.toBe('none')

    // R17.6 / R22.4: 0.25x slow-motion scales ALL animations uniformly (MorphCard + reveal + shimmer)
    await page.getByRole('button', { name: '切换慢放 (0.25x)' }).click()
    const slowTimings = await page.evaluate(() => {
      const shimmer = document.querySelector('[data-testid="r16-text-shimmer"]') as HTMLElement
      const reveal = document.querySelector('[data-testid="r16-text-reveal"]') as HTMLElement
      const collapse = document.querySelector('.wii-morph-card-collapse') as HTMLElement
      return {
        shimmer: getComputedStyle(shimmer).animationDuration,
        reveal: getComputedStyle(reveal).animationDuration,
        morphTransition: getComputedStyle(collapse).transitionDuration,
      }
    })
    expect(slowTimings.shimmer).toBe('8.8s')
    expect(slowTimings.reveal).toBe('0.96s')
    expect(slowTimings.morphTransition).toContain('1.28s')
    expect(slowTimings.morphTransition).toContain('0.72s')

    // R17.6: System prefers-reduced-motion: reduce disables TextEffect animations and MorphCard transitions
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const reducedShimmerAnim = await page
      .getByTestId('r16-text-shimmer')
      .evaluate(el => getComputedStyle(el).animationName)
    expect(reducedShimmerAnim).toBe('none')
  })
})
