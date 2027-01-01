/* global document, getComputedStyle */
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, mkdirSync, readdirSync, readFile, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'

const root = fileURLToPath(new URL('../', import.meta.url))

function run(cmd, args, cwd) {
  return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

function measureAssets(distDir) {
  const assetsDir = join(distDir, 'assets')
  const files = readdirSync(assetsDir)
  let jsRaw = 0
  let jsGzip = 0
  let cssRaw = 0
  let cssGzip = 0
  for (const file of files) {
    const buf = readFileSync(join(assetsDir, file))
    const gz = gzipSync(buf).length
    if (file.endsWith('.js')) {
      jsRaw += buf.length
      jsGzip += gz
    } else if (file.endsWith('.css')) {
      cssRaw += buf.length
      cssGzip += gz
    }
  }
  return { jsRaw, jsGzip, cssRaw, cssGzip }
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // retry until server is ready
    }
    await new Promise(r => setTimeout(r, 150))
  }
  throw new Error(`Timed out waiting for ${url}`)
}

const tempRoot = mkdtempSync(join(tmpdir(), 'wii-consumer-'))
const tarballsDir = join(tempRoot, 'tarballs')
const appDir = join(tempRoot, 'app')
mkdirSync(tarballsDir, { recursive: true })
mkdirSync(join(appDir, 'src'), { recursive: true })

