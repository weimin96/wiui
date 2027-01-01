import catalogData from '../../../../COMPONENTS.json'

export type DemoCodeKind = 'example' | 'registry' | 'snippet'

const KNOWN_UI_NAMES = new Set(
  (catalogData as { components: Array<{ name: string }> }).components.map(entry => entry.name),
)
const COMMON_REACT_HOOKS = [
  'useState',
  'useRef',
  'useMemo',
  'useEffect',
  'useCallback',
  'useId',
  'useReducer',
  'useLayoutEffect',
]

export type PreparedDemoCode = {
  kind: DemoCodeKind
  code: string
}

const HAS_COMPONENT_FN_RE = /\bexport\s+(?:default\s+)?(?:async\s+)?function\s+\w+|\bfunction\s+[A-Z]\w*\s*\(/

function splitTopLevelSections(code: string): {
  imports: string[]
  types: string[]
  body: string[]
} {
  const lines = code.replace(/\r\n/g, '\n').split('\n')
  const imports: string[] = []
  const types: string[] = []
  const body: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]!
    const trimmed = line.trim()
    if (!trimmed) {
      body.push('')
      i++
      continue
    }
    if (/^import\b/.test(trimmed)) {
      const group: string[] = []
      do {
        group.push(lines[i]!)
        i++
      } while (i < lines.length && !/from\s*['"][^'"]+['"]/.test(group[group.length - 1]!) && !/^import\s+['"]/.test(group[group.length - 1]!))
      imports.push(group.join('\n'))
      continue
    }
    if (/^(?:export\s+)?type\s+\w+/.test(trimmed)) {
      const group: string[] = []
      let braceDepth = 0
      let startedBrace = false
      do {
        const l = lines[i]!
        group.push(l)
        for (const ch of l) {
          if (ch === '{') {
            braceDepth++
            startedBrace = true
          } else if (ch === '}') braceDepth--
        }
        i++
      } while (i < lines.length && startedBrace && braceDepth > 0)
      types.push(group.join('\n'))
      continue
    }
    body.push(line)
    i++
  }

  while (body.length > 0 && body[0]!.trim() === '') body.shift()
  while (body.length > 0 && body[body.length - 1]!.trim() === '') body.pop()
  return { imports, types, body }
}

function indentLines(lines: string[], spaces: number): string[] {
  const pad = ' '.repeat(spaces)
  return lines.map(line => (line.trim() ? `${pad}${line}` : ''))
}

function completeMissingImports(imports: string[], codeBody: string): string[] {
  const importText = imports.join('\n')
  const isImported = (name: string) => new RegExp(`\\b${name}\\b`).test(importText)
  const isDeclared = (name: string) =>
    new RegExp(`(?:const|let|var|function|class|type)\\s+${name}\\b`).test(codeBody)

  const missingUi = new Set<string>()
  for (const match of codeBody.matchAll(/<([A-Z][A-Za-z0-9]*)(?=[\s/>])/g)) {
    const tag = match[1]!
    if (KNOWN_UI_NAMES.has(tag) && !isImported(tag) && !isDeclared(tag)) missingUi.add(tag)
  }
  for (const match of codeBody.matchAll(/<([A-Z][A-Za-z0-9]*)\./g)) {
    const root = match[1]!
    if (KNOWN_UI_NAMES.has(root) && !isImported(root) && !isDeclared(root)) missingUi.add(root)
  }

  const missingHooks = COMMON_REACT_HOOKS.filter(
    hook => new RegExp(`\\b${hook}\\s*\\(`).test(codeBody) && !isImported(hook),
  )

  const extra: string[] = []
  if (missingHooks.length > 0) extra.push(`import { ${missingHooks.join(', ')} } from 'react'`)
  if (missingUi.size > 0) extra.push(`import { ${[...missingUi].join(', ')} } from '@weimin96/wiui'`)
  return extra
}

function wrapImportsAndBody(imports: string[], types: string[], body: string[], fnName: string): string | null {
  const firstJsxIdx = body.findIndex(line => line.startsWith('<'))
  if (firstJsxIdx === -1) return null

  const headLines = body.slice(0, firstJsxIdx)
  while (headLines.length > 0 && headLines[headLines.length - 1]!.trim() === '') headLines.pop()
  const jsxLines = body.slice(firstJsxIdx)

  const fnLines = [
    `export function ${fnName}() {`,
    ...indentLines(headLines, 2),
    ...(headLines.length > 0 ? [''] : []),
    '  return (',
    '    <>',
    ...indentLines(jsxLines, 4),
    '    </>',
    '  )',
    '}',
  ]
  const extraImports = completeMissingImports(imports, fnLines.join('\n'))

  return [...imports, ...extraImports, ...(types.length > 0 ? ['', types.join('\n\n')] : []), '', fnLines.join('\n')].join('\n')
}

/**
 * Classifies demo code into:
 * - `registry`: Registry page template installed via `wii add` into `src/blocks/`.
 * - `example`: Standalone runnable React module (self-contained imports + exported component).
 * - `snippet`: Concise API fragment using local host state/variables.
 */
export function prepareDemoCode(rawCode: string, componentName: string): PreparedDemoCode {
  const code = rawCode.trim()
  if (!code) return { kind: 'snippet', code }

  if (code.includes("from './blocks/") || code.includes('pnpm wii add ')) {
    if (HAS_COMPONENT_FN_RE.test(code)) {
      const { imports } = splitTopLevelSections(code)
      const extra = completeMissingImports(imports, code)
      return { kind: 'registry', code: [...extra, code].join('\n') }
    }
    const { imports, types, body } = splitTopLevelSections(code)
    const wrapped = wrapImportsAndBody(imports, types, body, `${componentName.replace(/[^A-Za-z0-9]/g, '')}Example`)
    return { kind: 'registry', code: wrapped ?? code }
  }

  if (/^import\s/m.test(code)) {
    const { imports, types, body } = splitTopLevelSections(code)
    if (HAS_COMPONENT_FN_RE.test(code)) {
      const exported = /^export\s/m.test(code)
        ? code
        : code.replace(/^(?:async\s+)?function\s+([A-Z]\w*)\s*\(/m, 'export function $1(')
      const extra = completeMissingImports(imports, exported)
      return { kind: 'example', code: [...extra, exported].join('\n') }
    }
    const fnName = `${componentName.replace(/[^A-Za-z0-9]/g, '')}Example`
    const wrapped = wrapImportsAndBody(imports, types, body, fnName)
    if (wrapped) return { kind: 'example', code: wrapped }
  }

  return { kind: 'snippet', code }
}
