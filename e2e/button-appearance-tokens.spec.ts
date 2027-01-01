import { readFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from '@playwright/test'
import { Button, IconButton } from '@weimin96/wiui'

const css = readFileSync('packages/tokens/theme.css', 'utf8') + ['button','icon-button']
  .map(name => readFileSync(`packages/ui/styles/components/${name}.css`, 'utf8').replace(/^@import[^;]+;/gm, '')).join('\n')

test('optional outline and persistent pressed surface tokens preserve independent interaction and focus', async ({page}) => {
  for (const theme of ['light','dark'] as const) for (const dir of ['ltr','rtl']) {
    const color = theme === 'dark' ? '#f6c344' : '#bd8100'
    const border = theme === 'dark' ? '#546274' : '#dce3eb'
    const surface = theme === 'dark' ? '#202735' : '#ffffff'
    const hover = theme === 'dark' ? '#2a3546' : '#f0f2f5'
    const active = theme === 'dark' ? '#35445b' : '#e7eaef'
    const svg = h('svg',{width:20,height:20,viewBox:'0 0 20 20','aria-hidden':'true'},h('rect',{width:20,height:20,fill:'currentColor'}))
    const style = { '--wii-button-outline-bg':surface,'--wii-button-outline-border':border,
      '--wii-button-pressed-bg':'transparent','--wii-button-pressed-border':'transparent',
      '--wii-button-pressed-hover':hover,'--wii-button-pressed-active':active,
      '--wii-primary-hover':color,'--wii-text':color,'--wii-icon':'20px',
      '--wii-button-neutral-hover':hover,'--wii-button-neutral-active':active }
    await page.setContent('<style>'+css+' button{transition:none!important}</style>'+renderToStaticMarkup(h('main',{'data-wii':'','data-wii-theme':theme,dir},
      h(Button,{variant:'outline',id:'ordinary-outline'},'Ordinary'),
      h(IconButton,{variant:'ghost',size:'sm',pressed:true,'aria-label':'Ordinary saved',id:'ordinary-star'},svg),
      h('div',{id:'custom'},
        h(Button,{id:'outlined',variant:'outline'},'Stop'),
        h(IconButton,{id:'saved',variant:'ghost',size:'sm',pressed:true,'aria-label':'Saved'},svg),
        h(IconButton,{id:'disabled',variant:'ghost',size:'sm',pressed:true,disabled:true,'aria-label':'Disabled saved'},svg)))))
    const state=async(id:string)=>page.locator('#'+id).evaluate(el=>{const cs=getComputedStyle(el);return {bg:cs.backgroundColor,border:cs.borderTopColor,color:cs.color,shadow:cs.boxShadow}})
    const expected=await page.evaluate(({border,surface,hover,active,color})=>Object.fromEntries(Object.entries({border,surface,hover,active,color}).map(([key,value])=>{const node=document.createElement('span');node.style.color=value;document.body.append(node);const rgb=getComputedStyle(node).color;node.remove();return [key,rgb]})),{border,surface,hover,active,color})
    const ordinary=[await state('ordinary-outline'),await state('ordinary-star')]
    const before=[await state('outlined'),await state('saved')]
    await page.locator('#custom').evaluate((el,tokens)=>Object.entries(tokens).forEach(([k,v])=>(el as HTMLElement).style.setProperty(k,v)),style)
    expect(await state('ordinary-outline')).toEqual(ordinary[0])
    expect(await state('ordinary-star')).toEqual(ordinary[1])
    expect((await state('outlined')).bg).toBe(expected.surface)
    expect((await state('outlined')).border).toBe(expected.border)
    expect((await state('saved')).bg).toBe('rgba(0, 0, 0, 0)')
    expect((await state('saved')).border).toBe('rgba(0, 0, 0, 0)')
    expect((await state('saved')).color).toBe(expected.color)
    await expect(page.locator('#saved')).toHaveAttribute('aria-pressed','true')
    await expect(page.locator('#disabled')).toBeDisabled()
    for(const id of ['outlined','saved']){
      const item=page.locator('#'+id)
      await item.hover(); expect((await state(id)).bg).toBe(expected.hover)
      await page.mouse.down(); expect((await state(id)).bg).toBe(expected.active); await page.mouse.up()
      await page.mouse.move(1,1)
      await page.keyboard.press('Tab'); await item.focus()
      expect(await item.evaluate(el=>el.matches(':focus-visible'))).toBe(true)
      expect((await state(id)).shadow).not.toBe('none')
    }
    await page.locator('#disabled').hover({force:true})
    expect((await state('disabled')).bg).toBe('rgba(0, 0, 0, 0)')
    await page.mouse.move(1,1); await page.locator('#custom').evaluate(el=>el.removeAttribute('style'))
    await page.locator('#saved').evaluate(el=>(el as HTMLElement).blur())
    expect((await state('outlined')).bg).toBe(before[0]!.bg)
    expect((await state('saved')).bg).toBe(before[1]!.bg)
  }
})
