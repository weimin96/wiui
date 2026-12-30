import { expect, test } from '@playwright/test'

test.describe('Demo consumer app (demo/) real-browser E2E', () => {
  test('exercises KB CRUD + dirty draft, Canvas multi-window + dock, AI approval + send, Settings, and Adaptive Toolbar', async ({
    page,
  }) => {
    await page.goto('/')
    const statusBar = page.getByTestId('demo-status-bar')

    // 1. Knowledge Base view: create dialog with dirty-draft AlertDialog protection
    await expect(page.getByRole('heading', { name: '企业知识库管理' })).toBeVisible()
    await page.getByRole('button', { name: /新建知识库/ }).click()
    const dialog = page.getByRole('dialog', { name: '新建知识库' })
    await expect(dialog).toBeVisible()

    const nameInput = dialog.getByRole('textbox', { name: '知识库名称' })
    await nameInput.click()
    await nameInput.pressSequentially('浏览器验收知识库')
    await expect(nameInput).toHaveValue('浏览器验收知识库')

    // First Escape opens dirty-draft AlertDialog; cancelling returns to parent dialog with draft intact
    await page.keyboard.press('Escape')
    const alert = page.getByRole('alertdialog', { name: '放弃未保存的知识库草稿？' })
    await expect(alert).toBeVisible()
    await alert.getByRole('button', { name: '继续编辑' }).click()
    await expect(alert).toHaveCount(0)
    await expect(nameInput).toHaveValue('浏览器验收知识库')

    // Submit creates the row and updates StatusBar
    await dialog.getByRole('button', { name: '创建' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByText('浏览器验收知识库').first()).toBeVisible()
    await expect(statusBar).toContainText('已创建知识库：浏览器验收知识库')

    // 2. Adaptive Toolbar narrows and preserves primary action while overflowing secondary actions
    await page.getByRole('button', { name: '测试窄工具栏' }).click()
    const adaptiveToolbar = page.getByRole('toolbar', { name: '工作区自适应工具栏' })
    await expect(adaptiveToolbar.getByRole('button', { name: '保存工作区' })).toBeVisible()
    await adaptiveToolbar.getByRole('button', { name: '更多' }).click()
    await page.getByRole('menuitem', { name: '导出快照' }).click()
    await expect(statusBar).toContainText('已导出快照')

    // 3. Spatial Canvas view: multi-window z-order & dock + Inspector Combobox sync
    await page.getByRole('button', { name: /空间工作台/ }).click()
    const winLayers = page.getByRole('region', { name: '属性浮窗', exact: true })
    const winLog = page.getByRole('region', { name: '实时监控', exact: true })
    await expect(winLog).toHaveAttribute('data-active', 'true')
    await winLayers.click({ position: { x: 24, y: 20 } })
    await expect(winLayers).toHaveAttribute('data-active', 'true')

    // Edit note inside floating window, dock it -> docked panel stays mounted with draft preserved!
    const floatNote = winLayers.getByRole('textbox', { name: '属性面板备注' })
    await floatNote.fill('停靠前后保留的草稿')
    await winLayers.getByRole('button', { name: '停靠' }).click()
    await expect(winLayers).toHaveCount(0)
    await expect(statusBar).toContainText('属性浮窗已停靠至 right')

    const dockedPanel = page.getByRole('complementary', { name: '已停靠属性面板' })
    await expect(dockedPanel).toBeVisible()
    await expect(dockedPanel.getByRole('textbox', { name: '属性面板备注' })).toHaveValue('停靠前后保留的草稿')

    // Restore back to floating window -> draft still preserved
    await dockedPanel.getByRole('button', { name: '恢复浮窗' }).click()
    await expect(winLayers).toBeVisible()
    await expect(winLayers.getByRole('textbox', { name: '属性面板备注' })).toHaveValue('停靠前后保留的草稿')

    const modelCombo = page.getByRole('combobox', { name: '默认模型' })
    await modelCombo.click()
    await modelCombo.fill('Claude')
    await page.getByRole('option', { name: 'Claude 4 Sonnet' }).click()
    await expect(statusBar).toContainText('模型: claude-4-sonnet')

    // 4. AI view: approve action & send prompt
    await page.getByRole('button', { name: /AI 助手与审批/ }).click()
    await expect(page.getByRole('heading', { name: 'AI 助手与高风险审批' })).toBeVisible()
    await page.getByRole('button', { name: '批准执行' }).click()
    await expect(statusBar).toContainText('已批准：批量重建知识库索引')

    const composer = page.getByRole('textbox').last()
    await composer.fill('总结当前工作区状态')
    await page.getByRole('button', { name: '发送' }).click()
    await expect(page.getByText(/已收到指令「总结当前工作区状态」/)).toBeVisible()

    // 5. Settings view & Theme toggle
    await page.getByRole('button', { name: /系统设置/ }).click()
    await expect(page.getByRole('heading', { name: '系统设置' })).toBeVisible()
    await page.getByRole('button', { name: '保存设置' }).click()
    await expect(statusBar).toContainText('系统设置已保存')

    await page.getByRole('button', { name: '切换深色主题' }).click()
    await expect(page.locator('[data-wii-theme]').first()).toHaveAttribute('data-wii-theme', 'dark')
  })

  test('renders cleanly on 390px mobile viewport without horizontal overflow and opens mobile nav Drawer', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    const heading = page.getByRole('heading', { name: '企业知识库管理' })
    await expect(heading).toBeVisible()
    // Primary content starts well above the fold (< 160px) instead of buried below desktop chrome
    const box = await heading.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.y).toBeLessThan(160)

    // Open mobile nav Drawer and switch to AI view
    await page.getByRole('button', { name: '打开导航菜单' }).click()
    const drawer = page.getByRole('dialog', { name: 'Wii Studio 导航' })
    await expect(drawer).toBeVisible()
    await drawer.getByRole('button', { name: /AI 助手与审批/ }).click()
    await expect(page.getByRole('heading', { name: 'AI 助手与高风险审批' })).toBeVisible()

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
  })
})

test('status filters exclude hidden bulk targets and preset cards support keyboard changes', async ({ page }) => {
  await page.goto('/')
  const filters = page.getByRole('group', { name: '同步状态筛选' })
  await page.getByRole('checkbox', { name: '选择行 kb-1' }).check()
  await expect(page.getByRole('button', { name: '批量同步' })).toBeVisible()
  await filters.getByRole('button', { name: /异常/ }).click()
  await expect(page.getByText('空间交互算法说明')).toBeVisible()
  await expect(page.getByRole('button', { name: '批量同步' })).toHaveCount(0)
  await filters.getByRole('button', { name: /全部/ }).click()
  await expect(page.getByRole('checkbox', { name: '选择行 kb-1' })).toBeChecked()

  await page.getByRole('button', { name: '系统设置' }).click()
  await page.getByRole('radio', { name: '现代应用' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: '专业工作台' })).toBeChecked()
  await expect(page.locator('#root > [data-wii]')).toHaveAttribute('data-wii-preset', 'studio')
})
