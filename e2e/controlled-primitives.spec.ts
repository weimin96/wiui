import { test, expect } from '@playwright/test'

test('explicit dialog immediately focuses refusal and isolates background without closing on outside click', async ({ page }) => {
  await page.goto('/?c=Dialog&v=explicit')
  const trigger = page.getByRole('button', { name: '查看授权请求' })
  await trigger.focus()
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: '确认请求' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: '拒绝请求' })).toBeFocused()
  await page.evaluate(() => {
    const aside = document.createElement('aside')
    aside.id = 'late-background'
    aside.innerHTML = '<button>背景操作</button>'
    document.body.append(aside)
  })
  await expect(page.locator('#late-background')).toHaveAttribute('inert', '')
  await page.locator('[data-wii-dialog-backdrop]').click({ position: { x: 8, y: 8 } })
  await expect(dialog).toBeVisible()
  const begin = dialog.getByRole('button', { name: '开始处理' })
  await begin.focus()
  await page.keyboard.press('Tab')
  await expect(dialog.getByText('查看详情')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(begin).toBeFocused()
  await begin.click()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '完成' }).click()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.locator('#late-background')).not.toHaveAttribute('inert', '')
})

test('external toast stays floating and dismisses only through the owner, including mobile', async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 840 })
    await page.goto('/?c=Toast&v=controlled')
    const opener = page.getByRole('button', { name: '显示持久通知' })
    await opener.click()
    const toast = page.getByRole('alert').filter({ hasText: '同步失败' })
    await expect(toast).toBeVisible()
    const bounds = await toast.boundingBox()
    expect(bounds!.x + bounds!.width).toBeGreaterThan(width - 45)
    expect(bounds!.y + bounds!.height).toBeGreaterThan(790)
    await toast.getByRole('button', { name: '详情' }).click()
    await expect(toast.getByText('网络超时，请重新连接。')).toBeVisible()
    const close = toast.getByRole('button', { name: '关闭同步失败通知', exact: true })
    await expect(close).toHaveAttribute('data-wii-toast-dismiss', '')
    await close.click()
    await expect(toast).toHaveCount(0)
    await expect(opener).toBeFocused()
    await opener.click()
    await close.focus()
    await page.keyboard.press('Escape')
    await expect(toast).toHaveCount(0)
    await expect(opener).toBeFocused()
  }
})

test('force-mounted panels preserve uncontrolled drafts and hide inactive focus; simple tables show all rows', async ({ page }) => {
  await page.goto('/?c=Tabs&v=preserve')
  const draft = page.getByRole('textbox', { name: '概览草稿' })
  await draft.fill('本地未保存草稿')
  await page.getByRole('tab', { name: '变更历史' }).click()
  await expect(page.locator('[data-wii-tabs-content][data-state="inactive"]').first()).toBeHidden()
  await expect(draft).toHaveCount(0)
  await page.getByRole('tab', { name: '概览' }).click()
  await expect(draft).toHaveValue('本地未保存草稿')
  await page.goto('/?c=DataTable&v=simple')
  const table = page.getByRole('table', { name: '发布文档列表' })
  await expect(table).toBeVisible()
  expect(await table.locator('tbody tr[data-row-key]').count()).toBeGreaterThan(3)
  await expect(table.getByRole('checkbox')).toHaveCount(0)
  await expect(page.locator('[data-preview-stage] [data-testid="datatable-page-info"]')).toHaveCount(0)
})

test('explicit control shape applies to plain inputs and affixed shells without adding a bare input border', async ({ page }) => {
  await page.goto('/?c=Input&v=shape')
  const plain = page.getByRole('textbox', { name: '面板输入' })
  const affixed = page.getByLabel('带操作输入')
  const shell = page.locator('[data-wii-input-shell]').filter({ has: affixed })
  const pill = page.getByRole('textbox', { name: '圆角输入' })
  await expect(plain).toBeVisible()
  for (const field of [plain, shell]) {
    const actual = await field.evaluate(element => ({
      radius: getComputedStyle(element).borderTopLeftRadius,
      expected: getComputedStyle(element).getPropertyValue('--wii-radius-control').trim(),
    }))
    expect(actual.radius).toBe(actual.expected)
  }
  expect(await pill.evaluate(element => getComputedStyle(element).borderTopLeftRadius)).toBe('9999px')
  expect(await affixed.evaluate(element => getComputedStyle(element).borderTopLeftRadius)).toBe('0px')
  await expect(shell).toHaveAttribute('data-shape', 'rounded')
})
