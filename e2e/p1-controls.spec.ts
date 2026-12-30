import { expect, test } from '@playwright/test'

test.describe('P1.1 Controls', () => {
  test('blocks duplicate clicks while loading, keeps button width stable, and preserves focus on failure', async ({
    page,
  }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.1 基础控件' })
    const saveBtn = section.getByRole('button', { name: '保存修改' })
    const failToggle = section.getByRole('checkbox', { name: '模拟失败' })
    const status = section.getByTestId('p1-1-status')

    const initialBox = await saveBtn.boundingBox()
    expect(initialBox).not.toBeNull()

    await failToggle.check()
    await saveBtn.focus()
    await saveBtn.click()
    await saveBtn.click({ force: true })
    await saveBtn.click({ force: true })

    await expect(saveBtn).toHaveAttribute('aria-busy', 'true')

    const loadingBox = await saveBtn.boundingBox()
    expect(loadingBox?.width).toBeCloseTo(initialBox!.width, 1)

    await expect(status).toContainText('提交次数：1')
    await expect(status).toContainText('保存失败，修改已保留。请重试。')
    await expect(saveBtn).toBeFocused()
  })

  test('does not submit on IME Enter and submits on regular Enter', async ({ page }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P1.1 基础控件' })
    const input = section.getByRole('textbox', { name: '条目名称' })
    const status = section.getByTestId('p1-1-status')

    await input.focus()
    await input.evaluate(el => {
      el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
    })
    await expect(status).toContainText('提交次数：0')

    await input.press('Enter')
    await expect(status).toContainText('提交次数：1')
  })
})