try {
  run('pnpm', ['--filter', '@weimin96/wiui-interaction', 'build'], root)
  run('pnpm', ['--filter', '@weimin96/wiui', 'build'], root)
  run('pnpm', ['--filter', '@weimin96/wiui-tokens', 'pack', '--pack-destination', tarballsDir], root)
  run('pnpm', ['--filter', '@weimin96/wiui-interaction', 'pack', '--pack-destination', tarballsDir], root)
  run('pnpm', ['--filter', '@weimin96/wiui', 'pack', '--pack-destination', tarballsDir], root)

  const tarballs = readdirSync(tarballsDir)
  const tokensTgz = tarballs.find(f => f.startsWith('weimin96-wiui-tokens-') && f.endsWith('.tgz'))
  const interactionTgz = tarballs.find(f => f.startsWith('weimin96-wiui-interaction-') && f.endsWith('.tgz'))
  const uiTgz = tarballs.find(f => /^weimin96-wiui-\d+\.\d+\.\d+(?:[-+].+)?\.tgz$/.test(f))
  assert(tokensTgz && interactionTgz && uiTgz, `Missing packed tarballs: ${tarballs.join(', ')}`)

  const uiTarList = run('tar', ['-tzf', join(tarballsDir, uiTgz)], tempRoot).trim().split('\n')
  assert(!uiTarList.some(entry => entry.includes('/src/')), `Tarball leaked src/: ${uiTarList.join(', ')}`)
  assert(uiTarList.some(entry => entry.endsWith('/dist/index.js')), 'Tarball missing dist/index.js')
  assert(uiTarList.some(entry => entry.endsWith('/dist/index.d.ts')), 'Tarball missing dist/index.d.ts')
  assert(uiTarList.some(entry => entry.endsWith('/styles.css')), 'Tarball missing styles.css')

  const tokensTgzPath = join(tarballsDir, tokensTgz)
  const interactionTgzPath = join(tarballsDir, interactionTgz)
  const uiTgzPath = join(tarballsDir, uiTgz)

  writeFileSync(
    join(appDir, 'package.json'),
    JSON.stringify(
      {
        name: 'wii-blank-consumer',
        version: '0.0.0',
        private: true,
        type: 'module',
        scripts: {
          typecheck: 'tsc --noEmit',
          build: 'vite build',
          preview: 'vite preview --host 127.0.0.1 --port 4174 --strictPort',
        },
        dependencies: {
          '@weimin96/wiui-tokens': `file:${tokensTgzPath}`,
          '@weimin96/wiui': `file:${uiTgzPath}`,
          react: '^19.3.1',
          'react-dom': '^19.3.1',
        },
        devDependencies: {
          '@types/react': '^19.3.4',
          '@types/react-dom': '^19.3.0',
          '@vitejs/plugin-react': '^5.2.0',
          typescript: '^5.9.3',
          vite: '^7.3.8',
        },
      },
      null,
      2,
    ),
  )

  writeFileSync(
    join(appDir, 'pnpm-workspace.yaml'),
    `overrides:\n  "@weimin96/wiui-tokens": ${JSON.stringify(`file:${tokensTgzPath}`)}\n  "@weimin96/wiui-interaction": ${JSON.stringify(`file:${interactionTgzPath}`)}\nallowBuilds:\n  esbuild: true\n`,
  )

  writeFileSync(
    join(appDir, 'vite.config.ts'),
    `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
`,
  )

  writeFileSync(
    join(appDir, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
        },
        include: ['src'],
      },
      null,
      2,
    ),
  )

  writeFileSync(
    join(appDir, 'index.html'),
    `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Blank Consumer</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
  )

  // Step 1: Install dependencies in blank consumer
  run('pnpm', ['install', '--prefer-offline'], appDir)

  // Step 2: Verify single React & React DOM instance (no duplicate React)
  const reactCheck = run(
    'node',
    [
      '-e',
      `
      import { createRequire } from 'node:module'
      const fromApp = createRequire(${JSON.stringify(join(appDir, 'package.json'))})
      const fromUi = createRequire(${JSON.stringify(join(appDir, 'node_modules/@weimin96/wiui/package.json'))})
      const appReact = fromApp.resolve('react')
      const uiReact = fromUi.resolve('react')
      const appReactDom = fromApp.resolve('react-dom')
      const uiReactDom = fromUi.resolve('react-dom')
      console.log(JSON.stringify({ appReact, uiReact, appReactDom, uiReactDom }))
      `,
    ],
    appDir,
  )
  const resolved = JSON.parse(reactCheck)
  assert.equal(resolved.appReact, resolved.uiReact, 'Duplicate react resolved')
  assert.equal(resolved.appReactDom, resolved.uiReactDom, 'Duplicate react-dom resolved')

  // Step 3: Measure blank React 19 baseline build (without @weimin96/wiui)
  writeFileSync(
    join(appDir, 'src/main.tsx'),
    `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main>
      <h1 id="host-heading">宿主标题</h1>
    </main>
  </StrictMode>,
)
`,
  )
  run('pnpm', ['build'], appDir)
  const baseline = measureAssets(join(appDir, 'dist'))

  // Step 4: Build & typecheck consumer using @weimin96/wiui and @weimin96/wiui/styles.css
  writeFileSync(
    join(appDir, 'src/main.tsx'),
    `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { UIPortal, UIProvider } from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main>
      <h1 id="host-heading">宿主标题</h1>
      <UIProvider theme="dark" density="compact" motion="reduced">
        <section id="wii-region">
          <span>消费端区域</span>
          <UIPortal target={document.body}>
            <div id="wii-portal">跨 DOM 浮层</div>
          </UIPortal>
        </section>
      </UIProvider>
    </main>
  </StrictMode>,
)
`,
  )

  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)
  const withWii = measureAssets(join(appDir, 'dist'))

  // Verify no global CSS reset in built CSS
  const builtCssFile = readdirSync(join(appDir, 'dist/assets')).find(f => f.endsWith('.css'))
  assert(builtCssFile, 'Consumer build missing CSS asset')
  const builtCss = readFileSync(join(appDir, 'dist/assets', builtCssFile), 'utf8')
  assert(!/(^|[},])\s*(\*|html|body|h1|button)\s*\{/i.test(builtCss), `Unexpected global CSS reset in ${builtCssFile}`)

  // Step 5: Verify runtime behavior & no global reset in Chromium
  const server = spawn('pnpm', ['preview'], { cwd: appDir, stdio: 'ignore' })
  try {
    await waitForServer('http://127.0.0.1:4174')
    const browser = await chromium.launch({ args: ['--use-mock-keychain'] })
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', err => errors.push(err.message))
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(msg.text())
      })

      await page.goto('http://127.0.0.1:4174')

      const runtime = await page.evaluate(() => {
        const heading = document.getElementById('host-heading')
        const region = document.getElementById('wii-region')?.closest('[data-wii]')
        const portal = document.getElementById('wii-portal')?.closest('[data-wii]')
        const headingStyle = heading ? getComputedStyle(heading) : null
        const regionStyle = region ? getComputedStyle(region) : null
        return {
          headingMarginTop: headingStyle ? parseFloat(headingStyle.marginTop) : 0,
          headingFontSize: headingStyle ? parseFloat(headingStyle.fontSize) : 0,
          regionTheme: region?.getAttribute('data-wii-theme'),
          regionDensity: region?.getAttribute('data-wii-density'),
          regionControl: regionStyle?.getPropertyValue('--wii-control').trim(),
          regionDuration: regionStyle?.getPropertyValue('--wii-duration').trim(),
          regionColorScheme: regionStyle?.colorScheme,
          portalTheme: portal?.getAttribute('data-wii-theme'),
          portalDensity: portal?.getAttribute('data-wii-density'),
          portalMotion: portal?.getAttribute('data-wii-motion'),
        }
      })

      assert.equal(errors.length, 0, `Runtime errors: ${errors.join('; ')}`)
      assert(runtime.headingMarginTop > 0, `Global reset detected: h1 marginTop=${runtime.headingMarginTop}`)
      assert(runtime.headingFontSize >= 24, `Global reset detected: h1 fontSize=${runtime.headingFontSize}`)
      assert.equal(runtime.regionTheme, 'dark')
      assert.equal(runtime.regionDensity, 'compact')
      assert.equal(runtime.regionControl, '1.75rem')
      assert.equal(runtime.regionDuration, '0ms')
      assert.equal(runtime.regionColorScheme, 'dark')
      assert.equal(runtime.portalTheme, 'dark')
      assert.equal(runtime.portalDensity, 'compact')
      assert.equal(runtime.portalMotion, 'reduced')
    } finally {
      await browser.close()
    }
  } finally {
    server.kill('SIGTERM')
  }

  const deltaJsRaw = withWii.jsRaw - baseline.jsRaw
  const deltaJsGzip = withWii.jsGzip - baseline.jsGzip
  const deltaCssRaw = withWii.cssRaw - baseline.cssRaw
  const deltaCssGzip = withWii.cssGzip - baseline.cssGzip

  // Step 6: Also verify real component bundle (Button + Dialog + DataTable) in blank consumer
  writeFileSync(
    join(appDir, 'src/main.tsx'),
    `import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, DataTable, Dialog, UIProvider } from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

