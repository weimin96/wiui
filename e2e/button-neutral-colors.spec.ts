import { expect, test, type Locator } from '@playwright/test'

test.use({ viewport: { width: 960, height: 680 }, reducedMotion: 'reduce' })

const color = (button: Locator) => button.evaluate(el => getComputedStyle(el).backgroundColor)
async function tokens(button: Locator, theme: string, hover?: string, active?: string) {
  await button.evaluate((el, settings) => {
    const scope = el.closest<HTMLElement>('[data-wii]')!
    scope.setAttribute('data-wii-theme', settings.theme)
    const update = (name: string, value?: string) => value === undefined ? scope.style.removeProperty(name) : scope.style.setProperty(name, value)
    update('--wii-button-neutral-hover', settings.hover)
    update('--wii-button-neutral-active', settings.active)
    // Deliberately separate persisted selected surfaces from momentary hover.
    scope.style.setProperty('--wii-surface-active', settings.theme === 'light' ? '#c4d8fa' : '#2a4f86')
  }, { theme, hover, active })
}

async function interactionColors(button: Locator) {
  const page = button.page()
  await page.mouse.move(1, 1)
  await button.evaluate(el => (el as HTMLElement).blur())
  await button.hover()
  const hover = await color(button)
  await page.mouse.down()
  const active = await color(button)
  // Release away from the button to avoid changing the demo's underlying action.
  await page.mouse.move(1, 1)
  await page.mouse.up()
  return { hover, active }
}

const themes = [
  ['light', '#e9edf2', '#dce1e9', 'rgb(233, 237, 242)', 'rgb(220, 225, 233)'],
  ['dark', '#303845', '#3d4655', 'rgb(48, 56, 69)', 'rgb(61, 70, 85)'],
] as const

test('neutral variants share opt-in hover and momentary press colors without recoloring selected, disabled, or keyboard focus', async ({ page }) => {
  await page.goto('/?c=Button&v=outline')
  const stage = page.locator('[data-preview-stage]').first()
  const outline = stage.getByRole('button', { name: '导出记录' })
  const secondary = stage.getByRole('button', { name: '仅近期' })
  const ghost = stage.getByRole('button', { name: '重置统计' })
  await expect(ghost).toBeDisabled()
  for (const [theme, hover, active, hoverRgb, activeRgb] of themes) {
    await tokens(outline, theme)
    // Disabled buttons never receive the normal hover/press colors.
    await page.mouse.move(1, 1)
    const disabledBg = await color(ghost)
    await tokens(outline, theme, hover, active)
    await ghost.hover()
    expect(await color(ghost)).toBe(disabledBg)
    await page.mouse.move(1, 1)
    await outline.click()
    await expect(ghost).toBeEnabled()
    await tokens(outline, theme)
    // Collect the default state serially using real pointer events.
    const defaults = []
    for (const button of [outline, secondary, ghost]) defaults.push(await interactionColors(button))
    await tokens(outline, theme, hover, active)
    for (const button of [outline, secondary, ghost]) {
      expect(await interactionColors(button)).toEqual({ hover: hoverRgb, active: activeRgb })
    }
    // Either token is optional and missing values continue using their own defaults.
    await tokens(outline, theme, hover)
    for (const [index, button] of [outline, secondary, ghost].entries()) {
      expect(await interactionColors(button)).toEqual({ hover: hoverRgb, active: defaults[index]!.active })
    }
    await tokens(outline, theme)
    for (const [index, button] of [outline, secondary, ghost].entries()) expect(await interactionColors(button)).toEqual(defaults[index])
    await secondary.click()
    await expect(secondary).toHaveAttribute('aria-pressed', 'true')
    await page.mouse.move(1, 1)
    const selected = await color(secondary)
    const selectedInteraction = await interactionColors(secondary)
    await tokens(outline, theme, hover, active)
    expect(await interactionColors(secondary)).toEqual(selectedInteraction)
    expect(await color(secondary)).toBe(selected)
    // Preserve the real keyboard focus ring and selected semantic marker.
    await page.keyboard.press('Tab')
    await secondary.focus()
    const focused = await secondary.evaluate(el => ({ visible: el.matches(':focus-visible'), shadow: getComputedStyle(el).boxShadow }))
    expect(focused.visible).toBe(true)
    expect(focused.shadow).not.toBe('none')
    await expect(secondary).toHaveAttribute('aria-pressed', 'true')
    await secondary.click()
    await expect(secondary).toHaveAttribute('aria-pressed', 'false')
    await ghost.click()
    await expect(ghost).toBeDisabled()
  }
})

test('IconButton consumes the same optional tokens while primary, dangerous and link actions keep their original colors', async ({ page }) => {
  for (const [component, variant] of [['IconButton', 'ghost'], ['IconButton', 'outline'], ['Button', 'primary'], ['Button', 'danger']] as const) {
    await page.goto(`/?c=${component}&v=${variant}`)
    const button = page.locator('[data-preview-stage]').first().locator('.wii-button').first()
    for (const [theme, hover, active, hoverRgb, activeRgb] of themes) {
      await tokens(button, theme)
      const baseline = await interactionColors(button)
      await tokens(button, theme, hover, active)
      const customized = await interactionColors(button)
      expect(customized).toEqual(component === 'IconButton' ? { hover: hoverRgb, active: activeRgb } : baseline)
    }
  }
  await page.goto('/?c=Link&v=hover')
  const link = page.locator('[data-preview-stage]').first().getByRole('link')
  await tokens(link, 'light')
  await link.hover()
  const baseline = await link.evaluate(el => ({ color: getComputedStyle(el).color, background: getComputedStyle(el).backgroundColor, decoration: getComputedStyle(el).textDecorationLine }))
  await tokens(link, 'light', '#e9edf2', '#dce1e9')
  expect(await link.evaluate(el => ({ color: getComputedStyle(el).color, background: getComputedStyle(el).backgroundColor, decoration: getComputedStyle(el).textDecorationLine }))).toEqual(baseline)
})
