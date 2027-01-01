import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

function resolveDefaultRootDir() {
  if (typeof import.meta.url === 'string' && import.meta.url.startsWith('file:')) {
    const fromModule = resolve(dirname(fileURLToPath(import.meta.url)), '..')
    if (existsSync(resolve(fromModule, 'packages/ui/package.json'))) return fromModule
  }
  // Vitest / vite-node may rewrite import.meta.url to a non-file URL; walk up from cwd.
  let dir = process.cwd()
  for (;;) {
    if (existsSync(resolve(dir, 'packages/ui/package.json')) && existsSync(resolve(dir, 'COMPONENTS.json'))) return dir
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return process.cwd()
}

const defaultRootDir = resolveDefaultRootDir()

const REACT_HOOKS = new Set([
  'useState',
  'useRef',
  'useMemo',
  'useEffect',
  'useCallback',
  'useId',
  'useReducer',
  'useLayoutEffect',
  'useContext',
  'useTransition',
  'useDeferredValue',
  'useImperativeHandle',
  'useInsertionEffect',
  'useOptimistic',
  'useActionState',
  'useDebugValue',
  'use',
])

// Browser / ECMAScript globals a snippet may intentionally reference by bare name.
// DOM globals that commonly collide with host variables (open, name, prompt, status) are
// deliberately omitted so host-scope declarations shadow them inside __SnippetBody.
const INTENTIONAL_GLOBALS = new Set([
  'undefined',
  'NaN',
  'Infinity',
  'globalThis',
  'window',
  'document',
  'self',
  'console',
  'Math',
  'JSON',
  'Reflect',
  'Proxy',
  'Object',
  'Array',
  'String',
  'Number',
  'Boolean',
  'BigInt',
  'Symbol',
  'Promise',
  'Date',
  'RegExp',
  'Error',
  'TypeError',
  'RangeError',
  'ReferenceError',
  'SyntaxError',
  'Map',
  'WeakMap',
  'Set',
  'WeakSet',
  'WeakRef',
  'FinalizationRegistry',
  'Intl',
  'URL',
  'URLSearchParams',
  'FormData',
  'Headers',
  'Request',
  'Response',
  'Blob',
  'File',
  'AbortController',
  'AbortSignal',
  'Event',
  'CustomEvent',
  'KeyboardEvent',
  'MouseEvent',
  'PointerEvent',
  'FocusEvent',
  'InputEvent',
  'SubmitEvent',
  'DragEvent',
  'ClipboardEvent',
  'TouchEvent',
  'WheelEvent',
  'HTMLElement',
  'HTMLDivElement',
  'HTMLSpanElement',
  'HTMLInputElement',
  'HTMLTextAreaElement',
  'HTMLButtonElement',
  'HTMLFormElement',
  'HTMLSelectElement',
  'HTMLImageElement',
  'HTMLAnchorElement',
  'HTMLUListElement',
  'HTMLLIElement',
  'SVGElement',
  'Element',
  'Node',
  'NodeList',
  'HTMLCollection',
  'DocumentFragment',
  'EventTarget',
  'Text',
  'Range',
  'MutationObserver',
  'ResizeObserver',
  'IntersectionObserver',
  'PerformanceObserver',
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'queueMicrotask',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'requestIdleCallback',
  'cancelIdleCallback',
  'fetch',
  'alert',
  'confirm',
  'structuredClone',
  'parseInt',
  'parseFloat',
  'isNaN',
  'isFinite',
  'encodeURIComponent',
  'decodeURIComponent',
  'encodeURI',
  'decodeURI',
  'btoa',
  'atob',
  'escape',
  'unescape',
  'TextEncoder',
  'TextDecoder',
  'localStorage',
  'sessionStorage',
  'navigator',
  'location',
  'history',
  'crypto',
  'performance',
  'screen',
  'CSS',
  'matchMedia',
  'getComputedStyle',
  'getSelection',
])

const ARRAY_METHODS = new Set([
  'map',
  'filter',
  'forEach',
  'find',
  'findIndex',
  'findLast',
  'some',
  'every',
  'flatMap',
  'slice',
  'concat',
])

const STRING_METHODS = new Set([
  'trim',
  'trimStart',
  'trimEnd',
  'slice',
  'substring',
  'toLowerCase',
  'toUpperCase',
  'includes',
  'startsWith',
  'endsWith',
  'split',
  'replace',
  'replaceAll',
  'charAt',
  'indexOf',
  'match',
])

// Diagnostic codes that mean a generated type string itself failed to resolve.
const TYPE_STRING_RESOLUTION_CODES = new Set([
  1005, 1009, 1010, 1095, 1110, 1115, 1434, 2304, 2307, 2305, 2552, 2503, 2614, 2664, 2694, 2724, 2792,
])

const metaCache = new Map()

function hasExportModifier(node) {
  return Boolean(node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword))
}

function collectBindingNames(nameNode, out) {
  if (!nameNode) return
  if (ts.isIdentifier(nameNode)) {
    out.add(nameNode.text)
  } else if (ts.isObjectBindingPattern(nameNode) || ts.isArrayBindingPattern(nameNode)) {
    for (const el of nameNode.elements) {
      if (ts.isBindingElement(el)) collectBindingNames(el.name, out)
    }
  }
}


function isReferenceIdentifier(node) {
  const p = node.parent
  if (!p) return false
  if (ts.isPropertyAccessExpression(p) && p.name === node) return false
  if (ts.isQualifiedName(p) && p.right === node) return false
  if (ts.isJsxAttribute(p) && p.name === node) return false
  if (ts.isPropertyAssignment(p) && p.name === node) return false
  if (ts.isBindingElement(p) && (p.propertyName === node || p.name === node)) return false
  if (ts.isShorthandPropertyAssignment(p)) return true
  if (ts.isVariableDeclaration(p) || ts.isParameter(p)) return p.name !== node
  if (ts.isFunctionDeclaration(p) || ts.isFunctionExpression(p)) return p.name !== node
  if (ts.isClassDeclaration(p) || ts.isClassExpression(p)) return p.name !== node
  if (ts.isTypeAliasDeclaration(p) || ts.isInterfaceDeclaration(p) || ts.isEnumDeclaration(p)) return p.name !== node
  if (ts.isModuleDeclaration(p) || ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p) || ts.isMethodSignature(p) || ts.isPropertySignature(p)) {
    return false
  }
  if (ts.isImportSpecifier(p) || ts.isExportSpecifier(p) || ts.isNamespaceImport(p) || ts.isImportClause(p)) return false
  if (ts.isLabeledStatement(p) || ts.isBreakStatement(p) || ts.isContinueStatement(p)) return false
  if (ts.isTypeReferenceNode(p) || ts.isExpressionWithTypeArguments(p) || ts.isTypeQueryNode(p)) return false
  if (ts.isJsxOpeningElement(p) || ts.isJsxSelfClosingElement(p) || ts.isJsxClosingElement(p)) return false
  return true
}

