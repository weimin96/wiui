import { readFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from '@playwright/test'
import { Button } from '@weimin96/wiui/button'
import { Input } from '@weimin96/wiui/input'
import { NativeSelect } from '@weimin96/wiui/native-select'

// Load exactly the public, on-demand CSS an external host consumes.
const css = readFileSync('packages/tokens/theme.css', 'utf8') + ['input', 'native-select', 'button']
  .map(name => readFileSync(`packages/ui/styles/components/${name}.css`, 'utf8').replace(/^@import[^;]+;/gm, '')).join('\n')
const sizes = ['sm', 'md', 'lg'] as const
const densities = ['compact', 'default', 'comfortable'] as const
test('plain, decorated and select fields share desktop metrics, logical shape and density without host DOM selectors', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 680 })
  for (const density of densities) {
    const body = sizes.flatMap(size => [
      h(Input, { id: size+'-plain', size, shape: 'rounded' }),
      h(Input, { id: size+'-extra', size, shape: 'rounded', suffix: h('button', { type:'button' }, '…') }),
      h(NativeSelect, { id: size+'-select', size, shape: 'rounded' }, h('option', null, 'One')),
    ])
    await page.setContent('<style>'+css+'</style>'+renderToStaticMarkup(h('main', {
      'data-wii':'', 'data-wii-density':density, 'data-wii-preset':'clean',
    }, ...body)))
    for (const size of sizes) {
      const measure = () => page.evaluate(size => ['plain','extra','select'].map(key => {
        const inner = document.getElementById(size+'-'+key)!
        const outer = key === 'extra' ? inner.parentElement! : inner
        const frame = getComputedStyle(outer)
        return [outer.getBoundingClientRect().height, getComputedStyle(inner).fontSize,
          frame.borderTopWidth, frame.borderTopLeftRadius, frame.backgroundColor]
      }), size)
      const [plain, extra, select] = await measure()
      expect(extra).toEqual(plain)
      expect(select).toEqual(plain)
      await page.locator('main').evaluate(el => el.style.setProperty('--wii-field-height', '38px'))
      expect((await measure()).map(metrics => metrics[0])).toEqual([38,38,38])
      await page.locator('main').evaluate(el => el.style.removeProperty('--wii-field-height'))
    }
  }
})

test('neutral primary is independently legible in light/dark themes, with logical alignment and visible keyboard focus', async ({ page }) => {
  for (const theme of ['light','dark']) for (const dir of ['ltr','rtl']) {
    await page.setContent('<style>'+css+'</style>'+renderToStaticMarkup(h('main',{
      'data-wii':'','data-wii-theme':theme, dir,
    }, h(Button,{variant:'primary',tone:'neutral',align:'start',style:{width:240}},'Open'),
      h(Button,{variant:'primary'},'Brand'),h(Button,{variant:'danger'},'Delete'))))
    const controls=page.getByRole('button')
    const background=await controls.evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).backgroundColor))
    expect(new Set(background).size).toBe(3)
    // macOS WebKit may omit native buttons from its OS-configured Tab cycle.
    await page.keyboard.press('Tab')
    await controls.first().focus()
    await expect(controls.first()).toBeFocused()
    const geometry=await controls.first().evaluate(el=>{
      const b=el.getBoundingClientRect(),c=el.firstElementChild!.getBoundingClientRect()
      const s=getComputedStyle(el)
      return {start:s.direction==='rtl'?b.right-c.right:c.left-b.left,focus:s.outlineStyle}
    })
    expect(geometry.start).toBeLessThan(24)
    expect(geometry.focus).toBe('solid')
    await controls.first().hover()
    await expect.poll(()=>controls.first().evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe(background[0])
  }
})
