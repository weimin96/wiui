import { expect, test } from '@playwright/test'

test('folder selection and opening remain distinct through pointer and keyboard', async ({ page, browserName }) => {
  await page.goto('/?c=FileList')
  const preview = page.locator('[data-preview-stage]').first()
  const list = preview.getByRole('table', { name: '示例文件列表' })
  const check = list.getByRole('checkbox', { name: '选择 documents' })
  const open = list.getByRole('button', { name: 'documents' })
  await expect(check).not.toBeChecked()
  await check.focus()
  await page.keyboard.press('Space')
  await expect(check).toBeChecked()
  await expect(preview.getByText(/已选：docs；打开：—/)).toBeVisible()
  // Safari's system full-keyboard-navigation preference controls native
  // button Tab stops. Activate the actual focused button in both engines.
  if (browserName === 'webkit') await open.focus()
  else await page.keyboard.press('Tab')
  await expect(open).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(preview.getByText(/已选：docs；打开：documents/)).toBeVisible()
  await expect(check).toBeChecked()
  await open.click()
  await expect(check).toBeChecked()
  const disabled = list.getByRole('checkbox', { name: '选择 archive' })
  await expect(disabled).toBeDisabled()
  await expect(disabled).toHaveAccessibleDescription('当前目录不可批量选择')
  const explanation = list.getByRole('group', { name: '选择 archive' })
  await explanation.focus()
  await expect(page.getByRole('tooltip')).toContainText('当前目录不可批量选择')
  await expect(explanation).toHaveAccessibleDescription('当前目录不可批量选择')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await list.getByRole('button', { name: 'archive' }).click()
  await expect(preview.getByText(/已选：docs；打开：archive/)).toBeVisible()
})

test('aligned columns, consistent icons and overflow tooltip are verified at a narrow dual-pane width', async ({ page }) => {
  await page.goto('/?c=FileList')
  const list = page.locator('[data-preview-stage]').first().locator('[data-wii-file-list]')
  await list.evaluate(el => (el as HTMLElement).style.width = '320px')
  const rows = list.locator('[data-wii-file-list-row]')
  await expect(rows).toHaveCount(4)
  const dimensions = await rows.evaluateAll(els => els.map(row => {
    const cell = row.querySelector('.wii-file-list-name-cell')!.getBoundingClientRect()
    const icon = row.querySelector('svg')!.getBoundingClientRect()
    const size = row.querySelector('.wii-file-list-meta')!.getBoundingClientRect()
    return { name: cell.x, size: size.x, icon: icon.x, width: icon.width, height: icon.height }
  }))
  for (const row of dimensions) expect(row).toEqual(dimensions[0])
  expect(dimensions[0]!.width).toBe(16)
  expect(dimensions[0]!.height).toBe(16)
  const long = rows.last().locator('.wii-file-list-name')
  await expect(long).toHaveAttribute('tabindex', '0')
  await long.focus()
  await expect(page.getByRole('tooltip')).toContainText('release-package-with-a-deliberately-long-artifact-name.tar.gz')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await list.evaluate(el => (el as HTMLElement).dir = 'rtl')
  const rtl = await rows.evaluateAll(els => els.map(row => ({
    name: row.querySelector('.wii-file-list-name-cell')!.getBoundingClientRect().x,
    size: row.querySelector('.wii-file-list-meta')!.getBoundingClientRect().x,
  })))
  expect(rtl.every(row => row.name > row.size && row.name === rtl[0]!.name && row.size === rtl[0]!.size)).toBeTruthy()
})
