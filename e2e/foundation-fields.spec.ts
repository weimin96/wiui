import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from '@playwright/test'
import { Button, IconButton } from '@weimin96/wiui'
import { Avatar } from '@weimin96/wiui/avatar'
import { Card } from '@weimin96/wiui/card'
import { Checkbox } from '@weimin96/wiui/checkbox'
import { CopyButton } from '@weimin96/wiui/copy-button'
import { Progress } from '@weimin96/wiui/progress'
import { Input } from '@weimin96/wiui/input'
import { NativeSelect } from '@weimin96/wiui/native-select'

// Load exactly the public, on-demand CSS an external host consumes.
const css = readFileSync('packages/tokens/theme.css', 'utf8') + ['input', 'native-select', 'button', 'card', 'avatar', 'checkbox', 'copy-button', 'progress']
  .map(name => readFileSync(`packages/ui/styles/components/${name}.css`, 'utf8').replace(/^@import[^;]+;/gm, '')).join('\n')
const sizes = ['sm', 'md', 'lg'] as const
const densities = ['compact', 'default', 'comfortable'] as const
test('plain, decorated and select fields share desktop metrics, logical shape and density without host DOM selectors', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 680 })
  for (const width of [960, 520]) for (const density of densities) {
    await page.setViewportSize({ width, height: 680 })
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

test('compact surfaces compose without descendant overrides; RTL native checkbox and responsive copy name remain usable', async ({ page }) => {
  await page.setContent('<style>'+css+' .host{container-type:inline-size} @container(max-width:250px){.row{--wii-copy-label-display:none}}</style>'+renderToStaticMarkup(
    h('main',{'data-wii':'','data-wii-theme':'dark',dir:'rtl',className:'host',style:{width:380}},
      h(Card.Root,{className:'row',variant:'plain',padding:'none',gap:'none'},
        h(Checkbox,{size:'sm',block:true,label:'Quarterly report'}),
        h(Avatar,{alt:'Laptop',sizePx:34}),h(Progress,{value:50,thickness:5,radius:9,label:'Upload'}),
        h(CopyButton,{value:'report',label:'Copy report'})))))
  const card=page.getByRole('article')
  expect(await card.evaluate(el=>{const s=getComputedStyle(el); return [s.rowGap,s.padding,s.backgroundColor]})).toEqual(['0px','0px','rgba(0, 0, 0, 0)'])
  const choice=page.getByRole('checkbox',{name:'Quarterly report'})
  const label=page.locator('label').first()
  expect(Math.abs((await label.boundingBox())!.width-(await card.boundingBox())!.width)).toBeLessThanOrEqual(2)
  await label.click({position:{x:5,y:8}})
  await expect(choice).toBeChecked()
  await choice.focus()
  await page.keyboard.press('Space')
  await expect(choice).not.toBeChecked()
  const avatar=await page.getByRole('img',{name:'Laptop'}).boundingBox()
  expect([avatar!.width,avatar!.height]).toEqual([34,34])
  const track=page.getByRole('progressbar')
  expect(await track.evaluate(el=>[el.getBoundingClientRect().height,getComputedStyle(el).borderRadius])).toEqual([5,'9px'])
  const copy=page.getByRole('button',{name:'Copy report'})
  await expect(copy.getByText('Copy report')).toBeVisible()
  await page.locator('main').evaluate(el=>el.style.width='200px')
  await expect(copy.getByText('Copy report')).toBeHidden()
  await expect(copy).toBeVisible()
})

test('touch-size targets and error/disabled frames stay consistent across decorated and native controls', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch:true, viewport:{width:390,height:680}, reducedMotion:'reduce' })
  try {
    const page=await context.newPage()
    await page.setContent('<style>'+css+'</style>'+renderToStaticMarkup(h('main',{'data-wii':'','data-wii-density':'compact'},
      h(Input,{id:'plain',size:'sm',invalid:true}), h(Input,{id:'decorated',size:'sm',prefix:'@',invalid:true}),
      h(NativeSelect,{id:'choice',size:'sm',invalid:true},h('option',null,'One')),
      h(Input,{id:'plain-disabled',disabled:true}),h(Input,{id:'decorated-disabled',prefix:'@',disabled:true}))))
    const measured=await page.evaluate(()=>['plain','decorated','choice'].map(id=>{
      const input=document.getElementById(id)!, frame=id==='decorated'?input.parentElement!:input
      return {height:frame.getBoundingClientRect().height,font:getComputedStyle(input).fontSize,border:getComputedStyle(frame).borderColor}
    }))
    expect(measured[1]).toEqual(measured[0])
    expect(measured[2]).toEqual(measured[0])
    if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches)){
      expect(measured[0]!.height).toBeGreaterThanOrEqual(44)
      expect(measured[0]!.font).toBe('16px')
    }
    const disabled=await page.evaluate(()=>['plain-disabled','decorated-disabled'].map(id=>{
      const node=document.getElementById(id)!,frame=id.startsWith('decorated')?node.parentElement!:node
      return [getComputedStyle(frame).backgroundColor,getComputedStyle(frame).opacity]
    }))
    expect(disabled[0]).toEqual(disabled[1])
  } finally { await context.close() }
})