function ConsumerApp() {
  const [open, setOpen] = useState(false)
  return (
    <UIProvider theme="light">
      <Dialog.Root open={open} onOpenChange={next => setOpen(next)}>
        <Dialog.Trigger><Button variant="primary">新建</Button></Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header><Dialog.Title>新建条目</Dialog.Title></Dialog.Header>
          <Dialog.Body>表单内容</Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
      <DataTable
        rows={[{ id: '1', name: '数据源 A' }]}
        columns={[{ id: 'name', header: '名称', cell: r => r.name }]}
        getRowKey={r => r.id}
      />
    </UIProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><ConsumerApp /></StrictMode>)
`,
  )
  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)
  const withComponents = measureAssets(join(appDir, 'dist'))

  // Exercise the split entry points without host styles or a global box-sizing reset.
  const main = join(appDir, 'src/main.tsx')
  writeFileSync(main, readFileSync(main, 'utf8')
    .replace("import '@weimin96/wiui/styles.css'", "import '@weimin96/wiui/styles/base.css'\nimport '@weimin96/wiui/styles/data.css'")
    .replace("columns={[{ id: 'name', header: '名称', cell: r => r.name }]}",
      "columns={Array.from('abcdefg', id => ({ id, header: id, width: 180, pinned: id < 'c' ? 'left' : undefined, cell: (r: { name: string }) => r.name }))}"))
  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)
  const splitServer = spawn('pnpm', ['preview'], { cwd: appDir, stdio: 'ignore' })
  try {
    await waitForServer('http://127.0.0.1:4174')
    const browser = await chromium.launch({ args: ['--use-mock-keychain'] })
    try {
      const page = await browser.newPage({ viewport: { width: 640, height: 800 } })
      await page.goto('http://127.0.0.1:4174')
      const scroll = page.locator('.wii-datatable-scroll')
      await scroll.evaluate(el => { el.scrollLeft = el.scrollWidth })
      const boxes = await scroll.locator('th[data-pinned]').evaluateAll(cells =>
        cells.map(cell => cell.getBoundingClientRect().toJSON()))
      assert.equal(boxes.length, 3)
      assert(boxes.slice(1).every((box, i) => Math.abs(box.left - boxes[i].right) < 1))
      assert.equal(await scroll.evaluate(el => getComputedStyle(el).overflowX), 'auto')
      assert.equal(await page.locator('.wii-button').first().evaluate(el => getComputedStyle(el).display), 'inline-flex')
      await page.setViewportSize({ width: 390, height: 780 })
      await scroll.locator('th').first().waitFor()
      await page.waitForFunction(() => document.querySelector('.wii-datatable-scroll[data-unpinned]'))
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))
    } finally {
      await browser.close()
    }
  } finally {
    splitServer.kill('SIGTERM')
  }

  // Step 7: Component subpath entry + component CSS + explicit locale bundle.
  writeFileSync(
    main,
    `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { UIProvider } from '@weimin96/wiui'
import { Button } from '@weimin96/wiui/button'
import { enUS } from '@weimin96/wiui/locale/en-US'
import '@weimin96/wiui/styles/button.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UIProvider locale="en-US" messages={enUS}>
      <Button variant="primary">Create</Button>
    </UIProvider>
  </StrictMode>,
)
`,
  )
  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)
  const subpathSize = measureAssets(join(appDir, 'dist'))
  const subpathCssFile = readdirSync(join(appDir, 'dist/assets')).find(f => f.endsWith('.css'))
  assert(subpathCssFile, 'Subpath consumer build missing CSS asset')
  const subpathCss = readFileSync(join(appDir, 'dist/assets', subpathCssFile), 'utf8')
  assert(subpathCss.includes('.wii-button'), 'Component CSS is missing Button rules')
  assert(!subpathCss.includes('.wii-datatable'), 'Component CSS unexpectedly includes DataTable rules')

  // Step 8: Compare computed styles of representative components using the
  // full stylesheet versus only their own component-level CSS entry.
  const styleScenarios = [
    {
      id: 'progress-ring',
      name: 'ProgressRing',
      base: true,
      jsx: '<><ProgressRing value={45} size={24} thickness={2.5} label="Download" showValue={false} /><ProgressRing indeterminate size={24} thickness={2.5} label="Pending" showValue={false} /></>',
      checks: [
        { selector: '#sc-progress-ring [aria-label="Download"] .wii-progress-ring-track', props: ['stroke', 'strokeWidth'] },
        { selector: '#sc-progress-ring [aria-label="Download"] .wii-progress-ring-value', props: ['stroke', 'strokeWidth', 'strokeDasharray'] },
        { selector: '#sc-progress-ring [aria-label="Pending"] .wii-progress-ring-value', props: ['stroke', 'animationName'] },
      ],
    },
    {
      id: 'button',
      name: 'Button',
      jsx: '<Button variant="primary">Save</Button>',
      checks: [
        { selector: '#sc-button .wii-button', props: ['display', 'backgroundColor', 'color', 'height', 'borderRadius', 'fontSize', 'paddingLeft'] },
      ],
    },
    {
      id: 'async-button',
      name: 'AsyncButton',
      jsx: '<AsyncButton variant="primary" action={async () => {}}>Save</AsyncButton>',
      checks: [
        { selector: '#sc-async-button .wii-async-button', props: ['display', 'backgroundColor', 'color', 'height', 'borderRadius', 'fontSize', 'paddingLeft'] },
      ],
    },
    {
      id: 'chat-composer',
      name: 'ChatComposer',
      jsx: '<ChatComposer onSend={() => {}} />',
      checks: [
        { selector: '#sc-chat-composer .wii-chat-composer', props: ['display', 'backgroundColor', 'borderRadius', 'borderTopColor'] },
        { selector: '#sc-chat-composer .wii-chat-composer-actions .wii-button', props: ['display', 'backgroundColor', 'color', 'height', 'borderRadius', 'fontSize'] },
      ],
    },
    {
      id: 'dialog',
      name: 'Dialog',
      jsx: '<Dialog.Root open onOpenChange={() => {}}><Dialog.Content><Dialog.Header><Dialog.Title>Title</Dialog.Title></Dialog.Header><Dialog.Body>Dialog body</Dialog.Body></Dialog.Content></Dialog.Root>',
      checks: [
        { selector: '.wii-dialog', props: ['display', 'backgroundColor', 'color', 'borderRadius', 'boxShadow', 'padding'] },
      ],
    },
    {
      id: 'select',
      name: 'Select',
      jsx: `<Select aria-label="Fruit" defaultValue="apple" options={[{ value: 'apple', label: 'Apple' }, { value: 'banana', label: 'Banana' }]} />`,
      checks: [
        { selector: '#sc-select .wii-select-trigger', props: ['display', 'backgroundColor', 'color', 'height', 'borderRadius', 'borderTopColor', 'fontSize', 'paddingLeft'] },
      ],
    },
    {
      id: 'native-select',
      name: 'NativeSelect',
      jsx: '<NativeSelect aria-label="Fruit" size="sm" defaultValue="apple"><option value="apple">Apple</option><option value="banana">Banana</option></NativeSelect>',
      checks: [
        { selector: '#sc-native-select .wii-native-select', props: ['display', 'backgroundColor', 'color', 'height', 'borderRadius', 'borderTopColor', 'fontSize', 'paddingLeft', 'appearance'] },
      ],
    },
    {
      id: 'data-table',
      name: 'DataTable',
      jsx: `<DataTable rows={[{ id: '1', name: 'Alpha' }, { id: '2', name: 'Beta' }]} columns={[{ id: 'name', header: 'Name', cell: (row: { name: string }) => row.name }]} getRowKey={row => row.id} />`,
      checks: [
        { selector: '#sc-data-table .wii-datatable', props: ['display', 'backgroundColor', 'borderRadius', 'borderTopColor', 'fontSize'] },
        { selector: '#sc-data-table .wii-datatable-scroll', props: ['overflowX', 'borderBottomWidth', 'borderBottomColor'] },
      ],
    },
    {
      id: 'workspace',
      name: 'Workspace',
      jsx: '<Workspace header={<div>Header</div>} sidebar={<div>Sidebar</div>} inspector={<div>Inspector</div>} statusBar={<div>Ready</div>}><div>Main</div></Workspace>',
      checks: [
        { selector: '#sc-workspace .wii-workspace', props: ['display', 'backgroundColor', 'color', 'borderRadius', 'borderTopColor', 'fontSize'] },
      ],
    },
  ]

  const styleMime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' }
  const styleServer = createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname)
    const file = join(appDir, 'dist', pathname === '/' ? 'index.html' : pathname.slice(1))
    readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404)
        res.end('Not found')
        return
      }
      res.writeHead(200, { 'content-type': styleMime[extname(file)] ?? 'application/octet-stream' })
      res.end(data)
    })
  })
  await new Promise(resolveServer => styleServer.listen(4180, '127.0.0.1', resolveServer))

  const styleBrowser = await chromium.launch({ args: ['--use-mock-keychain'] })
  async function measureStyles(scenarios, source) {
    writeFileSync(main, source)
    run('pnpm', ['build'], appDir)
    const page = await styleBrowser.newPage({ viewport: { width: 900, height: 800 } })
    try {
      await page.goto('http://127.0.0.1:4180/', { waitUntil: 'networkidle' })
      const result = {}
      for (const scenario of scenarios) {
        for (const check of scenario.checks) {
          const locator = page.locator(check.selector).first()
          await locator.waitFor({ state: 'attached' })
          result[`${scenario.id}|${check.selector}`] = await locator.evaluate((element, props) => {
            const computed = getComputedStyle(element)
            return Object.fromEntries(props.map(prop => [prop, computed[prop]]))
          }, check.props)
        }
      }
      return result
    } finally {
      await page.close()
    }
  }

  const fullStyleSource = `
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AsyncButton, Button, ChatComposer, DataTable, Dialog, NativeSelect, ProgressRing, Select, UIProvider, Workspace } from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

