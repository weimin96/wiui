import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SearchInput } from '@weimin96/wiui/search-input'
import { expect, test, type Locator } from '@playwright/test'

test.use({ viewport: { width: 960, height: 680 }, reducedMotion: 'reduce' })

// Simulate the ordinary accessibility fallback that embedding apps often put
// after component CSS. Composite geometry must not rely on cascade order.
const hostFocusCss = ':where(button,a,input,select,textarea,summary,[tabindex]):focus-visible { outline: 2px solid #0958d9; outline-offset: 2px }'
const fixtures = [
  ['SearchInput', '', '.wii-search-input-field'],
  ['PasswordInput', '', '.wii-password-input-field'],
  ['Input', '&v=shape', '.wii-input-bare'],
] as const

async function focusPaint(input: Locator) {
  return input.evaluate(el => {
    const inner = getComputedStyle(el)
    const frame = getComputedStyle(el.parentElement!)
    return { innerOutline: inner.outlineStyle, innerShadow: inner.boxShadow,
      frameOutline: frame.outlineStyle, frameShadow: frame.boxShadow, frameBorder: frame.borderColor,
      placeholderGap: getComputedStyle(el, '::placeholder').textIndent,
      focusVisible: el.matches(':focus-visible') }
  })
}

for (const [component, variant, selector] of fixtures) {
  test(component + ': one focus indicator stays on the visible frame, including enhanced contrast', async ({ page }) => {
    await page.goto('/?c=' + component + variant)
    await page.addStyleTag({ content: hostFocusCss })
    const field = page.locator('[data-preview-stage]').first().locator(selector).first()
    await expect(field).toBeVisible()
    await field.fill('')
    const unfocused = await focusPaint(field)
    await field.click()
    await expect(field).toBeFocused()
    expect(await focusPaint(field)).toMatchObject({ innerOutline: 'none', innerShadow: 'none', placeholderGap: unfocused.placeholderGap })
    expect((await focusPaint(field)).frameShadow).not.toBe('none')

    // Start at a previous focusable element, then enter the real text field
    // via Tab rather than relying on a programmatic input-focus assertion.
    const previous = await field.evaluateHandle(el => {
      const marker = document.createElement('button')
      marker.textContent = 'Previous'
      el.parentElement!.before(marker)
      marker.focus()
      return marker
    })
    await page.keyboard.press('Tab')
    await expect(field).toBeFocused()
    expect((await focusPaint(field)).focusVisible).toBe(true)
    await previous.evaluate(el => el.remove())

    // Preserve focus in the presence of high-contrast accessibility fallback.
    await field.evaluate(el => {
      el.closest('[data-wii]')!.setAttribute('data-wii-contrast', 'more')
    })
    expect(await focusPaint(field)).toMatchObject({ innerOutline: 'none', frameOutline: 'solid', frameShadow: 'none' })
    await field.evaluate(el => el.closest('[data-wii]')!.setAttribute('data-wii-contrast', 'normal'))
    await page.emulateMedia({ forcedColors: 'active' })
    if (await page.evaluate(() => matchMedia('(forced-colors: active)').matches)) {
      expect(await focusPaint(field)).toMatchObject({ innerOutline: 'none', frameOutline: 'solid', frameShadow: 'none' })
    }
    await page.emulateMedia({ forcedColors: 'none' })

    // The error keeps its border and visible outer ring when focused.
    await field.evaluate(el => el.parentElement!.setAttribute('data-invalid', ''))
    expect((await focusPaint(field)).frameShadow).not.toBe('none')
    const invalidBorder = await field.evaluate(el => {
      const probe = document.createElement('span')
      probe.style.color = 'var(--wii-danger)'
      el.parentElement!.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    })
    expect((await focusPaint(field)).frameBorder).toBe(invalidBorder)

    await field.evaluate((el: HTMLInputElement) => {
      el.disabled = true
      el.parentElement!.setAttribute('data-disabled', '')
    })
    await expect(field).toBeDisabled()
    await expect(field).not.toBeFocused()
    expect((await focusPaint(field)).frameShadow).toBe('none')
  })
}

test('SearchInput: clear button still owns keyboard focus and activation, Escape returns to the stable empty field', async ({ page }) => {
  await page.goto('/?c=SearchInput')
  await page.addStyleTag({ content: hostFocusCss })
  const stage = page.locator('[data-preview-stage]').first()
  const field = stage.getByRole('searchbox')
  const clear = stage.locator('.wii-search-input-clear')
  await field.fill('文档')
  await field.press('Escape')
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
  expect(await focusPaint(field)).toMatchObject({ innerOutline: 'none', placeholderGap: '5px' })
  await field.fill('配置')
  await field.press('Tab')
  // Explicit focus for browsers whose OS Tab preferences skip button controls.
  await clear.focus()
  await expect(clear).toBeFocused()
  expect(await clear.evaluate(el => getComputedStyle(el).outlineStyle)).toBe('solid')
  expect((await focusPaint(field)).frameShadow).toBe('none')
  await clear.press('Enter')
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
  await field.fill('再次搜索')
  await clear.click()
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
})

test('forms-only entry point retains the outer focus indicator without importing optional a11y.css', async ({ page }) => {
  // Resolve the package's local CSS imports in-order as a normal CSS bundler
  // does, exercising the published forms domain rather than adding a11y.css.
  function flatten(file: string): string {
    return readFileSync(file, 'utf8').replace(/@import "([^"]+)";/g, (_, specifier) =>
      flatten(specifier === '@weimin96/wiui-tokens/theme.css'
        ? 'packages/tokens/theme.css'
        : file.slice(0, file.lastIndexOf('/') + 1) + specifier))
  }
  const css = flatten('packages/ui/styles/forms.css')
  await page.setContent('<style>' + css + hostFocusCss + '</style>' + renderToStaticMarkup(
    createElement('main', { 'data-wii': '', 'data-wii-contrast': 'more' }, createElement(SearchInput, { invalid: true, 'aria-label': 'Lookup' })),
  ))
  const field = page.getByRole('searchbox', { name: 'Lookup' })
  await field.click()
  expect(await focusPaint(field)).toMatchObject({ innerOutline: 'none', frameOutline: 'solid', frameShadow: 'none' })
  await page.emulateMedia({ forcedColors: 'active' })
  if (await page.evaluate(() => matchMedia('(forced-colors: active)').matches)) {
    expect(await focusPaint(field)).toMatchObject({ innerOutline: 'none', frameOutline: 'solid', frameShadow: 'none' })
  }
})
