import { expect, test } from '@playwright/test'

test('list rows support native keyboard selection and independent trailing actions, including narrow layouts', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1120, height: 800 })
  await page.goto('/?c=List')
  const stage = page.locator('[data-preview-stage]').first()
  const list = stage.getByRole('list', { name: '工作记录' })
  const first = list.getByRole('button', { name: /构建项目/ })
  const second = list.getByRole('button', { name: /分析接口文档/ })
  const copy = list.getByRole('button', { name: '复制' })
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await second.focus()
  await page.keyboard.press('Enter')
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  await expect(first).not.toHaveAttribute('aria-pressed', 'true')
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  await page.keyboard.press(tab)
  await expect(copy).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(stage.getByText('选中：b · 复制：1')).toBeVisible()
  await expect(list.getByRole('button', { name: /同步归档/ })).toBeDisabled()
  await expect(list.locator('button button')).toHaveCount(0)
  expect(await second.evaluate(el => el.parentElement?.contains(el))).toBe(true)
  await list.evaluate(el => { el.style.width = '240px' })
  const clipped = await second.locator('.wii-list-title').evaluate(el => ({
    client: el.clientWidth, full: el.scrollWidth, overflow: getComputedStyle(el).textOverflow,
  }))
  expect(clipped.overflow).toBe('ellipsis')
  expect(clipped.full).toBeGreaterThan(clipped.client)
  const itemBox = (await second.boundingBox())!
  const actionBox = (await copy.boundingBox())!
  expect(itemBox.x + itemBox.width).toBeLessThanOrEqual(actionBox.x)
})

test('settings rows align in wide and container-narrow layouts, with native label/help/disabled contracts', async ({ page }) => {
  await page.setViewportSize({ width: 1120, height: 850 })
  await page.goto('/?c=SettingsGroup')
  const stage = page.locator('[data-preview-stage]').first()
  const group = stage.getByRole('region', { name: '连接' })
  const mode = group.getByRole('combobox', { name: '连接模式' })
  await expect(mode).toBeVisible()
  const modeRow = mode.locator('xpath=ancestor::fieldset')
  const info = modeRow.locator('.wii-settings-row-info')
  const controls = modeRow.locator('.wii-settings-row-controls')
  await group.evaluate(el => { el.style.width = '610px' })
  let labelBox = (await info.boundingBox())!
  let controlBox = (await controls.boundingBox())!
  expect(labelBox.x + labelBox.width).toBeLessThan(controlBox.x)
  await mode.selectOption('manual')
  await expect(mode).toHaveValue('manual')
  const help = group.getByRole('button', { name: '连接模式帮助' })
  await help.click()
  await expect(stage.getByText('自动模式由宿主配置决定。')).toBeVisible()
  const toggle = group.getByRole('switch', { name: '启动时连接' })
  await group.locator('label[for="example-automatic"]').click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  const input = group.getByRole('textbox', { name: '服务地址' })
  await expect(input).toHaveAccessibleDescription('请输入服务地址')
  await expect(group.getByRole('combobox', { name: '已锁定的策略' })).toBeDisabled()
  await group.evaluate(el => { el.style.width = '310px' })
  await expect.poll(async () => {
    labelBox = (await info.boundingBox())!
    controlBox = (await controls.boundingBox())!
    return controlBox.y >= labelBox.y + labelBox.height
  }).toBe(true)
  expect(controlBox.width).toBeLessThanOrEqual(310)
  // A standalone row also reacts to its own container, not global viewport.
  await page.goto('/?c=SettingsRow')
  const standalone = page.locator('[data-preview-stage] [data-wii-settings-row]').first()
  await standalone.evaluate(el => { el.style.width = '290px' })
  await expect.poll(async () => standalone.locator('.wii-settings-row-layout').evaluate(el => getComputedStyle(el).gridTemplateColumns)).toMatch(/^\d+(?:\.\d+)?px$/)
})
