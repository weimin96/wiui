import { expect, test } from '@playwright/test'

const PREVIOUSLY_POLLUTED = [
  'Tooltip', 'Card', 'AlertDialog', 'Drawer', 'Popover', 'ContextMenu', 'HoverCard',
  'CommandCenter', 'Sortable', 'Draggable', 'Resizable', 'Inspector', 'Workspace',
  'Badge', 'Tag', 'Avatar', 'Statistic', 'Description', 'Table', 'DataTable', 'Tree',
  'VirtualList', 'Timeline', 'LogViewer', 'FileTree', 'FilePreview', 'FilePicker',
  'TransferList', 'BulkActions', 'Alert', 'Progress', 'Skeleton', 'Spinner', 'Empty',
  'Result', 'Breadcrumb', 'Pagination', 'Menu', 'Stack', 'Grid', 'ScrollArea', 'Separator',
  'MorphCard', 'Spotlight',
]

const INTERNAL_LEAK_RE = /__wrapPreview|__wii_raw_|preview-props-context/

async function waitStageReady(page: import('@playwright/test').Page) {
  await expect(page.locator('[data-preview-stage]')).toBeVisible()
  await expect(page.locator('.browser-demo-loading')).toHaveCount(0)
  await expect(page.locator('.browser-code-panel .browser-code')).not.toHaveText('正在加载示例…')
}

