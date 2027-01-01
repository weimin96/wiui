import { readFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from '@playwright/test'
import { Button, IconButton } from '@weimin96/wiui'
const themeCss=readFileSync('packages/tokens/theme.css','utf8')
const softCss=themeCss+['button','icon-button'].map(name=>readFileSync(`packages/ui/styles/components/${name}.css`,'utf8').replace(/^@import[^;]+;/gm,'')).join('\n')
const coreCss=themeCss+readFileSync('packages/ui/styles/controls.css','utf8')
const glyph=h('svg',{width:16,height:16,viewBox:'0 0 16 16','aria-hidden':'true'},h('path',{d:'M2 2L14 14',stroke:'currentColor'}))
const colors=(theme:string)=>theme==='dark'?{base:'#dc2626',hover:'#b91c1c',surface:'#1b2029',ink:'#fca5a5'}:{base:'#cb272d',hover:'#a61b1b',surface:'#ffffff',ink:'#b42326'}
const parse=(s:string)=>{const parts=s.match(/[\d.]+/g)!.slice(0,3).map(Number);return s.startsWith('color(srgb')?parts.map(n=>n*255):parts}
const lum=(s:string)=>parse(s).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i]!,0)
const ratio=(a:string,b:string)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)
test('opt-in tinted danger foreground remains legible at rest, hover and active without changing other actions or disabled semantics',async({page})=>{
 for(const theme of ['light','dark']){
  const color=colors(theme)
  const html=(css:string)=>'<style>'+css+' *{transition:none!important}</style>'+renderToStaticMarkup(h('main',{'data-wii':'','data-wii-theme':theme},
   h('section',{id:'actions'},h(Button,{id:'danger',variant:'danger'},'Remove'),h(IconButton,{id:'icon',variant:'danger','aria-label':'Delete'},glyph),h(Button,{id:'disabled',variant:'danger',disabled:true},'Unavailable'),h(Button,{id:'primary',variant:'primary'},'Primary'),h(Button,{id:'secondary',variant:'secondary'},'Secondary'))))
  await page.setContent(html(softCss))
  const root=page.locator('#actions')
  await root.evaluate((el,c)=>{for(const [k,v] of Object.entries({'--wii-danger':c.base,'--wii-danger-hover':c.hover,'--wii-surface':c.surface}))(el as HTMLElement).style.setProperty(k,v)},color)
  const state=(id:string)=>page.locator('#'+id).evaluate(el=>{const s=getComputedStyle(el);return {fg:s.color,bg:s.backgroundColor,opacity:s.opacity,shadow:s.boxShadow}})
  const plain=[await state('primary'),await state('secondary')]
  const baseline=await state('danger')
  const item=page.locator('#danger')
  await item.hover();const hoverBaseline=await state('danger');await page.mouse.move(1,1)
  await root.evaluate((el,c)=>(el as HTMLElement).style.setProperty('--wii-button-danger-fg',c),color.ink)
  const expected=await page.evaluate(c=>{const e=document.createElement('span');e.style.color=c;document.body.append(e);const value=getComputedStyle(e).color;e.remove();return value},color.ink)
  for(const id of ['danger','icon']){
   const button=page.locator('#'+id);let current=await state(id);expect(current.fg).toBe(expected);expect(ratio(current.fg,current.bg)).toBeGreaterThanOrEqual(4.5)
   await button.hover();current=await state(id);expect(current.fg).toBe(expected);expect(ratio(current.fg,current.bg)).toBeGreaterThanOrEqual(4.5)
   await page.mouse.down();current=await state(id);expect(current.fg).toBe(expected);expect(ratio(current.fg,current.bg)).toBeGreaterThanOrEqual(4.5);await page.mouse.up();await page.mouse.move(1,1)
   await page.keyboard.press('Tab');await button.focus();expect(await button.evaluate(e=>e.matches(':focus-visible'))).toBe(true);expect((await state(id)).shadow).not.toBe('none');await button.blur()
  }
  expect([await state('primary'),await state('secondary')]).toEqual(plain)
  await expect(page.locator('#disabled')).toBeDisabled();expect(Number((await state('disabled')).opacity)).toBeLessThan(1)
  await root.evaluate(el=>el.style.removeProperty('--wii-button-danger-fg'))
  expect(await state('danger')).toEqual(baseline)
  await item.hover();expect(await state('danger')).toEqual(hoverBaseline);await page.mouse.move(1,1)
  // The foundational solid treatment continues using its on-danger text.
  await page.setContent(html(coreCss))
  const solid=await state('danger');await root.evaluate((el,c)=>(el as HTMLElement).style.setProperty('--wii-button-danger-fg',c),color.ink)
  expect(await state('danger')).toEqual(solid)
 }
})
