import { expect, test } from '@playwright/test'

test('aligned columns center headers and badges, preserve logical end alignment and sortable resize in both directions', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/?c=DataTable&v=aligned')
  const stage = page.locator('[data-preview-stage]').first()
  for (const direction of ['ltr', 'rtl'] as const) {
    if (direction === 'rtl') {
      await page.getByRole('button', { name: '外观与主题设置' }).click()
      const dialog = page.getByRole('dialog', { name: '外观与主题设置' })
      await expect(dialog).toBeVisible()
      await dialog.getByRole('combobox', { name: /语言与方向/ }).click()
      await page.getByRole('option', { name: 'العربية (RTL)', exact: true }).click()
      await page.keyboard.press('Escape')
    }
    const table = stage.getByRole('table')
    await expect(table).toBeVisible()
    const result = await table.evaluate(el => {
      const headers = [...el.querySelectorAll('th')].map(th => {
        const box = th.getBoundingClientRect()
        const text = th.querySelector('.wii-table-sort-btn') ?? th.querySelector('.wii-table-th-inner > span')!
        const content = text.getBoundingClientRect()
        const resize = th.querySelector('.wii-table-resize-btn')?.getBoundingClientRect()
        return { center: box.x + box.width / 2, contentCenter: content.x + content.width / 2,
          resize: resize ? { left: resize.left, right: resize.right } : null,
          align: th.getAttribute('data-header-align') }
      })
      const cells = [...el.querySelectorAll('tbody tr:first-child td')].map(td => {
        const box = td.getBoundingClientRect()
        const inner = td.querySelector('.wii-table-cell-align')!
        const range = document.createRange(); range.selectNodeContents(inner)
        const content = range.getBoundingClientRect()
        return { center: box.x + box.width / 2, contentCenter: content.x + content.width / 2,
          align: td.getAttribute('data-cell-align'), textAlign: getComputedStyle(td).textAlign,
          justify: getComputedStyle(inner).justifyContent, left: content.left, right: content.right, cellLeft: box.left, cellRight: box.right }
      })
      return { headers, cells }
    })
    for (const i of [0, 2, 3]) {
      expect(result.headers[i]!.align).toBe('center')
      expect(Math.abs(result.headers[i]!.center - result.headers[i]!.contentCenter)).toBeLessThan(2)
    }
    expect(result.headers[0]!.resize).not.toBeNull()
    expect(result.headers[2]!.resize).toBeNull()
    expect(Math.abs(result.cells[2]!.center - result.cells[2]!.contentCenter)).toBeLessThan(2)
    const end = result.cells[1]!
    expect(end.justify).toBe('end')
    expect(direction === 'ltr' ? end.cellRight - end.right : end.left - end.cellLeft).toBeLessThan(18)
    const sort = table.locator('th').first().getByRole('button', { name: '文档标题', exact: true })
    await sort.click()
    await expect(table.locator('th').first()).not.toHaveAttribute('aria-sort', 'none')
  }
})
