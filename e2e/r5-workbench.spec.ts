import { expect, test } from '@playwright/test'

test('R5 high-density workbench: Toolbar.Adaptive overflow, Inspector sections, Combobox & Slider sync with StatusBar', async ({ page }) => {
  await page.goto('/')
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
})