test.describe('Review remediation regressions', () => {
  test('all variants of previously polluted components render clean copyable code', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium', 'String-level scan runs once on Chromium')
    for (const name of PREVIOUSLY_POLLUTED) {
      await page.goto(`/?c=${name}`)
      await waitStageReady(page)
      const codeText = await page.locator('.browser-code-panel code').innerText()
      expect(INTERNAL_LEAK_RE.test(codeText), `${name} default code polluted`).toBe(false)
      expect(codeText.length, `${name} code should not be empty`).toBeGreaterThan(0)

      const variantButtons = page.locator('.browser-variant-group button')
      const count = await variantButtons.count()
      for (let i = 0; i < count; i++) {
        await variantButtons.nth(i).click()
        const text = await page.locator('.browser-code-panel code').innerText()
        expect(INTERNAL_LEAK_RE.test(text), `${name} variant ${i} code polluted`).toBe(false)
      }
    }
  })

  test('Tooltip clipboard copy matches clean code panel without internal helpers', async ({ page, context }, testInfo) => {
    const canReadClipboard = testInfo.project.name === 'chromium'
    if (canReadClipboard) await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/?c=Tooltip')
    await waitStageReady(page)
    const codeText = await page.locator('.browser-code-panel code').innerText()
    expect(codeText).toContain('@weimin96/wiui')
    expect(INTERNAL_LEAK_RE.test(codeText)).toBe(false)

    await page.getByRole('button', { name: '复制代码' }).click()
    await expect(page.getByRole('button', { name: /已复制/ })).toBeVisible()
    if (canReadClipboard) {
      const clipboard = await page.evaluate(() => navigator.clipboard.readText())
      expect(clipboard).toBe(codeText)
      expect(INTERNAL_LEAK_RE.test(clipboard)).toBe(false)
    }
  })

  const modalClosePattern: Record<string, RegExp> = {
    Dialog: /取消|关闭/,
    AlertDialog: /保留项目|取消|关闭/,
    Drawer: /取消|关闭/,
  }
async function chooseInspectorOption(page: import('@playwright/test').Page, label: string, optionLabel: string) {
  await page.getByLabel(label).click()
  await page.getByRole('option', { name: optionLabel, exact: true }).click()
}

  for (const name of ['Dialog', 'AlertDialog', 'Drawer']) {
    test(`${name} live open=true can be closed by Escape and close action and syncs panel`, async ({ page }) => {
      await page.goto(`/?c=${name}`)
      await waitStageReady(page)

      const openSelect = page.getByLabel('调试 open')
      await expect(openSelect).toBeVisible()
      await chooseInspectorOption(page, '调试 open', 'true')
      const modal = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').first()
      await expect(modal).toBeVisible()

      await page.keyboard.press('Escape')
      await expect(modal).toBeHidden()
      await expect(openSelect).toContainText('false')

      // Re-open through live prop override and close via in-modal button
      await chooseInspectorOption(page, '调试 open', 'true')
      const modalAgain = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').first()
      await expect(modalAgain).toBeVisible()
      const closeBtn = modalAgain.getByRole('button', { name: modalClosePattern[name] }).first()
      await closeBtn.click()
      await expect(modalAgain).toBeHidden()
      await expect(openSelect).toContainText('false')

      // Panel itself remains interactive and can reset the override
      await page.getByRole('button', { name: '重置参数' }).click()
      await expect(openSelect).toContainText('默认')
    })
  }

  test('override set while lazy demo chunk is still loading survives variant resolution', async ({ page }) => {
    await page.route('**/demos-featured*', async route => {
      await new Promise(resolve => setTimeout(resolve, 700))
      await route.continue()
    })
    await page.goto('/?c=Dialog')
    const openSelect = page.getByLabel('调试 open')
    await openSelect.waitFor()
    // Select open=true before the lazy demo module resolves (race window).
    await chooseInspectorOption(page, '调试 open', 'true')
    await expect(page.locator('[role="dialog"]:visible').first()).toBeVisible({ timeout: 15000 })
    await expect(openSelect).toContainText('true')
  })

  test('browser back and forward isolate live prop overrides by component and variant', async ({ page }) => {
    await page.goto('/?c=Button')
    await waitStageReady(page)
    await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible()

    await page.locator('.browser-nav-item').filter({ hasText: 'FlipCard' }).first().click()
    await expect(page).toHaveURL(/c=FlipCard/)
    await waitStageReady(page)
    await chooseInspectorOption(page, '调试 disabled', 'true')
    await expect(page.locator('[data-wii-flip-card]').first()).toBeDisabled()

    await page.goBack()
    await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible()
    await waitStageReady(page)
    await expect(page.locator('.browser-preview-panel').getByText(/已改 \d+ 项/)).toHaveCount(0)
    await expect(page.locator('[data-preview-stage] button.wii-button').first()).toBeEnabled()
    await expect(page.getByLabel('调试 variant')).toContainText('默认')

    await page.goForward()
    await expect(page).toHaveURL(/c=FlipCard/)
    await expect(page.locator('[data-wii-flip-card]').first()).toBeDisabled()
  })

  test('Radio and SplitPanel compound Group overrides and Button enum overrides take effect', async ({ page }) => {
    await page.goto('/?c=Radio')
    await waitStageReady(page)
    await chooseInspectorOption(page, '调试 disabled', 'true')
    const radioInputs = page.locator('[data-preview-stage] input[type="radio"]')
    const count = await radioInputs.count()
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
      await expect(radioInputs.nth(i)).toBeDisabled()
    }

    await page.goto('/?c=SplitPanel')
    await waitStageReady(page)
    await chooseInspectorOption(page, '调试 orientation', 'vertical')
    await expect(page.locator('[data-preview-stage] [data-orientation="vertical"]').first()).toBeVisible()
    await expect(page.locator('.browser-code-panel code')).toContainText('orientation="vertical"')

    await page.goto('/?c=Button')
    await waitStageReady(page)
    await chooseInspectorOption(page, '调试 variant', 'soft')
    await expect(page.locator('[data-preview-stage] .wii-button[data-variant="soft"]').first()).toBeVisible()
    await expect(page.locator('.browser-code-panel code')).toContainText('variant="soft"')
    await page.locator('.browser-props-inspector-head').getByRole('button', { name: '撤销' }).click()
    await expect(page.locator('.browser-preview-panel').getByText(/已改 \d+ 项/)).toHaveCount(0)
  })

  test('FlipCard live override updates code panel and parameter search/share deep link work', async ({ page, context }, testInfo) => {
    await page.goto('/?c=FlipCard')
    await waitStageReady(page)
    await chooseInspectorOption(page, '调试 flipped', 'true')
    await expect(page.locator('[data-wii-flip-card]').first()).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.browser-code-panel code')).toContainText('flipped={true}')

    const search = page.getByLabel('搜索参数')
    await search.fill('nonexistent-param')
    await expect(page.getByText('无匹配参数')).toBeVisible()
    await search.fill('flipped')
    await expect(page.getByLabel('调试 flipped')).toBeVisible()

    if (testInfo.project.name === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await page.getByRole('button', { name: '分享', exact: true }).click()
      await expect(page.getByText('已复制参数链接')).toBeVisible()
      const url = await page.evaluate(() => navigator.clipboard.readText())
      expect(url).toContain('c=FlipCard')
      expect(url).toContain('props=')

      await page.goto(url)
      await waitStageReady(page)
      await expect(page.getByLabel('调试 flipped')).toContainText('true')
      await expect(page.locator('[data-wii-flip-card]').first()).toHaveAttribute('aria-pressed', 'true')
    }
  })

  test('ChatMessage never shows streaming and stopped indicators together', async ({ page }) => {
    await page.goto('/?c=ChatMessage')
    await waitStageReady(page)
    await chooseInspectorOption(page, '调试 streaming', 'true')
    await chooseInspectorOption(page, '调试 stopped', 'true')
    await expect(page.locator('[data-preview-stage] .wii-streaming-stopped').first()).toBeVisible()
    await expect(page.locator('[data-preview-stage] .wii-chat-streaming-badge')).toHaveCount(0)
    await expect(page.locator('[data-preview-stage] .wii-streaming-cursor')).toHaveCount(0)
  })
})