function isJsxTagRootIdentifier(node) {
  let curr = node
  while (curr.parent && ts.isPropertyAccessExpression(curr.parent) && curr.parent.expression === curr) {
    curr = curr.parent
  }
  return Boolean(
    curr.parent &&
      (ts.isJsxOpeningElement(curr.parent) || ts.isJsxSelfClosingElement(curr.parent) || ts.isJsxClosingElement(curr.parent)) &&
      curr.parent.tagName === curr &&
      /^[A-Z]/.test(curr.text),
  )
}


function findRootIdentifier(tagName) {
  let curr = tagName
  while (ts.isPropertyAccessExpression(curr) || ts.isJsxNamespacedName(curr)) {
    curr = ts.isPropertyAccessExpression(curr) ? curr.expression : curr.namespace
  }
  return ts.isIdentifier(curr) ? curr : null
}

function applySnippetAsi(code) {
  const lines = code.split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('<')) {
      let prevIdx = i - 1
      while (prevIdx >= 0 && !lines[prevIdx].trim()) prevIdx--
      if (prevIdx >= 0) {
        const prev = lines[prevIdx].trimEnd()
        const lastCh = prev.slice(-1)
        if (!'{(;,'.includes(lastCh) && !prev.endsWith('=>')) {
          lines[prevIdx] = `${lines[prevIdx]};`
        }
      }
    }
  }
  return lines.join('\n')
}

function stripUndefinedFromType(type, checker) {
  if (type && type.isUnion && type.isUnion()) {
    const parts = type.types.filter(t => !(t.flags & ts.TypeFlags.Undefined))
    if (parts.length > 0 && parts.length !== type.types.length) {
      return checker.getUnionType(parts)
    }
  }
  return type
}

function isAnyOrErrorType(type) {
  return !type || (type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) !== 0
}

function getTypeString(checker, type, node) {
  try {
    return checker.typeToString(type, node, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias)
  } catch {
    return ''
  }
}

function getTypeNodeString(checker, type, node, printer, printerSourceFile) {
  try {
    const tn = checker.typeToTypeNode(type, node, ts.NodeBuilderFlags.NoTruncation | ts.NodeBuilderFlags.InTypeAlias)
    if (!tn) return ''
    return printer.printNode(ts.EmitHint.Unspecified, tn, printerSourceFile)
  } catch {
    return ''
  }
}

function getJsxAttributeInfo(identifier) {
  let expr = identifier
  while (expr.parent && ts.isParenthesizedExpression(expr.parent)) expr = expr.parent
  if (expr.parent && ts.isJsxExpression(expr.parent) && expr.parent.expression === expr) {
    const attr = expr.parent.parent
    if (ts.isJsxAttribute(attr)) {
      const tagNode = ts.isJsxOpeningElement(attr.parent) || ts.isJsxSelfClosingElement(attr.parent) ? attr.parent.tagName : null
      return {
        attrName: ts.isIdentifier(attr.name) ? attr.name.text : attr.name.getText(),
        tagText: tagNode ? tagNode.getText() : null,
      }
    }
  }
  return null
}

function isJsxChildExpression(identifier) {
  return Boolean(
    identifier.parent &&
      ts.isJsxExpression(identifier.parent) &&
      (ts.isJsxElement(identifier.parent.parent) || ts.isJsxFragment(identifier.parent.parent)),
  )
}

function callHasNumericUpdaterArg(refNodes) {
  for (const id of refNodes) {
    const p = id.parent
    if (!p || !ts.isCallExpression(p) || p.expression !== id || p.arguments.length === 0) continue
    const arg = p.arguments[0]
    if (ts.isArrowFunction(arg) && ts.isIdentifier(arg.parameters[0]?.name)) {
      const paramText = arg.parameters[0].name.text
      let numericOp = false
      function visitExpr(n) {
        if (ts.isBinaryExpression(n) && (n.operatorToken.kind === ts.SyntaxKind.PlusToken || n.operatorToken.kind === ts.SyntaxKind.MinusToken)) {
          if ((ts.isIdentifier(n.left) && n.left.text === paramText) || (ts.isIdentifier(n.right) && n.right.text === paramText)) {
            numericOp = true
          }
        }
        ts.forEachChild(n, visitExpr)
      }
      visitExpr(arg.body)
      if (numericOp) return true
    }
  }
  return false
}

function getContextualTypeCandidates(type, node, checker, printer, printerSourceFile) {
  const candidates = []
  const push = s => {
    if (s && s !== 'any' && s !== 'unknown' && !candidates.includes(s)) candidates.push(s)
  }
  push(getTypeString(checker, type, node))
  push(getTypeNodeString(checker, type, node, printer, printerSourceFile))
  const attr = getJsxAttributeInfo(node)
  if (attr && attr.tagText && attr.tagName) {
    const tagTypeRef = /^[a-z]/.test(attr.tagText) ? `'${attr.tagText}'` : `typeof ${attr.tagText}`
    push(`NonNullable<React.ComponentProps<${tagTypeRef}>['${attr.attrName}']>`)
  }
  if (candidates.length === 0) push('string')
  return candidates
}

function getArrayElementType(arrayType, checker) {
  if (!arrayType) return undefined
  if (arrayType.isUnion && arrayType.isUnion()) {
    const parts = arrayType.types.map(t => getArrayElementType(t, checker)).filter(Boolean)
    return parts.length > 0 ? checker.getUnionType(parts) : undefined
  }
  if (checker.isArrayType(arrayType) || checker.isTupleType(arrayType)) {
    return checker.getIndexTypeOfType(arrayType, ts.IndexKind.Number)
  }
  return undefined
}

