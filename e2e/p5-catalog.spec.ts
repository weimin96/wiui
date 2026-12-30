import { expect, test } from '@playwright/test'

test.describe('P5.3 Read-only Catalog Explorer', () => {
  test('filters preview vs planned components and only shows import snippets for implemented exports', async ({
    page,
  }) => {
    await page.goto('/')

    const section = page.getByRole('region', { name: 'P5.3 组件目录只读检索' })
    const search = section.getByRole('searchbox', { name: '检索组件目录' })

    await search.fill('Button')
    await expect(section.getByText("import { Button } from '@wii/ui'")).toBeVisible()

    // Planned item must NOT generate an import/install command
    await search.fill('DatePicker')
    await expect(section.getByText('规划中（暂无公开导出）')).toBeVisible()
    await expect(section.getByText("import { DatePicker }")).toHaveCount(0)

    // Filter by preview
    await search.fill('')
    await section.getByRole('button', { name: '已可用' }).click()
    await expect(section.getByTestId('p5-catalog-count')).toContainText(/共匹配 \d+ 项/)
    await expect(section.getByText('规划中（暂无公开导出）')).toHaveCount(0)
  })
})
