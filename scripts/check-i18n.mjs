import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const componentsDir = resolve(root, 'packages/ui/src/components')
const localesDir = resolve(root, 'packages/ui/src/locales')
const localeFiles = ['zh-CN.ts', 'en-US.ts', 'ja-JP.ts', 'ar-SA.ts']
const problems = []

function readCatalog(file) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  let object
  source.forEachChild(node => {
    if (!ts.isVariableStatement(node)) return
    for (const decl of node.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name)) continue
      let init = decl.initializer
      if (init && ts.isAsExpression(init)) init = init.expression
      if (init && ts.isObjectLiteralExpression(init)) object = init
    }
  })
  if (!object) throw new Error('Unable to locate catalog object in ' + file)
  const entries = new Map()
  for (const prop of object.properties) {
    if (!ts.isPropertyAssignment(prop)) continue
    const key = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name) ? prop.name.text : null
    const init = prop.initializer
    if (!key || !(ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init))) {
      problems.push(`locale: ${file} has an invalid entry`)
      continue
    }
    if (entries.has(key)) problems.push(`locale: duplicate phrase key "${key}"`)
    entries.set(key, init.text)
  }
  return entries
}

const catalogs = localeFiles.map(file => ({ file, entries: readCatalog(resolve(localesDir, file)) }))
const [zh, ...translations] = catalogs
const phraseCount = zh.entries.size
for (const catalog of translations) {
  for (const [key, value] of catalog.entries) {
    if (!zh.entries.has(key)) problems.push(`${catalog.file}: unknown key "${key}"`)
    if (!value.trim()) problems.push(`${catalog.file}: "${key}" is empty`)
    if (catalog.file !== 'ja-JP.ts' && /[\u4e00-\u9fff]/.test(value)) problems.push(`${catalog.file}: "${key}" contains CJK text`)
  }
  for (const key of zh.entries.keys()) if (!catalog.entries.has(key)) problems.push(`${catalog.file}: missing key "${key}"`)
}
for (const [key, value] of zh.entries) {
  if (!value.trim()) problems.push(`zh-CN.ts: "${key}" is empty`)
  if (/_(zero|one|two|few|many|other)$/.test(key)) continue
  const expected = new Set(value.match(/\{\d+\}/g) ?? [])
  for (const catalog of catalogs) {
    const actual = new Set((catalog.entries.get(key) ?? '').match(/\{\d+\}/g) ?? [])
    if (expected.size !== actual.size || [...expected].some(token => !actual.has(token))) {
      problems.push(`${catalog.file}: "${key}" placeholder mismatch`)
    }
  }
}

const cjk = /[\u4e00-\u9fff]/
const fullwidth = /[\u3000-\u303f\uff00-\uffef]/
for (const file of readdirSync(componentsDir).sort()) {
  if (!/\.(ts|tsx)$/.test(file) || file.endsWith('.d.ts') || file === 'locale.tsx') continue
  // ai-protocol.ts emits machine-readable diagnostics for replay debugging, not rendered UI copy.
  if (file === 'ai-protocol.ts') continue
  const path = resolve(componentsDir, file)
  const source = ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const record = (node, text) => {
    if (cjk.test(text) || fullwidth.test(text)) {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart())
      const snippet = text.replace(/\s+/g, ' ').trim().slice(0, 60)
      problems.push(`${file}:${line + 1} hard-coded UI text: ${snippet}`)
    }
  }
  const visit = node => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      record(node, node.text)
    } else if (ts.isTemplateExpression(node)) {
      record(node, node.head.text)
      for (const span of node.templateSpans) {
        if (ts.isStringLiteral(span.expression)) record(node, span.expression.text)
        record(node, span.literal.text)
      }
    } else if (ts.isJsxText(node)) {
      record(node, node.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

if (problems.length > 0) {
  console.error('i18n check failed:\n' + problems.join('\n'))
  process.exit(1)
}
console.log(`OK: ${phraseCount} phrases across 4 languages, no hard-coded Chinese UI literals in components.`)
