import { readFileSync } from 'node:fs'
import { expect, test, type BrowserContext } from '@playwright/test'

const CATALOG_COUNT = (
  JSON.parse(readFileSync(new URL('../COMPONENTS.json', import.meta.url), 'utf8')) as {
    components: unknown[]
  }
).components.length

async function enableClipboard(context: BrowserContext) {
  if (context.browser()?.browserType().name() === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  } else {
    await context.addInitScript(() => {
      let text = ''
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (value: string) => { text = value }, readText: async () => text },
      })
    })
  }
}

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
    await enableClipboard(context)
    await page.goto('/?c=AsyncButton')
    await expect(page.getByRole('heading', { name: 'AsyncButton', level: 1 })).toBeVisible()
    await page.getByRole('button', { name: '复制代码' }).click()
    await expect(page.getByRole('button', { name: '已复制', exact: true })).toBeVisible()
    const text = await page.evaluate(() => navigator.clipboard.readText())
    expect(text).toContain('<AsyncButton')
  })

  test('organizes the sidebar by standard functional categories instead of inspiration sources', async ({
    page,
  }) => {
    await page.goto('/')
    const nav = page.getByRole('complementary', { name: '组件导航' })
    const labels = [
      '基础组件',
      '表单组件',
      '导航组件',
      '反馈组件',
      '浮层组件',
      '数据展示',
      '布局与容器',
      '工作台组件',
      'AI 交互',
      '动效与交互',
      '页面模板',
    ]
    for (const label of labels) {
      await expect(nav.getByRole('heading', { name: new RegExp(`^${label}\\s*\\d+$`) })).toBeVisible()
    }
    await expect(nav).not.toContainText('Collect UI')
    await expect(nav).not.toContainText('Detail 精选')
    await expect(nav).not.toContainText('React Bits')
    await expect(nav).not.toContainText('特色组件')

    await expect(nav.locator('.browser-nav-item')).toHaveCount(CATALOG_COUNT)
    await expect(nav.locator('.browser-nav-zh')).toHaveCount(CATALOG_COUNT)
    await expect(nav.getByRole('region', { name: '基础组件' }).getByRole('button', { name: '按钮 Button', exact: true })).toBeVisible()
    await expect(nav.getByRole('region', { name: '表单组件' }).getByRole('button', { name: '输入框 Input', exact: true })).toBeVisible()
    await expect(nav.getByRole('region', { name: '表单组件' }).getByRole('button', { name: '验证码输入 OTPInput', exact: true })).toBeVisible()
    await expect(nav.getByRole('region', { name: '导航组件' }).getByRole('button', { name: '步骤条 Stepper', exact: true })).toBeVisible()
    await expect(nav.getByRole('region', { name: '反馈组件' }).getByRole('button', { name: '灵动岛 DynamicIsland', exact: true })).toBeVisible()
    await expect(nav.getByRole('region', { name: '浮层组件' }).getByRole('button', { name: '对话框 Dialog', exact: true })).toBeVisible()
    await expect(nav.getByRole('region', { name: '数据展示' }).getByRole('button', { name: '原值查看 RevealValue', exact: true })).toBeVisible()
    await expect(nav.getByRole('region', { name: '布局与容器' }).getByRole('button', { name: '分割面板 SplitPanel', exact: true })).toBeVisible()
    await expect(nav.getByRole('region', { name: '动效与交互' }).getByRole('button', { name: '倾斜卡片 TiltCard', exact: true })).toBeVisible()
    await page.getByRole('searchbox', { name: '搜索组件' }).fill('验证码')
    await expect(nav.getByRole('button', { name: '验证码输入 OTPInput', exact: true })).toBeVisible()
    await page.getByRole('searchbox', { name: '搜索组件' }).fill('')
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
    await expect(page.locator('.wii-adaptive-panel-host')).toHaveAttribute('data-mode', 'inline')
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

    // Draft survives close/reopen in narrow mode and the wide-container transition back to inline.
    await page.getByRole('button', { name: '编辑属性' }).click()
    await expect(page.getByRole('dialog', { name: '对象属性面板' })).toBeVisible()
    await expect(page.getByRole('textbox', { name: '备注' })).toHaveValue('保留的草稿')
    await page.getByRole('button', { name: '关闭面板' }).click()
    await expect(page.getByRole('dialog', { name: '对象属性面板' })).toHaveCount(0)
    await page.getByRole('button', { name: '宽容器', exact: true }).click()
    await page.getByRole('button', { name: '编辑属性' }).click()
    await expect(page.getByRole('complementary', { name: '对象属性面板' })).toBeVisible()
    await expect(page.getByRole('textbox', { name: '备注' })).toHaveValue('保留的草稿')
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
    await enableClipboard(context)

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
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('pnpm wii add file-manager')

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

  test('Collect UI inspired components handle workspace tabs, island, OTP, inline save and checklist', async ({
    page,
  }) => {
    await page.goto('/?c=WorkspaceTabs')
    await expect(page.getByRole('tab', { name: '工作区概览' })).toHaveAttribute('aria-selected', 'true')
    await page.getByRole('tab', { name: /同步规则/ }).focus()
    await page.keyboard.press('Delete')
    await expect(page.getByRole('alertdialog', { name: '放弃未保存的修改？' })).toBeVisible()
    await page.getByRole('button', { name: '继续编辑' }).click()
    await expect(page.getByRole('tab', { name: '同步规则，未保存' })).toBeVisible()
    await page.getByRole('button', { name: '新建标签页' }).click()
    await expect(page.getByRole('tab', { name: '未命名草稿 2，未保存' })).toHaveAttribute('aria-selected', 'true')
    await page.getByRole('tab', { name: '未命名草稿 2，未保存' }).focus()
    await page.keyboard.press('ArrowLeft')
    await expect(page.getByRole('tab', { name: '变更历史' })).toHaveAttribute('aria-selected', 'true')

    await page.goto('/?c=DynamicIsland')
    const islandPill = page.getByRole('button', { name: /正在同步工作区索引/ })
    await islandPill.click()
    await expect(islandPill).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('progressbar', { name: '正在同步工作区索引进度' })).toHaveAttribute('aria-valuenow', '64')
    await page.getByRole('button', { name: '推进 12%' }).click()
    await expect(page.getByRole('progressbar', { name: '正在同步工作区索引进度' })).toHaveAttribute('aria-valuenow', '76')
    await page.keyboard.press('Escape')
    await expect(islandPill).toHaveAttribute('aria-expanded', 'false')

    await page.goto('/?c=OTPInput')
    for (let index = 1; index <= 6; index += 1) {
      await page.getByRole('textbox', { name: `验证码第 ${index} 位` }).fill(String(index))
    }
    await expect(page.getByText('验证通过，正在进入工作区。')).toBeVisible()

    await page.goto('/?c=InlineEdit')
    await page.getByRole('button', { name: /编辑工作区名称/ }).click()
    await page.getByRole('textbox', { name: '工作区名称' }).fill('设计工作区')
    await page.getByRole('button', { name: '保存工作区名称' }).click()
    await expect(page.getByRole('button', { name: /当前值 设计工作区/ })).toBeVisible()
    await expect(page.getByText('已保存', { exact: true })).toBeVisible()

    await page.goto('/?c=SetupChecklist')
    await expect(page.getByText('1 / 4 已完成')).toBeVisible()
    await page.getByRole('button', { name: '完成', exact: true }).first().click()
    await expect(page.getByText('2 / 4 已完成')).toBeVisible()
    await page.getByRole('button', { name: '收起工作区设置向导' }).click()
    await page.getByRole('button', { name: '展开工作区设置向导' }).click()

    await page.goto('/?c=ProgressRing')
    const ring = page.getByRole('progressbar', { name: '导出进度' })
    await expect(ring).toHaveAttribute('aria-valuenow', '64')
    await page.getByRole('button', { name: '+12' }).click()
    await expect(ring).toHaveAttribute('aria-valuenow', '76')
  })

  test('Detail-inspired details reveal on hold, show shortcut hints and mirror minimap/table navigation', async ({
    page,
  }) => {
    await page.goto('/?c=RevealValue')
    const reveal = page.getByRole('button', { name: /本月支出/ })
    await expect(reveal).toContainText('¥1,284.50')
    await page.keyboard.down('Alt')
    await expect(reveal).toContainText('原始数值 1284.50 CNY')
    await page.keyboard.up('Alt')
    await expect(reveal).toContainText('¥1,284.50')
    await reveal.click()
    await expect(reveal).toContainText('原始数值 1284.50 CNY')
    await reveal.click()
    await expect(reveal).toContainText('¥1,284.50')

    await page.goto('/?c=ShortcutHints')
    await expect(page.getByRole('toolbar', { name: '文档操作' })).toBeVisible()
    await expect(page.locator('.wii-shortcut-hint[data-active]')).toHaveCount(0)
    await page.keyboard.down('Control')
    await expect(page.locator('.wii-shortcut-hint[data-active]')).not.toHaveCount(0)
    await page.keyboard.press('s')
    await expect(page.getByText(/已保存；按住/)).toBeVisible()
    await page.keyboard.up('Control')
    await expect(page.locator('.wii-shortcut-hint[data-active]')).toHaveCount(0)

    await page.goto('/?c=ScrollMinimap')
    const transcript = page.getByRole('region', { name: '对话内容' })
    await expect(transcript).toBeVisible()
    const lastMarker = page.getByRole('button', { name: '跳转到：发布步骤' })
    await lastMarker.click()
    const lastSection = page.locator('[data-minimap-section="a5"]')
    await expect(lastSection).toHaveClass(/wii-minimap-focus-ring/)
    await expect
      .poll(() => transcript.evaluate(el => el.scrollTop))
      .toBeGreaterThan(0)

    await page.goto('/?c=Table')
    await page.getByRole('button', { name: '宽表顶部滚动' }).click()
    const wideTable = page.getByRole('table', { name: '宽表格：运行记录' })
    await expect(wideTable).toBeVisible()
    const topMirror = page.locator('[data-wii-table-top-scroll]')
    await expect(topMirror).toBeVisible()
    const wrap = page.locator('.wii-table-wrap')
    await wrap.evaluate(el => {
      el.scrollLeft = 120
      el.dispatchEvent(new Event('scroll'))
    })
    await expect.poll(() => topMirror.evaluate(el => el.scrollLeft)).toBe(120)
  })

  test('React Bits inspired effects run through spark, glare, tilt, reveal, loop, stepper, dock and hold interactions', async ({
    page,
  }) => {
    await page.goto('/?c=ClickSpark')
    const sparkButton = page.getByRole('button', { name: /发布更新/ })
    await sparkButton.click()
    await expect(sparkButton).toContainText('发布更新 · 1')
    await expect(page.locator('.wii-click-spark')).not.toHaveCount(0)

    await page.goto('/?c=GlareHover')
    const glare = page.locator('.wii-glare-hover')
    const glareBox = await glare.boundingBox()
    await page.mouse.move(glareBox!.x + glareBox!.width * 0.3, glareBox!.y + glareBox!.height * 0.4)
    await expect
      .poll(() => glare.evaluate(el => el.style.getPropertyValue('--wii-glare-x')))
      .not.toBe('')
    await page.getByRole('button', { name: /查看发布说明/ }).click()
    await expect(page.getByRole('button', { name: /查看发布说明/ })).toContainText('查看发布说明 · 1')

    await page.goto('/?c=TiltCard')
    const tilt = page.locator('.wii-tilt-card')
    const tiltBox = await tilt.boundingBox()
    await page.mouse.move(tiltBox!.x + tiltBox!.width - 4, tiltBox!.y + tiltBox!.height / 2)
    await expect
      .poll(() => tilt.evaluate(el => el.style.getPropertyValue('--wii-tilt-ry')))
      .not.toBe('')
    await page.mouse.move(0, 0)
    await expect.poll(() => tilt.evaluate(el => el.style.getPropertyValue('--wii-tilt-ry'))).toBe('0.00deg')

    await page.goto('/?c=ScrollReveal')
    await expect(page.locator('.wii-scroll-reveal[data-revealed="true"]')).toHaveCount(3)
    await page.getByRole('button', { name: '重播揭示' }).click()
    await expect(page.locator('.wii-scroll-reveal[data-revealed="true"]')).toHaveCount(3)
    await page.getByRole('button', { name: '方向与模糊' }).click()
    await expect(page.locator('.wii-scroll-reveal[data-blur]')).toHaveCount(3)

    await page.goto('/?c=LogoLoop')
    const loop = page.locator('.wii-logo-loop')
    const groups = loop.locator('.wii-logo-loop-group')
    await expect(groups).toHaveCount(2)
    await expect(groups.nth(1)).toHaveAttribute('aria-hidden', 'true')
    await loop.hover()
    await expect
      .poll(() => loop.locator('.wii-logo-loop-track').evaluate(el => getComputedStyle(el).animationPlayState))
      .toBe('paused')

    await page.goto('/?c=Stepper')
    const list = page.getByRole('list', { name: '发布流程' })
    await expect(list.locator('li[data-status="current"]')).toContainText('灰度校验')
    await page.getByRole('button', { name: '下一步' }).click()
    await expect(list.locator('li[data-status="current"]')).toContainText('切换流量')
    await page.getByRole('button', { name: /确认配置/ }).click()
    await expect(list.locator('li[data-status="current"]')).toContainText('确认配置')
    await page.getByRole('button', { name: '错误与可选' }).click()
    await expect(list.locator('li[data-status="error"]')).toContainText('2 项冒烟检查未通过')

    await page.goto('/?c=MagnifyDock')
    const dock = page.getByRole('toolbar', { name: '工作台快捷工具' })
    const search = dock.getByRole('button', { name: '搜索' })
    const searchBox = await search.boundingBox()
    await page.mouse.move(searchBox!.x + searchBox!.width / 2, searchBox!.y + searchBox!.height / 2)
    await expect
      .poll(() => search.evaluate(el => parseFloat(el.style.getPropertyValue('--wii-dock-scale'))))
      .toBeGreaterThan(1.2)
    await dock.getByRole('button', { name: '消息，3' }).click()
    await expect(dock.getByRole('button', { name: '消息，3' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText(/当前工具：消息/)).toBeVisible()
    await search.focus()
    await page.keyboard.press('ArrowRight')
    await expect(dock.getByRole('button', { name: '工作区' })).toBeFocused()

    await page.goto('/?c=HoldButton')
    const hold = page.getByRole('button', { name: '按住删除工作区' })
    const holdBox = await hold.boundingBox()
    await page.mouse.move(holdBox!.x + holdBox!.width / 2, holdBox!.y + holdBox!.height / 2)
    await page.mouse.down()
    await page.waitForTimeout(1150)
    await page.mouse.up()
    await expect(page.getByText('已确认 1 次')).toBeVisible()
    await page.mouse.down()
    await page.waitForTimeout(180)
    await page.mouse.up()
    await page.waitForTimeout(950)
    await expect(page.getByText('已确认 1 次')).toBeVisible()
  })

  test('AI composer, conversation turns, sidebar, image gallery and audio player work end to end', async ({
    page,
  }) => {
    await page.goto('/?c=PromptComposer')
    const prompt = page.getByRole('textbox', { name: '输入提示词' })
    await prompt.fill('整理发布计划')
    await page.getByRole('button', { name: '联网搜索' }).click()
    await expect(page.getByRole('button', { name: '联网搜索' })).toHaveAttribute('aria-pressed', 'false')
    await page.getByRole('button', { name: '选择模型：Wii Flash 2' }).click()
    await page.getByRole('menuitem', { name: /Wii Pro/ }).click()
    await expect(page.getByRole('button', { name: '选择模型：Wii Pro' })).toBeVisible()
    await page.getByRole('button', { name: '添加附件' }).click()
    await expect(page.getByText('品牌主视觉.png', { exact: true })).toBeVisible()
    await prompt.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('已提交给 Wii Pro：整理发布计划')).toBeVisible()
    await expect(page.getByRole('button', { name: '停止生成' })).toBeVisible()
    await page.getByRole('button', { name: '停止生成' }).click()
    await expect(page.getByText('已停止生成，草稿仍然保留。')).toBeVisible()
    await expect(prompt).toHaveValue('整理发布计划')
    await page.getByRole('button', { name: '开始语音输入' }).click()
    await expect(page.getByRole('button', { name: '停止语音输入' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.wii-prompt-listening')).toBeVisible()

    await page.goto('/?c=ChatTurn')
    await page.getByRole('button', { name: '复制回答' }).click()
    await expect(page.getByText('已复制回答')).toBeVisible()
    await expect(page.getByRole('button', { name: '已复制' })).toBeVisible()
    await page.getByRole('button', { name: '回答有帮助' }).click()
    await expect(page.getByText('感谢正面反馈')).toBeVisible()
    await page.getByRole('button', { name: '用户消息', exact: true }).click()
    await expect(page.getByRole('article', { name: '你的消息' })).toBeVisible()
    await expect(page.getByRole('img', { name: '城市参考图' })).toBeVisible()
    await page.getByRole('button', { name: '失败重试', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('模型服务暂时不可用')
    await page.getByRole('button', { name: '重试', exact: true }).click()
    await expect(page.getByText('已重新生成回答')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)

    await page.goto('/?c=SidebarNav')
    const sidebar = page.getByRole('complementary', { name: 'Wii Studio 导航' })
    await page.getByRole('button', { name: '模型中心' }).click()
    await expect(page.getByText(/当前：模型中心/)).toBeVisible()
    await page.getByRole('button', { name: '新建对话' }).click()
    await expect(page.getByText(/当前：已新建 1 个对话草稿/)).toBeVisible()
    await page.getByRole('button', { name: '收起侧边栏' }).click()
    await expect(sidebar).toHaveAttribute('data-collapsed', '')
    await page.getByRole('button', { name: '展开侧边栏' }).click()
    await expect(sidebar).not.toHaveAttribute('data-collapsed', '')

    await page.goto('/?c=ImageGallery')
    await expect(page.locator('.wii-image-gallery-item')).toHaveCount(6)
    await page.getByRole('button', { name: '查看大图：晨雾山谷' }).click()
    const lightbox = page.getByRole('dialog')
    await expect(page.getByRole('dialog', { name: '晨雾中的山谷与层叠树林' })).toBeVisible()
    await expect(page.getByText('1 / 6')).toBeVisible()
    await page.keyboard.press('ArrowRight')
    await expect(lightbox.getByRole('img', { name: '蓝色海面上的日光与波纹' })).toBeVisible()
    await expect(page.getByText('2 / 6')).toBeVisible()
    await page.getByRole('button', { name: '下一张' }).click()
    await expect(page.getByText('3 / 6')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(lightbox).toHaveCount(0)
    await page.getByRole('button', { name: '生成与失败', exact: true }).click()
    await expect(page.getByRole('img', { name: /生成中/ })).toBeVisible()
    await expect(page.getByRole('img', { name: /加载失败/ })).toBeVisible()

    await page.goto('/?c=AudioPlayer')
    const playButton = page.getByRole('button', { name: '播放', exact: true })
    await expect(playButton).toBeEnabled()
    await playButton.click()
    const pauseButton = page.getByRole('button', { name: '暂停', exact: true })
    const audioError = page.locator('.wii-audio-error')
    await expect.poll(
      async () => (await pauseButton.isVisible()) || (await audioError.isVisible()),
      { timeout: 10_000 },
    ).toBe(true)
    if (await audioError.isVisible()) {
      // Headless Linux browsers may have no audio playback backend; the
      // component reports it through its alert, which is the valid fallback.
      test.skip(true, 'Audio playback backend is unavailable in this headless browser')
      return
    }
    await expect(pauseButton).toBeEnabled()
    await pauseButton.click()
    await expect(playButton).toBeVisible()
    await page.getByRole('button', { name: /播放速度 1 倍/ }).click()
    await expect(page.getByRole('button', { name: /播放速度 1.25 倍/ })).toBeVisible()
    const seek = page.getByRole('slider', { name: '播放进度' })
    await expect(seek).toBeEnabled()
    await seek.evaluate(el => {
      const input = el as HTMLInputElement
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(input, '3')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await expect(page.locator('.wii-audio-time')).toContainText('0:03')
  })

  test('showcase layouts and motion primitives render, animate and degrade with reduced motion', async ({
    page,
  }) => {
    await page.goto('/?c=BentoGrid')
    await expect(page.getByLabel('工作区概览便当盒网格')).toBeVisible()
    await expect(page.locator('.wii-bento-item')).toHaveCount(6)
    await page.getByRole('button', { name: '产品展示', exact: true }).click()
    await expect(page.getByLabel('产品能力便当盒网格')).toBeVisible()
    await expect(page.locator('.wii-bento-item[data-featured]')).toContainText('一个入口，处理文字、图片与声音')

    await page.goto('/?c=BorderBeam')
    await page.getByRole('button', { name: '运行检查', exact: true }).click()
    await expect(page.getByText('已完成 1 次检查')).toBeVisible()
    await page.getByRole('button', { name: '暂停流光' }).click()
    await expect(page.locator('.wii-border-beam')).toHaveAttribute('data-paused', '')
    await page.getByRole('button', { name: '继续流光' }).click()
    await expect(page.locator('.wii-border-beam')).not.toHaveAttribute('data-paused', '')
    await expect
      .poll(() => page.locator('.wii-border-beam-ring').evaluate(el => getComputedStyle(el).animationName))
      .toBe('wii-border-beam-spin')

    await page.goto('/?c=OrbitingCircles')
    await expect(page.getByRole('group', { name: 'Wii 路由与工具生态环绕图' })).toBeVisible()
    await expect(page.locator('.wii-orbit-item')).toHaveCount(4)
    await expect
      .poll(() => page.locator('.wii-orbit-item').first().evaluate(el => getComputedStyle(el).animationName))
      .toBe('wii-orbit-turn')
    await page.getByRole('button', { name: '双向轨道', exact: true }).click()
    await expect(page.locator('.wii-orbit-item[data-reverse]')).toHaveCount(2)
    await page.getByRole('button', { name: '外观与主题设置' }).click()
    const appearanceDialog = page.getByRole('dialog', { name: '外观与主题设置' })
    await expect(appearanceDialog).toBeVisible()
    await appearanceDialog.getByRole('button', { name: '减少动效', exact: true }).click()
    await expect
      .poll(() => page.locator('.wii-orbit-item').first().evaluate(el => getComputedStyle(el).animationName))
      .toBe('none')
    await appearanceDialog.getByRole('button', { name: '减少动效', exact: true }).click()
    await page.keyboard.press('Escape')

    await page.goto('/?c=AnimatedBeam')
    await expect(page.locator('.wii-animated-beam')).toHaveCount(3)
    await expect
      .poll(() => page.locator('.wii-animated-beam-base').first().getAttribute('d'))
      .toContain('Q')
    await expect
      .poll(() => page.locator('.wii-animated-beam-path').first().evaluate(el => (el as SVGPathElement).style.strokeDasharray))
      .not.toBe('')
    await page.getByRole('button', { name: '弧形双通道', exact: true }).click()
    await expect(page.locator('.wii-animated-beam[data-reverse]')).toHaveCount(1)

    await page.goto('/?c=AuroraBackground')
    await expect(page.locator('.wii-aurora-layer')).toHaveCount(2)
    await expect(page.getByRole('heading', { name: '为本地模型打造的轻盈工作台' })).toBeVisible()
    await page.getByRole('button', { name: '强极光', exact: true }).click()
    await expect(page.locator('.wii-aurora')).toHaveAttribute('data-intensity', 'vivid')

    await page.goto('/?c=LampEffect')
    const lamp = page.locator('.wii-lamp')
    await expect(lamp).toHaveAttribute('data-active', '')
    await expect(page.getByRole('heading', { name: '把想法变成可发布的产品' })).toBeVisible()
    await page.getByRole('button', { name: '重播聚光', exact: true }).click()
    await expect
      .poll(() => page.locator('.wii-lamp-content').evaluate(el => getComputedStyle(el).animationName))
      .toBe('wii-lamp-content-in')
    await page.getByRole('button', { name: '暖色聚光' }).click()
    await expect(lamp).toHaveAttribute('data-tone', 'warm')

    await page.goto('/?c=TextureCard')
    const texture = page.locator('.wii-texture-card')
    await expect(page.getByRole('heading', { name: '发布体验摘要' })).toBeVisible()
    await expect
      .poll(() => texture.evaluate(el => getComputedStyle(el, '::after').backgroundImage))
      .toContain('svg')
    await page.getByRole('button', { name: '悬停反馈', exact: true }).click()
    await expect(page.locator('.wii-texture-card[data-interactive]')).toBeVisible()

    await page.goto('/?c=FlipCard')
    const flip = page.getByRole('button', { name: '产品知识卡，点击翻转' })
    await expect(flip).toHaveAttribute('aria-pressed', 'false')
    await flip.click()
    await expect(flip).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText(/已翻到背面/)).toBeVisible()
    await flip.click()
    await expect(flip).toHaveAttribute('aria-pressed', 'false')
    await page.getByRole('button', { name: '悬停翻转', exact: true }).click()
    const hoverFlip = page.getByRole('button', { name: '产品知识卡，点击翻转' })
    const box = await hoverFlip.boundingBox()
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
    await expect(hoverFlip).toHaveAttribute('aria-pressed', 'true')
    await page.mouse.move(0, 0)
    await expect(hoverFlip).toHaveAttribute('aria-pressed', 'false')
  })

  test('form kernel and advanced controls cover validation, summaries, arrays, search, dates and uploads', async ({
    page,
  }) => {
    await page.goto('/?c=Form')
    const nameInput = page.getByRole('textbox', { name: /项目名称/ })
    await nameInput.fill('admin')
    await nameInput.blur()
    await expect(page.getByText('该项目名称已被占用，请换一个')).toBeVisible()
    await nameInput.fill('发布工作台')
    await expect(page.getByText('该项目名称已被占用，请换一个')).toHaveCount(0)
    await page.getByRole('button', { name: '保存项目' }).click()
    const summary = page.getByRole('alert')
    await expect(summary).toContainText('请检查以下')
    await expect(summary).toContainText('联系邮箱')
    await expect(summary).toContainText('成员 1')
    await expect(page.getByRole('textbox', { name: /联系邮箱/ })).toBeFocused()

    await page.getByRole('textbox', { name: /联系邮箱/ }).fill('team@example.com')
    await page.getByRole('textbox', { name: /成员 1/ }).fill('林溪')
    await page.getByRole('button', { name: '保存项目' }).click()
    await expect(page.getByText(/已保存 · 幂等键/)).toBeVisible({ timeout: 4000 })

    await page.goto('/?c=NumberInput')
    const amount = page.getByRole('spinbutton', { name: '预算金额' })
    await expect(amount).toHaveValue('1,280.5')
    await amount.fill('2,500.75')
    await amount.blur()
    await expect(page.getByText('值：2500.75；支持 ↑/↓、Shift+↑/↓、Home/End、Esc 还原')).toBeVisible()
    await amount.focus()
    await page.keyboard.press('ArrowUp')
    await expect(page.getByText(/值：2510\.75/)).toBeVisible()

    await page.goto('/?c=RangeSlider')
    const low = page.getByRole('slider', { name: '预算区间最小值' })
    const high = page.getByRole('slider', { name: '预算区间最大值' })
    await low.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByText(/当前区间：25 – 60/)).toBeVisible()
    await high.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(page.getByText(/当前区间：25 – 55/)).toBeVisible()

    await page.goto('/?c=CheckboxGroup')
    const channels = page.getByRole('group', { name: '通知渠道' })
    await channels.getByRole('checkbox', { name: '全选' }).click()
    await expect(page.getByText(/已选：.*webhook/)).toBeVisible()
    await channels.getByRole('checkbox', { name: '全选' }).click()
    await expect(page.getByText('已选：无')).toBeVisible()

    await page.goto('/?c=MultiSelect')
    await page.getByRole('button', { name: '部署地区，已选 1 项' }).click()
    const searchBox = page.getByRole('combobox', { name: '搜索地区…' })
    await expect(searchBox).toBeFocused()
    await searchBox.fill('日本')
    await page.getByRole('option', { name: /日本东京/ }).click()
    await expect(page.getByRole('button', { name: '部署地区，已选 2 项' })).toBeVisible()
    await searchBox.fill('德国')
    await page.getByRole('option', { name: /德国法兰克福/ }).click()
    await expect(page.getByRole('button', { name: '部署地区，已选 3 项' })).toBeVisible()
    await page.getByRole('button', { name: '移除 日本东京' }).click()
    await expect(page.getByRole('button', { name: '部署地区，已选 2 项' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await expect(page.getByRole('button', { name: '部署地区，已选 2 项' })).toBeFocused()

    await page.goto('/?c=DateRangePicker')
    await page.getByRole('button', { name: '上线窗口' }).click()
    const calendar = page.getByRole('dialog', { name: '选择日期范围' })
    await expect(calendar).toBeVisible()
    await calendar.locator('[data-date="2026-12-20"]').click()
    await calendar.locator('[data-date="2026-12-24"]').hover()
    await expect(calendar.locator('[data-date="2026-12-22"]')).toHaveAttribute('data-in-range', '')
    await calendar.locator('[data-date="2026-12-24"]').click()
    await expect(page.getByText('2026-12-20 至 2026-12-24')).toBeVisible()
    await expect(calendar).toHaveCount(0)

    await page.goto('/?c=Dropzone')
    await page.getByRole('button', { name: '多文件并发与重试', exact: true }).click()
    const dropInput = page.getByLabel('上传项目附件')
    await dropInput.setInputFiles([
      { name: 'report.pdf', mimeType: 'application/pdf', buffer: Buffer.from('report') },
      { name: 'fail-notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('notes') },
    ])
    await expect(page.getByText('已上传', { exact: true })).toBeVisible({ timeout: 4000 })
    await expect(page.getByText('网络中断，首次上传失败', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: '重试上传 fail-notes.pdf' }).click()
    await expect(page.getByText('网络中断，首次上传失败', { exact: true })).toHaveCount(0, { timeout: 4000 })
    await expect(page.getByText('已上传', { exact: true })).toHaveCount(2, { timeout: 4000 })
  })
})
