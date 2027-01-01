import assert from 'node:assert/strict'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import { resolve, extname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'
import { createServer, build } from 'vite'
import react from '@vitejs/plugin-react'
import { chromium } from '@playwright/test'
import { inferExamplesTypeContext } from './example-type-context.mjs'
import { workspaceAliases } from './workspace-source-aliases.mjs'

const rootDir = fileURLToPath(new URL('../', import.meta.url))
const playgroundDir = resolve(rootDir, 'apps/playground')
const manifest = JSON.parse(readFileSync(resolve(playgroundDir, 'src/api-manifest.json'), 'utf8'))
const catalog = JSON.parse(readFileSync(resolve(rootDir, 'COMPONENTS.json'), 'utf8'))

const { transformDemoPreviewSource } = await import(
  pathToFileURL(resolve(playgroundDir, 'preview-wrap-plugin.ts')).href
)
const { applyPropOverridesToCode } = await import(
  pathToFileURL(resolve(playgroundDir, 'src/browser/preview-code.ts')).href
)
const uiNamespace = await import(pathToFileURL(resolve(rootDir, 'packages/ui/dist/index.js')).href)
const uiExportNames = new Set(Object.keys(uiNamespace))

const FORBIDDEN_TOKENS = ['__wrapPreview', '__wii_raw_', 'preview-props-context']
const reportOnly = process.argv.includes('--report-only')
const noRender = process.argv.includes('--no-render')

function syntaxDiagnostics(code, fileName) {
  const sf = ts.createSourceFile(fileName, code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX)
  return sf.parseDiagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
}

function wrapSnippetAsFunctionBody(code) {
  const lines = code.split('\n')
  const out = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.startsWith('<') || line.trim().startsWith('<')) {
      // Insert ASI semicolon before top-level JSX lines only (column 0)
      if (line.startsWith('<')) {
        let prevIdx = i - 1
        while (prevIdx >= 0 && !lines[prevIdx].trim()) prevIdx--
        if (prevIdx >= 0) {
          const prev = lines[prevIdx].trimEnd()
          const lastCh = prev.slice(-1)
          if (!'{(;,'.includes(lastCh) && !prev.endsWith('=>')) {
            out[prevIdx] = lines[prevIdx] + ';'
          }
        }
      }
    }
    out.push(line)
  }
  const uiTags = new Set()
  for (const m of code.matchAll(/<([A-Z][A-Za-z0-9]*)(?=[\s/>])/g)) {
    if (uiExportNames.has(m[1])) uiTags.add(m[1])
  }
  for (const m of code.matchAll(/<([A-Z][A-Za-z0-9]*)\./g)) {
    if (uiExportNames.has(m[1])) uiTags.add(m[1])
  }
  const hooks = ['useState', 'useRef', 'useMemo', 'useEffect', 'useCallback', 'useId'].filter(h =>
    new RegExp(`\\b${h}\\s*\\(`).test(code),
  )
  const header = [
    "import * as React from 'react'",
    hooks.length ? `import { ${hooks.join(', ')} } from 'react'` : '',
    uiTags.size ? `import { ${[...uiTags].join(', ')} } from '@weimin96/wiui'` : '',
  ].filter(Boolean).join('\n')
  return `${header}\nfunction __SnippetBody() {\n${out.map(l => '  ' + l).join('\n')}\n  ;\n}\n`
}

function hasTopLevelImport(code) {
  const sf = ts.createSourceFile('snippet.tsx', code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX)
  return sf.statements.some(stmt => ts.isImportDeclaration(stmt))
}