function expandStyle(file: string, visited = new Set<string>()): string {
  const path = resolve(file)
  if (visited.has(path)) return ''
  visited.add(path)
  return readFileSync(path, 'utf8').replace(/@import\s+["']([^"']+)["'];/g, (_rule, target: string) =>
    target === '@weimin96/wiui-tokens/theme.css'
      ? expandStyle('packages/tokens/theme.css', visited)
      : expandStyle(resolve(dirname(path), target), visited))
}

test('fullWidth changes only width, preserving start/end/center in real base, full and independent CSS', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 900 })
  const stylesheetEntries = [
    'packages/ui/styles/base.css',
    'packages/ui/styles.css',
    'packages/ui/styles/components/button.css',
  ]
  for (const entry of stylesheetEntries) for (const density of ['compact', 'default']) for (const dir of ['ltr', 'rtl']) {
    const buttons = (['xs', 'sm', 'md', 'lg'] as const).flatMap(size =>
      ([undefined, 'start', 'center', 'end'] as const).map(align =>
        h(Button, { key: size+'-'+align, id: size+'-'+(align ?? 'default'), size, align, fullWidth: true, variant: 'ghost' },
          h('svg', { viewBox: '0 0 16 16', 'aria-hidden': true }), 'Open folder')))
    await page.setContent('<style>'+expandStyle(entry)+'</style>'+renderToStaticMarkup(h('main', {
      'data-wii':'', 'data-wii-density':density, 'data-wii-preset':'clean', dir,
      style:{width:'320px'},
    }, ...buttons)))
    const results = await page.locator('main button').evaluateAll(elements => elements.map(el => {
      const box = el.getBoundingClientRect()
      const child = el.querySelector('.wii-button-content')!
      const content = child.getBoundingClientRect()
      const style = getComputedStyle(el)
      return { align: el.getAttribute('data-align') ?? 'default', width: box.width,
        outer: style.justifyContent, inner: getComputedStyle(child).justifyContent,
        start: (style.direction === 'rtl' ? box.right-content.right : content.left-box.left) - parseFloat(style.paddingInlineStart) - parseFloat(style.borderInlineStartWidth),
        end: (style.direction === 'rtl' ? content.left-box.left : box.right-content.right) - parseFloat(style.paddingInlineEnd) - parseFloat(style.borderInlineEndWidth) }
    }))
    expect(results).toHaveLength(16)
    for (const result of results) {
      expect(result.width).toBe(320)
      if (result.align === 'start' || result.align === 'end') {
        // Engines may serialize logical flex alignment as flex-, flow-, or
        // bare start/end. Geometry verifies the corresponding logical inset.
        const expected = [result.align, 'flex-'+result.align, 'flow-'+result.align]
        expect(expected, entry+' '+density+' '+dir+' '+result.align).toContain(result.outer)
        expect(expected).toContain(result.inner)
        expect(Math.abs(result[result.align])).toBeLessThan(2)
        expect(result[result.align === 'start' ? 'end' : 'start']).toBeGreaterThan(150)
      } else {
        expect(result.outer).toBe('center')
        expect(result.inner).toBe('center')
        expect(Math.abs(result.start-result.end)).toBeLessThan(2)
      }
    }
  }
})


