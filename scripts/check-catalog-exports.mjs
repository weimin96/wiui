import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const catalog = JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8'))
const registry = JSON.parse(readFileSync(resolve(root, 'registry/registry.json'), 'utf8'))
const dtsPath = resolve(root, 'packages/ui/dist/index.d.ts')

// Use the TypeScript Compiler API to inspect the true public contract of @weimin96/wiui
const program = ts.createProgram([dtsPath], {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  skipLibCheck: true,
})
const checker = program.getTypeChecker()
const sourceFile = program.getSourceFile(dtsPath)
assert(sourceFile, `Failed to load declaration entry: ${dtsPath}`)

const moduleSymbol = checker.getSymbolAtLocation(sourceFile)
assert(moduleSymbol, `Failed to resolve module symbol for ${dtsPath}`)

const exportedRuntime = new Map()
const exportedTypes = new Set()

for (const sym of checker.getExportsOfModule(moduleSymbol)) {
  const resolved = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym
  const name = sym.getName()
  const isValue = Boolean(resolved.flags & ts.SymbolFlags.Value)
  if (isValue) {
    const type = checker.getTypeOfSymbolAtLocation(resolved, sourceFile)
    const subMembers = checker
      .getPropertiesOfType(type)
      .map(p => p.getName())
      .filter(n => /^[A-Z]/.test(n))
    exportedRuntime.set(name, subMembers)
  } else {
    exportedTypes.add(name)
  }
}

const registryBlocks = new Set(registry.items.map(i => i.componentName))
const catalogNames = new Set(catalog.components.map(c => c.name))

// Explicitly allowed non-catalog runtime exports (providers, hooks, pure helpers, companion helpers)
const ALLOWED_EXTRA_RUNTIME_EXPORTS = new Set([
  'UIProvider',
  'UIPortal',
  'LocaleProvider',
  'useLocale',
  'useText',
  'createTranslator',
  'createLocaleValue',
  'zhCNMessages',
  'enUSMessages',
  'jaJPMessages',
  'arSAMessages',
  'zhCN',
  'enUS',
  'jaJP',
  'arSA',
  'getDefaultDirection',
  'resolveLocaleMessages',
  'useOverlayManager',
  'createOverlayManager',
  'Slot',
  'useUIOptions',
  'useToast',
  'OverflowTooltip',
  'AvatarGroup',
  'ChatTranscript',
  'clampValidPage',
  'resolveEffectiveSelection',
  'createAIStore',
  'adaptOpenAIResponsesEvent',
  'adaptVercelAIDataChunk',
  'adaptAnthropicStreamEvent',
  'useSelectionManager',
  'computeColumnAggregation',
  'exportGridToCsv',
  'parseGridCsv',
  'reduceAIEvent',
  'reduceAIEvents',
  'getAIEventDiagnostics',
  'validateAIEventSequence',
  'useTaskNotifications',
  'createForm',
  'useFormState',
  'useFormSelector',
  'useFormField',
  'useField',
  'FormSubmitError',
  'useLatestAsync',
  'useOptimisticAction',
  'useIdempotentAction',
  'useAsyncDialog',
  'usePaginatedState',
  'useScopedState',
  'MultiObjectInspector',
  'useAIConversation',
  'createAIStreamRuntime',
  'createSSEDecoder',
  'createFetchStreamTransport',
  'createCommandRegistry',
  'normalizeShortcutString',
  'useCommandRegistry',
  'countActiveFilterRules',
  'createFilterGroup',
  'evaluateFilterGroup',
  'evaluateFilterRule',
  'filterRowsByGroup',
  'isFilterGroup',
  'createTransactionBus',
  'createGridDataSource',
])

let verifiedUi = 0
let verifiedBlocks = 0
let plannedCount = 0

for (const entry of catalog.components) {
  if (entry.status === 'planned') {
    plannedCount += 1
    assert(
      !exportedRuntime.has(entry.name),
      `Catalog drift: "${entry.name}" is marked planned in COMPONENTS.json but exported in @weimin96/wiui/dist/index.d.ts`,
    )
    continue
  }

  if (entry.family === 'blocks') {
    assert(
      registryBlocks.has(entry.name),
      `Catalog drift: block "${entry.name}" (${entry.status}) is missing from registry/registry.json`,
    )
    verifiedBlocks += 1
  } else {
    assert(
      exportedRuntime.has(entry.name),
      `Catalog drift: "${entry.name}" (${entry.status}) is missing from packages/ui/dist/index.d.ts`,
    )
    verifiedUi += 1
  }
}

// Ensure no undocumented component runtime export silently slips past COMPONENTS.json
for (const runtimeName of exportedRuntime.keys()) {
  if (!catalogNames.has(runtimeName) && !ALLOWED_EXTRA_RUNTIME_EXPORTS.has(runtimeName)) {
    assert.fail(
      `Uncataloged runtime export "${runtimeName}" in @weimin96/wiui — add it to COMPONENTS.json or ALLOWED_EXTRA_RUNTIME_EXPORTS`,
    )
  }
}

const compoundCount = Array.from(exportedRuntime.values()).filter(subs => subs.length > 0).length

console.log(
  `Catalog-vs-TS-API check PASSED: ${verifiedUi} @weimin96/wiui catalog exports (${exportedRuntime.size} runtime, ${compoundCount} compound, ${exportedTypes.size} types), ${verifiedBlocks} registry blocks, ${plannedCount} planned`,
)
