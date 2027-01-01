import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('Stage 3 flagship components on real Playground previews', () => {
  // The Playground page has a sticky top bar and a side props panel; a taller viewport keeps the
  // whole preview stage (including floating windows and drag targets) clear of page overlays.
  test.use({ viewport: { width: 1440, height: 1100 } })

  test('DataGrid supports edit/undo, 2x2 rectangular selection and atomic paste undo on all engines', async ({ page }) => {
    await page.goto('/?c=DataGrid')
    await expect(page.getByRole('heading', { name: 'DataGrid', level: 1 })).toBeVisible()
    const grid = page.locator('[data-preview-stage] [data-wii-data-grid]')
    await expect(grid).toBeVisible()

    const cell = (r: number, c: number) => grid.locator(`[role="gridcell"][data-row-index="${r}"][data-col-index="${c}"]`)
    await expect(cell(0, 0)).toContainText('研发基础设施扩容')

    // Edit + commit + single-step undo.
    await cell(0, 0).click()
    await page.keyboard.press('Enter')
    const editor = cell(0, 0).locator('input')
    await expect(editor).toBeFocused()
    await editor.fill('扩容二期')
    await page.keyboard.press('Enter')
    await expect(cell(0, 0)).toContainText('扩容二期')
    await page.locator('[data-preview-stage] [data-grid-undo]').click()
    await expect(cell(0, 0)).toContainText('研发基础设施扩容')

    // Rectangular selection via Shift + arrow keys.
    await cell(0, 0).click()
    await page.keyboard.press('Shift+ArrowDown')
    await page.keyboard.press('Shift+ArrowRight')
    await expect(grid.locator('[role="gridcell"][aria-selected="true"]')).toHaveCount(4)

    // Paste a 2x2 TSV block (text + select columns) and undo all of it with one click.
    // Firefox ignores `clipboardData` in the ClipboardEvent constructor; define it on the event instance.
    await grid.evaluate(el => {
      const dt = new DataTransfer()
      dt.setData('text/plain', '改名A\t市场\n改名B\t运营')
      const event = new Event('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'clipboardData', { value: dt })
      el.dispatchEvent(event)
    })
    await expect(cell(0, 0)).toContainText('改名A')
    await expect(cell(0, 1)).toContainText('市场')
    await expect(cell(1, 0)).toContainText('改名B')
    await expect(cell(1, 1)).toContainText('运营')
    await page.locator('[data-preview-stage] [data-grid-undo]').click()
    await expect(cell(0, 0)).toContainText('研发基础设施扩容')
    await expect(cell(0, 1)).toContainText('平台')
    await expect(cell(1, 1)).toContainText('质量')

    // Validation failure stays in edit and Escape cancels without touching rows.
    await cell(0, 2).click()
    await page.keyboard.press('Enter')
    await cell(0, 2).locator('input').fill('-50')
    await page.keyboard.press('Enter')
    await expect(page.getByText('预算不能为负数', { exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(cell(0, 2)).toContainText('120000')

    const { violations } = await new AxeBuilder({ page })
      .include('[data-wii-data-grid]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([])
  })

  test('DockLayout supports drag merge, keyboard splitter, menu docking and float/dock round-trip', async ({ page }) => {
    await page.goto('/?c=DockLayout')
    await expect(page.getByRole('heading', { name: 'DockLayout', level: 1 })).toBeVisible()
    const root = page.locator('[data-preview-stage] [data-wii-dock-layout]')
    await expect(root).toBeVisible()
    const groups = root.locator('.wii-dock-group')
    const tabs = root.getByRole('tab')
    await expect(groups).toHaveCount(2)
    await expect(tabs).toHaveCount(4)

    // 1) HTML5 drag a tab from the trailing group onto the middle of the other group's panel body:
    //    the "center" drop zone merges the panel into that group's tab strip (2 groups -> still 2, tabs 4).
    const sourceTab = groups.nth(1).getByRole('tab', { name: '终端', exact: true })
    await sourceTab.dragTo(groups.nth(0))
    await expect(groups.nth(0).getByRole('tab')).toHaveCount(3)
    await expect(groups.nth(0).getByRole('tab', { name: '终端', exact: true })).toHaveCount(1)
    await expect(groups.nth(1).getByRole('tab')).toHaveCount(1)
    await expect(groups).toHaveCount(2)
    await expect(tabs).toHaveCount(4)

    // 2) Splitter keyboard resize on the root row split.
    const separator = root.locator('[role="separator"]').first()
    const beforeVal = Number(await separator.getAttribute('aria-valuenow'))
    await separator.focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(async () => Number(await separator.getAttribute('aria-valuenow'))).toBeGreaterThan(beforeVal)
    await page.keyboard.press('ArrowLeft')
    await expect.poll(async () => Number(await separator.getAttribute('aria-valuenow'))).toBe(beforeVal)

    // 3) Dock the active panel (the freshly merged 终端 tab) of the leading group out to its left
    //    via the accessible layout select (keyboard-equivalent path to dragging onto the edge).
    await groups.first().locator('select.wii-dock-actions').selectOption('left')
    await expect(groups).toHaveCount(3)
    await expect(tabs).toHaveCount(4)

    // 4) Float a panel: its content moves into a FloatingWindow (not duplicated in dock tabs),
    //    and closing that window docks it back into the trailing group without destroying it.
    const floatTargetGroup = groups.nth(1)
    const activeTitle = (await floatTargetGroup.locator('[role="tab"][aria-selected="true"]').textContent())?.trim() ?? ''
    expect(activeTitle).not.toBe('')
    await floatTargetGroup.locator('select.wii-dock-actions').selectOption('float')
    const floating = root.locator('[data-wii-floating-window]')
    await expect(floating).toHaveCount(1)
    await expect(floating.locator('.wii-floating-title')).toHaveText(activeTitle)
    await expect(tabs).toHaveCount(3)
    await expect(root.getByRole('tab', { name: activeTitle, exact: true })).toHaveCount(0)
    await floating.locator('button[aria-label^="关闭"], button[aria-label^="Close"]').first().click()
    await expect(floating).toHaveCount(0)
    await expect(tabs).toHaveCount(4)
    await expect(root.getByRole('tab', { name: activeTitle, exact: true })).toHaveCount(1)

    const { violations } = await new AxeBuilder({ page })
      .include('[data-wii-dock-layout]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([])
  })
})
