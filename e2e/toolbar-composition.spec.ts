import { expect, test, type Page } from '@playwright/test'
import { resolve } from 'node:path'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { workspaceAliases } from '../scripts/workspace-source-aliases.mjs'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'

const fixture = resolve('scripts/toolbar-composition-fixture.tsx')
const markup = `
  import React, { useState } from 'react'
  import { createRoot } from 'react-dom/client'
  import { Toolbar, UIProvider, Input, NativeSelect } from '@weimin96/wiui'
  function Example() {
    const [result, setResult] = useState('')
    const [show, setShow] = useState(true)
    const glyph = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12"/></svg>
    const params = new URLSearchParams(location.search)
    return <UIProvider density="compact" theme={params.get('theme') === 'dark' ? 'dark' : 'light'}
      dir={params.get('rtl') ? 'rtl' : 'ltr'} motion="reduced">
      <button id="before">Before</button>
      <div id="group-frame" style={{width: 510}}>
        <Toolbar.Root aria-label="Tools" size="md" variant="plain">
          <Toolbar.Group aria-label="Main">
            <Toolbar.Button onClick={()=>setResult('A')}>A</Toolbar.Button>
            <Toolbar.Button disabled>Disabled</Toolbar.Button>
            {show && <Toolbar.IconButton aria-label="Refresh" tooltip="Refresh" onClick={()=>setResult('Refresh')}>{glyph}</Toolbar.IconButton>}
          </Toolbar.Group>
          <Toolbar.Spacer />
          <Toolbar.Group align="end" navigation="native" aria-label="Filters">
            <Input size="md" style={{width:100}} aria-label="Search" />
            <NativeSelect size="md" style={{width:84}} aria-label="Filter"><option>All</option><option>New</option></NativeSelect>
          </Toolbar.Group>
        </Toolbar.Root>
      </div>
      <button id="remove" onClick={()=>setShow(false)}>Remove</button>
      <div id="adaptive-frame" style={{width: 700}}>
        <Toolbar.Adaptive size="md" variant="plain" aria-label="Adaptive" moreLabel="More"
          actions={[
            { id:'primary', label:'Long primary action', priority:'primary', onSelect:()=>setResult('Primary') },
            { id:'ready', label:'Export report', icon:glyph, onSelect:()=>setResult('Export') },
            { id:'disabled', label:'Unavailable', disabled:true, onSelect:()=>setResult('Disabled') },
            { id:'loading', label:'Loading', loading:true, onSelect:()=>setResult('Loading') },
          ]} />
      </div>
      <button id="after">After</button>
      <output id="result">{result}</output>
    </UIProvider>
  }
  createRoot(document.getElementById('root')).render(<Example />)
`

const expand = (file: string): string => readFileSync(file, 'utf8').replace(
  /^@import\s+["']([^"']+)["'];/gm,
  (_, path: string) => expand(path.startsWith('.') ? resolve(dirname(file), path) : 'packages/tokens/theme.css'),
)
const css = ['packages/ui/styles/components/toolbar.css', 'packages/ui/styles/components/native-select.css', 'packages/ui/styles/components/input.css'].map(expand).join('\n')

let js = ''
test.beforeAll(async () => {
  const bundle = await build({
    configFile:false, root:process.cwd(), logLevel:'error',
    resolve:{alias:workspaceAliases},
    plugins:[react(), {
      name:'toolbar-test-fixture',
      resolveId:id=>id===fixture?id:null,
      load:id=>id===fixture?markup:null,
    }],
    build:{write:false, rollupOptions:{input:fixture}, minify:false},
  })
  if (Array.isArray(bundle) || !('output' in bundle)) throw new Error('Unexpected output')
  const entry = bundle.output.find(file=>file.type==='chunk' && file.isEntry)
  if (!entry || entry.type !== 'chunk') throw new Error('Missing entry')
  js = entry.code
})

async function open(page: Page, query = '') {
  await page.route('http://wiui-toolbar.test/**', async route => {
    if (new URL(route.request().url()).pathname === '/bundle.js') {
      return route.fulfill({ contentType:'application/javascript', body:js })
    }
    return route.fulfill({ contentType:'text/html', body:'<!DOCTYPE html><html><head><style>'+css+'</style></head><body><div id="root"></div><script type="module" src="/bundle.js"></script></body></html>' })
  })
  await page.goto('http://wiui-toolbar.test/' + query)
  await expect(page.getByRole('toolbar', {name:'Tools'})).toBeVisible()
}

