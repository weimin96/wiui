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
  } else {
    typeMap.set(name, resolved)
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
    const props = []
    for (const prop of checker.getPropertiesOfType(type)) {
      const decl = prop.valueDeclaration ?? prop.declarations?.[0]
      if (!decl) continue
      const declFile = decl.getSourceFile().fileName
      // Only include props declared inside our @wii/ui package, skipping huge React HTMLAttributes lists
      if (!declFile.includes('/packages/ui/')) continue
      const propType = checker.getTypeOfSymbolAtLocation(prop, decl)
      const typeStr = checker.typeToString(propType)
      const required = !(prop.flags & ts.SymbolFlags.Optional)
      props.push({ name: prop.getName(), type: typeStr, required })
    }
    if (props.length > 0) return { propsType: typeName, props: props.slice(0, 24) }
  }
  return { propsType: null, props: [] }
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

writeFileSync(outPath, JSON.stringify({ generatedFrom: 'packages/ui/dist/index.d.ts', count: entries.length, components: entries }, null, 2) + '\n')
console.log(`Generated API manifest: ${entries.length} components -> apps/playground/src/api-manifest.json`)
