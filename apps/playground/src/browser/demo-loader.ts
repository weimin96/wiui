import type { DemoDefinition, DemoRegistry } from './types.js'
import { prepareDemoCode } from './demo-code.js'

const preparedDemoCache = new WeakMap<DemoDefinition, DemoDefinition>()

type DemoGroup =
  | 'collect'
  | 'detail'
  | 'reactbits'
  | 'mediaai'
  | 'showcase'
  | 'formv2'
  | 'effects'
  | 'uiControls'
  | 'uiDisplay'
  | 'workspaceA'
  | 'workspaceB'
  | 'data'
  | 'ai'
  | 'blocksMotion'
  | 'featured'
  | 'terminal'
  | 'listSettings'
  | 'statusIndicator'
  | 'fileList'

// Each catalog component has exactly one assignment to its lazy demo group.
const GROUP_MEMBERS: Array<[DemoGroup, string[]]> = [
  ['fileList', ['FileList']],
  ['statusIndicator', ['StatusIndicator']],
  ['listSettings', ['List', 'SettingsGroup', 'SettingsRow']],
  [
    'collect',
    ['WorkspaceTabs', 'DynamicIsland', 'OTPInput', 'InlineEdit', 'SetupChecklist', 'ProgressRing'],
  ],
  ['detail', ['RevealValue', 'ShortcutHints', 'ScrollMinimap']],
  ['mediaai', ['PromptComposer', 'ChatTurn', 'SidebarNav', 'ImageGallery', 'AudioPlayer']],
  ['showcase', ['BentoGrid', 'BorderBeam', 'OrbitingCircles', 'AnimatedBeam', 'AuroraBackground', 'LampEffect', 'TextureCard', 'FlipCard']],
  [
    'reactbits',
    ['ClickSpark', 'GlareHover', 'TiltCard', 'ScrollReveal', 'LogoLoop', 'Stepper', 'MagnifyDock', 'HoldButton'],
  ],
  ['formv2', ['Form', 'NumberInput', 'RangeSlider', 'CheckboxGroup', 'MultiSelect', 'DateRangePicker', 'Dropzone', 'MaskedInput', 'SegmentedControl', 'TagsInput', 'Accordion', 'Collapsible', 'SearchInput', 'PasswordInput', 'InputGroup', 'BottomSheet', 'Banner', 'KeyValue', 'DiffViewer', 'StreamingMarkdown', 'PropertyGrid', 'ShortcutRecorder', 'MessageBranch', 'ExecutionPlan']],
  ['effects', ['GlassSurface', 'Magnetic', 'CopyButton', 'AnimatedNumber', 'TextEffect']],
  [
    'uiControls',
    [
      'Button',
      'IconButton',
      'Input',
      'Textarea',
      'Checkbox',
      'Radio',
      'Switch',
      'Select',
      'NativeSelect',
      'Slider',
      'Combobox',
      'DatePicker',
      'TimePicker',
      'ColorPicker',
      'TreeSelect',
      'FileUpload',
      'FilterBar',
      'ButtonGroup',
      'SplitButton',
      'Link',
    ],
  ],
  [
    'uiDisplay',
    [
      'Tooltip',
      'Card',
      'Badge',
      'Tag',
      'Avatar',
      'Statistic',
      'Description',
      'Alert',
      'Progress',
      'Skeleton',
      'Spinner',
      'Empty',
      'Result',
      'Breadcrumb',
      'Pagination',
      'Menu',
      'Stack',
      'Grid',
      'ScrollArea',
      'Separator',
      'Table',
      'HoverCard',
      'Popover',
      'Drawer',
      'AlertDialog',
      'ContextMenu',
    ],
  ],
  ['workspaceA', ['SplitPanel', 'FloatingWindow', 'DockLayout', 'Dock', 'Toolbar', 'Sidebar', 'StatusBar']],
  ['terminal', ['Terminal']],
  ['workspaceB', ['CommandCenter', 'Sortable', 'Draggable', 'Resizable', 'Inspector', 'Workspace', 'HistoryPanel', 'LayerPanel', 'MiniMap', 'SelectionManager', 'NodeEditor', 'CanvasToolbar', 'Ruler', 'CodeEditor', 'MultiWindow']],
  [
    'data',
    [
      'DataTable',
      'DataGrid',
      'QueryBuilder',
      'Sparkline',
      'MiniChart',
      'ChartLegend',
      'ChartTooltip',
      'Trend',
      'Heatmap',
      'Cascader',
      'JSONEditor',
      'SchemaForm',
      'TreeGrid',
      'EditableTable',
      'Calendar',
      'Scheduler',
      'RichTextEditor',
      'FileExplorer',
      'Tree',
      'VirtualList',
      'Timeline',
      'LogViewer',
      'FileTree',
      'FilePicker',
      'FilePreview',
      'TransferList',
      'BulkActions',
    ],
  ],
  [
    'ai',
    [
      'ChatComposer',
      'ChatMessage',
      'StreamingText',
      'ReasoningPanel',
      'ToolCall',
      'ToolResult',
      'AgentTimeline',
      'TaskProgress',
      'Citation',
      'SourcePreview',
      'FileAttachment',
      'TokenUsage',
      'CodeBlock',
      'ArtifactPanel',
      'ConversationList',
      'ApprovalCard',
      'RunInspector',
      'ChangeReview',
      'ToolCallTree',
      'ApprovalQueue',
      'ConversationTree',
      'ContextInspector',
      'CostBreakdown',
      'ArtifactViewer',
      'PromptEditor',
      'AgentGraph',
      'RunReplay',
    ],
  ],
  ['blocksMotion', ['FileManager', 'ChatWorkspace', 'SettingsPage', 'Dashboard', 'ApprovalCenter', 'WorkbenchIDE', 'DataStudio', 'ProfessionalWorkspace', 'MorphCard', 'Spotlight']],
  [
    'featured',
    [
      'AsyncButton',
      'Toast',
      'Dialog',
      'DropdownMenu',
      'Tabs',
      'FloatingInspector',
      'MagneticWorkspace',
      'AdaptiveActionBar',
      'TaskNotifications',
      'AdaptivePanel',
    ],
  ],
]

