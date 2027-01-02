import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  Layers,
  Menu,
  Monitor,
  Moon,
  Palette,
  Search,
  Sun,
  X,
} from 'lucide-react'
import {
  arSAMessages,
  Button,
  ColorPicker,
  CopyButton,
  enUSMessages,
  IconButton,
  Input,
  jaJPMessages,
  Popover,
  Select,
  Slider,
  Toast,
  UIProvider,
  useToast,
  zhCNMessages,
  type UIContrast,
  type UIMessages,
  type UIPreset,
} from '@weimin96/wiui'
import catalogData from '../../../../COMPONENTS.json'
import apiManifest from '../api-manifest.json'
import { loadDemoForComponent, prefetchDemoForComponent } from './demo-loader.js'
import {
  parseEditableProp,
  PreviewErrorBoundary,
  PreviewInstanceStore,
  PreviewPropsContext,
} from './preview-props-context.js'
import { applyPropOverridesToCode } from './preview-code.js'
import {
  PreviewPropsPanel,
  type PreviewEventLogItem,
} from './preview-props-panel.js'
import type { DemoDefinition, DemoVariant } from './types.js'
import './browser.css'

type CatalogEntry = {
  name: string
  zhName?: string
  phase: string
  family: string
  status: string
  use?: string
}

type ApiProp = {
  name: string
  type: string
  required: boolean
  description?: string
  enumOptions?: Array<string | number>
  defaultValue?: string
  min?: number
  max?: number
  unit?: string
}

type ApiPart = {
  name: string
  exportName?: string
  propsType: string | null
  props: ApiProp[]
}

type ApiEntry = {
  name: string
  family: string
  phase: string
  status: string
  importSnippet: string
  compoundMembers: string[]
  propsType: string | null
  props: ApiProp[]
  propTargetMember?: string | null
  parts?: ApiPart[]
}

type ThemeKey = 'light' | 'dark' | 'system'
type DensityKey = 'default' | 'compact' | 'comfortable'
type LocaleKey = 'zh-CN' | 'en-US' | 'ja-JP' | 'ar-SA'

const LOCALE_MESSAGES: Record<LocaleKey, UIMessages> = {
  'zh-CN': zhCNMessages,
  'en-US': enUSMessages,
  'ja-JP': jaJPMessages,
  'ar-SA': arSAMessages,
}

const catalog = (catalogData as { components: CatalogEntry[] }).components
const apiEntries = (apiManifest as { components: ApiEntry[] }).components
const apiByName = new Map(apiEntries.map(entry => [entry.name, entry]))

type DemoLoadState =
  | { name: string; attempt: number; status: 'ready'; demo: DemoDefinition | null }
  | { name: string; attempt: number; status: 'error'; error: unknown }

const FAMILY_ORDER = [
  'general',
  'form',
  'navigation',
  'feedback',
  'overlay',
  'data',
  'layout',
  'workspace',
  'ai',
  'motion',
  'blocks',
] as const

const FAMILY_LABEL: Record<string, string> = {
  general: '基础组件',
  form: '表单组件',
  navigation: '导航组件',
  feedback: '反馈组件',
  overlay: '浮层组件',
  data: '数据展示',
  layout: '布局与容器',
  workspace: '工作台组件',
  ai: 'AI 交互',
  motion: '动效与交互',
  blocks: '页面模板',
}

const STATUS_LABEL: Record<string, string> = {
  preview: '预览',
  experimental: '实验',
  planned: '规划中',
  beta: 'Beta',
  stable: '稳定',
  featured: '精选',
}

const THEMES: Array<{ id: ThemeKey; label: string; Icon: typeof Sun }> = [
  { id: 'light', label: '浅色', Icon: Sun },
  { id: 'dark', label: '深色', Icon: Moon },
  { id: 'system', label: '系统', Icon: Monitor },
]

const DENSITIES: Array<{ id: DensityKey; label: string }> = [
  { id: 'compact', label: '紧凑' },
  { id: 'default', label: '标准' },
  { id: 'comfortable', label: '宽松' },
]

const PRESETS: Array<{ id: UIPreset; label: string }> = [
  { id: 'clean', label: 'Clean' },
  { id: 'studio', label: 'Studio' },
  { id: 'expressive', label: 'Expressive' },
  { id: 'touch', label: 'Touch' },
]

const LOCALES: Array<{ id: LocaleKey; label: string }> = [
  { id: 'zh-CN', label: '中文' },
  { id: 'en-US', label: 'English' },
  { id: 'ja-JP', label: '日本語' },
  { id: 'ar-SA', label: 'العربية (RTL)' },
]

function readSelectedFromUrl(): string {
  if (typeof window === 'undefined') return 'Button'
  const candidate = new URLSearchParams(window.location.search).get('c')
  return candidate && catalog.some(entry => entry.name === candidate) ? candidate : 'Button'
}

function parsePrimitiveProps(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const clean: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        clean[key] = value
      }
    }
    return Object.keys(clean).length > 0 ? clean : null
  } catch {
    return null
  }
}

function readInitialVariantByComponent(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  const variant = params.get('v')
  return variant ? { [readSelectedFromUrl()]: variant } : {}
}

const EMPTY_OVERRIDES: Record<string, unknown> = {}
const FIRST_VARIANT_SCOPE = '__first_variant__'

// Canonicalize the default/first variant key so overrides made while the lazy demo
// module is still loading are not orphaned when real variant ids resolve.
function scopeVariantKey(explicitVariant: string | undefined, firstVariantId: string | undefined): string {
  if (!explicitVariant) return FIRST_VARIANT_SCOPE
  if (firstVariantId && explicitVariant === firstVariantId) return FIRST_VARIANT_SCOPE
  return explicitVariant
}

function scopeKeyOf(componentName: string, variantKey: string): string {
  return `${componentName}::${variantKey}`
}

