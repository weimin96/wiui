import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const catalog = JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8'))
const dtsPath = resolve(root, 'packages/ui/dist/index.d.ts')
const outPath = resolve(root, 'apps/playground/src/api-manifest.json')

const program = ts.createProgram([dtsPath], {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  skipLibCheck: true,
})
const checker = program.getTypeChecker()
const sourceFile = program.getSourceFile(dtsPath)
assert(sourceFile, `Missing declaration entry: ${dtsPath}`)

const moduleSymbol = checker.getSymbolAtLocation(sourceFile)
assert(moduleSymbol, `Missing module symbol for ${dtsPath}`)

const runtimeMap = new Map()
const runtimeSymMap = new Map()
const typeMap = new Map()

for (const sym of checker.getExportsOfModule(moduleSymbol)) {
  const resolved = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym
  const name = sym.getName()
  if (resolved.flags & ts.SymbolFlags.Value) {
    const t = checker.getTypeOfSymbolAtLocation(resolved, sourceFile)
    const members = checker
      .getPropertiesOfType(t)
      .map(p => p.getName())
      .filter(n => /^[A-Z]/.test(n))
    runtimeMap.set(name, members)
    runtimeSymMap.set(name, resolved)
  } else {
    typeMap.set(name, resolved)
  }
}

function extractPropsFromType(type, typeName) {
  const props = []
  for (const prop of checker.getPropertiesOfType(type)) {
    const decl = prop.valueDeclaration ?? prop.declarations?.[0]
    if (!decl) continue
    const declFile = decl.getSourceFile().fileName
    if (!declFile.includes('/packages/ui/')) continue
    const propType = checker.getTypeOfSymbolAtLocation(prop, decl)
    const typeStr = checker.typeToString(propType)
    const required = !(prop.flags & ts.SymbolFlags.Optional)
    props.push({ name: prop.getName(), type: typeStr, required })
  }
  return { propsType: typeName, props }
}

function extractPropsFromCallable(sym, fallbackName) {
  const t = checker.getTypeOfSymbolAtLocation(sym, sourceFile)
  const sig = t.getCallSignatures()[0]
  if (!sig) return null
  const firstParam = sig.getParameters()[0]
  if (!firstParam) return null
  const paramType = checker.getTypeOfSymbolAtLocation(firstParam, sourceFile)
  const extracted = extractPropsFromType(paramType, fallbackName)
  if (extracted.props.length > 0) return extracted
  // Fallback: include standard intrinsic props summary if component wraps an HTML element
  return {
    propsType: fallbackName,
    props: [{ name: '...props', type: checker.typeToString(paramType).slice(0, 120), required: false }],
  }
}

function extractPropsFor(componentName) {
  const candidates = [
    `${componentName}Props`,
    `${componentName}RootProps`,
    `${componentName}GroupProps`,
    `${componentName}ProviderProps`,
  ]
  for (const typeName of candidates) {
    const sym = typeMap.get(typeName)
    if (!sym) continue
    const type = checker.getDeclaredTypeOfSymbol(sym)
    const extracted = extractPropsFromType(type, typeName)
    if (extracted.props.length > 0) return extracted
  }
  // Inspect runtime function / compound Root signature directly (covers Toolbar, ContextMenu, StatusBar, Table, Spotlight)
  const runtimeSym = runtimeSymMap.get(componentName)
  if (runtimeSym) {
    const direct = extractPropsFromCallable(runtimeSym, `${componentName}Props`)
    if (direct) return direct
    const rtType = checker.getTypeOfSymbolAtLocation(runtimeSym, sourceFile)
    const rootProp = rtType.getProperty('Root')
    if (rootProp) {
      const fromRoot = extractPropsFromCallable(rootProp, `${componentName}.Root props`)
      if (fromRoot) return fromRoot
    }
  }
  return { propsType: null, props: [] }
}

// Documentation omits native React props. Keep the callable surface for name validation.
const propNames = {}
for (const [name, symbol] of runtimeSymMap) {
  if (!catalog.components.some(c => c.name === name && c.family !== 'blocks')) continue
  const type = checker.getTypeOfSymbolAtLocation(symbol, sourceFile)
  const root = type.getProperty('Root')
  const callable = root ? checker.getTypeOfSymbolAtLocation(root, sourceFile) : type
  const names = new Set()
  for (const signature of callable.getCallSignatures()) {
    const param = signature.getParameters()[0]
    if (!param) continue
    const props = checker.getTypeOfSymbolAtLocation(param, sourceFile)
    for (const variant of props.isUnion() ? props.types : [props]) {
      for (const prop of checker.getPropertiesOfType(variant)) names.add(prop.name)
    }
  }
  if (names.size) propNames[name] = [...names].sort().join(' ')
}

const entries = catalog.components.map(c => {
  const compoundMembers = runtimeMap.get(c.name) ?? []
  const { propsType, props } =
    c.family === 'blocks' ? { propsType: null, props: [] } : extractPropsFor(c.name)
  return {
    name: c.name,
    family: c.family,
    phase: c.phase,
    status: c.status,
    importSnippet:
      c.family === 'blocks'
        ? `registry/blocks/${c.name}.tsx`
        : `import { ${c.name} } from '@wii/ui'`,
    compoundMembers,
    propsType,
    props,
  }
})

writeFileSync(outPath, JSON.stringify({ generatedFrom: 'packages/ui/dist/index.d.ts', count: entries.length, components: entries, propNames }, null, 2) + '\n')
console.log(`Generated API manifest: ${entries.length} components -> apps/playground/src/api-manifest.json`)
