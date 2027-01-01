import { expect, test, type Locator, type Page } from '@playwright/test'

const theme = `
  [data-wii][data-wii-density] {
    --wii-font-sans: Arial, sans-serif;
    --wii-font-heading: Georgia, serif;
    --wii-font-mono: "Courier New", monospace;
    --wii-font: 13px;
    --wii-type-body: 15px;
    --wii-type-label: 14px;
    --wii-type-caption: 13px;
    --wii-type-title-sm: 17px;
    --wii-type-title-lg: 21px;
    --wii-weight-body: 400;
    --wii-weight-control: 500;
    --wii-weight-label: 500;
    --wii-weight-medium: 500;
    --wii-weight-strong: 700;
    --wii-weight-heading: 700;
    --wii-leading-control: 1.4;
    --wii-leading-label: 1.5;
    --wii-leading-heading: 1.3;
    --wii-leading-prose: 1.4;
  }
`

type TypeRole = { family?: string; size?: number; weight?: string; leading?: number }
async function typography(element: Locator, role: TypeRole) {
  await expect(element).toBeVisible()
  const style = await element.evaluate(el => {
    const cs = getComputedStyle(el)
    return { family: cs.fontFamily, size: parseFloat(cs.fontSize), weight: cs.fontWeight, leading: parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) }
  })
  if (role.family) expect(style.family).toContain(role.family)
  if (role.size !== undefined) expect(style.size).toBe(role.size)
  if (role.weight) expect(style.weight).toBe(role.weight)
  if (role.leading !== undefined) expect(style.leading).toBeCloseTo(role.leading, 2)
}

async function open(page: Page, component: string) {
  await page.goto('/?c=' + component)
  return page.locator('[data-preview-stage]').first()
}

test('base UI sizes and weights stay unchanged; buttons, input and native select honor host roles', async ({ page }) => {
  let stage = await open(page, 'Button')
  const button = stage.locator('.wii-button[data-size="md"]').first()
  await typography(button, { size: 14, weight: '550', leading: 1.25 })
  await page.addStyleTag({ content: theme })
  await typography(button, { family: 'Arial', size: 13, weight: '500', leading: 1.4 })

  stage = await open(page, 'Input')
  const input = stage.locator('.wii-input').first()
  await typography(input, { size: 14, weight: '400', leading: 1.25 })
  await page.addStyleTag({ content: theme })
  await typography(input, { family: 'Arial', size: 13, weight: '400', leading: 1.4 })

  stage = await open(page, 'NativeSelect')
  const select = stage.locator('.wii-native-select').first()
  await page.addStyleTag({ content: theme })
  // The operating system's native select reports line-height: normal; preserve its native UI.
  await typography(select, { family: 'Arial', size: 13, weight: '400' })
  await select.selectOption('direct')
  await expect(select).toHaveValue('direct')

  stage = await open(page, 'Textarea')
  const textarea = stage.locator('.wii-textarea').first()
  await typography(textarea, { size: 14, weight: '400', leading: 1.6 })
  await page.addStyleTag({ content: theme })
  await typography(textarea, { family: 'Arial', size: 13, weight: '400', leading: 1.4 })
})

test('label roles apply to real Form, Badge, checkbox/radio and table headings', async ({ page }) => {
  let stage = await open(page, 'Form')
  const label = stage.locator('.wii-form-label').first()
  await typography(label, { size: 13, weight: '550', leading: 1.4 })
  await page.addStyleTag({ content: theme })
  await typography(label, { family: 'Arial', size: 14, weight: '500', leading: 1.5 })
  await typography(stage.locator('.wii-form-hint').first(), { family: 'Arial', size: 13, leading: 1.5 })

  stage = await open(page, 'Badge')
  const badge = stage.locator('.wii-badge').first()
  await typography(badge, { size: 12, weight: '550', leading: 1.4 })
  await page.addStyleTag({ content: theme })
  await typography(badge, { family: 'Arial', size: 13, weight: '500', leading: 1.5 })

  for (const [component, selector] of [['Checkbox', '.wii-checkbox-label'], ['Radio', '.wii-radio-label']] as const) {
    stage = await open(page, component)
    await page.addStyleTag({ content: theme })
    await typography(stage.locator(selector).first(), { family: 'Arial', size: 15, leading: 1.5 })
  }

  stage = await open(page, 'DataTable')
  await page.addStyleTag({ content: theme })
  await typography(stage.locator('.wii-table th:not(.wii-table-check-col)').first(), { family: 'Arial', size: 13, weight: '500', leading: 1.5 })
  await typography(stage.locator('.wii-table tbody td:not(.wii-table-check-col)').first(), { family: 'Arial', size: 15 })
})

test('navigation, copy buttons and portaled headings use their own semantic typography', async ({ page }) => {
  let stage = await open(page, 'Sidebar')
  await page.addStyleTag({ content: theme })
  await typography(stage.locator('.wii-sidebar-item[data-active]').first(), { family: 'Arial', size: 13, weight: '700', leading: 1.4 })
  await typography(stage.locator('.wii-sidebar-item:not([data-active])').first(), { family: 'Arial', size: 13, weight: '500', leading: 1.4 })

  stage = await open(page, 'Tabs')
  await page.addStyleTag({ content: theme })
  await typography(stage.getByRole('tab').first(), { family: 'Arial', size: 13, weight: '500', leading: 1.4 })

  stage = await open(page, 'CopyButton')
  await page.addStyleTag({ content: theme })
  await typography(stage.locator('[data-wii-copy-button]').first(), { family: 'Arial', weight: '500', leading: 1.4 })

  stage = await open(page, 'KeyValue')
  await page.addStyleTag({ content: theme })
  await typography(stage.locator('.wii-key-value-label').first(), { family: 'Arial', size: 14 })
  await typography(stage.locator('.wii-key-value-val:not([data-mono])').first(), { family: 'Arial', size: 15, weight: '500' })
  await typography(stage.locator('.wii-key-value-val[data-mono]').first(), { family: 'Courier New', size: 13 })

  stage = await open(page, 'Card')
  const title = stage.locator('.wii-card-title').first()
  await typography(title, { size: 16, weight: '600', leading: 1.4 })
  await page.addStyleTag({ content: theme })
  await typography(title, { family: 'Georgia', size: 17, weight: '700', leading: 1.3 })
  await typography(stage.locator('.wii-card-content').first(), { family: 'Arial', size: 15, leading: 1.4 })

  await page.goto('/?c=Dialog&v=dynamic')
  await page.addStyleTag({ content: theme })
  await page.getByRole('button', { name: '打开动态内容弹窗' }).click()
  const dialog = page.getByRole('dialog')
  await typography(dialog.getByRole('heading'), { family: 'Georgia', size: 21, weight: '700', leading: 1.3 })
  await typography(dialog.getByRole('textbox', { name: '配置名称' }), { family: 'Arial', size: 13, leading: 1.4 })
})

test('density-based body and control defaults remain aligned across provider scopes', async ({ page }) => {
  const stage = await open(page, 'Card')
  const content = stage.locator('.wii-card-content').first()
  // The existing density contract is the default; title sizes remain separate.
  for (const [density, body] of [['compact', 13], ['default', 14], ['comfortable', 15]] as const) {
    await content.evaluate((el, value) => {
      const provider = el.closest('[data-wii]')!
      provider.setAttribute('data-wii-density', value)
    }, density)
    await typography(content, { size: body, leading: 1.55 })
  }
})
