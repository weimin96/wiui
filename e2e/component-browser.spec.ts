import { expect, test } from '@playwright/test'

test.describe('Component browser', () => {
  test('browses categories, filters components, and switches theme', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Button', level: 1 })).toBeVisible()
    const nav = page.getByRole('complementary', { name: '组件导航' })
    await expect(nav.getByRole('button', { name: 'Toast' })).toBeVisible()
    await expect(nav.getByRole('button', { name: 'FloatingInspector' })).toBeVisible()

    await page.getByRole('searchbox', { name: '搜索组件' }).fill('MorphCard')
    await expect(nav.getByRole('button', { name: 'MorphCard' })).toBeVisible()
    await nav.getByRole('button', { name: 'MorphCard' }).click()
    await expect(page.getByRole('heading', { name: 'MorphCard', level: 1 })).toBeVisible()
    await expect(page.getByRole('region', { name: 'MorphCard 预览' })).toBeVisible()
    await expect(page).toHaveURL(/\?c=MorphCard/)

    await page.getByRole('button', { name: '深色' }).click()
    await expect(page.locator('[data-wii-theme]').first()).toHaveAttribute('data-wii-theme', 'dark')
  })

  test('copies the active variant example code', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/?c=AsyncButton')
    await expect(page.getByRole('heading', { name: 'AsyncButton', level: 1 })).toBeVisible()
    await page.getByRole('button', { name: '复制代码' }).click()
    await expect(page.getByRole('button', { name: '已复制', exact: true })).toBeVisible()
    const text = await page.evaluate(() => navigator.clipboard.readText())
    expect(text).toContain('<AsyncButton')
  })

  test('premier component interactions work in real browser', async ({ page }) => {
    await page.goto('/?c=AsyncButton')
    await page.getByRole('button', { name: '失败重试' }).click()
    await page.getByRole('button', { name: '保存修改' }).click()
    await expect(page.getByRole('button', { name: '重试保存' })).toBeVisible({ timeout: 3000 })
    await page.getByRole('button', { name: '重试保存' }).click()
    await expect(page.getByRole('button', { name: '已保存' })).toBeVisible({ timeout: 3000 })

    await page.goto('/?c=DropdownMenu')
    await page.getByRole('button', { name: '导出为' }).click()
    await page.getByRole('menuitem', { name: '导出为' }).hover()
    await expect(page.getByRole('menuitem', { name: 'CSV 文件' })).toBeVisible()
    await page.getByRole('menuitem', { name: '发送到' }).hover()
    await expect(page.getByRole('menuitem', { name: '当前工作区' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'CSV 文件' })).toHaveCount(0)
    await page.getByRole('menuitem', { name: '导出为' }).hover()
    await page.getByRole('menuitem', { name: 'JSON 文件' }).click()
    await expect(page.getByText('已导出 JSON')).toBeVisible()

    await page.goto('/?c=Tabs')
    const indicator = page.locator('[data-wii-tabs-indicator]')
    await expect(indicator).toBeVisible()
    const before = await indicator.evaluate(el => (el as HTMLElement).style.transform)
    await page.getByRole('tab', { name: '变更历史' }).click()
    await expect
      .poll(() => indicator.evaluate(el => (el as HTMLElement).style.transform))
      .not.toBe(before)
    await page.getByRole('button', { name: '添加标签' }).click()
    await expect(page.getByRole('tab', { name: /动态标签|长标签/ })).toBeVisible()

    await page.goto('/?c=Dialog')
    await page.getByRole('button', { name: '打开动态内容弹窗' }).click()
    const dialog = page.getByRole('dialog', { name: '编辑同步规则' })
    await expect(dialog).toBeVisible()
    const initialHeight = await dialog.evaluate(el => el.getBoundingClientRect().height)
    await page.getByRole('button', { name: '展开高级设置' }).click()
    await expect(page.getByText('已展开高级设置，弹窗高度应平滑变化且底部操作保持可达。')).toBeVisible()
    await expect
      .poll(() => dialog.evaluate(el => el.getBoundingClientRect().height))
      .toBeGreaterThan(initialHeight + 20)
    await page.getByRole('button', { name: '收起高级设置' }).click()
    await page.getByRole('button', { name: '取消' }).click()
    await expect(dialog).toHaveCount(0)
  })

  test('adaptive panel switches from inline panel to modal sheet and keeps the draft', async ({ page }) => {
    await page.goto('/?c=AdaptivePanel')
    await page.getByRole('button', { name: '编辑属性' }).click()
    await expect(page.getByRole('complementary', { name: '对象属性面板' })).toBeVisible()
    const note = page.getByRole('textbox', { name: '备注' })
    await note.fill('保留的草稿')
    await page.getByRole('button', { name: '窄容器（自动转换）' }).click()
    const dialog = page.getByRole('dialog', { name: '对象属性面板' })
    await expect(dialog).toBeVisible()
    await expect(page.getByRole('textbox', { name: '备注' })).toHaveValue('保留的草稿')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('mobile layout has no horizontal overflow and the nav becomes a drawer', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const metrics = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }))
    expect(metrics.doc).toBeLessThanOrEqual(metrics.client)

    await page.getByRole('button', { name: '打开组件导航' }).click()
    const nav = page.getByRole('complementary', { name: '组件导航' })
    await expect(nav).toBeVisible()
    await nav.getByRole('button', { name: 'Toast' }).click()
    await expect(page.getByRole('heading', { name: 'Toast', level: 1 })).toBeVisible()
    await expect(nav).toBeHidden()

    await page.getByRole('button', { name: '拖动释放' }).click()
    await page.getByRole('button', { name: '显示可拖动通知' }).click()
    await expect(page.getByRole('status').filter({ hasText: '拖动这条通知' })).toBeVisible()
  })

  test('glass refraction, copy morph, rolling number, magnetism and pointer sorting work together', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])

    await page.goto('/?c=GlassSurface')
    const glass = page.locator('[data-wii-glass-surface]')
    await expect(glass).toBeVisible()
    const filterCss = await glass.locator('.wii-glass-warp').evaluate(el => getComputedStyle(el).filter)
    expect(filterCss).toContain('url(')
    await glass.hover({ position: { x: 140, y: 60 } })
    await expect
      .poll(() => glass.evaluate(el => el.style.getPropertyValue('--wii-glass-px')))
      .not.toBe('')

    await page.goto('/?c=CopyButton')
    const copyStage = page.locator('[data-preview-stage]')
    await copyStage.getByRole('button', { name: '复制命令' }).click()
    await expect(copyStage.locator('[data-wii-copy-button]')).toHaveAttribute('data-state', 'copied')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('npx wii-ui add GlassSurface')

    await page.goto('/?c=AnimatedNumber')
    await expect(page.locator('.browser-number-display')).toContainText('合计 1,280 条')
    await page.getByRole('button', { name: '+100' }).click()
    await expect(page.locator('.browser-number-display')).toContainText('合计 1,380 条', { timeout: 3000 })

    await page.goto('/?c=Magnetic')
    const magnetic = page.locator('[data-wii-magnetic]')
    const magneticBox = await magnetic.boundingBox()
    expect(magneticBox).not.toBeNull()
    await page.mouse.move(magneticBox!.x + magneticBox!.width - 4, magneticBox!.y + magneticBox!.height - 4)
    await expect
      .poll(() => magnetic.evaluate(el => parseFloat(el.style.getPropertyValue('--wii-magnetic-x'))))
      .not.toBe(0)
    await page.mouse.move(4, 4)
    await expect
      .poll(() => magnetic.evaluate(el => el.style.getPropertyValue('--wii-magnetic-x')))
      .toBe('0px')

    await page.goto('/?c=Sortable')
    const sortStage = page.locator('[data-preview-stage]')
    const handle = await sortStage.getByRole('button', { name: /^排序 / }).nth(0).boundingBox()
    const target = await sortStage.locator('[data-wii-sortable-item]').nth(2).boundingBox()
    expect(handle).not.toBeNull()
    expect(target).not.toBeNull()
    await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2)
    await page.mouse.down()
    await page.mouse.move(handle!.x + handle!.width / 2, target!.y + target!.height / 2 + 3, { steps: 8 })
    await expect(page.locator('.wii-sortable-overlay')).toBeVisible()
    await page.mouse.up()
    await expect(page.locator('.wii-sortable-overlay')).toHaveCount(0)
    const order = await sortStage
      .locator('[data-wii-sortable-item]')
      .evaluateAll(els => els.map(el => el.getAttribute('data-item-id')))
    expect(order).toEqual(['snapshot', 'publish', 'check'])
  })
})
