import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const componentsDir = resolve(root, 'packages/ui/src/components')
const localeFile = resolve(componentsDir, 'locale.tsx')

const problems = []
const localeSource = ts.createSourceFile(
  localeFile,
  readFileSync(localeFile, 'utf8'),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
)

let phrasesObject
localeSource.forEachChild(node => {
  if (
    ts.isVariableStatement(node) &&
    node.declarationList.declarations.some(
      decl => ts.isIdentifier(decl.name) && decl.name.text === 'phrases',
    )
  ) {
    const decl = node.declarationList.declarations[0]
    const init = decl.initializer
    if (init && ts.isAsExpression(init)) phrasesObject = init.expression
    if (init && ts.isObjectLiteralExpression(init)) phrasesObject = init
  }
})
if (!phrasesObject || !ts.isObjectLiteralExpression(phrasesObject)) {
  console.error('Unable to locate the phrases catalog in locale.tsx')
  process.exit(1)
}

const seenKeys = new Set()
let phraseCount = 0
for (const prop of phrasesObject.properties) {
  if (!ts.isPropertyAssignment(prop)) continue
  const key = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name) ? prop.name.text : null
  if (!key) continue
  if (seenKeys.has(key)) problems.push(`locale: duplicate phrase key "${key}"`)
  seenKeys.add(key)
  phraseCount++
  const init = prop.initializer
  if (!ts.isArrayLiteralExpression(init) || init.elements.length !== 4) {
    problems.push(`locale: "${key}" must be a 4-language tuple [zh, en, ja, ar]`)
    continue
  }
  const values = init.elements.map(element =>
    ts.isStringLiteral(element) || ts.isNoSubstitutionTemplateLiteral(element) ? element.text : null,
  )
  if (values.some(value => value === null)) {
    problems.push(`locale: "${key}" contains a non-literal entry`)
    continue
  }
  if (values.some(value => value.trim().length === 0)) {
    problems.push(`locale: "${key}" has an empty translation`)
  }
  const isPluralVariant = /_(zero|one|two|few|many|other)$/.test(key)
  const [, en, , ar] = values
  if (/[\u4e00-\u9fff]/.test(en)) problems.push(`locale: en translation "${key}" still contains CJK text`)
  if (/[\u4e00-\u9fff]/.test(ar)) problems.push(`locale: ar translation "${key}" still contains CJK text`)
  if (!isPluralVariant) {
    for (let i = 0; i < 4; i++) {
      const expected = new Set(values[0].match(/\{\d+\}/g) ?? [])
      const actual = new Set(values[i].match(/\{\d+\}/g) ?? [])
      if (expected.size !== actual.size || [...expected].some(token => !actual.has(token))) {
        problems.push(`locale: "${key}" placeholder mismatch in language index ${i}`)
      }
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
