import { expect, test, type Locator } from '@playwright/test'

async function geometry(rail: Locator) {
  return rail.evaluate(el => {
    const root = el.getBoundingClientRect()
    const header = el.querySelector('.wii-sidebar-header')!.getBoundingClientRect()
    const nav = el.querySelector('.wii-sidebar-nav')!
    const footer = el.querySelector('[data-wii-sidebar-footer]')!.getBoundingClientRect()
    const items = [...el.querySelectorAll<HTMLButtonElement>('.wii-sidebar-item')].map(item => {
      const box = item.getBoundingClientRect()
      const icon = item.querySelector('svg')!.getBoundingClientRect()
      const tile = item.querySelector('.wii-sidebar-panel-icon')!
      const label = item.querySelector('.wii-sidebar-panel-label')!.getBoundingClientRect()
      const style = getComputedStyle(item)
      return { height: box.height, width: box.width, top: box.top, bottom: box.bottom, iconSize: icon.width,
        iconCenter: icon.x + icon.width / 2, labelCenter: label.x + label.width / 2,
        center: box.x + box.width / 2, gap: label.y - icon.bottom,
        fontSize: parseFloat(style.fontSize), fontWeight: style.fontWeight,
        background: style.backgroundColor, color: style.color, tile: getComputedStyle(tile).backgroundColor,
        active: item.getAttribute('aria-current'), disabled: item.disabled,
        transition: style.transitionDuration,
        indicatorStart: getComputedStyle(item, '::before').insetInlineStart,
        indicatorContent: getComputedStyle(item, '::before').content,
      }
    })
    return { width: root.width, height: root.height,
      headerBottom: header.bottom, footerTop: footer.top, footerBottom: footer.bottom,
      navTop: nav.getBoundingClientRect().top, navBottom: nav.getBoundingClientRect().bottom,
      navScroll: nav.scrollHeight - nav.clientHeight, items,
    }
  })
}

test('fixed rail centers labeled icons in an accessible compact layout, with restrained selection and ordinary hover', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 960, height: 780 })
  await page.goto('/?c=Sidebar&v=rail')
  const rail = page.locator('[data-wii-sidebar][data-sidebar-variant="rail"]').first()
  await expect(rail).toBeVisible()
  await expect(rail.getByRole('button', { name: '概览' })).toHaveAttribute('aria-current', 'page')
  await page.mouse.move(0, 0)
  const layout = await geometry(rail)
  expect(layout.width).toBe(68)
  expect(layout.headerBottom).toBeLessThanOrEqual(layout.navTop)
  expect(layout.navBottom).toBeLessThanOrEqual(layout.footerTop)
  expect(layout.items).toHaveLength(5)
  for (const item of layout.items) {
    expect(item.height).toBeGreaterThanOrEqual(44)
    expect(item.height).toBeLessThanOrEqual(49)
    expect(item.width).toBeGreaterThanOrEqual(44)
    expect(item.iconSize).toBe(18)
    expect(item.fontSize).toBe(12)
    expect(item.fontWeight).toBe('500')
    expect(item.gap).toBeGreaterThan(2)
    expect(Math.abs(item.iconCenter - item.center)).toBeLessThan(1)
    expect(Math.abs(item.labelCenter - item.center)).toBeLessThan(1)
  }
  expect(layout.items[0]!.background).toBe('rgba(0, 0, 0, 0)')
  expect(layout.items[0]!.tile).not.toBe(layout.items[1]!.tile)
  expect(layout.items[0]!.indicatorStart).toBe('0px')
  const documents = rail.getByRole('button', { name: '文档' })
  await documents.hover()
  await expect.poll(async () => (await geometry(rail)).items[1]!.background).not.toBe('rgba(0, 0, 0, 0)')
  await documents.focus()
  await expect(documents).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(documents).toHaveAttribute('aria-current', 'page')
  await expect(rail.getByRole('button', { name: '概览' })).not.toHaveAttribute('aria-current', 'page')
  await expect(rail.getByRole('button', { name: '历史' })).toBeDisabled()
  // Safari/macOS's native full keyboard traversal uses Option-Tab.
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  await page.keyboard.press(tab)
  await expect(rail.getByRole('button', { name: '成员' })).toBeFocused()
  await page.keyboard.press(tab)
  await page.keyboard.press(tab)
  await expect(rail.getByRole('button', { name: '个人资料' })).toBeFocused()
  await expect(rail.getByRole('button', { name: /收起导航|展开导航/ })).toHaveCount(0)
  await rail.screenshot({ path: test.info().outputPath('rail-light.png') })
})

