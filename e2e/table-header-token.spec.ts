import { readFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { test, expect } from '@playwright/test'
import { DataTable, Table, type DataTableColumn } from '@weimin96/wiui'

const css=readFileSync('packages/tokens/theme.css','utf8')+['data-table','table']
  .map(name=>readFileSync(`packages/ui/styles/components/${name}.css`,'utf8').replace(/^@import[^;]+;/gm,'')).join('\n')
const rows=Array.from({length:20},(_,id)=>({id:String(id),name:'Name '+id,value:id}))
const columns:DataTableColumn<(typeof rows)[number]>[]=[
 {id:'name',header:'Name',width:220,minWidth:220,pinned:'left',sortable:true,sortValue:r=>r.name,cell:r=>r.name},
 {id:'value',header:'Value',width:220,minWidth:220,align:'end',cell:r=>r.value},
 {id:'end',header:'End',width:220,minWidth:220,pinned:'right',cell:r=>r.id},
]
const table=(id:string,virtualized=false)=>h(DataTable<(typeof rows)[number]>,{className:id,rows,columns,getRowKey:r=>r.id,pagination:false,sort:{columnId:'name',direction:'asc'},selection:{scope:'page',selectedKeys:['0']},virtualized,maxHeight:180})
const simple=h(Table.Root,{topScrollbar:false},
 h(Table.Header,null,h(Table.Row,null,h(Table.Head,null,'Simple heading'))),
 h(Table.Body,null,h(Table.Row,null,h(Table.Cell,null,'Simple body'))))

test('header token independently colors ordinary, virtualized, pinned and semantic tables in both writing directions',async({page})=>{
 for(const theme of ['light','dark'])for(const dir of ['ltr','rtl']){
  const custom=theme==='dark'?'#2f3747':'#f5f7fa'
  await page.setContent('<style>'+css+' main{width:430px} *{transition:none!important}</style>'+renderToStaticMarkup(h('main',{'data-wii':'','data-wii-theme':theme,dir},h('section',{id:'default'},table('default-table')),h('section',{id:'custom'},table('normal'),table('virtual',true),simple))))
  const measure=(id:string)=>page.locator(id).evaluate(el=>{
   const style=(node:Element)=>{const s=getComputedStyle(node);return [s.backgroundColor,s.borderTopColor,s.borderBottomColor,s.color,s.boxShadow]}
   return {headers:[...el.querySelectorAll('th')].map(style),body:[...el.querySelectorAll('tbody tr:first-child td, tbody tr[data-selected], .wii-datatable-scroll, .wii-table-wrap')].map(style)}
  })
  const before=await measure('#custom'),outside=await measure('#default')
  await page.locator('#custom').evaluate((el,v)=>(el as HTMLElement).style.setProperty('--wii-table-header-bg',v),custom)
  const expected=await page.evaluate(c=>{const span=document.createElement('span');span.style.color=c;document.body.append(span);const x=getComputedStyle(span).color;span.remove();return x},custom)
  const after=await measure('#custom')
  expect(after.headers.length).toBeGreaterThan(5)
  expect(after.headers.every(x=>x[0]===expected)).toBe(true)
  expect(after.headers.map(x=>x.slice(1))).toEqual(before.headers.map(x=>x.slice(1)))
  expect(after.body).toEqual(before.body)
  expect(await measure('#default')).toEqual(outside)
  await expect(page.locator('.normal th[aria-sort="ascending"]')).toHaveCount(1)
  await expect(page.locator('.normal tr[data-selected]')).toHaveCount(1)
  const scroller=page.locator('.normal .wii-datatable-scroll')
  const dimensions=await scroller.evaluate(el=>{
    const initial=el.scrollLeft;el.scrollLeft=getComputedStyle(el).direction==='rtl'?-500:500
    return {client:el.clientWidth,total:el.scrollWidth,delta:Math.abs(el.scrollLeft-initial)}
  })
  expect(dimensions.total).toBeGreaterThan(dimensions.client)
  expect(dimensions.delta).toBeGreaterThan(0)
  const last=page.locator('.normal tbody tr:not([data-selected])').first()
  await last.hover()
  expect((await measure('#custom')).headers.map(x=>x[0]).every(bg=>bg===expected)).toBe(true)
  await page.mouse.move(1,1)
  await page.locator('#custom').evaluate(el=>el.removeAttribute('style'))
  expect(await measure('#custom')).toEqual(before)
 }
})
