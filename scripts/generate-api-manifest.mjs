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

const PROP_DESCRIPTIONS = {
  id: '元素唯一标识，用于关联标签或无障碍属性',
  name: '字段或组件名称，用于表单提交与状态绑定',
  className: '附加到根元素的自定义 CSS 类名',
  style: '附加到根元素的内联样式对象',
  children: '组件内部渲染的子元素内容',
  ref: '指向底层真实 DOM 元素的 React Ref',
  asChild: '合并属性到唯一子元素而不额外包裹 DOM 节点',
  variant: '视觉变体风格',
  size: '控件尺寸规格',
  shape: '外观圆角或形状策略',
  tone: '语义色调（如信息、成功、警告、危险）',
  status: '当前业务或执行状态',
  type: '交互模式或原生元素类型',
  value: '受控模式的当前值',
  defaultValue: '非受控模式的初始值',
  onValueChange: '值发生变化时触发的回调函数',
  onChange: '值或输入变化时触发的事件回调',
  checked: '受控模式的勾选状态',
  defaultChecked: '非受控模式的初始勾选状态',
  onCheckedChange: '勾选状态变化时触发的回调',
  indeterminate: '半选状态（常用于树形或全选控制）',
  open: '受控模式的展开/打开状态',
  defaultOpen: '非受控模式的初始展开状态',
  onOpenChange: '打开或关闭状态变更时触发（含关闭原因）',
  disabled: '禁用交互并应用禁用无障碍语义',
  readOnly: '只读状态，允许查看与聚焦但禁止修改',
  required: '标记为必填字段并同步无障碍必填属性',
  invalid: '标记为校验失败状态并高亮错误边框',
  loading: '加载/处理中状态，防止重复触发并展示指示器',
  placeholder: '为空时显示的占位提示文本',
  label: '主标签或可访问名称文案',
  title: '标题文案或头部内容',
  description: '辅助描述或补充说明文案',
  hint: '字段下方的帮助提示信息',
  error: '错误提示信息',
  errorMessage: '失败或异常时的详细错误说明',
  icon: '前置或主视觉图标节点',
  prefix: '输入区域前缀内容或图标',
  suffix: '输入区域后缀内容或图标',
  action: '主操作或右侧附加动作区域',
  actions: '操作按钮集合或工具区节点',
  footer: '底部操作栏或补充信息区域',
  header: '头部自定义内容区域',
  clearable: '是否显示一键清空按钮',
  searchable: '是否启用内置搜索过滤输入框',
  collapsible: '是否允许折叠与展开内容区域',
  defaultCollapsed: '初始是否处于折叠状态',
  dismissible: '是否显示关闭按钮以允许用户关闭',
  dismissable: '是否允许通过遮罩或快捷键关闭',
  onDismiss: '点击关闭按钮后触发的回调',
  onClose: '关闭动作触发时的回调',
  onClear: '清空当前值时触发的回调',
  onSearch: '提交搜索词或输入搜索时触发的回调',
  onSelect: '选中某一项时触发的回调',
  onClick: '点击触发的交互事件回调',
  onBlur: '元素失去焦点时触发的回调',
  onFocus: '元素获得焦点时触发的回调',
  onCopy: '复制成功时触发的回调',
  onCopyError: '剪贴板不可用或复制失败时触发的回调',
  onRetry: '点击重试按钮时触发的回调',
  onCancel: '取消当前操作时触发的回调',
  onSubmit: '表单或输入提交时触发的回调',
  code: '需要展示的源码字符串内容',
  language: '代码语法语言标识（如 ts、json、bash）',
  filename: '显示在头部的文件名或路径',
  fileName: '显示在头部的文件名或路径',
  showLineNumbers: '是否在左侧显示行号',
  highlightLines: '需要高亮标记的行号数组（从 1 开始）',
  rows: '表格数据源行数组',
  columns: '列定义配置或网格列数',
  getRowKey: '根据行数据生成唯一稳定键值的函数',
  items: '列表、菜单或数据集合项数组',
  options: '可选项配置列表',
  nodes: '树形结构的层级节点数组',
  fields: '属性或表单字段配置数组',
  steps: '流程或执行计划的步骤数组',
  tabs: '标签页配置数组',
  branches: 'AI 回复多版本分支列表',
  page: '当前页码（从 1 开始）',
  pageSize: '每页展示的记录条数',
  totalCount: '数据总条数（用于分页计算）',
  totalPages: '总页数',
  onPageChange: '切换页码时触发的回调',
  manualPagination: '关闭内置切片分页，直接展示服务端当前页数据',
  manualSorting: '关闭内置客户端排序，交由服务端排序',
  manualFiltering: '关闭内置客户端筛选，交由服务端过滤',
  sort: '受控排序状态（列 ID 与升降序）',
  onSortChange: '排序状态变更时触发的回调',
  selection: '受控多选状态与选择范围',
  onSelectionChange: '选中项集合变更时触发的回调',
  streaming: '是否处于 AI 流式输出中',
  stopped: '是否已被用户手动停止生成',
  role: '消息角色（user / assistant / system）',
  content: '主体文本或富内容',
  text: '显示的文本字符串',
  before: '变更前的原始文本内容',
  after: '变更后的目标文本内容',
  min: '允许的最小数值或日期边界',
  max: '允许的最大数值或日期边界',
  step: '每次步进调节的增量值',
  precision: '保留的小数位数精度',
  locale: '本地化语言区域（如 zh-CN、en-US）',
  dir: '排版书写方向（ltr 或 rtl）',
  format: '格式化输出或显示格式',
  mask: '输入掩码模板（9 数字、a 字母、* 字母数字）',
  maxTags: '允许添加的最大标签数量上限',
  allowDuplicates: '是否允许输入重复标签',
  snap: '底部面板停靠高度档位（auto / half / full）',
  side: '浮层或抽屉弹出的方向边缘',
  align: '浮层相对触发元素的对齐方式',
  sticky: '是否启用吸顶粘性定位',
  bordered: '是否显示外边框与卡片容器样式',
  fullWidth: '是否撑满父容器全部宽度',
  layout: '内部排列方向或布局模式',
  height: '容器固定高度（像素）',
  itemHeight: '列表项估算或固定高度（像素）',
  overscan: '视口外额外预渲染的缓冲条目数',
  getItemKey: '根据列表项返回唯一键值的函数',
  renderItem: '自定义渲染单个列表项的函数',
  portalTarget: '自定义 Portal 挂载目标 DOM 容器',
  duration: '动画或提示持续时间（毫秒）',
  delay: '触发前延迟时间（毫秒）',
  disabledDates: '禁止选择的日期判定函数或列表',
  presets: '快捷预设选项列表',
  showSeconds: '是否显示秒钟选择列',
  use12Hours: '是否使用 12 小时制（AM/PM）',
  showAlpha: '是否显示透明度（Alpha）通道调节',
  inline: '是否直接内联展开而非浮层弹出',
  accept: '允许上传的文件类型（MIME 或扩展名）',
  maxSize: '单文件最大体积限制（字节）',
  maxFiles: '允许同时选择或上传的最大文件数',
  maxConcurrent: '最大并发上传任务数',
  onUpload: '执行单个文件上传的异步回调（支持进度与取消信号）',
  checkConflict: '检测快捷键冲突并返回提示文案的函数',
  'aria-label': '供读屏软件朗读的可访问名称',
  'aria-describedby': '关联辅助说明或错误提示元素的 ID',
  'aria-errormessage': '关联校验错误信息元素的 ID',
  'aria-invalid': '向辅助技术标明当前输入无效',
  'aria-required': '向辅助技术标明当前字段必填',
  '...props': '透传至底层原生 HTML 元素的标准属性',
}

