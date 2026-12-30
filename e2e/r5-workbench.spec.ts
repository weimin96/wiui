import { expect, test } from '@playwright/test'

test('R5 high-density workbench: Toolbar.Adaptive overflow, Inspector sections, Combobox & Slider sync with StatusBar', async ({ page }) => {
  await page.goto('/?view=lab')
  const section = page.getByRole('region', { name: 'R5 高密度工作台验收' })
  await section.scrollIntoViewIfNeeded()

  // Wide toolbar shows primary and secondary actions directly
  const toolbar = section.getByRole('toolbar', { name: 'R5 自适应操作栏' })
  await expect(toolbar.getByRole('button', { name: '保存' })).toBeVisible()
  await expect(toolbar.getByRole('button', { name: '删除' })).toBeVisible()

  // Narrow toolbar preserves primary "保存" and moves secondary actions into "更多"
  await section.getByRole('button', { name: '收窄工具栏' }).click()
  await expect(toolbar.getByRole('button', { name: '保存' })).toBeVisible()
  await expect(toolbar.getByRole('button', { name: '删除' })).toHaveCount(0)

  const moreBtn = toolbar.getByRole('button', { name: '更多' })
  await expect(moreBtn).toBeVisible()
  await moreBtn.click()
  await page.getByRole('menuitem', { name: '删除' }).click()

  const statusBar = section.getByTestId('r5-status-bar')
  await expect(statusBar).toContainText('已执行：删除')

  // Inspector Combobox + Slider update StatusBar
  const combo = section.getByRole('combobox', { name: '推理模型' })
  await combo.click()
  await combo.fill('Claude')
  await page.getByRole('option', { name: 'Claude 4 Sonnet' }).click()
  await expect(statusBar).toContainText('当前模型: claude-4')

  const slider = section.getByRole('slider', { name: '图层不透明度' })
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(statusBar).toContainText('不透明度: 81%')

  // Collapsible Inspector section
  await expect(section.getByText('只读快照')).toHaveCount(0)
  await section.getByRole('button', { name: /高级选项/ }).click()
  await expect(section.getByText('只读快照')).toBeVisible()

  // R5.3 AsyncButton fail -> retry -> success
  const asyncBtn = section.getByRole('button', { name: '异步同步' })
  await asyncBtn.click()
  await expect(section.getByRole('button', { name: '重试同步' })).toBeVisible()
  await section.getByRole('button', { name: '重试同步' }).click()
  await expect(section.getByRole('button', { name: '已同步' })).toBeVisible()
  await expect(statusBar).toContainText('异步同步成功')

  // R5.3 Multi-window z-order activation & click-equivalent docking
  const win1 = section.getByRole('region', { name: '图层浮窗', exact: true })
  const win2 = section.getByRole('region', { name: '历史浮窗', exact: true })
  await expect(win2).toHaveAttribute('data-active', 'true')
  await win1.click({ position: { x: 24, y: 20 } })
  await expect(win1).toHaveAttribute('data-active', 'true')
  await expect(win2).toHaveAttribute('data-active', 'false')

  await win1.getByRole('button', { name: '停靠' }).click()
  await expect(win1).toHaveCount(0)
  await expect(statusBar).toContainText('浮窗已停靠：right')
})
