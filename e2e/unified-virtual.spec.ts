import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { buildVirtualPerfBundle, mountVirtualPerfPage } from '../scripts/perf-fixture-bundle.mjs'

type Bundle = { css: string[]; js: string[] }
let cachedBundle: Promise<Bundle> | null = null
function getBundle(): Promise<Bundle> {
  if (!cachedBundle) cachedBundle = buildVirtualPerfBundle()
  return cachedBundle
}

test.describe('Unified Virtualizer browser contracts across engines', () => {
  test('DataTable keeps bounded 100k window and recovers after shrink to 3 and 0 rows', async ({ page }) => {
    await mountVirtualPerfPage(page, await getBundle())
    await page.evaluate(() => window.__perfShow!('table'))
    const table = page.locator('[data-scenario="table"] .wii-datatable-scroll').first()
    await expect(table).toBeVisible()
    await expect.poll(() => table.locator('tr[data-row-key]').count()).toBeLessThan(40)
    await table.evaluate(el => { el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('scroll')) })
    await expect(table.locator('[data-row-key="99999"]')).toHaveCount(1)
    await page.getByRole('button', { name: 'Resize' }).click()
    await expect(table.locator('tr[data-row-key]')).toHaveCount(3)
    await expect.poll(() => table.evaluate(el => el.scrollTop)).toBeLessThanOrEqual(1)
    await page.getByRole('button', { name: 'Empty' }).click()
    await expect(table.locator('tr[data-row-key]')).toHaveCount(0)
    await expect.poll(() => table.evaluate(el => el.scrollTop)).toBeLessThanOrEqual(1)
  })
  test('LogViewer virtualizes long variable-height logs, preserves filter and accessible live semantics', async ({ page }) => {
    await mountVirtualPerfPage(page, await getBundle())
    await page.evaluate(() => window.__perfShow!('log'))
    const log = page.locator('.wii-log-list[data-virtualized]')
    await expect(log).toBeVisible()

    const count = await log.locator('.wii-log-line').count()
    expect(count).toBeGreaterThan(5)
    expect(count).toBeLessThan(80)

    // Scroll into middle: browsing history stops polite announcements.
    await log.evaluate(el => { el.scrollTop = el.scrollHeight * 0.4; el.dispatchEvent(new Event('scroll')) })
    await expect.poll(() => log.getAttribute('aria-live')).toBe('off')

    // Filter to exactly two matching entries; scroll resets and both render.
    await page.locator('input[aria-label="搜索日志"]').fill('unique-two-logs')
    await expect(log.locator('.wii-log-line')).toHaveCount(2)
    await expect(log).toContainText('unique-two-logs alpha')
    await expect(log).toContainText('unique-two-logs beta')

    // Clear filter restores bounded window.
    await page.locator('input[aria-label="搜索日志"]').fill('')
    await expect.poll(() => log.locator('.wii-log-line').count()).toBeLessThan(80)
    expect(await log.locator('.wii-log-line').count()).toBeGreaterThan(5)

    const { violations } = await new AxeBuilder({ page })
      .include('[data-wii-log-viewer]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([])
  })

  test('ChatTranscript keeps bounded DOM, bottom follow, reading freeze and prepend anchor', async ({ page }) => {
    await mountVirtualPerfPage(page, await getBundle())
    await page.evaluate(() => window.__perfShow!('transcript'))
    const box = page.locator('.wii-chat-transcript[data-virtualized]')
    await expect(box).toBeVisible()
    const rendered = await box.locator('[data-virtual-transcript-item]').count()
    expect(rendered).toBeGreaterThan(3)
    expect(rendered).toBeLessThan(60)

    await box.evaluate(el => { el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('scroll')) })
    await expect.poll(async () => box.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThan(24)
    await page.getByRole('button', { name: '追加消息' }).click()
    await expect.poll(async () => box.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThan(24)

    // Scroll up -> follow off and live region off while history remounts during scroll.
    await box.evaluate(el => { el.scrollTop = Math.max(0, el.scrollTop - 900); el.dispatchEvent(new Event('scroll')) })
    await expect.poll(() => box.getAttribute('data-following')).toBe(null)
    await expect.poll(() => box.getAttribute('aria-live')).toBe('off')
    const beforeAppend = await box.evaluate(el => el.scrollTop)
    await page.getByRole('button', { name: '追加消息' }).click()
    await page.waitForTimeout(100)
    expect(await box.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeGreaterThan(100)
    expect(Math.abs(await box.evaluate(el => el.scrollTop) - beforeAppend)).toBeLessThan(150)

    // Jump back to bottom resumes follow.
    await page.getByRole('button', { name: /回到底部|Back to bottom/ }).click()
    await expect.poll(async () => box.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThan(24)

    // Prepend anchor: a visible middle message stays near the same visual position after 50 earlier items.
    await box.evaluate(el => { el.scrollTop = el.scrollHeight * 0.45; el.dispatchEvent(new Event('scroll')) })
    await page.waitForTimeout(150)
    const anchor = await box.evaluate(el => {
      const rect = el.getBoundingClientRect()
      const items = Array.from(el.querySelectorAll('[data-virtual-transcript-item]'))
      const item = items.find(n => {
        const r = n.getBoundingClientRect()
        return r.top >= rect.top + 20 && r.bottom <= rect.bottom - 20
      }) ?? items[0]!
      return { needle: item.textContent!.slice(0, 14), relTop: item.getBoundingClientRect().top - rect.top }
    })
    await page.getByRole('button', { name: '加载更早消息' }).click()
    await expect.poll(() => box.evaluate((el, needle) =>
      Array.from(el.querySelectorAll('[data-virtual-transcript-item]')).some(n => n.textContent?.includes(needle)),
    anchor.needle)).toBe(true)
    await page.waitForTimeout(150)
    const afterTop = await box.evaluate((el, needle) => {
      const rect = el.getBoundingClientRect()
      const found = Array.from(el.querySelectorAll('[data-virtual-transcript-item]')).find(n => n.textContent?.includes(needle))
      return found ? found.getBoundingClientRect().top - rect.top : null
    }, anchor.needle)
    expect(afterTop).not.toBeNull()
    expect(Math.abs(afterTop! - anchor.relTop)).toBeLessThan(60)

    const { violations } = await new AxeBuilder({ page })
      .include('[data-wii-chat-transcript]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([])
  })

  test('ConversationList virtualizes large session lists with keyboard focus across windows', async ({ page }) => {
    await mountVirtualPerfPage(page, await getBundle())
    await page.evaluate(() => window.__perfShow!('conv'))
    const rows = page.locator('.wii-conversation-rows[data-virtualized]')
    await expect(rows).toBeVisible()
    const count = await rows.locator('.wii-conversation-row').count()
    expect(count).toBeGreaterThan(5)
    expect(count).toBeLessThan(60)

    await rows.locator('.wii-conversation-btn').first().focus()
    await page.keyboard.press('End')
    await expect.poll(() => page.evaluate(() => document.activeElement?.querySelector('.wii-conversation-title')?.textContent)).toBe('会话标题 9999')
    await page.keyboard.press('Home')
    await expect.poll(() => page.evaluate(() => document.activeElement?.querySelector('.wii-conversation-title')?.textContent)).toBe('会话标题 0')
    await page.keyboard.press('ArrowDown')
    await expect.poll(() => page.evaluate(() => document.activeElement?.querySelector('.wii-conversation-title')?.textContent)).toBe('会话标题 1')
  })

  test('MultiSelect shares virtualRange window and keeps keyboard target rendered', async ({ page }) => {
    await mountVirtualPerfPage(page, await getBundle())
    await page.evaluate(() => window.__perfShow!('multi'))
    await page.locator('.wii-multi-select-trigger').click()
    await expect(page.locator('[role="listbox"]')).toBeVisible()
    await expect(page.locator('.wii-multi-select-search input').first()).toBeFocused()
    expect(await page.locator('[role="option"]').count()).toBeLessThan(80)

    await page.keyboard.press('End')
    await expect(page.locator('[role="option"][data-active] .wii-multi-select-option-label')).toHaveText('选项 9999')
    await page.keyboard.press('Home')
    await expect(page.locator('[role="option"][data-active] .wii-multi-select-option-label')).toHaveText('选项 0')
    for (let i = 0; i < 25; i++) await page.keyboard.press('ArrowDown')
    await expect(page.locator('[role="option"][data-active] .wii-multi-select-option-label')).toHaveText('选项 25')
    await page.keyboard.press('Enter')
    await expect(page.locator('[role="option"][data-active]')).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Escape')
    await expect(page.locator('[role="listbox"]')).toHaveCount(0)
  })
})
