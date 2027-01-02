import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const CATALOG_COUNT = (
  JSON.parse(readFileSync(new URL('../COMPONENTS.json', import.meta.url), 'utf8')) as {
    components: unknown[]
  }
).components.length

test.describe('P5.3 Read-only Catalog Explorer', () => {
  test('filters preview vs planned components and only shows import snippets for implemented exports', async ({
    page,
  }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P5.3 组件目录只读检索' })
    const search = section.getByRole('searchbox', { name: '检索组件目录' })

    await search.fill('Button')
    await expect(section.getByText("import { Button } from '@weimin96/wiui'").first()).toBeVisible()

    // Newly implemented DatePicker now exposes its real import snippet
    await search.fill('DatePicker')
    await expect(section.getByText("import { DatePicker } from '@weimin96/wiui'")).toBeVisible()

    // Filter by preview -> all catalog items are implemented
    await search.fill('')
    await section.getByRole('button', { name: '已可用' }).click()
    await expect(section.getByTestId('p5-catalog-count')).toContainText(`共匹配 ${CATALOG_COUNT} 项`)
    await expect(section.getByText('规划中（暂无公开导出）')).toHaveCount(0)

    // Filter by planned -> 0 items remaining
    await section.getByRole('button', { name: '规划中' }).click()
    await expect(section.getByTestId('p5-catalog-count')).toContainText('共匹配 0 项')
  })
})