test('public compact toolbar CSS aligns groups, action sizes, and native keyboard slots while preserving RTL navigation',async({page})=>{
  for (const [query,arrow] of [['?theme=light','ArrowRight'],['?theme=dark&rtl=1','ArrowLeft']]) {
    await open(page,query)
    const root = page.getByRole('toolbar',{name:'Tools'})
    const a = root.getByRole('button',{name:'A',exact:true})
    const refresh = root.getByRole('button',{name:'Refresh'})
    const filter = root.getByRole('textbox',{name:'Search'})
    const metrics = await root.evaluate(el=>{
      const elements = Array.from(el.querySelectorAll('button,input,select'))
      const bounds = el.getBoundingClientRect()
      const end = el.querySelector('[data-align=end]')!.getBoundingClientRect()
      return { heights:elements.map(item=>item.getBoundingClientRect().height),
        endInset:getComputedStyle(el).direction==='rtl'?end.left-bounds.left:bounds.right-end.right }
    })
    expect(metrics.heights).toEqual([32,32,32,32,32])
    expect(Math.abs(metrics.endInset)).toBeLessThan(1)
    await expect(a).toHaveJSProperty('tabIndex',0)
    await expect(refresh).toHaveAttribute('tabindex','-1')
    await a.focus()
    await page.keyboard.press(arrow!)
    await expect(refresh).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#result')).toHaveText('Refresh')
    await refresh.hover()
    await expect(page.getByRole('tooltip')).toBeVisible()
    await filter.focus()
    await filter.fill('text')
    await page.keyboard.press('Home')
    await page.keyboard.press(arrow!)
    await expect(filter).toBeFocused()
    await expect(filter).toHaveValue('text')
    await page.locator('#group-frame').evaluate(el=>el.style.width='185px')
    const geometry = await root.evaluate(el=>({ client:el.clientWidth,scroll:el.scrollWidth,height:el.getBoundingClientRect().height }))
    expect(geometry.scroll).toBeLessThanOrEqual(geometry.client+1)
    expect(geometry.height).toBeGreaterThan(32)
  }
})

test('adaptive overflow remains keyboard reachable even when the primary action does not fit, with focus and disabled state intact', async ({page})=>{
  await open(page)
  const root = page.getByRole('toolbar',{name:'Adaptive'})
  const exportAction = root.getByRole('button',{name:'Export report'})
  await expect(exportAction).toBeVisible()
  await exportAction.focus()
  const frame = page.locator('#adaptive-frame')
  await frame.evaluate(el=>el.style.width='60px')
  const more = root.getByRole('button',{name:'More'})
  await expect(more).toBeVisible()
  await expect(more).toBeFocused()
  await expect(root.getByRole('button',{name:'Long primary action'})).toHaveCount(0)
  const geometry = await root.evaluate(el=>{
    const trigger=el.querySelector('[data-wii-toolbar-more]')!.getBoundingClientRect()
    const outer=el.getBoundingClientRect()
    return { inside:trigger.left>=outer.left-1 && trigger.right<=outer.right+1, scroll:el.scrollWidth, client:el.clientWidth }
  })
  expect(geometry.inside).toBe(true)
  expect(geometry.scroll).toBeLessThanOrEqual(geometry.client+1)
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menu')).toBeVisible()
  await expect(page.getByRole('menuitem',{name:'Unavailable'})).toHaveAttribute('aria-disabled','true')
  await expect(page.getByRole('menuitem',{name:'Loading'})).toHaveAttribute('aria-disabled','true')
  await page.getByRole('menuitem',{name:'Export report'}).click()
  await expect(page.locator('#result')).toHaveText('Export')
  await expect(more).toBeFocused()
  await frame.evaluate(el=>el.style.width='700px')
  await expect(exportAction).toBeVisible()
  await expect(root.getByRole('button',{name:'Long primary action'})).toBeFocused()
  await frame.evaluate(el=>el.style.width='84px')
  await expect(more).toBeFocused()
  await more.press('ArrowDown')
  await expect(page.getByRole('menu')).toBeVisible()
  await frame.evaluate(el=>el.style.width='700px')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(root.getByRole('button',{name:'Long primary action'})).toBeFocused()
})