function matchesQuery(entry: CatalogEntry, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  const familyLabel = FAMILY_LABEL[entry.family] ?? entry.family
  const haystack = `${entry.name} ${entry.zhName ?? ''} ${familyLabel} ${entry.family} ${entry.phase} ${entry.status} ${entry.use ?? ''}`.toLowerCase()
  return haystack.includes(needle)
}

type BrowserShellProps = {
  theme: ThemeKey
  density: DensityKey
  preset: UIPreset
  locale: LocaleKey
  reduced: boolean
  contrast: UIContrast
  onThemeChange: (theme: ThemeKey) => void
  onDensityChange: (density: DensityKey) => void
  onPresetChange: (preset: UIPreset) => void
  onLocaleChange: (locale: LocaleKey) => void
  onReducedChange: (reduced: boolean) => void
  onContrastChange: (contrast: UIContrast) => void
}

function BrowserShell({
  theme,
  density,
  preset,
  locale,
  reduced,
  contrast,
  onThemeChange,
  onDensityChange,
  onPresetChange,
  onLocaleChange,
  onReducedChange,
  onContrastChange,
}: BrowserShellProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [selectedName, setSelectedName] = useState<string>(readSelectedFromUrl)
  const [variantByComponent, setVariantByComponent] = useState<Record<string, string>>(readInitialVariantByComponent)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [tokenEditorOpen, setTokenEditorOpen] = useState(false)
  const [customPrimary, setCustomPrimary] = useState('')
  const [customDanger, setCustomDanger] = useState('')
  const [customCanvas, setCustomCanvas] = useState('')
  const [customSurface, setCustomSurface] = useState('')
  const [customBorder, setCustomBorder] = useState('')
  const [customRadius, setCustomRadius] = useState<number | null>(null)
  const [customContainerRadius, setCustomContainerRadius] = useState<number | null>(null)
  const [customFontSize, setCustomFontSize] = useState<number | null>(null)
  const [customFontFamily, setCustomFontFamily] = useState<'default' | 'sans' | 'serif' | 'mono'>('default')
  const [customShadow, setCustomShadow] = useState<'default' | 'flat' | 'elevated'>('default')
  const [customMotionScale, setCustomMotionScale] = useState<number | null>(null)

  const customTokenCount = [
    customPrimary !== '',
    customDanger !== '',
    customCanvas !== '',
    customSurface !== '',
    customBorder !== '',
    customRadius !== null,
    customContainerRadius !== null,
    customFontSize !== null,
    customFontFamily !== 'default',
    customShadow !== 'default',
    customMotionScale !== null,
  ].filter(Boolean).length

  const resetCustomTokens = () => {
    setCustomPrimary('')
    setCustomDanger('')
    setCustomCanvas('')
    setCustomSurface('')
    setCustomBorder('')
    setCustomRadius(null)
    setCustomContainerRadius(null)
    setCustomFontSize(null)
    setCustomFontFamily('default')
    setCustomShadow('default')
    setCustomMotionScale(null)
  }

  const customCssDeclarations = useMemo(() => {
    const declarations: string[] = []
    if (customPrimary) {
      declarations.push(
        `  --wii-primary: ${customPrimary};`,
        `  --wii-primary-hover: color-mix(in srgb, ${customPrimary} 86%, black);`,
        `  --wii-primary-active: color-mix(in srgb, ${customPrimary} 76%, black);`,
        `  --wii-primary-soft: color-mix(in srgb, ${customPrimary} 9%, transparent);`,
        `  --wii-primary-soft-strong: color-mix(in srgb, ${customPrimary} 16%, transparent);`,
        `  --wii-surface-selected: color-mix(in srgb, ${customPrimary} 9%, var(--wii-surface));`,
        `  --wii-focus-ring: color-mix(in srgb, ${customPrimary} 24%, transparent);`,
        `  --wii-focus-outline: ${customPrimary};`,
      )
    }
    if (customDanger) {
      declarations.push(
        `  --wii-danger: ${customDanger};`,
        `  --wii-danger-hover: color-mix(in srgb, ${customDanger} 86%, black);`,
      )
    }
    if (customCanvas) {
      declarations.push(`  --wii-canvas: ${customCanvas};`)
    }
    if (customSurface) {
      declarations.push(
        `  --wii-surface: ${customSurface};`,
        `  --wii-surface-raised: ${customSurface};`,
      )
    }
    if (customBorder) {
      declarations.push(
        `  --wii-border: ${customBorder};`,
        `  --wii-border-subtle: color-mix(in srgb, ${customBorder} 65%, transparent);`,
        `  --wii-control-border: ${customBorder};`,
      )
    }
    if (customRadius !== null) {
      declarations.push(
        `  --wii-radius: ${customRadius}px;`,
        `  --wii-radius-xs: ${Math.max(0, Math.round(customRadius / 2))}px;`,
        `  --wii-radius-control: ${customRadius}px;`,
        `  --wii-radius-pill: ${customRadius}px;`,
      )
    }
    if (customContainerRadius !== null) {
      declarations.push(
        `  --wii-radius-container: ${customContainerRadius}px;`,
        `  --wii-radius-overlay: ${Math.min(32, customContainerRadius + 4)}px;`,
      )
    }
    if (customFontSize !== null) {
      declarations.push(
        `  --wii-font: ${customFontSize}px;`,
        `  --wii-type-body: ${customFontSize}px;`,
      )
    }
    if (customFontFamily === 'sans') {
      declarations.push(`  --wii-font-sans: "Inter", "PingFang SC", system-ui, sans-serif;`)
    } else if (customFontFamily === 'serif') {
      declarations.push(`  --wii-font-sans: "Georgia", "Noto Serif SC", "Songti SC", serif;`)
    } else if (customFontFamily === 'mono') {
      declarations.push(`  --wii-font-sans: var(--wii-font-mono);`)
    }
    if (customShadow === 'flat') {
      declarations.push(
        `  --wii-shadow-xs: none;`,
        `  --wii-shadow-control: none;`,
        `  --wii-shadow-primary: none;`,
        `  --wii-shadow-menu: 0 2px 8px rgb(0 0 0 / 0.08);`,
      )
    } else if (customShadow === 'elevated') {
      declarations.push(
        `  --wii-shadow-control: 0 2px 6px rgb(16 24 20 / 0.12), 0 1px 2px rgb(16 24 20 / 0.06);`,
        `  --wii-shadow-primary: 0 4px 12px color-mix(in srgb, var(--wii-primary) 32%, transparent);`,
        `  --wii-shadow-menu: 0 18px 44px -10px rgb(16 24 20 / 0.24), 0 4px 12px rgb(16 24 20 / 0.1);`,
      )
    }
    if (customMotionScale !== null) {
      declarations.push(`  --wii-motion-scale: ${customMotionScale};`)
    }
    return declarations
  }, [
    customBorder,
    customCanvas,
    customContainerRadius,
    customDanger,
    customFontFamily,
    customFontSize,
    customMotionScale,
    customPrimary,
    customRadius,
    customShadow,
    customSurface,
  ])
  const [overridesByScope, setOverridesByScope] = useState<Record<string, Record<string, unknown>>>({})
  const [urlPropsVersion, setUrlPropsVersion] = useState(0)
  const [undoByScope, setUndoByScope] = useState<Record<string, Array<Record<string, unknown>>>>({})
  const [propsInspectorOpen, setPropsInspectorOpen] = useState(true)
  const [instanceStore] = useState(() => new PreviewInstanceStore())
  const [instanceTargetState, setInstanceTargetState] = useState<{ scopeKey: string; value: string }>({
    scopeKey: '',
    value: 'all',
  })
  const [demoState, setDemoState] = useState<DemoLoadState | null>(null)
  const [demoAttempt, setDemoAttempt] = useState(0)
  const [eventLogState, setEventLogState] = useState<{ scopeKey: string; items: PreviewEventLogItem[] }>({
    scopeKey: '',
    items: [],
  })
  const searchRef = useRef<HTMLInputElement | null>(null)
  const pendingUrlPropsRef = useRef<Record<string, unknown> | null>(
    typeof window !== 'undefined'
      ? parsePrimitiveProps(new URLSearchParams(window.location.search).get('props'))
      : null,
  )
  const eventBufferRef = useRef<PreviewEventLogItem[]>([])
  const eventTimerRef = useRef<number | null>(null)
  const eventIdRef = useRef(0)

  useEffect(() => {
    const styleId = 'wii-playground-theme-overrides'
    const existing = document.getElementById(styleId) as HTMLStyleElement | null
    if (customCssDeclarations.length === 0) {
      existing?.remove()
      return
    }
    const styleEl = existing ?? document.createElement('style')
    styleEl.id = styleId
    styleEl.textContent = `:root,\n[data-wii],\n[data-wii][data-wii-preset],\n[data-wii][data-wii-contrast] {\n${customCssDeclarations.join('\n')}\n}\n`
    if (!existing) document.head.appendChild(styleEl)
    return () => {
      styleEl.remove()
    }
  }, [customCssDeclarations])

  useEffect(() => {
    const onPopState = () => {
      const nextName = readSelectedFromUrl()
      const params = new URLSearchParams(window.location.search)
      const urlVariant = params.get('v')
      setSelectedName(nextName)
      setMobileNavOpen(false)
      if (urlVariant) {
        setVariantByComponent(prev => ({ ...prev, [nextName]: urlVariant }))
      }
      const urlProps = parsePrimitiveProps(params.get('props'))
      if (urlProps) {
        pendingUrlPropsRef.current = urlProps
        setUrlPropsVersion(value => value + 1)
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    return () => {
      if (eventTimerRef.current !== null) window.clearTimeout(eventTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      event.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const groups = useMemo(
    () =>
      FAMILY_ORDER.map(family => ({
        family,
        label: FAMILY_LABEL[family] ?? family,
        items: catalog.filter(entry => entry.family === family && matchesQuery(entry, query)),
      })).filter(group => group.items.length > 0),
    [query],
  )
  const matchCount = groups.reduce((sum, group) => sum + group.items.length, 0)

  const selectedEntry = catalog.find(entry => entry.name === selectedName) ?? catalog[0]!
  const activeName = selectedEntry.name
  const api = apiByName.get(selectedEntry.name)
  const rootPropKeys = (api?.props ?? []).map(prop => prop.name)
  const memberPropKeys: Record<string, string[]> = {}
  for (const part of api?.parts ?? []) {
    const shortName = part.name.includes('.') ? part.name.split('.').pop()! : part.name
    memberPropKeys[shortName] = part.props.map(prop => prop.name)
    if (part.name !== shortName) memberPropKeys[part.name] = memberPropKeys[shortName]!
  }
  const propTargetMember = api?.propTargetMember !== undefined
    ? api.propTargetMember
    : api?.compoundMembers.includes('Root')
      ? 'Root'
      : api?.compoundMembers.includes('Group')
        ? 'Group'
        : api?.compoundMembers.includes('Provider')
          ? 'Provider'
          : null
  const editableProps = (api?.props ?? [])
    .map(prop => ({ prop, editable: parseEditableProp(prop.name, prop.type, prop.enumOptions) }))
    .filter((item): item is { prop: ApiProp; editable: NonNullable<ReturnType<typeof parseEditableProp>> } => item.editable !== null)
  const loadedDemo =
    demoState && demoState.name === activeName && demoState.attempt === demoAttempt
      ? demoState
      : null
  const demo = loadedDemo?.status === 'ready' ? loadedDemo.demo : null
  const demoLoading = loadedDemo === null
  const demoError = loadedDemo?.status === 'error' ? loadedDemo.error : null

  useEffect(() => {
    let alive = true
    loadDemoForComponent(activeName)
      .then(demo => {
        if (alive) {
          setDemoState({ name: activeName, attempt: demoAttempt, status: 'ready', demo })
        }
      })
      .catch(error => {
        if (alive) {
          setDemoState({ name: activeName, attempt: demoAttempt, status: 'error', error })
        }
      })
    return () => {
      alive = false
    }
  }, [activeName, demoAttempt])

  const variants: DemoVariant[] = demo?.variants?.length
    ? demo.variants
    : [{ id: 'default', label: '默认' }]
  const activeVariant = variants.some(item => item.id === variantByComponent[selectedEntry.name])
    ? variantByComponent[selectedEntry.name]!
    : variants[0]!.id
  const scopeKey = scopeKeyOf(
    activeName,
    scopeVariantKey(variantByComponent[selectedEntry.name], demo ? variants[0]?.id : undefined),
  )
  useSyncExternalStore(instanceStore.subscribe, instanceStore.getVersion, instanceStore.getVersion)
  const instanceCount = instanceStore.getInstances(selectedEntry.name).length
  const targetInstance = instanceTargetState.scopeKey === scopeKey ? instanceTargetState.value : 'all'
  const codeInstanceIndex: number | 'all' =
    targetInstance !== 'all' && Number.isInteger(Number(targetInstance)) ? Number(targetInstance) : 'all'
  const propOverrides = overridesByScope[scopeKey] ?? EMPTY_OVERRIDES
  const scopeUndoStack = undoByScope[scopeKey] ?? []
  const codeTagCandidates = useMemo(() => {
    const list: string[] = []
    if (propTargetMember) list.push(`${selectedEntry.name}.${propTargetMember}`)
    for (const member of ['Root', 'Group', 'Provider']) {
      if (api?.compoundMembers.includes(member)) list.push(`${selectedEntry.name}.${member}`)
    }
    list.push(selectedEntry.name)
    return Array.from(new Set(list))
  }, [api, propTargetMember, selectedEntry.name])
  const rawDemoCode = demo ? demo.code(activeVariant) : ''
  const codeKindLabel = rawDemoCode.includes("from './blocks/") || rawDemoCode.includes('pnpm wii add ')
    ? 'Registry 模板'
    : /^import\s/m.test(rawDemoCode)
      ? '可运行示例'
      : 'API 片段'
  const codeText = demo
    ? applyPropOverridesToCode(rawDemoCode, propOverrides, codeTagCandidates, codeInstanceIndex)
    : ''
  const summary =
    demo?.summary ??
    selectedEntry.use ??
    (FAMILY_LABEL[selectedEntry.family] ?? selectedEntry.family)

  useEffect(() => {
    eventBufferRef.current = []
    return () => {
      eventBufferRef.current = []
      if (eventTimerRef.current !== null) {
        window.clearTimeout(eventTimerRef.current)
        eventTimerRef.current = null
      }
    }
  }, [scopeKey])

  const eventLogs = eventLogState.scopeKey === scopeKey ? eventLogState.items : []

  useEffect(() => {
    const pending = pendingUrlPropsRef.current
    if (!pending || !demo) return
    pendingUrlPropsRef.current = null
    setOverridesByScope(prev => ({ ...prev, [scopeKey]: pending }))
  }, [demo, scopeKey, urlPropsVersion])

  const updateScopeOverrides = (updater: (prev: Record<string, unknown>) => Record<string, unknown>, recordUndo = true) => {
    const current = overridesByScope[scopeKey] ?? EMPTY_OVERRIDES
    const next = updater(current)
    if (next === current) return
    if (recordUndo) {
      setUndoByScope(prev => ({
        ...prev,
        [scopeKey]: [...(prev[scopeKey] ?? []).slice(-49), current],
      }))
    }
    setOverridesByScope(prev => ({ ...prev, [scopeKey]: next }))
  }

  const clearCurrentOverrides = () => {
    updateScopeOverrides(prev => (Object.keys(prev).length > 0 ? {} : prev))
  }

  const handleControlledChange = (propName: string, value: string | number | boolean) => {
    setOverridesByScope(prev => {
      const current = prev[scopeKey] ?? EMPTY_OVERRIDES
      if (current[propName] === value) return prev
      return { ...prev, [scopeKey]: { ...current, [propName]: value } }
    })
  }

  const handlePreviewEvent = (name: string, summary: string) => {
    const capturedScope = scopeKey
    eventBufferRef.current.unshift({ id: ++eventIdRef.current, name, summary })
    if (eventTimerRef.current !== null) return
    eventTimerRef.current = window.setTimeout(() => {
      eventTimerRef.current = null
      const batch = eventBufferRef.current.splice(0, 20)
      if (batch.length === 0) return
      setEventLogState(prev => ({
        scopeKey: capturedScope,
        items: [...batch, ...(prev.scopeKey === capturedScope ? prev.items : [])].slice(0, 30),
      }))
    }, 150)
  }

  const handleUndo = () => {
    if (scopeUndoStack.length === 0) return
    const previous = scopeUndoStack[scopeUndoStack.length - 1]!
    setUndoByScope(prev => ({ ...prev, [scopeKey]: (prev[scopeKey] ?? []).slice(0, -1) }))
    setOverridesByScope(prev => ({ ...prev, [scopeKey]: previous }))
  }

  const handleShareParams = () => {
    const url = new URL(window.location.href)
    url.searchParams.set('c', activeName)
    url.searchParams.set('v', activeVariant)
    if (Object.keys(propOverrides).length > 0) {
      url.searchParams.set('props', JSON.stringify(propOverrides))
    } else {
      url.searchParams.delete('props')
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      navigator.clipboard.writeText(url.toString()).then(
        () => toast.show({ title: '已复制参数链接' }),
        () => reportCopyError(),
      )
    } catch {
      reportCopyError()
    }
  }

  const selectComponent = (name: string) => {
    setSelectedName(name)
    setMobileNavOpen(false)
    const url = new URL(window.location.href)
    url.searchParams.set('c', name)
    url.searchParams.delete('v')
    url.searchParams.delete('props')
    window.history.pushState({}, '', url)
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  const reportCopyError = () => {
    toast.show({
      title: '剪贴板不可用',
      description: '请手动选择内容复制。',
      variant: 'danger',
    })
  }

  return (
    <div className="browser-shell">
      <header className="browser-topbar">
        <div className="browser-topbar-inner">
          <div className="browser-topbar-left">
            <IconButton
              className="browser-menu-btn"
              variant="ghost"
              size="sm"
              aria-label="打开组件导航"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu size={18} />
            </IconButton>
            <a className="browser-brand" href={import.meta.env.BASE_URL}>
              <span className="browser-brand-mark" aria-hidden="true">
                <Layers size={16} />
              </span>
              <span>Wii UI</span>
            </a>
          </div>

          <label className="browser-search">
            <Search size={15} aria-hidden="true" />
            <Input
              ref={searchRef}
              type="search"
              aria-label="搜索组件"
              placeholder="搜索组件、分类或阶段"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
            {query && (
              <IconButton
                size="xs"
                variant="ghost"
                className="browser-search-clear"
                aria-label="清除搜索"
                onClick={() => setQuery('')}
              >
                <X size={14} aria-hidden="true" />
              </IconButton>
            )}
          </label>

          <div className="browser-topbar-actions">
            <div className="browser-segments" role="group" aria-label="主题">
              {THEMES.map(({ id, label, Icon }) => (
                <IconButton
                  key={id}
                  size="sm"
                  variant="ghost"
                  aria-label={label}
                  aria-pressed={theme === id}
                  onClick={() => onThemeChange(id)}
                >
                  <Icon size={15} />
                </IconButton>
              ))}
            </div>

            <Popover.Root open={tokenEditorOpen} onOpenChange={setTokenEditorOpen}>
              <Popover.Trigger>
                <Button
                  className="browser-density-trigger"
                  size="sm"
                  variant={tokenEditorOpen || customTokenCount > 0 ? 'primary' : 'ghost'}
                  aria-expanded={tokenEditorOpen}
                  aria-label="外观与主题设置"
                >
                  <Palette size={14} aria-hidden="true" />
                  <span>外观{customTokenCount > 0 ? ` (${customTokenCount})` : ''}</span>
                </Button>
              </Popover.Trigger>
              <Popover.Content
                side="bottom"
                align="end"
                className="browser-token-popover"
                aria-label="外观与主题设置"
              >
                <div className="browser-token-popover-head">
                  <strong>外观与主题</strong>
                  <div className="browser-token-popover-actions">
                    <CopyButton
                      size="xs"
                      variant="outline"
                      label="复制 CSS"
                      copiedLabel="已复制"
                      value={`[data-wii] {\n${customCssDeclarations.join('\n')}\n}`}
                      onError={reportCopyError}
                    />
                    <Button
                      size="xs"
                      variant="ghost"
                      disabled={customTokenCount === 0}
                      onClick={resetCustomTokens}
                    >
                      重置默认
                    </Button>
                  </div>
                </div>

                <div className="browser-token-section">
                  <div className="browser-token-section-title">基础外观</div>
                  <div className="browser-token-select-grid">
                    <div className="browser-token-field">
                      <span className="browser-token-label">视觉预设</span>
                      <Select
                        aria-label={`视觉预设：${PRESETS.find(item => item.id === preset)?.label}`}
                        className="browser-props-inspector-control browser-props-select"
                        value={preset}
                        options={PRESETS.map(item => ({ value: item.id, label: item.label }))}
                        onValueChange={value => onPresetChange(value as UIPreset)}
                      />
                    </div>
                    <div className="browser-token-field">
                      <span className="browser-token-label">信息密度</span>
                      <Select
                        aria-label={`信息密度：${DENSITIES.find(item => item.id === density)?.label}`}
                        className="browser-props-inspector-control browser-props-select"
                        value={density}
                        options={DENSITIES.map(item => ({ value: item.id, label: item.label }))}
                        onValueChange={value => onDensityChange(value as 'compact' | 'default' | 'comfortable')}
                      />
                    </div>
                  </div>
                  <div className="browser-token-field">
                    <span className="browser-token-label">语言与方向</span>
                    <Select
                      aria-label={`语言与方向：${LOCALES.find(item => item.id === locale)?.label}`}
                      className="browser-props-inspector-control browser-props-select"
                      value={locale}
                      options={LOCALES.map(item => ({ value: item.id, label: item.label }))}
                      onValueChange={value => onLocaleChange(value as 'zh-CN' | 'en-US' | 'ja-JP' | 'ar-SA')}
                    />
                  </div>
                  <div className="browser-token-toggles">
                    <Button
                      size="xs"
                      variant={reduced ? 'primary' : 'outline'}
                      aria-pressed={reduced}
                      onClick={() => onReducedChange(!reduced)}
                    >
                      减少动效
                    </Button>
                    <Button
                      size="xs"
                      variant={contrast === 'more' ? 'primary' : 'outline'}
                      aria-pressed={contrast === 'more'}
                      aria-label="高对比度"
                      onClick={() => onContrastChange(contrast === 'more' ? 'system' : 'more')}
                    >
                      高对比度
                    </Button>
                  </div>
                </div>

                <div className="browser-token-section">
                  <div className="browser-token-section-title">色彩</div>
                  <div className="browser-token-swatches">
                    {[
                      { label: '薄荷', hex: '#0b7f63' },
                      { label: '海蓝', hex: '#1d5fa7' },
                      { label: '靛青', hex: '#4f46e5' },
                      { label: '紫罗兰', hex: '#7c3aed' },
                      { label: '琥珀', hex: '#b45309' },
                      { label: '玫红', hex: '#be185d' },
                    ].map(sw => (
                      <Button
                        key={sw.hex}
                        size="xs"
                        variant={customPrimary === sw.hex ? 'primary' : 'outline'}
                        onClick={() => setCustomPrimary(sw.hex)}
                      >
                        <span
                          className="browser-token-dot"
                          style={{ background: sw.hex }}
                          aria-hidden="true"
                        />
                        {sw.label}
                      </Button>
                    ))}
                  </div>
                  <div className="browser-token-color-grid">
                    <div className="browser-token-field">
                      <span className="browser-token-label">主色 <code>--wii-primary</code></span>
                      <ColorPicker
                        triggerMode="popover"
                        aria-label="主色"
                        value={customPrimary || '#0b7f63'}
                        onValueChange={setCustomPrimary}
                      />
                    </div>
                    <div className="browser-token-field">
                      <span className="browser-token-label">危险色 <code>--wii-danger</code></span>
                      <ColorPicker
                        triggerMode="popover"
                        aria-label="危险色"
                        value={customDanger || '#b93b2f'}
                        onValueChange={setCustomDanger}
                      />
                    </div>
                    <div className="browser-token-field">
                      <span className="browser-token-label">画布底色 <code>--wii-canvas</code></span>
                      <ColorPicker
                        triggerMode="popover"
                        aria-label="画布底色"
                        value={customCanvas || '#f4f5f2'}
                        onValueChange={setCustomCanvas}
                      />
                    </div>
                    <div className="browser-token-field">
                      <span className="browser-token-label">表面底色 <code>--wii-surface</code></span>
                      <ColorPicker
                        triggerMode="popover"
                        aria-label="表面底色"
                        value={customSurface || '#fffefd'}
                        onValueChange={setCustomSurface}
                      />
                    </div>
                    <div className="browser-token-field">
                      <span className="browser-token-label">边框色 <code>--wii-border</code></span>
                      <ColorPicker
                        triggerMode="popover"
                        aria-label="边框色"
                        value={customBorder || '#e4e7e2'}
                        onValueChange={setCustomBorder}
                      />
                    </div>
                  </div>
                </div>

                <div className="browser-token-section">
                  <div className="browser-token-section-title">圆角与几何</div>
                  <div className="browser-token-slider-row">
                    <div className="browser-token-slider-head">
                      <span>控件圆角</span>
                      <code>{customRadius !== null ? `${customRadius}px` : '默认'}</code>
                    </div>
                    <Slider
                      min={0}
                      max={20}
                      step={2}
                      showValue={false}
                      aria-label="控件圆角"
                      value={customRadius ?? 12}
                      onValueChange={setCustomRadius}
                    />
                  </div>
                  <div className="browser-token-slider-row">
                    <div className="browser-token-slider-head">
                      <span>容器圆角</span>
                      <code>{customContainerRadius !== null ? `${customContainerRadius}px` : '默认'}</code>
                    </div>
                    <Slider
                      min={0}
                      max={28}
                      step={2}
                      showValue={false}
                      aria-label="容器圆角"
                      value={customContainerRadius ?? 16}
                      onValueChange={setCustomContainerRadius}
                    />
                  </div>
                </div>

                <div className="browser-token-section">
                  <div className="browser-token-section-title">排版、阴影与动效</div>
                  <div className="browser-token-slider-row">
                    <div className="browser-token-slider-head">
                      <span>正文字号</span>
                      <code>{customFontSize !== null ? `${customFontSize}px` : '默认 14px'}</code>
                    </div>
                    <Slider
                      min={12}
                      max={18}
                      step={1}
                      showValue={false}
                      aria-label="正文字号"
                      value={customFontSize ?? 14}
                      onValueChange={setCustomFontSize}
                    />
                  </div>
                  <div className="browser-token-select-grid">
                    <div className="browser-token-field">
                      <span className="browser-token-label">字体族</span>
                      <Select
                        aria-label="字体族"
                        className="browser-props-inspector-control browser-props-select"
                        value={customFontFamily}
                        options={[
                          { value: 'default', label: '系统默认' },
                          { value: 'sans', label: 'Inter 无衬线' },
                          { value: 'serif', label: '衬线体 Serif' },
                          { value: 'mono', label: '等宽字体 Mono' },
                        ]}
                        onValueChange={value => setCustomFontFamily(value as 'default' | 'sans' | 'serif' | 'mono')}
                      />
                    </div>
                    <div className="browser-token-field">
                      <span className="browser-token-label">阴影强度</span>
                      <Select
                        aria-label="阴影强度"
                        className="browser-props-inspector-control browser-props-select"
                        value={customShadow}
                        options={[
                          { value: 'default', label: '默认' },
                          { value: 'flat', label: '扁平无阴影' },
                          { value: 'elevated', label: '立体阴影' },
                        ]}
                        onValueChange={value => setCustomShadow(value as 'default' | 'flat' | 'elevated')}
                      />
                    </div>
                  </div>
                  <div className="browser-token-slider-row">
                    <div className="browser-token-slider-head">
                      <span>动效速率</span>
                      <code>{customMotionScale !== null ? `${customMotionScale}x` : '默认 1x'}</code>
                    </div>
                    <Slider
                      min={0}
                      max={2}
                      step={0.25}
                      showValue={false}
                      aria-label="动效速率"
                      value={customMotionScale ?? 1}
                      onValueChange={setCustomMotionScale}
                    />
                  </div>
                </div>
              </Popover.Content>
            </Popover.Root>

            <a className="browser-lab-link" href={`${import.meta.env.BASE_URL}?view=lab`}>
              工程验证
            </a>
          </div>
        </div>
      </header>

      <div className="browser-layout">
        <aside
          className={`browser-sidebar${mobileNavOpen ? ' is-open' : ''}`}
          aria-label="组件导航"
        >
          <div className="browser-sidebar-head">
            <span>组件</span>
            <span className="browser-sidebar-count">{matchCount}</span>
            <IconButton
              className="browser-sidebar-close"
              size="xs"
              variant="ghost"
              aria-label="关闭组件导航"
              onClick={() => setMobileNavOpen(false)}
            >
              <X size={16} />
            </IconButton>
          </div>
          <nav className="browser-sidebar-list" aria-label="组件分类">
            {groups.map(group => (
              <section key={group.family} className="browser-nav-group" aria-label={group.label}>
                <h2 className="browser-nav-group-title">
                  <span>{group.label}</span>
                  <span>{group.items.length}</span>
                </h2>
                <div className="browser-nav-items">
                  {group.items.map(entry => (
                    <button
                      key={entry.name}
                      type="button"
                      className="browser-nav-item"
                      aria-label={`${entry.zhName ?? entry.name} ${entry.name}`}
                      title={`${entry.zhName ?? entry.name} · ${entry.name}`}
                      data-active={entry.name === selectedEntry.name ? '' : undefined}
                      aria-current={entry.name === selectedEntry.name ? 'page' : undefined}
                      onPointerEnter={() => prefetchDemoForComponent(entry.name)}
                      onFocus={() => prefetchDemoForComponent(entry.name)}
                      onClick={() => selectComponent(entry.name)}
                    >
                      <span className="browser-nav-name">
                        <span className="browser-nav-zh">{entry.zhName ?? entry.name}</span>
                        <span className="browser-nav-en">{entry.name}</span>
                      </span>
                      {entry.status !== 'preview' && (
                        <span className="browser-nav-badge">{STATUS_LABEL[entry.status] ?? entry.status}</span>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            ))}
            {groups.length === 0 && (
              <div className="browser-sidebar-empty">
                <p>没有匹配的组件</p>
                <Button size="xs" variant="outline" onClick={() => setQuery('')}>
                  清除搜索
                </Button>
              </div>
            )}
          </nav>
        </aside>
        {mobileNavOpen && (
          <button
            type="button"
            className="browser-sidebar-backdrop"
            aria-label="关闭组件导航"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        <main className="browser-main" id="browser-main">
          <div className="browser-content">
            <nav className="browser-breadcrumb" aria-label="面包屑">
              <span>组件</span>
              <span aria-hidden="true">/</span>
              <span>{FAMILY_LABEL[selectedEntry.family] ?? selectedEntry.family}</span>
              <span aria-hidden="true">/</span>
              <strong>{selectedEntry.name}</strong>
            </nav>

            <header className="browser-comp-head">
              <div className="browser-comp-head-main">
                <div className="browser-comp-meta">
                  <span className="browser-pill">{FAMILY_LABEL[selectedEntry.family] ?? selectedEntry.family}</span>
                  <span className="browser-meta-text">{STATUS_LABEL[selectedEntry.status] ?? selectedEntry.status}</span>
                </div>
                <h1>{selectedEntry.name}</h1>
                <p className="browser-comp-summary">{summary}</p>
              </div>
              {api && (
                <CopyButton
                  value={api.importSnippet}
                  label="复制导入"
                  copiedLabel="已复制导入"
                  size="sm"
                  variant="outline"
                  className="browser-copy-import"
                  onError={reportCopyError}
                />
              )}
            </header>

            <section
              className="browser-panel browser-preview-panel"
              aria-label={`${selectedEntry.name} 预览`}
            >
              {(demo && variants.length > 1) || editableProps.length > 0 || Object.keys(propOverrides).length > 0 ? (
                <div className="browser-panel-head">
                  {demo && variants.length > 1 ? (
                    <div className="browser-variant-group" role="group" aria-label="变体">
                      {variants.map(variant => (
                        <Button
                          key={variant.id}
                          size="xs"
                          variant={variant.id === activeVariant ? 'primary' : 'outline'}
                          aria-pressed={variant.id === activeVariant}
                          onClick={() => {
                            setVariantByComponent(prev => ({
                              ...prev,
                              [selectedEntry.name]: variant.id,
                            }))
                            const url = new URL(window.location.href)
                            url.searchParams.delete('props')
                            url.searchParams.set('v', variant.id)
                            window.history.replaceState({}, '', url)
                          }}
                        >
                          {variant.label}
                        </Button>
                      ))}
                    </div>
                  ) : <span />}
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                    {Object.keys(propOverrides).length > 0 && (
                      <>
                        <span style={{ color: 'var(--wii-primary)', fontWeight: 600 }}>
                          已改 {Object.keys(propOverrides).length} 项
                        </span>
                        <Button size="xs" variant="ghost" onClick={clearCurrentOverrides}>
                          重置参数
                        </Button>
                      </>
                    )}
                    {editableProps.length > 0 && (
                      <Button
                        size="xs"
                        variant={propsInspectorOpen ? 'primary' : 'outline'}
                        aria-pressed={propsInspectorOpen}
                        onClick={() => setPropsInspectorOpen(v => !v)}
                      >
                        实时调参 ({editableProps.length})
                      </Button>
                    )}
                  </div>
                </div>
              ) : null}
              <div
                className="browser-preview-workspace"
                data-inspector-open={propsInspectorOpen && editableProps.length > 0 ? '' : undefined}
              >
                <div className="browser-preview-stage" data-preview-stage="">
                  {demoLoading ? (
                    <div className="browser-demo-loading" role="status">
                      正在加载示例…
                    </div>
                  ) : demoError ? (
                    <div className="browser-demo-fallback" role="alert">
                      <p>示例加载失败。</p>
                      <Button size="xs" variant="outline" onClick={() => setDemoAttempt(value => value + 1)}>
                        重试
                      </Button>
                    </div>
                  ) : demo ? (
                    <PreviewPropsContext.Provider
                      value={{
                        componentName: selectedEntry.name,
                        overrides: propOverrides,
                        hasOverrides: Object.keys(propOverrides).length > 0,
                        rootPropKeys,
                        memberPropKeys,
                        propTargetMember,
                        targetInstance,
                        instanceStore,
                        onControlledChange: handleControlledChange,
                        onEvent: handlePreviewEvent,
                      }}
                    >
                      <PreviewErrorBoundary
                        resetKey={`${selectedEntry.name}:${activeVariant}:${JSON.stringify(propOverrides)}`}
                        onReset={clearCurrentOverrides}
                      >
                        {demo.render(activeVariant)}
                      </PreviewErrorBoundary>
                    </PreviewPropsContext.Provider>
                  ) : (
                    <div className="browser-demo-fallback">
                      <p>该组件暂无精选交互示例。</p>
                      <code>{api?.importSnippet ?? selectedEntry.name}</code>
                    </div>
                  )}
                </div>

                {propsInspectorOpen && editableProps.length > 0 && (
                  <PreviewPropsPanel
                    items={editableProps}
                    overrides={propOverrides}
                    onSetProp={(name, value) =>
                      updateScopeOverrides(prev => ({ ...prev, [name]: value }))
                    }
                    onClearProp={name =>
                      updateScopeOverrides(prev => {
                        if (!Object.prototype.hasOwnProperty.call(prev, name)) return prev
                        const next = { ...prev }
                        delete next[name]
                        return next
                      })
                    }
                    onReset={clearCurrentOverrides}
                    canUndo={scopeUndoStack.length > 0}
                    onUndo={handleUndo}
                    onShare={handleShareParams}
                    events={eventLogs}
                    onClearEvents={() => {
                      eventBufferRef.current = []
                      setEventLogState({ scopeKey, items: [] })
                    }}
                    instanceCount={instanceCount}
                    targetInstance={targetInstance}
                    onTargetInstanceChange={value => setInstanceTargetState({ scopeKey, value })}
                  />
                )}
              </div>
            </section>

            <section className="browser-panel browser-code-panel" aria-label="示例代码">
              <div className="browser-panel-head">
                <div className="browser-code-title">
                  <h2>示例代码</h2>
                  {demo && <span className="browser-code-kind">{codeKindLabel}</span>}
                </div>
                <CopyButton
                  value={codeText}
                  label="复制代码"
                  copiedLabel="已复制"
                  size="xs"
                  variant="ghost"
                  disabled={!demo}
                  onError={reportCopyError}
                />
              </div>
              <pre className="browser-code" tabIndex={0}>
                <code>{demoLoading ? '正在加载示例…' : codeText}</code>
              </pre>
            </section>

            {api && (
              <section className="browser-panel browser-api-panel" aria-label="组件 API">
                <div className="browser-panel-head">
                  <h2>API 文档</h2>
                  <code className="browser-import-snippet">{api.importSnippet}</code>
                </div>
                {api.compoundMembers.length > 0 && (
                  <p className="browser-api-meta">
                    组合成员：{api.compoundMembers.map(member => `${selectedEntry.name}.${member}`).join('、')}
                  </p>
                )}
                {api.props.length > 0 ? (
                  <div className="browser-table-wrap">
                    <table className="browser-api-table">
                      <thead>
                        <tr>
                          <th scope="col">属性</th>
                          <th scope="col">类型</th>
                          <th scope="col">必填</th>
                          <th scope="col">说明</th>
                        </tr>
                      </thead>
                      <tbody>
                        {api.props.map(prop => (
                          <tr key={prop.name}>
                            <td><code>{prop.name}</code></td>
                            <td><code>{prop.type}</code></td>
                            <td>{prop.required ? '是' : '否'}</td>
                            <td>{prop.description ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="browser-api-meta">
                    {api.family === 'blocks'
                      ? 'Registry 组合模板，源码位于上方导入路径。'
                      : '使用标准 HTML 属性或复合子组件 Props。'}
                  </p>
                )}
                {api.parts && api.parts.filter(part => part.props.length > 0 && part.name !== (propTargetMember ?? '')).length > 0 && (
                  <div className="browser-api-parts">
                    {api.parts
                      .filter(part => part.props.length > 0 && part.name !== (propTargetMember ?? '') && part.name !== selectedEntry.name)
                      .map(part => (
                        <details key={part.name} className="browser-api-part">
                          <summary>
                            <code>{part.name.includes('.') ? part.name : `${selectedEntry.name}.${part.name}`}</code>
                            <span>{part.propsType ?? `${part.props.length} 项属性`}</span>
                          </summary>
                          <div className="browser-table-wrap">
                            <table className="browser-api-table">
                              <thead>
                                <tr>
                                  <th scope="col">属性</th>
                                  <th scope="col">类型</th>
                                  <th scope="col">必填</th>
                                  <th scope="col">说明</th>
                                </tr>
                              </thead>
                              <tbody>
                                {part.props.map(prop => (
                                  <tr key={prop.name}>
                                    <td><code>{prop.name}</code></td>
                                    <td><code>{prop.type}</code></td>
                                    <td>{prop.required ? '是' : '否'}</td>
                                    <td>{prop.description ?? '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </details>
                      ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

export function BrowserApp() {
  const [theme, setTheme] = useState<ThemeKey>('light')
  const [density, setDensity] = useState<DensityKey>('default')
  const [preset, setPreset] = useState<UIPreset>('clean')
  const [locale, setLocale] = useState<LocaleKey>('zh-CN')
  const [reduced, setReduced] = useState(false)
  const [contrast, setContrast] = useState<UIContrast>('system')
  return (
    <UIProvider
      theme={theme}
      density={density}
      preset={preset}
      locale={locale}
      messages={LOCALE_MESSAGES[locale]}
      motion={reduced ? 'reduced' : 'system'}
      contrast={contrast}
    >
      <Toast.Provider>
        <BrowserShell
          theme={theme}
          density={density}
          preset={preset}
          locale={locale}
          reduced={reduced}
          contrast={contrast}
          onThemeChange={setTheme}
          onDensityChange={setDensity}
          onPresetChange={setPreset}
          onLocaleChange={setLocale}
          onReducedChange={setReduced}
          onContrastChange={setContrast}
        />
      </Toast.Provider>
    </UIProvider>
  )
}
