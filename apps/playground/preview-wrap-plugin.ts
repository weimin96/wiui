import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import ts from 'typescript'
import type { Plugin } from 'vite'

const DEMO_PATH_RE = /\/apps\/playground\/src\/browser\/demos-[^/]+\.tsx$/
const HELPER_IMPORT = "import { __wrapPreview } from './preview-props-context.js'"

function loadTargetMembers(): Map<string, string | null> {
  const candidates: string[] = []
  candidates.push(resolve(process.cwd(), 'src/api-manifest.json'))
  candidates.push(resolve(process.cwd(), 'apps/playground/src/api-manifest.json'))
  const found = candidates.find(candidate => existsSync(candidate))
  if (!found) return new Map()
  const manifestData = JSON.parse(readFileSync(found, 'utf8')) as {
    components: Array<{ name: string; propTargetMember?: string | null }>
  }
  return new Map(manifestData.components.map(entry => [entry.name, entry.propTargetMember ?? null]))
}

const targetMemberByName = loadTargetMembers()

/**
 * Playground-only transform: wraps real top-level `ImportDeclaration` nodes from `@weimin96/wiui`
 * so the live prop editor can inject overrides without touching `@weimin96/wiui` production code.
 *
 * Uses TypeScript AST spans instead of regex so `import ...` text inside example code strings,
 * template literals or comments is never rewritten.
 */
export function transformDemoPreviewSource(code: string, id: string): string | null {
  const cleanId = id.split('?')[0]!.replace(/\\/g, '/')
  if (!DEMO_PATH_RE.test(cleanId)) return null
  if (!code.includes('@weimin96/wiui')) return null

  const sourceFile = ts.createSourceFile(cleanId, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const replacements: Array<{ start: number; end: number; text: string }> = []
  let wrappedCount = 0

  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement)) continue
    if (!ts.isStringLiteral(statement.moduleSpecifier) || statement.moduleSpecifier.text !== '@weimin96/wiui') continue

    const clause = statement.importClause
    if (!clause || clause.isTypeOnly) continue

    const bindings: string[] = []
    if (clause.name) bindings.push(clause.name.text)

    const wrapLines: string[] = []
    if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings)) {
      bindings.push(clause.namedBindings.getText(sourceFile))
    } else if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
      const specifiers: string[] = []
      for (const spec of clause.namedBindings.elements) {
        if (spec.isTypeOnly) {
          specifiers.push(spec.getText(sourceFile))
          continue
        }
        const importedName = spec.propertyName ? spec.propertyName.text : spec.name.text
        const localName = spec.name.text
        const rawAlias = `__wii_raw_${localName}`
        specifiers.push(`${importedName} as ${rawAlias}`)
        const targetMember = targetMemberByName.get(importedName) ?? null
        wrapLines.push(
          targetMember
            ? `const ${localName} = __wrapPreview(${rawAlias}, ${JSON.stringify(importedName)}, ${JSON.stringify(targetMember)})`
            : `const ${localName} = __wrapPreview(${rawAlias}, ${JSON.stringify(importedName)})`,
        )
      }
      if (specifiers.length > 0) bindings.push(`{ ${specifiers.join(', ')} }`)
    }

    if (wrapLines.length === 0) continue
    wrappedCount += wrapLines.length
    const replacement = `import ${bindings.join(', ')} from '@weimin96/wiui'\n${wrapLines.join('\n')}`
    replacements.push({
      start: statement.getStart(sourceFile),
      end: statement.end,
      text: replacement,
    })
  }

  if (wrappedCount === 0) return null

  let transformed = code
  for (let i = replacements.length - 1; i >= 0; i--) {
    const item = replacements[i]!
    transformed = transformed.slice(0, item.start) + item.text + transformed.slice(item.end)
  }

  return `${HELPER_IMPORT}\n${transformed}`
}

export function wiiPreviewPropsPlugin(): Plugin {
  return {
    name: 'wii-preview-props-bridge',
    enforce: 'pre',
    transform(code, id) {
      const result = transformDemoPreviewSource(code, id)
      if (result === null) return null
      return { code: result, map: null }
    },
  }
}