test('rail respects narrow containers, text zoom, RTL, dark/reduced motion and high contrast without shrinking targets', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/?c=Sidebar&v=rail')
  await page.getByRole('button', { name: '外观与主题设置' }).click()
  const dialog = page.getByRole('dialog', { name: '外观与主题设置' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('combobox', { name: /语言与方向/ }).click()
  await page.getByRole('option', { name: 'العربية (RTL)', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 680 })
  const rail = page.locator('[data-wii-sidebar][data-sidebar-variant="rail"]').first()
  await expect(rail).toBeVisible()
  await rail.evaluate(el => {
    el.closest('[data-wii]')!.setAttribute('data-wii-theme', 'dark')
    el.style.height = '225px'
  })
  await page.mouse.move(0, 0)
  const dark = await geometry(rail)
  expect(dark.width).toBe(68)
  expect(dark.navScroll).toBeGreaterThan(0)
  expect(dark.items[0]!.indicatorStart).toBe('0px')
  expect(dark.items[0]!.tile).not.toBe(dark.items[1]!.tile)
  await page.addStyleTag({ content: 'html { font-size: 125%; }' })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const zoomed = await geometry(rail)
  expect(zoomed.width).toBe(85)
  for (const item of zoomed.items) {
    expect(item.height).toBeGreaterThanOrEqual(44)
    expect(item.fontSize).toBe(15)
    expect(item.transition).toBe('0s')
  }
  const settings = rail.getByRole('button', { name: '设置' })
  await settings.focus()
  await expect(settings).toBeFocused()
  await page.keyboard.press('Space')
  await expect(settings).toHaveAttribute('aria-current', 'page')
  const visible = await settings.evaluate(el => {
    const box = el.getBoundingClientRect()
    const nav = el.closest('nav')!.getBoundingClientRect()
    return box.top >= nav.top - 1 && box.bottom <= nav.bottom + 1
  })
  expect(visible).toBe(true)
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    await expect.poll(() => settings.evaluate(el => getComputedStyle(el, '::before').backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
    await expect(settings).toHaveCSS('outline-style', 'solid')
  }
})


test('plain centered rail uses color and weight only, with elastic spacing and accessible overflow', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 960, height: 900 })
  await page.goto('/?c=Sidebar&v=rail-plain')
  const rail = page.locator('[data-wii-sidebar][data-rail-appearance="plain"][data-rail-align="center"]').first()
  await expect(rail).toBeVisible()
  await page.mouse.move(0, 0)
  // A definite application height, the same contract as a desktop flex shell.
  await rail.evaluate(el => { el.style.height = '620px' })
  const full = await geometry(rail)
  expect(full.width).toBe(60)
  expect(full.navScroll).toBe(0)
  const [selected, document] = full.items
  expect(selected!.iconSize).toBe(20)
  expect(document!.fontSize).toBe(12)
  expect(document!.fontWeight).toBe('400')
  expect(selected!.fontWeight).toBe('500')
  expect(selected!.background).toBe('rgba(0, 0, 0, 0)')
  expect(selected!.tile).toBe('rgba(0, 0, 0, 0)')
  expect(selected!.indicatorContent).toBe('none')
  expect(selected!.color).not.toBe(document!.color)
  for (const item of full.items) {
    expect(item.width).toBeGreaterThanOrEqual(44)
    expect(item.height).toBeGreaterThanOrEqual(44)
  }
  const first = full.items[0]!
  const last = full.items.at(-1)!
  expect(Math.abs((first.top - full.navTop) - (full.navBottom - last.bottom))).toBeLessThan(2)
  expect(document!.top - first.top).toBeGreaterThanOrEqual(68)
  expect(document!.top - first.top).toBeLessThanOrEqual(74)
  await rail.screenshot({ path: test.info().outputPath('plain-light.png') })
  // In a short container, margin auto becomes zero, gap shrinks and all
  // enabled items stay reachable without compressing the touch target.
  await rail.evaluate(el => { el.style.height = '225px' })
  const short = await geometry(rail)
  expect(short.navScroll).toBeGreaterThan(0)
  expect(short.items[1]!.top - short.items[0]!.top).toBeLessThan(document!.top - first.top - 6)
  expect(short.items[0]!.top - short.navTop).toBeLessThanOrEqual(5)
  expect(short.items[0]!.height).toBeGreaterThanOrEqual(44)
  const settings = rail.getByRole('button', { name: '设置' })
  await settings.focus()
  await page.keyboard.press('Space')
  await expect(settings).toHaveAttribute('aria-current', 'page')
  await expect(settings).toBeFocused()
  expect(await settings.evaluate(el => {
    const box = el.getBoundingClientRect()
    const nav = el.closest('nav')!.getBoundingClientRect()
    return box.top >= nav.top - 1 && box.bottom <= nav.bottom + 1
  })).toBe(true)
  const shortened = await geometry(rail)
  expect(shortened.footerBottom - shortened.footerTop).toBeCloseTo(full.footerBottom - full.footerTop, 0)
  // Theme/RTL rely on the same logical footprint; contrast mode adds a
  // non-color-only marker without changing the normal plain appearance.
  await rail.evaluate(el => {
    el.setAttribute('dir', 'rtl')
    el.closest('[data-wii]')!.setAttribute('data-wii-theme', 'dark')
    el.closest('[data-wii]')!.setAttribute('data-wii-contrast', 'more')
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => settings.evaluate(el => getComputedStyle(el, '::before').content)).not.toBe('none')
  expect((await geometry(rail)).items[3]!.transition).toBe('0s')
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    await expect.poll(() => settings.evaluate(el => getComputedStyle(el, '::before').content)).not.toBe('none')
    await expect(settings).toHaveCSS('outline-style', 'solid')
  }
})
