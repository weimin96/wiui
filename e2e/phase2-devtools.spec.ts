import { expect, test } from '@playwright/test'

async function waitStageReady(page: import('@playwright/test').Page) {
  await expect(page.locator('[data-preview-stage]')).toBeVisible()
  await expect(page.locator('.browser-demo-loading')).toHaveCount(0)
}

test.describe('Phase 2 developer tooling enhancements', () => {
  test('multi-instance targeting updates only the chosen ProgressRing and matching JSX tag', async ({ page }) => {
    await page.goto('/?c=ProgressRing')
    await waitStageReady(page)
    await page.getByRole('button', { name: '多尺寸与色调' }).click()

    const rings = page.locator('[data-preview-stage] [data-wii-progress-ring]')
    await expect(rings).toHaveCount(3)
    await expect(rings.nth(0)).toHaveAttribute('aria-valuenow', '25')
    await expect(rings.nth(1)).toHaveAttribute('aria-valuenow', '64')
    await expect(rings.nth(2)).toHaveAttribute('aria-valuenow', '100')

    const targetSelect = page.getByLabel('目标实例')
    await expect(targetSelect).toBeVisible()
    await targetSelect.click()
    await page.getByRole('option', { name: '实例 2', exact: true }).click()

    await page.getByLabel('调试 value').fill('88')
    await expect(rings.nth(0)).toHaveAttribute('aria-valuenow', '25')
    await expect(rings.nth(1)).toHaveAttribute('aria-valuenow', '88')
    await expect(rings.nth(2)).toHaveAttribute('aria-valuenow', '100')

    const code = page.locator('.browser-code-panel code')
    await expect(code).toContainText('value={88}')
    expect((await code.innerText()).match(/value=\{88\}/g)).toHaveLength(1)

    // Switching to 全部实例 applies both preview-wide and code-wide
    await targetSelect.click()
    await page.getByRole('option', { name: /全部实例/ }).click()
    await expect(rings.nth(0)).toHaveAttribute('aria-valuenow', '88')
    await expect(rings.nth(2)).toHaveAttribute('aria-valuenow', '88')
    expect((await code.innerText()).match(/value=\{88\}/g)).toHaveLength(3)
  })

  test('object and array debug overrides sync into copyable JSX', async ({ page }) => {
    await page.goto('/?c=DataTable')
    await waitStageReady(page)
    const code = page.locator('.browser-code-panel code')

    await page.getByLabel('调试 columnWidths').fill('{"title":260,"owner":140}')
    await expect(code).toContainText('columnWidths={{ title: 260, owner: 140 }}')

    await page.getByLabel('调试 hiddenColumnIds').fill('["updated"]')
    await expect(code).toContainText('hiddenColumnIds={["updated"]}')
    expect((await code.innerText()).match(/hiddenColumnIds=\{\["updated"\]\}/g)).toHaveLength(1)
  })

  test('ChatComposer string[] JSON editing and controlled pair conflict guard work live', async ({ page }) => {
    await page.goto('/?c=ChatComposer')
    await waitStageReady(page)

    const modesGroup = page.getByRole('group', { name: '能力开关' })
    const webSearchPill = modesGroup.getByRole('button', { name: '联网搜索' })
    const deepThinkPill = modesGroup.getByRole('button', { name: '深度思考' })
    await expect(deepThinkPill).toHaveAttribute('aria-pressed', 'true')

    const modesJson = page.getByLabel('调试 activeModes')
    await expect(modesJson).toBeVisible()

    // Invalid JSON shows error and never reaches preview state
    await modesJson.fill('["web-search"')
    await expect(page.locator('.browser-props-inspector').getByText('JSON 格式无效，未应用到预览')).toBeVisible()
    await expect(webSearchPill).toHaveAttribute('aria-pressed', 'false')

    // Valid string[] applies to both the live preview and the copyable example code
    await modesJson.fill('["web-search"]')
    await expect(webSearchPill).toHaveAttribute('aria-pressed', 'true')
    await expect(deepThinkPill).toHaveAttribute('aria-pressed', 'false')
    const code = page.locator('.browser-code-panel code')
    await expect(code).toContainText('activeModes={["web-search"]}')
    expect((await code.innerText()).match(/activeModes=\{\["web-search"\]\}/g)).toHaveLength(1)

    // Controlled value + defaultValue conflict blocked
    const valueInput = page.getByLabel('调试 value')
    await valueInput.fill('live value')
    const defaultValueInput = page.getByLabel('调试 defaultValue')
    await defaultValueInput.fill('fallback')
    await expect(page.locator('.browser-props-conflict')).toContainText('value 与 defaultValue 不能同时覆盖')
    await expect(defaultValueInput).toHaveValue('')
    await expect(valueInput).toHaveValue('live value')
  })
})
