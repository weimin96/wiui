import { expect, test } from '@playwright/test'

test.describe('P1.5 Drawer, Popover, DropdownMenu & Tabs', () => {
  test('supports keyboard navigation for DropdownMenu and Tabs, and Escape close for Drawer and Popover', async ({
    page,
  }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.5 浮层与标签页' })

    // Drawer open & Escape close
    const drawerTrigger = section.getByRole('button', { name: '打开抽屉' })
    await drawerTrigger.click()
    await expect(page.getByRole('dialog', { name: '侧边抽屉' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: '侧边抽屉' })).toHaveCount(0)
    await expect(drawerTrigger).toBeFocused()

    // Popover open & Escape close
    const popTrigger = section.getByRole('button', { name: '打开气泡' })
    await popTrigger.click()
    await expect(page.getByRole('button', { name: '知道了' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: '知道了' })).toHaveCount(0)
    await expect(popTrigger).toBeFocused()

    // DropdownMenu arrow navigation & select
    const menuTrigger = section.getByRole('button', { name: '更多菜单' })
    await menuTrigger.click()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(section.getByTestId('p1-5-menu')).toHaveText('菜单操作：已归档')
    await expect(menuTrigger).toBeFocused()

    // Tabs ArrowRight & End navigation
    const specTab = section.getByRole('tab', { name: '规格' })
    await specTab.focus()
    await page.keyboard.press('ArrowRight')
    await expect(section.getByRole('tabpanel')).toHaveText('变更历史视图')
    await page.keyboard.press('End')
    await expect(section.getByRole('tabpanel')).toHaveText('访问权限视图')
  })
})