// The raw assignments also let coverage tests detect duplicates before
// Object.fromEntries would silently discard a competing group.
export const demoGroupAssignments: ReadonlyArray<readonly [string, DemoGroup]> =
  GROUP_MEMBERS.flatMap(([group, names]) => names.map(name => [name, group] as const))

export const demoGroupByComponent: Record<string, DemoGroup> = Object.fromEntries(demoGroupAssignments)

const loaders: Record<DemoGroup, () => Promise<DemoRegistry>> = {
  fileList: () => import('./demos-file-list.js').then(module => module.fileListDemos),
  statusIndicator: () => import('./demos-status-indicator.js').then(module => module.statusIndicatorDemos),
  listSettings: () => import('./demos-list-settings.js').then(module => module.listSettingsDemos),
  collect: () => import('./demos-collect.js').then(module => module.collectDemos),
  detail: () => import('./demos-detail.js').then(module => module.detailDemos),
  reactbits: () => import('./demos-reactbits.js').then(module => module.reactbitsDemos),
  mediaai: () => import('./demos-media-ai.js').then(module => module.mediaAiDemos),
  showcase: () => import('./demos-showcase.js').then(module => module.showcaseDemos),
  formv2: () => import('./demos-forms.js').then(module => module.formV2Demos),
  effects: () => import('./demos-effects.js').then(module => module.effectsDemos),
  uiControls: () => import('./demos-ui-controls.js').then(module => module.uiControlsDemos),
  uiDisplay: () => import('./demos-ui-display.js').then(module => module.uiDisplayDemos),
  workspaceA: () => import('./demos-workspace-a.js').then(module => module.workspaceADemos),
  workspaceB: () => import('./demos-workspace-b.js').then(module => module.workspaceBDemos),
  terminal: () => import('./demos-terminal.js').then(module => module.terminalDemos),
  data: () => import('./demos-data.js').then(module => module.dataDemos),
  ai: () => import('./demos-ai.js').then(module => module.aiDemos),
  blocksMotion: () => import('./demos-blocks-motion.js').then(module => module.blocksMotionDemos),
  featured: () => import('./demos-featured.js').then(module => module.featuredDemos),
}

const groupCache = new Map<DemoGroup, Promise<DemoRegistry>>()

function loadGroup(group: DemoGroup): Promise<DemoRegistry> {
  const cached = groupCache.get(group)
  if (cached) return cached
  const pending = loaders[group]().catch(error => {
    groupCache.delete(group)
    throw error
  })
  groupCache.set(group, pending)
  return pending
}

export async function loadDemoForComponent(name: string): Promise<DemoDefinition | null> {
  const group = demoGroupByComponent[name]
  if (!group) return null
  const registry = await loadGroup(group)
  const base = registry[name] ?? null
  if (!base) return null

  const cached = preparedDemoCache.get(base)
  if (cached) return cached

  const wrapped: DemoDefinition = {
    ...base,
    code: variant => prepareDemoCode(base.code(variant), name).code,
  }
  preparedDemoCache.set(base, wrapped)
  return wrapped
}

export function prefetchDemoForComponent(name: string): void {
  const group = demoGroupByComponent[name]
  if (!group) return
  void loadGroup(group).catch(() => undefined)
}