function App() {
  return (
    <UIProvider theme="light" density="default">
      ${styleScenarios.map(scenario => `<div id="sc-${scenario.id}" style={{ width: '520px', padding: '8px' }}>${scenario.jsx}</div>`).join('\n      ')}
    </UIProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
`
  let fullStyles
  try {
    fullStyles = await measureStyles(styleScenarios, fullStyleSource)
    for (const scenario of styleScenarios) {
      const individualSource = `
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { UIProvider } from '@weimin96/wiui'
import { ${scenario.name} } from '@weimin96/wiui/${scenario.id}'
import '@weimin96/wiui/styles/${scenario.id}.css'

function App() {
  return (
    <UIProvider theme="light" density="default">
      <div id="sc-${scenario.id}" style={{ width: '520px', padding: '8px' }}>${scenario.jsx}</div>
    </UIProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
`
      const individualStyles = await measureStyles([scenario], individualSource)
      for (const [key, expected] of Object.entries(individualStyles)) {
        assert.deepEqual(
          fullStyles[key],
          expected,
          `${scenario.name} component CSS mismatch for ${key}: expected ${JSON.stringify(expected)} from its own CSS entry, full stylesheet gives ${JSON.stringify(fullStyles[key])}`,
        )
      }
      if (scenario.base) {
        const baseSource = individualSource.replace(`styles/${scenario.id}.css`, 'styles/base.css')
        const baseStyles = await measureStyles([scenario], baseSource)
        assert.deepEqual(baseStyles, individualStyles, `${scenario.name} base/component stylesheet geometry or color mismatch`)
        for (const [key, computed] of Object.entries(baseStyles)) {
          if ('stroke' in computed) assert.notEqual(computed.stroke, 'none', `Invisible SVG stroke: ${key}`)
          if ('strokeWidth' in computed) assert(parseFloat(computed.strokeWidth) > 0, `Invisible SVG stroke width: ${key}`)
          if ('animationName' in computed) assert.equal(computed.animationName, 'wii-ring-spin')
        }
        const ringStyles = Object.values(baseStyles).filter(value => 'stroke' in value)
        assert.notEqual(ringStyles[0]?.stroke, ringStyles[1]?.stroke, 'ProgressRing value and track are indistinguishable')
      }
    }
  } finally {
    await styleBrowser.close()
    styleServer.close()
  }

  console.log('Consumer tarball verification PASSED:')
  console.log(
    JSON.stringify(
      {
        tarballs: { tokens: tokensTgz, ui: uiTgz },
        singleReact: true,
        noGlobalReset: true,
        baseline,
        withWii,
        delta: {
          jsRaw: deltaJsRaw,
          jsGzip: deltaJsGzip,
          cssRaw: deltaCssRaw,
          cssGzip: deltaCssGzip,
        },
        withComponentsDelta: {
          jsRaw: withComponents.jsRaw - baseline.jsRaw,
          jsGzip: withComponents.jsGzip - baseline.jsGzip,
          cssRaw: withComponents.cssRaw - baseline.cssRaw,
          cssGzip: withComponents.cssGzip - baseline.cssGzip,
        },
        withSubpathEntry: {
          exports: ['@weimin96/wiui/button', '@weimin96/wiui/styles/button.css', '@weimin96/wiui/locale/en-US'],
          ...subpathSize,
        },
      },
      null,
      2,
    ),
  )
} finally {
  rmSync(resolve(tempRoot), { recursive: true, force: true })
}