function getMeta(rootDir) {
  const cached = metaCache.get(rootDir)
  if (cached) return cached

  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    esModuleInterop: true,
    noEmit: true,
    baseUrl: rootDir,
    paths: {
      '@weimin96/wiui': ['packages/ui/dist/index.d.ts'],
      '@weimin96/wiui-interaction': ['packages/interaction/dist/index.d.ts'],
    },
    typeRoots: [resolve(rootDir, 'node_modules/@types')],
    types: ['react', 'react-dom'],
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  }
  const uiDtsPath = resolve(rootDir, 'packages/ui/dist/index.d.ts')
  if (!existsSync(uiDtsPath)) {
    throw new Error(`Missing @weimin96/wiui type declarations at ${uiDtsPath}; run pnpm build:ui before checking examples.`)
  }

  const uiProgram = ts.createProgram([uiDtsPath], options)
  const checker = uiProgram.getTypeChecker()
  const uiSf = uiProgram.getSourceFile(uiDtsPath)
  const uiValueExports = new Set()
  const uiTypeOnlyExports = new Set()
  for (const sym of checker.getExportsOfModule(uiSf.symbol)) {
    const target = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym
    if (target.flags & ts.SymbolFlags.Value) uiValueExports.add(sym.name)
    else uiTypeOnlyExports.add(sym.name)
  }

  const lucideExports = new Set()
  const lucideDts = resolve(rootDir, 'apps/playground/node_modules/lucide-react/dist/lucide-react.d.ts')
  if (existsSync(lucideDts)) {
    const lucideSf = ts.createSourceFile(lucideDts, readFileSync(lucideDts, 'utf8'), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS)
    for (const stmt of lucideSf.statements) {
      if (ts.isExportDeclaration(stmt) && stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
        for (const el of stmt.exportClause.elements) lucideExports.add(el.name.text)
      } else if (hasExportModifier(stmt)) {
        if ((ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt)) && stmt.name) lucideExports.add(stmt.name.text)
        if (ts.isVariableStatement(stmt)) {
          for (const decl of stmt.declarationList.declarations) collectBindingNames(decl.name, lucideExports)
        }
      }
    }
  }

  const blockExports = new Map()
  const blocksDir = resolve(rootDir, 'registry/blocks')
  if (existsSync(blocksDir)) {
    for (const file of readdirSync(blocksDir)) {
      if (!file.endsWith('.tsx')) continue
      const baseName = file.slice(0, -4)
      const filePath = resolve(blocksDir, file)
      const sf = ts.createSourceFile(filePath, readFileSync(filePath, 'utf8'), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX)
      for (const stmt of sf.statements) {
        if (!hasExportModifier(stmt)) continue
        if ((ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt)) && stmt.name) {
          blockExports.set(stmt.name.text, { moduleSpecifier: `./blocks/${baseName}`, filePath })
        }
        if (ts.isVariableStatement(stmt)) {
          const names = new Set()
          for (const decl of stmt.declarationList.declarations) collectBindingNames(decl.name, names)
          for (const n of names) blockExports.set(n, { moduleSpecifier: `./blocks/${baseName}`, filePath })
        }
      }
    }
  }

  const meta = { rootDir, options, uiValueExports, uiTypeOnlyExports, lucideExports, blockExports }
  metaCache.set(rootDir, meta)
  return meta
}