function describeProp(propName, typeStr, jsdoc) {
  if (jsdoc) return jsdoc.replace(/\s+/g, ' ').trim()
  if (PROP_DESCRIPTIONS[propName]) return PROP_DESCRIPTIONS[propName]
  if (propName.startsWith('aria-')) return `无障碍属性 ${propName}`
  if (propName.startsWith('data-')) return `自定义数据属性 ${propName}`
  if (propName.startsWith('on') && propName.length > 2 && /[A-Z]/.test(propName[2])) {
    const action = propName.slice(2)
    return `${action} 事件回调函数`
  }
  if (propName.startsWith('default') && propName.length > 7 && /[A-Z]/.test(propName[7])) {
    const target = propName.slice(7, 8).toLowerCase() + propName.slice(8)
    return `非受控模式下 ${target} 的初始默认值`
  }
  if (propName.startsWith('show') && propName.length > 4 && /[A-Z]/.test(propName[4])) {
    return `控制是否显示 ${propName.slice(4)}`
  }
  if (propName.startsWith('max') && propName.length > 3 && /[A-Z]/.test(propName[3])) {
    return `${propName.slice(3)} 上限约束`
  }
  if (propName.startsWith('min') && propName.length > 3 && /[A-Z]/.test(propName[3])) {
    return `${propName.slice(3)} 下限约束`
  }
  if (propName.startsWith('render') && propName.length > 6 && /[A-Z]/.test(propName[6])) {
    return `自定义渲染 ${propName.slice(6)} 的函数`
  }
  if (propName.startsWith('get') && propName.length > 3 && /[A-Z]/.test(propName[3])) {
    return `获取 ${propName.slice(3)} 的取值函数`
  }
  if (typeStr === 'boolean') return `控制 ${propName} 开关状态`
  return `${propName} 配置参数`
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
    const jsdoc = ts.displayPartsToString(prop.getDocumentationComment(checker)).trim()
    const propName = prop.getName()
    props.push({
      name: propName,
      type: typeStr,
      required,
      description: describeProp(propName, typeStr, jsdoc),
    })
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
    props: [
      {
        name: '...props',
        type: checker.typeToString(paramType).slice(0, 120),
        required: false,
        description: PROP_DESCRIPTIONS['...props'],
      },
    ],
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