// 1) AST plugin unit sanity on template literals containing fake imports
{
  const synthetic = [
    "import { Button, type ButtonProps } from '@weimin96/wiui'",
    "import type { DialogProps } from '@weimin96/wiui'",
    'const example = `import { Tooltip } from \'@weimin96/wiui\'`',
    'export const x = [Button, example]',
  ].join('\n')
  const transformed = transformDemoPreviewSource(synthetic, '/x/apps/playground/src/browser/demos-test.tsx')
  assert(transformed, 'AST transform should run on synthetic demo import')
  assert(transformed.includes('Button as __wii_raw_Button'), 'real Button import must be wrapped')
  assert(transformed.includes('type ButtonProps'), 'type specifier must stay type-only')
  assert(transformed.includes('import type { DialogProps }'), 'import type declaration must stay untouched')
  assert(transformed.includes("const example = `import { Tooltip } from '@weimin96/wiui'`"), 'template literal must never be rewritten')
}

const viteServer = await createServer({
  root: playgroundDir,
  configFile: false,
  envFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  plugins: [
    {
      name: 'wii-preview-props-bridge-test',
      enforce: 'pre',
      transform(code, id) {
        const out = transformDemoPreviewSource(code, id)
        return out ? { code: out, map: null } : null
      },
    },
    react(),
  ],
  resolve: {
    alias: workspaceAliases,
    dedupe: ['react', 'react-dom'],
  },
  ssr: { noExternal: ['@weimin96/wiui', '@weimin96/wiui-interaction', '@weimin96/wiui-tokens'] },
})

const records = []
let loadError = null
try {
  const loader = await viteServer.ssrLoadModule('/src/browser/demo-loader.ts')
  for (const entry of catalog.components) {
    const demo = await loader.loadDemoForComponent(entry.name)
    const variants = demo?.variants?.length ? demo.variants : [{ id: 'default', label: '默认' }]
    for (const variant of variants) {
      const code = demo ? String(demo.code(variant.id)) : ''
      records.push({ name: entry.name, variant: variant.id, demo, code, api: manifest.components.find(c => c.name === entry.name) })
    }
  }
} catch (error) {
  loadError = error
} finally {
  await viteServer.close()
}
if (loadError) throw loadError

console.log(`Loaded ${records.length} variants across ${new Set(records.map(r => r.name)).size} catalog items.`)