function prepareSnippetPlan(code, meta) {
  const baseBodyText = applySnippetAsi(code)
  const bodySf = ts.createSourceFile('snippet-body.tsx', baseBodyText, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX)

  const uiValueNames = new Set()
  const uiTypeNames = new Set()
  const lucideNames = new Set()
  const blockImports = new Map() // moduleSpecifier -> Set of names
  const hookNames = new Set()

  function visit(node) {
    if (ts.isIdentifier(node)) {
      const text = node.text
      if (ts.isCallExpression(node.parent) && node.parent.expression === node && REACT_HOOKS.has(text)) {
        hookNames.add(text)
      }
      if (isJsxTagRootIdentifier(node)) {
        if (meta.uiValueExports.has(text)) uiValueNames.add(text)
        else if (meta.blockExports.has(text)) {
          const b = meta.blockExports.get(text)
          if (!blockImports.has(b.moduleSpecifier)) blockImports.set(b.moduleSpecifier, new Set())
          blockImports.get(b.moduleSpecifier).add(text)
        } else if (meta.lucideExports.has(text)) {
          lucideNames.add(text)
        }
      } else if (isReferenceIdentifier(node)) {
        if (meta.uiValueExports.has(text)) uiValueNames.add(text)
        else if (meta.lucideExports.has(text) && /^[A-Z]/.test(text)) lucideNames.add(text)
        else if (meta.blockExports.has(text)) {
          const b = meta.blockExports.get(text)
          if (!blockImports.has(b.moduleSpecifier)) blockImports.set(b.moduleSpecifier, new Set())
          blockImports.get(b.moduleSpecifier).add(text)
        }
      }
      if (node.parent && ts.isTypeReferenceNode(node.parent) && node.parent.typeName === node) {
        if (meta.uiTypeOnlyExports.has(text) && !meta.uiValueExports.has(text)) uiTypeNames.add(text)
        else if (meta.uiValueExports.has(text)) uiValueNames.add(text)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(bodySf)

  const headerLines = ["import * as React from 'react'"]
  if (hookNames.size > 0) headerLines.push(`import { ${[...hookNames].sort().join(', ')} } from 'react'`)
  if (uiValueNames.size > 0) headerLines.push(`import { ${[...uiValueNames].sort().join(', ')} } from '@weimin96/wiui'`)
  if (uiTypeNames.size > 0) headerLines.push(`import type { ${[...uiTypeNames].sort().join(', ')} } from '@weimin96/wiui'`)
  if (lucideNames.size > 0) headerLines.push(`import { ${[...lucideNames].sort().join(', ')} } from 'lucide-react'`)
  for (const [specifier, names] of [...blockImports.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    headerLines.push(`import { ${[...names].sort().join(', ')} } from '${specifier}'`)
  }

  const importedNames = new Set([...uiValueNames, ...uiTypeNames, ...lucideNames, ...hookNames, 'React'])
  for (const names of blockImports.values()) for (const n of names) importedNames.add(n)

  return {
    baseBodyText,
    headerText: headerLines.join('\n'),
    importedNames,
  }
}

function renderItemCode(item, plan) {
  const { baseBodyText, headerText } = item.prepared
  const localEdits = [...plan.localAnnotations.values()].sort((a, b) => b.offset - a.offset)
  let bodyText = baseBodyText
  for (const edit of localEdits) {
    bodyText = `${bodyText.slice(0, edit.offset)}: ${edit.typeText}${bodyText.slice(edit.offset)}`
  }

  const hostLines = []
  for (const decl of plan.hostDecls.values()) {
    if (decl.kind === 'external-function') {
      hostLines.push(`const ${decl.name} = (...args: any[]) => undefined as any; // external-placeholder function`)
    } else if (decl.kind === 'external-component') {
      hostLines.push(`const ${decl.name} = (_props: Record<string, unknown>) => null as unknown as React.ReactElement; // external-placeholder component`)
    } else if (decl.kind === 'setter') {
      hostLines.push(`const ${decl.name} = (value: ${decl.typeText}): void => {};`)
    } else {
      hostLines.push(`const ${decl.name} = undefined as unknown as ${decl.typeText};`)
    }
  }

  const prefix = `${headerText}\n\nfunction __SnippetBody() {\n`
  const hostBlock = hostLines.length ? hostLines.map(l => `  ${l}`).join('\n') + '\n' : ''
  const hostBlockStart = prefix.length
  const bodyStart = hostBlockStart + hostBlock.length
  const suffix = '\n  ;\n}\n'
  const code = `${prefix}${hostBlock}${bodyText}${suffix}`
  const hostBlockEnd = bodyStart

  // Compute exact [start, end] spans of generated type annotations in final code for error attribution.
  const typeSpans = []
  for (const [key, decl] of plan.hostDecls) {
    if (decl.kind !== 'value' && decl.kind !== 'setter') continue
    const linePrefix = decl.kind === 'setter' ? `  const ${decl.name} = (value: ` : `  const ${decl.name} = undefined as unknown as `
    const idx = code.indexOf(linePrefix, hostBlockStart)
    if (idx >= 0 && idx < hostBlockEnd) {
      const typeStart = idx + linePrefix.length
      typeSpans.push({ key, start: typeStart, end: typeStart + decl.typeText.length })
    }
  }
  // Map baseBody offsets to final annotated body offsets
  const ascEdits = [...plan.localAnnotations.values()].sort((a, b) => a.offset - b.offset)
  let cumulativeShift = 0
  for (const edit of ascEdits) {
    const start = bodyStart + edit.offset + cumulativeShift
    typeSpans.push({ key: edit.key, start, end: start + edit.typeText.length + 2 }) // ': T' length is typeText.length + 2
    cumulativeShift += edit.typeText.length + 2
  }

  return { code, hostBlockStart, hostBlockEnd, typeSpans }
}

function formatDiagnostic(diag, fileName) {
  const file = diag.file
  const start = diag.start ?? 0
  const lc = file ? file.getLineAndCharacterOfPosition(start) : { line: 0, character: 0 }
  return {
    code: diag.code,
    message: ts.flattenDiagnosticMessageText(diag.messageText, '\n'),
    category: diag.category,
    file: file ? file.fileName : fileName,
    line: lc.line + 1,
    column: lc.character + 1,
    length: diag.length ?? 0,
  }
}

function isSymbolLocalToBody(sym, sf, fnBody, hostBlockStart, hostBlockEnd) {
  const decls = sym.declarations || []
  for (const d of decls) {
    if (d.getSourceFile() !== sf) continue
    const pos = d.getStart()
    if (pos < fnBody.getStart() || pos > fnBody.end) continue
    if (pos >= hostBlockStart && pos <= hostBlockEnd) continue
    return true
  }
  return false
}

function isSymbolHeaderImport(sym, sf, fnBody) {
  const decls = sym.declarations || []
  return decls.some(d => d.getSourceFile() === sf && d.getStart() < fnBody.getStart() && ts.isImportSpecifier(d))
}

function isDefaultLibSymbol(program, sym) {
  const decls = sym.declarations || []
  return decls.length > 0 && decls.every(d => program.isSourceFileDefaultLibrary(d.getSourceFile()))
}

function getIdentifierSymbol(checker, node) {
  if (node.parent && ts.isShorthandPropertyAssignment(node.parent) && node.parent.name === node) {
    return checker.getShorthandAssignmentValueSymbol(node.parent)
  }
  return checker.getSymbolAtLocation(node)
}

function classifyIdentifierContext(checker, program, node, sf, fnBody, hostBlockStart, hostBlockEnd) {
  let sym = getIdentifierSymbol(checker, node)
  if (sym && sym.flags & ts.SymbolFlags.Alias) {
    if (isSymbolHeaderImport(sym, sf, fnBody)) return { status: 'imported', symbol: sym }
    sym = checker.getAliasedSymbol(sym)
  }
  if (!sym) return { status: 'undeclared', symbol: null }
  if (isSymbolHeaderImport(sym, sf, fnBody) || isSymbolLocalToBody(sym, sf, fnBody, hostBlockStart, hostBlockEnd)) {
    return { status: 'local', symbol: sym }
  }
  if (isDefaultLibSymbol(program, sym)) return { status: 'global-lib', symbol: sym }
  return { status: 'external', symbol: sym }
}

function narrowTypeByUsage(type, refNodes, checker) {
  if (!type || !type.isUnion || !type.isUnion()) return type
  let hasString = false
  let hasBoolean = false
  for (const t of type.types) {
    if (t.flags & ts.TypeFlags.String) hasString = true
    if (t.flags & ts.TypeFlags.Boolean) hasBoolean = true
  }
  if (!hasString && !hasBoolean) return type

  let wantString = false
  let wantBoolean = false
  for (const id of refNodes) {
    const p = id.parent
    if (!p) continue
    if (ts.isPropertyAccessExpression(p) && p.expression === id) {
      const prop = p.name.text
      if (prop === 'length' || STRING_METHODS.has(prop)) wantString = true
    }
    if (ts.isTemplateSpan(p)) wantString = true
    if (ts.isBinaryExpression(p) && (p.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken || p.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsEqualsToken)) {
      const other = p.left === id ? p.right : p.left
      if (ts.isStringLiteral(other)) wantString = true
    }
    if (ts.isPrefixUnaryExpression(p) && p.operator === ts.SyntaxKind.ExclamationToken) wantBoolean = true
    if (ts.isIfStatement(p) && p.expression === id) wantBoolean = true
    if (ts.isConditionalExpression(p) && p.condition === id) wantBoolean = true
    if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && p.left === id) {
      wantBoolean = true
    }
  }

  if (wantString && hasString) {
    const strParts = type.types.filter(t => t.flags & ts.TypeFlags.String)
    return strParts.length === 1 ? strParts[0] : checker.getUnionType(strParts)
  }
  if (wantBoolean && hasBoolean) {
    const boolParts = type.types.filter(t => t.flags & ts.TypeFlags.Boolean)
    return boolParts.length === 1 ? boolParts[0] : checker.getUnionType(boolParts)
  }
  return type
}

function inferSetterTypeText(name, checker, fnBody, hostPlan, refNodes = []) {
  const m = /^set([A-Z]\w*)$/.exec(name)
  if (!m) return null
  const baseName = m[1][0].toLowerCase() + m[1].slice(1)
  const numericUpdater = callHasNumericUpdaterArg(refNodes)

  const planned = hostPlan.get(baseName)
  if (planned && planned.kind === 'value') {
    const paramType = planned.typeText
    const updaterPrev = numericUpdater && paramType.includes('number') ? 'number' : paramType
    return { typeText: `${paramType} | ((prev: ${updaterPrev}) => ${updaterPrev})` }
  }

  // Look for a local declaration of baseName inside function body
  let foundType = null
  function visitLocal(node) {
    if (foundType) return
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === baseName) {
      const t = checker.getTypeAtLocation(node.name)
      if (t && !(t.flags & (ts.TypeFlags.Any | ts.TypeFlags.Error))) {
        foundType = getTypeString(checker, t, node.name)
      }
    }
    ts.forEachChild(node, visitLocal)
  }
  visitLocal(fnBody)
  if (foundType && foundType !== 'any') {
    const updaterPrev = numericUpdater && foundType.includes('number') ? 'number' : foundType
    return { typeText: `${foundType} | ((prev: ${updaterPrev}) => ${updaterPrev})` }
  }
  return null
}


function inferArrayBindingType(id, checker) {
  const propAccess = id.parent
  if (!propAccess || !ts.isPropertyAccessExpression(propAccess) || !ARRAY_METHODS.has(propAccess.name.text)) return null
  let callExpr = ts.isCallExpression(propAccess.parent) && propAccess.parent.expression === propAccess ? propAccess.parent : null

  // Try contextual array type through chained array method calls (.map(...).filter(...))
  let topExpr = callExpr || propAccess
  while (
    topExpr.parent &&
    ts.isPropertyAccessExpression(topExpr.parent) &&
    topExpr.parent.expression === topExpr &&
    topExpr.parent.parent &&
    ts.isCallExpression(topExpr.parent.parent) &&
    topExpr.parent.parent.expression === topExpr.parent
  ) {
    topExpr = topExpr.parent.parent
  }

  // If callback parameter uses element properties or spread, prefer precise contextual item types or structural element shape.
  const firstArg = callExpr && callExpr.arguments.length > 0 ? callExpr.arguments[0] : null
  const cb = firstArg && ts.isArrowFunction(firstArg) ? firstArg : null
  const param = cb && cb.parameters.length > 0 && ts.isIdentifier(cb.parameters[0].name) ? cb.parameters[0].name : null

  const paramProps = new Map()
  let paramUsedDirectly = false
  if (param) {
    function visitParamUsage(node) {
      if (ts.isIdentifier(node) && node.text === param.text) {
        if (node.parent && ts.isPropertyAccessExpression(node.parent) && node.parent.expression === node) {
          paramProps.set(node.parent.name.text, 'string')
        } else if (node.parent && ts.isCallExpression(node.parent) && node.parent.arguments.includes(node)) {
          paramUsedDirectly = true
        } else if (node.parent && ts.isJsxExpression(node.parent) && !(ts.isJsxAttribute(node.parent.parent))) {
          paramUsedDirectly = true
        } else if (node.parent && ts.isJsxExpression(node.parent) && ts.isJsxAttribute(node.parent.parent) && node.parent.parent.name.text === 'key') {
          paramUsedDirectly = true
        } else if (node.parent && ts.isSpreadAssignment(node.parent)) {
          // spread requires object element; do not treat as primitive element
          paramProps.set('__spread__', 'object')
        }
      }
      ts.forEachChild(node, visitParamUsage)
    }
    if (cb.body) visitParamUsage(cb.body)
  }
  const needsObjectElement = paramProps.size > 0 || [...paramProps.keys()].includes('__spread__')

  const arrCtx = stripUndefinedFromType(checker.getContextualType(topExpr), checker)
  const elemType = getArrayElementType(arrCtx, checker)
  if (elemType && !isAnyOrErrorType(elemType)) {
    const elemText = getTypeString(checker, elemType, id)
    const isBroadElementType =
      (elemType.flags & ts.TypeFlags.Union && elemType.types.length > 5) || elemText === 'ReactNode' || elemText === 'React.ReactNode'
    if (elemText && !isBroadElementType) {
      return { typeText: `Array<${elemText}>`, kind: 'value', source: 'contextual-array' }
    }
  }

  if (needsObjectElement) {
    const fields = [...paramProps.keys()].filter(k => k !== '__spread__').sort()
    const typeLiteral = `{ ${fields.map(f => `${/^[A-Za-z_$][\w$]*$/.test(f) ? f : JSON.stringify(f)}: string`).join('; ')} }`
    return { typeText: `Array<${typeLiteral}>`, kind: 'value', source: 'structural-array' }
  }
  if (paramUsedDirectly) {
    return { typeText: 'Array<string>', kind: 'value', source: 'structural-array' }
  }
  return null
}

function analyzeItem(item, checker, program, printer, printerSourceFile) {
  const { sf, hostBlockStart, hostBlockEnd, typeSpans } = item.buildInfo
  const plan = item.plan
  let planChanged = false

  const fnDecl = sf.statements.find(s => ts.isFunctionDeclaration(s) && s.name && s.name.text === '__SnippetBody')
  if (!fnDecl || !fnDecl.body) return false
  const fnBody = fnDecl.body

  // 1) Revise any type strings that produced type-resolution diagnostics inside their own generated span.
  for (const diag of item.diagnostics) {
    if (!diag.file || diag.file.fileName !== sf.fileName) continue
    if (!TYPE_STRING_RESOLUTION_CODES.has(diag.code) || diag.start === undefined) continue
    const absStart = diag.start
    for (const span of typeSpans) {
      if (absStart >= span.start && absStart < span.end) {
        const entry = plan.localAnnotations.get(span.key) || plan.hostDecls.get(span.key)
        if (entry && entry.typeCandidates && entry.typeCandidates.length > 1) {
          const nextIdx = ((entry.candidateIndex ?? 0) + 1) % entry.typeCandidates.length
          if (nextIdx !== (entry.candidateIndex ?? 0)) {
            entry.candidateIndex = nextIdx
            entry.typeText = entry.typeCandidates[nextIdx]
            if (span.key.startsWith('local:')) plan.localAnnotations.set(span.key, entry)
            else plan.hostDecls.set(span.key, entry)
            planChanged = true
          }
        }
      }
    }
  }

  // Collect host value candidates (grouped by name) and JSX external component candidates
  const hostValueCandidates = new Map() // name -> refNodes[]
  const externalComponentNames = new Set()

  function visit(node) {
    if (node.getStart(sf) < fnBody.getStart() || node.end > fnBody.end) return
    if (node.getStart(sf) >= hostBlockStart && node.end <= hostBlockEnd) return

    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const rootId = findRootIdentifier(node.tagName)
      if (rootId && /^[A-Z]/.test(rootId.text) && !item.prepared.importedNames.has(rootId.text) && rootId.text !== 'React') {
        const cls = classifyIdentifierContext(checker, program, rootId, sf, fnBody, hostBlockStart, hostBlockEnd)
        if (cls.status !== 'imported' && cls.status !== 'local') {
          externalComponentNames.add(rootId.text)
        }
      }
    }

    if (ts.isIdentifier(node) && isReferenceIdentifier(node) && !isJsxTagRootIdentifier(node)) {
      // Skip JSX closing/opening tag property segments already covered by tag root
      if (node.parent && ts.isPropertyAccessExpression(node.parent)) {
        // Find if part of a JSX tag name
        let curr = node
        while (curr && ts.isPropertyAccessExpression(curr)) curr = curr.parent
        if (curr && curr.parent && (ts.isJsxOpeningElement(curr.parent) || ts.isJsxSelfClosingElement(curr.parent)) && curr.parent.tagName === curr) {
          return
        }
      }
      const text = node.text
      const cls = classifyIdentifierContext(checker, program, node, sf, fnBody, hostBlockStart, hostBlockEnd)
      const shadowable = (cls.status === 'global-lib' && !INTENTIONAL_GLOBALS.has(text)) || cls.status === 'undeclared'
      if (shadowable) {
        if (!hostValueCandidates.has(text)) hostValueCandidates.set(text, [])
        hostValueCandidates.get(text).push(node)
      }
    }

    ts.forEachChild(node, visit)
  }
  visit(fnBody)

  // 2) External component placeholders (highest priority for JSX tag positions)
  for (const name of [...externalComponentNames].sort()) {
    if (plan.hostDecls.has(name)) continue
    plan.hostDecls.set(name, { key: name, name, kind: 'external-component', typeText: '' })
    planChanged = true
  }

  // 3) Contextual value candidates (direct prop or contextually typed expression positions)
  const setterNames = []
  for (const [name, refNodes] of [...hostValueCandidates.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (plan.hostDecls.has(name)) continue
    if (INTENTIONAL_GLOBALS.has(name)) continue

    // Setter-named identifiers that are also called directly (e.g. setOpen(true)) need a setter signature
    // rather than a multi-parameter event callback contextual type (which would reject 1-arg calls).
    const calledDirectly = refNodes.some(id => id.parent && ts.isCallExpression(id.parent) && id.parent.expression === id)
    if (/^set[A-Z]/.test(name) && calledDirectly) {
      setterNames.push(name)
      continue
    }

    // Find best reference with contextual type (prefer direct JSX attribute values)
    let bestRef = null
    let bestCtx = null
    for (const id of refNodes) {
      // JSX child positions ({X}) contextually type to broad ReactNode; infer from usage instead.
      if (isJsxChildExpression(id)) continue
      const ct = checker.getContextualType(id)
      if (ct && !isAnyOrErrorType(ct)) {
        const clean = stripUndefinedFromType(ct, checker)
        if (!isAnyOrErrorType(clean)) {
          bestRef = id
          bestCtx = clean
          if (getJsxAttributeInfo(id)) break
        }
      }
    }

    if (bestCtx && bestRef) {
      const narrowed = narrowTypeByUsage(bestCtx, refNodes, checker)
      const typeCandidates = getContextualTypeCandidates(narrowed, bestRef, checker, printer, printerSourceFile)
      if (typeCandidates.length > 0) {
        plan.hostDecls.set(name, {
          key: name,
          name,
          kind: 'value',
          typeText: typeCandidates[0],
          typeCandidates,
          candidateIndex: 0,
          source: 'contextual',
        })
        planChanged = true
        continue
      }
    }

    // Array method receiver inference (steps.map, items.map, etc.)
    for (const id of refNodes) {
      const arrInfer = inferArrayBindingType(id, checker)
      if (arrInfer) {
        plan.hostDecls.set(name, { key: name, name, kind: 'value', typeText: arrInfer.typeText, typeCandidates: [arrInfer.typeText], candidateIndex: 0, source: arrInfer.source })
        planChanged = true
        break
      }
    }
    if (plan.hostDecls.has(name)) continue

    // Other setter-like identifiers without a direct contextual type also use the setter signature rule.
    if (/^set[A-Z]/.test(name)) {
      setterNames.push(name)
      continue
    }

    // Usage-based fallback: comparison partner, boolean context, or JSX child
    let inferredUsage = null
    for (const id of refNodes) {
      const p = id.parent
      if (!p) continue
      if (ts.isBinaryExpression(p)) {
        const op = p.operatorToken.kind
        if (op === ts.SyntaxKind.EqualsEqualsEqualsToken || op === ts.SyntaxKind.ExclamationEqualsEqualsToken || op === ts.SyntaxKind.EqualsEqualsToken || op === ts.SyntaxKind.ExclamationEqualsToken) {
          const other = p.left === id ? p.right : p.left
          const ot = checker.getTypeAtLocation(other)
          if (ot && !(ot.flags & (ts.TypeFlags.Any | ts.TypeFlags.Error | ts.TypeFlags.Unknown))) {
            const tText = getTypeString(checker, stripUndefinedFromType(ot, checker), other)
            if (tText && tText !== 'any' && tText !== 'unknown') {
              inferredUsage = tText
              break
            }
          }
        }
      }
    }
    if (!inferredUsage && refNodes.some(id => id.parent && ts.isPropertyAccessExpression(id.parent) && id.parent.expression === id && id.parent.name.text === 'length')) {
      inferredUsage = 'Array<unknown>'
    }
    if (!inferredUsage) {
      // Check if all uses are boolean/truthiness positions or JSX text expressions
      let booleanCount = 0
      let jsxChildCount = 0
      for (const id of refNodes) {
        const p = id.parent
        if (!p) continue
        if (ts.isPrefixUnaryExpression(p) && p.operator === ts.SyntaxKind.ExclamationToken) booleanCount++
        else if (ts.isIfStatement(p) && p.expression === id) booleanCount++
        else if (ts.isConditionalExpression(p) && p.condition === id) booleanCount++
        else if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) booleanCount++
        else if (ts.isJsxExpression(p) && (ts.isJsxElement(p.parent) || ts.isJsxFragment(p.parent))) jsxChildCount++
      }
      if (booleanCount === refNodes.length) inferredUsage = 'boolean'
      else if (jsxChildCount > 0) {
        const numericHint = [...hostValueCandidates.entries()].some(([otherName, otherRefs]) =>
          otherName === `set${name[0].toUpperCase()}${name.slice(1)}` && callHasNumericUpdaterArg(otherRefs),
        )
        inferredUsage = numericHint ? 'number' : 'string'
      }
    }

    if (inferredUsage) {
      plan.hostDecls.set(name, {
        key: name,
        name,
        kind: 'value',
        typeText: inferredUsage,
        typeCandidates: [inferredUsage],
        candidateIndex: 0,
        source: 'usage',
      })
      planChanged = true
    }
  }

  // 4) Setter functions without direct contextual types (e.g. setBold(value => !value))
  for (const name of setterNames) {
    if (plan.hostDecls.has(name)) continue
    const s = inferSetterTypeText(name, checker, fnBody, plan.hostDecls, hostValueCandidates.get(name) || [])
    if (s) {
      plan.hostDecls.set(name, { key: name, name, kind: 'setter', typeText: s.typeText, typeCandidates: [s.typeText], candidateIndex: 0, source: 'setter' })
      planChanged = true
    }
  }

  // 5) Remaining identifiers that are called as functions -> external host function placeholders
  for (const [name, refNodes] of [...hostValueCandidates.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (plan.hostDecls.has(name)) continue
    let called = false
    for (const id of refNodes) {
      if (id.parent && ts.isCallExpression(id.parent) && id.parent.expression === id) called = true
    }
    if (called) {
      plan.hostDecls.set(name, { key: name, name, kind: 'external-function', typeText: '' })
      planChanged = true
    }
  }

  // Any remaining unresolved undeclared identifiers not handled above (e.g. used in uncommon expression spots)
  for (const [name, refNodes] of [...hostValueCandidates.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (plan.hostDecls.has(name)) continue
    // Try checker type at location if non-any (e.g. narrowable fallback)
    const t = checker.getTypeAtLocation(refNodes[0])
    if (t && !(t.flags & (ts.TypeFlags.Any | ts.TypeFlags.Error))) {
      const tText = getTypeString(checker, stripUndefinedFromType(t, checker), refNodes[0])
      if (tText && tText !== 'any') {
        plan.hostDecls.set(name, { key: name, name, kind: 'value', typeText: tText, typeCandidates: [tText], candidateIndex: 0, source: 'usage' })
        planChanged = true
        continue
      }
    }
    // External host value placeholder typed unknown? Use string/unknown minimal fallback to avoid silent any props:
    // Keep it conservative: external function placeholder only if callable usage; otherwise defer.
  }

  // 6) Local const declarations with object/array literals lacking annotations, used in contextual positions
  function visitLocalDecls(node) {
    if (node.getStart(sf) < fnBody.getStart() || node.end > fnBody.end) return
    if (node.getStart(sf) >= hostBlockStart && node.end <= hostBlockEnd) return
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && !node.type && node.initializer) {
      const init = ts.skipParentheses(node.initializer)
      if (ts.isObjectLiteralExpression(init) || ts.isArrayLiteralExpression(init)) {
        const localOffsetInFile = node.name.end
        const offsetInBase = localOffsetInFile - item.bodyInnerOffsetInFile
        const key = `local:${offsetInBase}`
        if (!plan.localAnnotations.has(key) && !item.processedLocalDecls.has(key)) {
          const targetSym = checker.getSymbolAtLocation(node.name)
          // Find a reference of this exact variable in a contextual position
          let foundType = null
          let foundNode = null
          function findRef(n) {
            if (foundType) return
            if (ts.isIdentifier(n) && n !== node.name && n.text === node.name.text) {
              const sym = checker.getSymbolAtLocation(n)
              if (sym === targetSym || (sym && targetSym && (sym.declarations || []).includes(node))) {
                const ct = stripUndefinedFromType(checker.getContextualType(n), checker)
                if (ct && !isAnyOrErrorType(ct)) {
                  foundType = ct
                  foundNode = n
                  if (getJsxAttributeInfo(n)) return
                }
              }
            }
            ts.forEachChild(n, findRef)
          }
          findRef(fnBody)
          item.processedLocalDecls.add(key)
          if (foundType && foundNode) {
            const typeCandidates = getContextualTypeCandidates(foundType, foundNode, checker, printer, printerSourceFile)
            if (typeCandidates.length > 0) {
              plan.localAnnotations.set(key, {
                key,
                offset: offsetInBase,
                typeText: typeCandidates[0],
                typeCandidates,
                candidateIndex: 0,
                kind: 'local-annotation',
                name: node.name.text,
              })
              planChanged = true
            }
          }
        }
      }
    }
    ts.forEachChild(node, visitLocalDecls)
  }
  visitLocalDecls(fnBody)

  return planChanged
}

/**
 * Infer host-scope types for API snippets and strictly typecheck them with TypeScript.
 * Snippet text itself is preserved; generated declarations/annotations live only in the returned test scaffold code.
 *
 * @param {Array<string | { code: string, name?: string }>} entries
 * @param {{ rootDir?: string, maxIterations?: number, compilerOptions?: object }} [options]
 * @returns {Array<{
 *   code: string,
 *   diagnostics: Array<{ code: number, message: string, category: number, file: string, line: number, column: number, length: number }>,
 *   passed: boolean,
 *   iterations: number,
 *   metadata: {
 *     inferredVariableCount: number,
 *     inferredVariables: Array<{ name: string, type: string, kind: string }>,
 *     externalFunctionCount: number,
 *     externalFunctions: string[],
 *     externalFunctionPlaceholders: string[],
 *     externalComponentCount: number,
 *     externalComponents: string[],
 *   }
 * }>}
 */
export function inferExamplesTypeContext(entries, options = {}) {
  const rootDir = options.rootDir ? resolve(options.rootDir) : defaultRootDir
  const maxIterations = options.maxIterations ?? 8
  const meta = getMeta(rootDir)
  const printer = ts.createPrinter()
  const printerSourceFile = ts.createSourceFile('__printer__.ts', '', ts.ScriptTarget.ES2022)

  const cacheDir = resolve(rootDir, 'apps/playground/node_modules/.cache/wii-example-type-context')
  const baseOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    noImplicitAny: true,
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
    ...(options.compilerOptions || {}),
  }

  const items = entries.map((entry, index) => {
    const code = typeof entry === 'string' ? entry : entry.code
    const prepared = prepareSnippetPlan(code, meta)
    const fileName = resolve(cacheDir, `snippet_${index}.tsx`)
    return {
      index,
      fileName,
      prepared,
      plan: { hostDecls: new Map(), localAnnotations: new Map() },
      processedLocalDecls: new Set(),
      buildInfo: null,
      code: '',
      sourceFile: null,
      diagnostics: [],
      iterations: 0,
      done: false,
    }
  })

  const itemByFileName = new Map(items.map(it => [it.fileName, it]))
  const defaultHost = ts.createCompilerHost(baseOptions, true)

  const host = {
    ...defaultHost,
    getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile) {
      const normalized = resolve(fileName)
      const item = itemByFileName.get(normalized)
      if (item) {
        if (item.sourceFile && !shouldCreateNewSourceFile) return item.sourceFile
        return ts.createSourceFile(normalized, item.code, languageVersion, true, ts.ScriptKind.TSX)
      }
      return defaultHost.getSourceFile(fileName, languageVersion, onError, shouldCreateNewSourceFile)
    },
    fileExists(fileName) {
      const normalized = resolve(fileName)
      if (itemByFileName.has(normalized)) return true
      return defaultHost.fileExists(fileName)
    },
    readFile(fileName) {
      const normalized = resolve(fileName)
      const item = itemByFileName.get(normalized)
      if (item) return item.code
      return defaultHost.readFile(fileName)
    },
    resolveModuleNames(moduleNames, containingFile, _reusedNames, compilerOptions) {
      return moduleNames.map(moduleName => {
        const item = itemByFileName.get(resolve(containingFile))
        if (item && moduleName.startsWith('./blocks/')) {
          const base = moduleName.slice('./blocks/'.length).replace(/\.(tsx?|jsx?)$/, '')
          const target = resolve(rootDir, 'registry/blocks', `${base}.tsx`)
          if (existsSync(target)) {
            return { resolvedFileName: target, extension: ts.Extension.Tsx, isExternalLibraryImport: false }
          }
        }
        return ts.resolveModuleName(moduleName, containingFile, compilerOptions || baseOptions, host).resolvedModule
      })
    },
  }

  let oldProgram = null
  for (let round = 0; round < maxIterations; round++) {
    // Rebuild code for items still needing analysis (and initialize SourceFiles for round 0)
    for (const item of items) {
      if (round > 0 && item.done) continue
      const rendered = renderItemCode(item, item.plan)
      item.buildInfo = rendered
      item.code = rendered.code
      // annotatedBody starts immediately after the host declarations block.
      item.bodyInnerOffsetInFile = rendered.hostBlockEnd
      item.sourceFile = ts.createSourceFile(item.fileName, item.code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX)
    }

    const rootNames = items.map(it => it.fileName)
    const program = ts.createProgram({
      rootNames,
      options: baseOptions,
      host,
      oldProgram: round > 0 ? oldProgram : undefined,
    })
    oldProgram = program
    const allDiagnostics = ts.getPreEmitDiagnostics(program)

    for (const item of items) {
      if (item.done && round > 0) continue
      item.iterations = round + 1
      item.diagnostics = allDiagnostics
        .filter(d => (d.file ? d.file.fileName === item.fileName : true))
        .map(d => formatDiagnostic(d, item.fileName))

      const checker = program.getTypeChecker()
      const sf = program.getSourceFile(item.fileName) || item.sourceFile
      item.sourceFile = sf

      if (item.diagnostics.length === 0) {
        item.done = true
        continue
      }
      item.buildInfo = {
        code: item.code,
        hostBlockStart: item.buildInfo.hostBlockStart,
        hostBlockEnd: item.buildInfo.hostBlockEnd,
        typeSpans: item.buildInfo.typeSpans,
        sf,
      }
      item.bodyInnerOffsetInFile = item.buildInfo.hostBlockEnd
      const changed = analyzeItem(item, checker, program, printer, printerSourceFile)
      if (!changed) item.done = true
    }

    if (items.every(it => it.done)) break
  }

  return items.map(item => {
    const inferredVariables = []
    let externalFunctionCount = 0
    let externalComponentCount = 0
    const externalFunctions = []
    const externalComponents = []
    for (const decl of item.plan.hostDecls.values()) {
      if (decl.kind === 'external-function') {
        externalFunctionCount++
        externalFunctions.push(decl.name)
      } else if (decl.kind === 'external-component') {
        externalComponentCount++
        externalComponents.push(decl.name)
      } else {
        inferredVariables.push({ name: decl.name, type: decl.typeText, kind: decl.kind })
      }
    }
    for (const ann of item.plan.localAnnotations.values()) {
      inferredVariables.push({ name: ann.name, type: ann.typeText, kind: ann.kind })
    }
    inferredVariables.sort((a, b) => a.name.localeCompare(b.name))
    externalFunctions.sort()
    externalComponents.sort()

    const metadata = {
      inferredVariableCount: inferredVariables.length,
      inferredVariables,
      externalFunctionCount,
      externalFunctions,
      externalFunctionPlaceholders: [...externalFunctions],
      externalComponentCount,
      externalComponents,
    }
    return {
      code: item.code,
      diagnostics: item.diagnostics,
      passed: item.diagnostics.length === 0,
      iterations: item.iterations,
      inferredVariableCount: metadata.inferredVariableCount,
      externalFunctionCount: metadata.externalFunctionCount,
      externalComponentCount: metadata.externalComponentCount,
      metadata,
    }
  })
}

/**
 * Infer and strictly typecheck a single API snippet.
 * @param {string} code
 * @param {{ rootDir?: string, maxIterations?: number, compilerOptions?: object }} [options]
 */
export function inferExampleTypeContext(code, options = {}) {
  return inferExamplesTypeContext([code], options)[0]
}
