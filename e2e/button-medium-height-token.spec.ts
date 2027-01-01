import { readFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from '@playwright/test'
import { Button, IconButton, CopyButton, Input, SearchInput, NativeSelect } from '@weimin96/wiui'

const css=readFileSync('packages/tokens/theme.css','utf8')+['button','icon-button','copy-button','input','search-input','native-select']
 .map(name=>readFileSync(`packages/ui/styles/components/${name}.css`,'utf8').replace(/^@import[^;]+;/gm,'')).join('\n')
const icon=h('svg',{width:16,height:16,viewBox:'0 0 16 16','aria-hidden':'true'},h('path',{d:'M2 2L14 14'}))
const controls=()=>[
 h(Button,{id:'xs',size:'xs'},'Auxiliary'),
 h(Button,{id:'sm',size:'sm'},'Toolbar'),
 h(Button,{id:'md',size:'md',variant:'primary'},'Primary'),
 h(Button,{id:'md-danger',size:'md',variant:'danger',disabled:true},'Delete'),
 h(Button,{id:'lg',size:'lg',variant:'primary',fullWidth:true},'Connect'),
 h(CopyButton,{id:'copy',size:'md',value:'fixture',label:'Copy'}),
 h(IconButton,{id:'icon',size:'md','aria-label':'More'},icon),
 h(Input,{id:'field',size:'md'}),
 h(Input,{id:'shell',size:'md',suffix:icon}),
 h(NativeSelect,{id:'select',size:'md'},h('option',null,'Option')),
 h(SearchInput,{id:'search','aria-label':'Search'})
]
test('medium button-only height is independent of density, icon hit target and fields',async({page})=>{
 for(const theme of ['light','dark'])for(const density of ['compact','default','comfortable']){
  await page.setContent('<style>'+css+'</style>'+renderToStaticMarkup(h('main',{'data-wii':'','data-wii-theme':theme,'data-wii-density':density},...controls())))
  const measure=()=>page.evaluate(()=>{
   const ids=['xs','sm','md','md-danger','lg','copy','icon','field','shell','select','search']
   return Object.fromEntries(ids.map(id=>{
    const required=document.getElementById(id)!
    const el=id==='shell'||id==='search'?required.closest('[data-wii-input-shell],[data-wii-search-input]')??required:required
    const r=el.getBoundingClientRect()
    return [id,{width:r.width,height:r.height,font:getComputedStyle(el).fontSize}]
   }))
  })
  const original=await measure()
  await page.locator('main').evaluate(el=>el.style.setProperty('--wii-button-height-md','32px'))
  const custom=await measure()
  for(const id of ['md','md-danger','copy']){
   expect(custom[id]!.height).toBe(32)
   expect(custom[id]!.font).toBe(original[id]!.font)
  }
  for(const id of ['xs','sm','lg','icon','field','shell','select','search'])expect(custom[id]).toEqual(original[id])
  // Icon geometry is deliberately outside the opt-in text-button token.
  await expect(page.locator('#md-danger')).toBeDisabled()
  await page.locator('#md').focus()
  expect(await page.locator('#md').evaluate(el=>getComputedStyle(el).boxShadow)).not.toBe('none')
  await page.locator('main').evaluate(el=>el.removeAttribute('style'))
  expect(await measure()).toEqual(original)
 }
})

test('medium button height cannot override coarse-pointer touch minimums',async({browser,browserName})=>{
 test.skip(browserName==='webkit','Coarse-pointer emulation verified in Chromium')
 const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:440,height:740}})
 try{
  const page=await context.newPage()
  await page.setContent('<style>'+css+'</style>'+renderToStaticMarkup(h('main',{'data-wii':'','data-wii-density':'compact',style:{'--wii-button-height-md':'32px'} as never},...controls())))
  expect(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches)).toBe(true)
  for(const id of ['xs','sm','md','md-danger','copy','icon'])expect((await page.locator('#'+id).boundingBox())!.height).toBeGreaterThanOrEqual(44)
 }finally{await context.close()}
})