// 2) Static cleanliness & syntax checks across every variant code string
const leaks = []
const fakeInstalls = []
const internalPaths = []
const syntaxErrors = []
for (const rec of records) {
  for (const token of FORBIDDEN_TOKENS) {
    if (rec.code.includes(token)) leaks.push(`${rec.name}/${rec.variant}: ${token}`)
  }
  if (rec.code.includes('npx wii-ui add')) fakeInstalls.push(`${rec.name}/${rec.variant}`)
  if (/from\s*['"][^'"]*registry\/blocks/.test(rec.code)) internalPaths.push(`${rec.name}/${rec.variant}`)
  const toCheck = hasTopLevelImport(rec.code) ? rec.code : wrapSnippetAsFunctionBody(rec.code)
  const syntax = syntaxDiagnostics(toCheck, `${rec.name}-${rec.variant}.tsx`)
  if (syntax.length > 0) syntaxErrors.push(`${rec.name}/${rec.variant}: ${syntax.join('; ')}`)
}

assert.deepEqual(leaks, [], `Example code leaks internal wrapper symbols:\n${leaks.join('\n')}`)
assert.deepEqual(fakeInstalls, [], `Example code still uses fake CLI command:\n${fakeInstalls.join('\n')}`)
assert.deepEqual(internalPaths, [], `Example code imports repo-internal registry paths:\n${internalPaths.join('\n')}`)
assert.deepEqual(syntaxErrors, [], `Example code has TypeScript syntax errors:\n${syntaxErrors.join('\n')}`)

// 3) Semantic TypeScript compilation for module examples and self-contained JSX snippets
const cacheRoot = resolve(playgroundDir, 'node_modules/.cache/wii-example-check')
let consumerDir = resolve(rootDir, 'node_modules/.cache/wii-consumer-check')
try {
  rmSync(cacheRoot, { recursive: true, force: true })
  mkdirSync(resolve(cacheRoot, 'src/blocks'), { recursive: true })
  for (const file of readdirSync(resolve(rootDir, 'registry/blocks'))) {
    if (file.endsWith('.tsx')) {
      copyFileSync(resolve(rootDir, 'registry/blocks', file), resolve(cacheRoot, 'src/blocks', file))
    }
  }

  const tsFiles = []
  const fileOwners = new Map()
  let moduleCount = 0
  let fragmentCount = 0

  for (let i = 0; i < records.length; i++) {
    const rec = records[i]
    if (hasTopLevelImport(rec.code)) {
      moduleCount++
      const filePath = resolve(cacheRoot, 'src', `mod_${i}.tsx`)
      writeFileSync(filePath, rec.code, 'utf8')
      tsFiles.push(filePath)
      fileOwners.set(filePath, rec)
    } else {
      fragmentCount++
    }
  }

  const program = ts.createProgram(tsFiles, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    esModuleInterop: true,
    allowSyntheticDefaultImports: true,
    resolveJsonModule: true,
    noEmit: true,
    baseUrl: rootDir,
    paths: {
      '@weimin96/wiui': ['packages/ui/dist/index.d.ts'],
      '@weimin96/wiui-interaction': ['packages/interaction/dist/index.d.ts'],
    },
    typeRoots: [resolve(rootDir, 'node_modules/@types')],
    types: ['react', 'react-dom'],
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  })

  const diagnostics = ts.getPreEmitDiagnostics(program)
  const hardModuleErrors = []
  for (const diag of diagnostics) {
    if (!diag.file) continue
    const owner = fileOwners.get(diag.file.fileName)
    const label = owner ? `${owner.name}/${owner.variant}` : diag.file.fileName
    const line = diag.file.getLineAndCharacterOfPosition(diag.start ?? 0).line + 1
    const msg = `${label} (line ${line}): TS${diag.code} ${ts.flattenDiagnosticMessageText(diag.messageText, '\n')}`
    hardModuleErrors.push(msg)
  }

  console.log(`Standalone module examples (可运行示例 / Registry 模板) typechecked with tsc: ${moduleCount} (errors: ${hardModuleErrors.length})`)

  if (hardModuleErrors.length > 0) {
    console.error('Module example TS errors (first 40):\n' + hardModuleErrors.slice(0, 40).join('\n'))
  }

  // Context-inferred strict semantic check for all API snippets (API 片段)
  const snippetRecords = records.filter(rec => !hasTopLevelImport(rec.code))
  const snippetContextResults = inferExamplesTypeContext(
    snippetRecords.map(rec => ({ code: rec.code, name: rec.name })),
    { rootDir },
  )
  let contextInferredBindings = 0
  let externalFunctionPlaceholders = 0
  let externalComponentPlaceholders = 0
  const snippetSemanticErrors = []
  snippetContextResults.forEach((res, idx) => {
    const rec = snippetRecords[idx]
    contextInferredBindings += res.metadata.inferredVariableCount
    externalFunctionPlaceholders += res.metadata.externalFunctionCount
    externalComponentPlaceholders += res.metadata.externalComponentCount
    for (const d of res.diagnostics) {
      snippetSemanticErrors.push(`${rec.name}/${rec.variant} (line ${d.line}): TS${d.code} ${d.message}`)
    }
  })
  const snippetPassedCount = snippetContextResults.filter(res => res.passed).length
  const moduleErrorFiles = new Set(diagnostics.filter(d => d.file && fileOwners.has(d.file.fileName)).map(d => d.file.fileName))
  const moduleFilesPassed = moduleCount - moduleErrorFiles.size
  console.log(
    `API snippets context-inferred strict tsc: ${snippetPassedCount}/${fragmentCount} passed (context-inferred bindings ${contextInferredBindings}, external function placeholders ${externalFunctionPlaceholders}, external component placeholders ${externalComponentPlaceholders})`,
  )
  console.log(`Total variants passing strict tsc semantic check: ${moduleFilesPassed + snippetPassedCount}/${records.length}`)
  if (snippetSemanticErrors.length > 0) {
    console.error('API snippet context-inferred TS errors (first 40):\n' + snippetSemanticErrors.slice(0, 40).join('\n'))
  }

  // 4) Live prop -> code synchronization checks across all variants
  let patchedChangedCount = 0
  const patchedSyntaxErrors = []
  for (const rec of records) {
    const candidateProp = rec.api?.props.find(p => !p.name.startsWith('on') && (p.type === 'boolean' || p.enumOptions?.length))
    if (!candidateProp) continue
    const value = candidateProp.enumOptions?.length ? candidateProp.enumOptions[0] : true
    const candidates = []
    const targetMember = rec.api?.propTargetMember ?? (rec.api?.compoundMembers.includes('Root') ? 'Root' : rec.api?.compoundMembers.includes('Group') ? 'Group' : null)
    if (targetMember) candidates.push(`${rec.name}.${targetMember}`)
    if (rec.api?.compoundMembers.includes('Root')) candidates.push(`${rec.name}.Root`)
    candidates.push(rec.name)
    const patched = applyPropOverridesToCode(rec.code, { [candidateProp.name]: value }, candidates)
    if (patched !== rec.code) patchedChangedCount++
    const toCheck = hasTopLevelImport(patched) ? patched : wrapSnippetAsFunctionBody(patched)
    const syntax = syntaxDiagnostics(toCheck, `patched-${rec.name}.tsx`)
    if (syntax.length > 0 || FORBIDDEN_TOKENS.some(t => patched.includes(t))) {
      patchedSyntaxErrors.push(`${rec.name}/${rec.variant}: ${syntax.join('; ')}`)
    }
  }
  assert.deepEqual(patchedSyntaxErrors, [], `Patched example code invalid:\n${patchedSyntaxErrors.join('\n')}`)
  console.log(`Code sync patches modified ${patchedChangedCount} variant examples without syntax/internal-symbol errors.`)

  if (!reportOnly) {
    assert.deepEqual(hardModuleErrors, [], `Standalone module examples failed tsc (${hardModuleErrors.length})`)
    assert.deepEqual(snippetSemanticErrors, [], `API snippets failed context-inferred strict tsc (${snippetSemanticErrors.length})`)
  }

  // 5) Independent consumer TypeScript compile + Vite build + Chromium render of copied/patched code
  function wrapJsxOnlyFragment(code, exportName) {
    const tags = new Set()
    for (const m of code.matchAll(/<([A-Z][A-Za-z0-9]*)(?=[\s/>])/g)) {
      if (uiExportNames.has(m[1])) tags.add(m[1])
    }
    for (const m of code.matchAll(/<([A-Z][A-Za-z0-9]*)\./g)) {
      if (uiExportNames.has(m[1])) tags.add(m[1])
    }
    return `import { ${[...tags].join(', ')} } from '@weimin96/wiui'\n\nexport function ${exportName}() {\n  return (\n<>\n${code}\n</>\n  )\n}\n`
  }

  const exportedModuleCases = []
  for (let i = 0; i < records.length; i++) {
    const rec = records[i]
    if (!hasTopLevelImport(rec.code)) continue
    if (diagnostics.some(d => d.file?.fileName === resolve(cacheRoot, 'src', `mod_${i}.tsx`))) continue
    const sf = ts.createSourceFile(`mod_${i}.tsx`, rec.code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX)
    const exportFn = sf.statements.find(s => ts.isFunctionDeclaration(s) && s.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword) && s.name)
    if (exportFn && exportFn.name) exportedModuleCases.push({ rec, exportName: exportFn.name.text, code: rec.code })
  }

  if (!reportOnly && !noRender) {
    consumerDir = resolve(rootDir, 'node_modules/.cache/wii-consumer-check')
    rmSync(consumerDir, { recursive: true, force: true })
    mkdirSync(resolve(consumerDir, 'src/blocks'), { recursive: true })
    for (const file of readdirSync(resolve(rootDir, 'registry/blocks'))) {
      if (file.endsWith('.tsx')) {
        copyFileSync(resolve(rootDir, 'registry/blocks', file), resolve(consumerDir, 'src/blocks', file))
      }
    }
    mkdirSync(resolve(consumerDir, 'node_modules/@weimin96'), { recursive: true })
    symlinkSync(resolve(rootDir, 'node_modules/react'), resolve(consumerDir, 'node_modules/react'))
    symlinkSync(resolve(rootDir, 'node_modules/react-dom'), resolve(consumerDir, 'node_modules/react-dom'))
    symlinkSync(resolve(rootDir, 'packages/ui'), resolve(consumerDir, 'node_modules/@weimin96/wiui'))
    symlinkSync(resolve(playgroundDir, 'node_modules/lucide-react'), resolve(consumerDir, 'node_modules/lucide-react'))

    const consumerCaseFiles = []
    const caseSpecs = []

    // Dedicated live-prop-patched cases: FlipCard flipped=true and Button variant override
    const toModuleCode = rec =>
      hasTopLevelImport(rec.code) ? rec.code : wrapJsxOnlyFragment(rec.code, 'Example')

    const flipCandidates = records.filter(r => r.name === 'FlipCard')
    const flipRec = flipCandidates.find(r => !hasTopLevelImport(r.code)) ?? flipCandidates[0]
    assert(flipRec, 'Expected a FlipCard example')
    const flipCode = applyPropOverridesToCode(toModuleCode(flipRec), { flipped: true }, ['FlipCard', 'FlipCard.Root'])
    caseSpecs.push({ label: `FlipCard-${caseSpecs.length}`, code: flipCode, rec: flipRec })

    const buttonRec = records.find(r => r.name === 'Button' && r.variant === 'outline') ?? records.find(r => r.name === 'Button')
    assert(buttonRec, 'Expected a Button example')
    const variantProp = buttonRec.api?.props.find(p => p.name === 'variant' && p.enumOptions?.length)
    const targetVariant = String(variantProp?.enumOptions?.[1] ?? 'secondary')
    const buttonModuleCode = `import { useState } from 'react'\nimport { Button } from '@weimin96/wiui'\n${buttonRec.code.replace(/^function\s+\w+/, 'export function ConsumerBtn')}`
    const buttonCode = applyPropOverridesToCode(buttonModuleCode, { variant: targetVariant }, ['Button'])
    caseSpecs.push({ label: `Button-${caseSpecs.length}`, code: buttonCode, rec: buttonRec, expectedVariant: targetVariant })

    assert.equal(exportedModuleCases.length, moduleCount, 'Every standalone variant needs a renderable export')
    for (const item of exportedModuleCases) {
      caseSpecs.push({ ...item, label: item.rec.name + '/' + item.rec.variant })
    }

    const imports = []
    const components = []
    caseSpecs.forEach((spec, index) => {
      const filePath = resolve(consumerDir, 'src', `case${index}.tsx`)
      writeFileSync(filePath, spec.code, 'utf8')
      consumerCaseFiles.push(filePath)
      const sf = ts.createSourceFile(filePath, spec.code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
      const fn = sf.statements.find(s => ts.isFunctionDeclaration(s) &&
        s.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword))
      assert(fn?.name, `Missing consumer component: ${spec.label}`)
      const symbol = fn.modifiers.some(m => m.kind === ts.SyntaxKind.DefaultKeyword) ? 'default' : fn.name.text
      imports.push(`import { ${symbol} as Case${index} } from './case${index}'`)
      components.push('Case' + index)
    })

    writeFileSync(
      resolve(consumerDir, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, esModuleInterop: true, noEmit: true }, include: ['src'] }, null, 2),
    )
    writeFileSync(resolve(consumerDir, 'index.html'), '<!doctype html><html><head><meta charset="utf-8"><title>Consumer Check</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>')
    writeFileSync(
      resolve(consumerDir, 'src/main.tsx'),
      [
        "import * as React from 'react'",
        "import { createRoot } from 'react-dom/client'",
        "import { UIProvider } from '@weimin96/wiui'",
        "import '@weimin96/wiui/styles.css'",
        ...imports,
        `const cases = [${components.join(', ')}]`,
        'const Example = cases[Number(location.search.slice(1))]',
        "createRoot(document.getElementById('root')!).render(<UIProvider><section data-case><Example /></section></UIProvider>)",
      ].join('\n'),
      'utf8',
    )

    // 1. TypeScript semantic check of copied patched code in consumer project
    const consumerProgram = ts.createProgram([...consumerCaseFiles, resolve(consumerDir, 'src/main.tsx')], {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.ReactJSX,
      strict: true,
      skipLibCheck: true,
      esModuleInterop: true,
      noEmit: true,
      typeRoots: [resolve(rootDir, 'node_modules/@types')],
      types: ['react', 'react-dom'],
      lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
    })
    const consumerTsErrors = ts.getPreEmitDiagnostics(consumerProgram).map(d =>
      `${d.file ? d.file.fileName + ':' + (d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1) : ''} TS${d.code} ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`,
    )
    assert.deepEqual(consumerTsErrors, [], `Consumer copied code failed tsc:\n${consumerTsErrors.join('\n')}`)

    // 2. Bundle as an independent consumer Vite application (using package dist exports)
    await build({
      root: consumerDir,
      configFile: false,
      logLevel: 'error',
      esbuild: { jsx: 'automatic' },
      resolve: { dedupe: ['react', 'react-dom'] },
    })

    const distDir = resolve(consumerDir, 'dist')
    const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0])
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '')
      const filePath = resolve(distDir, rel)
      if (!filePath.startsWith(distDir) || !existsSync(filePath)) {
        res.statusCode = 404
        res.end('not found')
        return
      }
      res.setHeader('content-type', mime[extname(filePath)] ?? 'application/octet-stream')
      res.end(readFileSync(filePath))
    })
    await new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen))
    const port = server.address().port

    let browser
    try {
      browser = await chromium.launch({ args: ['--use-mock-keychain'] })
      const page = await browser.newPage()
      const pageErrors = []
      page.on('pageerror', err => pageErrors.push(err.message))
      // Use a fresh document per example so duplicate IDs and global handlers cannot mask a failed mount.
      for (const [index, spec] of caseSpecs.entries()) {
        await page.goto(`http://127.0.0.1:${port}/?${index}`)
        try {
          await page.locator('[data-case] > *').first().waitFor({ state: 'attached', timeout: 5000 })
          await page.evaluate(() => new Promise(resolve => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(resolve))))
          assert.deepEqual(pageErrors, [])
          if (spec.rec === flipRec && index === 0) {
            assert.equal(await page.locator('[data-wii-flip-card]').first().getAttribute('aria-pressed'), 'true')
          }
          if (spec.expectedVariant) {
            await page.locator(`.wii-button[data-variant="${spec.expectedVariant}"]`).first().waitFor()
          }
        } catch (error) {
          throw new Error(`${spec.label} failed to render: ${pageErrors.join('; ')}`, { cause: error })
        }
      }
      console.log(`Consumer tsc + Vite + Chromium passed: ${moduleCount} standalone variants and 2 live edits`)
    } finally {
      await browser?.close()
      await new Promise(resolveClose => server.close(resolveClose))
      rmSync(consumerDir, { recursive: true, force: true })
    }
  }
} finally {
  rmSync(cacheRoot, { recursive: true, force: true })
  rmSync(consumerDir, { recursive: true, force: true })
}