test('public Button inline padding controls every size and direct leading/trailing icon without changing defaults or IconButton', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 900 })
  const defaults = { xs: 10, sm: 12, md: 14, lg: 16 }
  for (const entry of ['packages/ui/styles/base.css','packages/ui/styles.css','packages/ui/styles/components/button.css']) {
    for (const dir of ['ltr','rtl']) {
      const icon = () => h('svg', { viewBox: '0 0 16 16', 'aria-hidden': true })
      const controls = (['xs','sm','md','lg'] as const).flatMap(size => [
        ...(['text','leading','trailing','both','slot'] as const).map(kind =>
          h(Button, {
            id: size+'-'+kind, key: size+'-'+kind, size, align:'start', fullWidth:true, variant:'ghost',
            ...(kind === 'slot' ? { leftIcon: icon(), rightIcon: icon() } : {}),
          }, ...(kind === 'leading' || kind === 'both' ? [icon()] : []), 'Folder',
          ...(kind === 'trailing' || kind === 'both' ? [icon()] : []))),
        h(IconButton, { key:size+'-icon-only', id:size+'-icon-only', size, 'aria-label':'Icon' }, icon()),
      ])
      await page.setContent('<style>'+expandStyle(entry)+'</style>'+renderToStaticMarkup(h('main',{
        'data-wii':'','data-wii-density':'compact','data-wii-preset':'clean',dir,style:{width:300},
      },...controls)))
      const measure = () => page.locator('main button').evaluateAll(elements => elements.map(el => {
        const style = getComputedStyle(el)
        const content = el.querySelector('.wii-button-content')!.getBoundingClientRect()
        const box = el.getBoundingClientRect()
        return { id:el.id, start:parseFloat(style.paddingInlineStart), end:parseFloat(style.paddingInlineEnd),
          font:parseFloat(style.fontSize), width:box.width, height:box.height,
          logicalInset:style.direction === 'rtl' ? box.right-content.right : content.left-box.left,
          border:parseFloat(style.borderInlineStartWidth) }
      }))
      const original = await measure()
      for (const result of original) {
        const [size, kind] = result.id.split('-')
        if (kind === 'icon') continue
        const defaultPad = defaults[size as keyof typeof defaults]
        // The historical direct SVG selectors count element children, not raw
        // text nodes: a single SVG is both first-child and last-child.
        const hasDirectSvg = kind === 'leading' || kind === 'trailing' || kind === 'both'
        expect(Math.abs(result.start - (hasDirectSvg ? result.font * 0.68 : defaultPad)), result.id).toBeLessThan(.25)
        expect(Math.abs(result.end - (hasDirectSvg ? result.font * 0.68 : defaultPad)), result.id).toBeLessThan(.25)
      }
      for (const value of [0,5]) {
        await page.locator('main').evaluate((el, px) => el.style.setProperty('--wii-button-padding-inline', px+'px'), value)
        const custom = await measure()
        custom.forEach((result,index) => {
          if (result.id.includes('icon-only')) { expect(result).toEqual(original[index]); return }
          expect([result.start,result.end],result.id+' '+entry+' '+dir).toEqual([value,value])
          expect(result.width).toBe(original[index]!.width)
          expect(result.height).toBe(original[index]!.height)
          expect(Math.abs(result.logicalInset-(value+result.border))).toBeLessThan(1)
        })
      }
    }
  }
})

test('neutral primary color tokens preserve defaults and isolate dark emphasis from brand, danger and ordinary controls', async ({ page }) => {
  const custom = {
    '--wii-button-neutral-primary-bg':'#34445d',
    '--wii-button-neutral-primary-fg':'#f0f3f8',
    '--wii-button-neutral-primary-hover':'#405574',
    '--wii-button-neutral-primary-active':'#2c3950',
  }
  const buttons = [
    h(Button,{id:'neutral',variant:'primary',tone:'neutral'},'Connect'),
    h(Button,{id:'brand',variant:'primary'},'Brand'),
    h(Button,{id:'danger',variant:'danger'},'Delete'),
    h(Button,{id:'ordinary',variant:'secondary',tone:'neutral'},'Secondary'),
    h(Button,{id:'disabled',variant:'primary',tone:'neutral',disabled:true},'Disabled'),
  ]
  for (const entry of ['packages/ui/styles/base.css','packages/ui/styles.css','packages/ui/styles/components/button.css']) {
    for (const theme of ['light','dark']) {
      await page.setContent('<style>'+expandStyle(entry)+'</style>'+renderToStaticMarkup(h('main',{
        'data-wii':'','data-wii-theme':theme,'data-wii-preset':'clean','data-wii-motion':'reduced',
      }, h('span',{id:'palette',style:{color:'var(--wii-text)',backgroundColor:'var(--wii-surface)'}},'Palette'),...buttons)))
      await page.mouse.move(0,0)
      const read = () => page.locator('main button').evaluateAll(nodes=>nodes.map(el=>{
        const css=getComputedStyle(el)
        return {bg:css.backgroundColor,fg:css.color,opacity:css.opacity}
      }))
      const original=await read()
      const palette=await page.locator('#palette').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,fg:getComputedStyle(el).color}))
      expect(original[0]!.bg).toBe(palette.fg)
      expect(original[0]!.fg).toBe(palette.bg)
      if(theme==='light')continue
      await page.locator('main').evaluate((el,tokens)=>Object.entries(tokens).forEach(([key,value])=>el.style.setProperty(key,value)),custom)
      const changed=await read()
      expect(changed[0]).toEqual({bg:'rgb(52, 68, 93)',fg:'rgb(240, 243, 248)',opacity:'1'})
      expect(changed.slice(1,4)).toEqual(original.slice(1,4))
      expect(changed[4]!.bg).toBe(changed[0]!.bg)
      expect(Number(changed[4]!.opacity)).toBeLessThan(1)
      const neutral=page.locator('#neutral')
      await page.keyboard.press('Tab')
      await neutral.focus()
      await expect(neutral).toBeFocused()
      await expect(neutral).toHaveCSS('outline-style','solid')
      await neutral.hover()
      await expect(neutral).toHaveCSS('background-color','rgb(64, 85, 116)')
      await page.mouse.down()
      await expect(neutral).toHaveCSS('background-color','rgb(44, 57, 80)')
      await page.mouse.up()
      await page.locator('#disabled').hover()
      await expect(page.locator('#disabled')).toHaveCSS('background-color','rgb(52, 68, 93)')
      await expect(page.locator('#disabled')).toBeDisabled()
    }
  }
})
