import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const catalog = JSON.parse(readFileSync(resolve(root, 'COMPONENTS.json'), 'utf8'))
const dtsPath = resolve(root, 'packages/ui/dist/index.d.ts')
const outPath = resolve(root, 'apps/playground/src/api-manifest.json')
const standaloneDeclarations = catalog.components.filter(c => c.standaloneEntry).map(c => resolve(root, `packages/ui/dist/entries/${c.standaloneEntry}.d.ts`))

const program = ts.createProgram([dtsPath, ...standaloneDeclarations], {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  strict: true,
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

for (const moduleFile of [sourceFile, ...standaloneDeclarations.map(path => {
  const file = program.getSourceFile(path)
  assert(file, `Missing standalone declaration: ${path}`)
  return file
})]) {
  const symbol = checker.getSymbolAtLocation(moduleFile)
  assert(symbol, `Missing module symbol: ${moduleFile.fileName}`)
  for (const sym of checker.getExportsOfModule(symbol)) {
  const resolved = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym
  const name = sym.getName()
  if (resolved.flags & ts.SymbolFlags.Value) {
    const t = checker.getTypeOfSymbolAtLocation(resolved, moduleFile)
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
}

const MAX_TYPE_LEN = 120

// 基础属性中文语义字典：覆盖全部公开自定义属性，不拼接英文驼峰属性名。
const PROP_DESCRIPTIONS = {
  '...props': '透传至底层原生 HTML 元素的标准属性',
  id: '元素唯一标识，用于关联标签或无障碍属性',
  name: '字段或组件名称，用于表单提交与状态绑定',
  className: '附加到根元素的自定义 CSS 类名',
  style: '附加到根元素的内联样式对象',
  children: '组件内部渲染的子元素内容',
  ref: '指向底层真实 DOM 元素或组件实例的 React Ref，卸载后由 React 重置',
  asChild: '合并样式与交互行为到唯一子元素而不额外包裹 DOM 节点',
  variant: '视觉变体风格',
  size: '控件尺寸规格或大小参数',
  shape: '外观圆角或形状策略',
  tone: '语义色调（如信息、成功、警告、危险）',
  status: '当前业务或执行状态',
  type: '交互模式或原生元素类型',
  value: '受控模式的当前值',
  defaultValue: '非受控模式的初始值',
  onValueChange: '当前值发生变化时触发的回调',
  onChange: '输入内容或选中值变化时触发的回调',
  checked: '受控模式的勾选状态',
  defaultChecked: '非受控模式的初始勾选状态',
  onCheckedChange: '勾选状态变化时触发的回调',
  indeterminate: '半选状态（常用于树形或全选控制）',
  open: '受控模式的展开或打开状态，未传入时按非受控模式运行',
  defaultOpen: '非受控模式的初始展开状态',
  onOpenChange: '打开或关闭状态变更时触发（含关闭原因详情）',
  disabled: '禁用交互并应用禁用无障碍语义',
  readOnly: '只读状态，允许查看与聚焦但禁止修改',
  required: '标记为必填字段并同步无障碍必填属性',
  invalid: '标记为校验失败状态并高亮错误边框',
  loading: '加载或处理中状态，用于展示加载反馈并防止重复提交',
  placeholder: '为空时显示的占位提示文本',
  label: '主标签或可访问名称文案',
  title: '标题文案或头部内容',
  description: '辅助描述或补充说明文案',
  hint: '字段下方的帮助提示信息',
  error: '错误提示信息或内联错误状态',
  errorMessage: '失败或异常时的详细错误说明',
  icon: '前置或主视觉图标节点',
  prefix: '输入区域前缀内容或图标',
  suffix: '输入区域后缀内容或图标',
  action: '主操作配置或右侧附加动作节点',
  actions: '操作按钮集合或工具区节点',
  footer: '底部操作栏或补充信息区域',
  header: '头部自定义内容区域',
  clearable: '是否显示一键清空按钮',
  searchable: '是否启用内置搜索过滤输入框',
  collapsible: '是否允许折叠与展开内容区域',
  defaultCollapsed: '初始是否处于折叠状态',
  dismissible: '是否允许用户关闭当前提示或弹层',
  dismissable: '是否允许通过遮罩点击或快捷键关闭',
  onDismiss: '点击关闭按钮或触发关闭动作时执行的回调',
  onClose: '关闭动作触发时执行的回调',
  onClear: '清空当前值时触发的回调',
  onSearch: '提交搜索词或输入搜索时触发的回调',
  onSelect: '选中某一项时触发的回调',
  onClick: '点击触发的交互事件回调',
  onBlur: '元素失去焦点时触发的回调',
  onFocus: '元素获得焦点时触发的回调',
  onCopy: '复制成功时触发的回调',
  onCopyError: '剪贴板不可用或复制失败时触发的回调',
  onRetry: '点击重试按钮或触发重试时执行的回调',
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
  role: '消息或内容角色（如用户、助手、系统）',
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
  mask: '输入掩码模板（9 代表数字、a 代表字母、* 代表字母数字，其余为字面分隔符）',
  maxTags: '允许添加的最大标签数量上限',
  allowDuplicates: '是否允许输入重复标签',
  snap: '底部面板停靠高度档位（auto / half / full）',
  side: '浮层、抽屉或分割线所在的边缘方向',
  align: '对齐方式（如起始、末尾或两端对齐）',
  sticky: '是否启用吸顶或粘性定位',
  bordered: '是否显示外边框与容器描边样式',
  fullWidth: '是否撑满父容器全部宽度',
  layout: '内部排列方向或布局模式',
  height: '容器高度（数值按像素处理或传 CSS 长度）',
  itemHeight: '列表项高度（像素），用于虚拟滚动测量',
  overscan: '视口外额外预渲染的缓冲条目数',
  getItemKey: '根据列表项返回唯一键值的函数',
  renderItem: '自定义渲染单个列表项的函数',
  portalTarget: '自定义 Portal 挂载目标 DOM 容器',
  duration: '动画、媒体或提示的持续时间',
  delay: '触发前延迟时间（毫秒）',
  disabledDates: '禁止选择的日期判定函数或列表',
  presets: '快捷预设选项列表',
  showSeconds: '是否显示秒钟选择列',
  use12Hours: '是否使用 12 小时制（AM/PM）',
  showAlpha: '是否显示透明度通道调节滑块',
  inline: '是否直接内联展开而非浮层弹出',
  accept: '允许上传、粘贴或拖入的文件类型（MIME 类型或扩展名）',
  maxSize: '最大尺寸限制（文件场景为字节，布局场景为像素）',
  maxFiles: '允许同时选择或上传的最大文件数',
  maxConcurrent: '最大并发上传任务数',
  onUpload: '执行单个文件上传的异步回调（支持进度与取消信号）',
  checkConflict: '检测快捷键冲突并返回提示文案的函数',
  'aria-label': '供读屏软件朗读的可访问名称',
  'aria-describedby': '关联辅助说明元素 ID 的无障碍描述引用',
  'aria-errormessage': '关联校验错误信息元素 ID 的无障碍错误引用',
  'aria-invalid': '向辅助技术标明当前输入是否无效',
  'aria-required': '向辅助技术标明当前字段是否必填',
  ariaLabel: '供读屏软件朗读的无障碍名称文本',
  aberration: '玻璃折射边缘的红蓝通道分离色散强度',
  activationMode: '标签或选项的激活方式（automatic 聚焦即激活，manual 手动确认激活）',
  active: '是否处于激活点亮状态；切换为开启时可重放入场动效',
  activeId: '当前激活项的唯一标识',
  activeIndex: '当前激活项的索引位置',
  activeModes: '当前启用的能力模式标识数组，对应模式配置项的 id',
  addLabel: '添加按钮显示的无障碍或可见文案',
  alt: '图片的替代文本说明，供无障碍朗读与加载失败展示',
  animateSize: '内容变化或展开时是否平滑过渡高度动画',
  approval: '当前待审批记录数据对象（包含审批请求与上下文）',
  artwork: '播放器展示的封面艺术图节点',
  attached: '是否将相邻按钮无缝拼接为一体（消除内部边框间隙）',
  attachments: '附件列表配置数据',
  autoFocus: '挂载后是否自动聚焦到控件',
  autoGrow: '文本域是否随输入内容自动增高',
  avatar: '消息或用户头像节点',
  back: '翻转卡片背面展示的内容',
  badge: '通知徽标（布尔值显示圆点，数字或字符串显示数量/文字徽标）',
  baseSize: '停靠栏图标的基础尺寸（CSS 像素）',
  blur: '背景毛玻璃模糊半径（CSS 像素）或是否启用模糊',
  boundsRef: '限制拖拽、缩放或浮层移动范围的边界容器 Ref',
  brandIcon: '侧边栏品牌标识图标节点',
  breakpoint: '布局切换的响应式断点宽度（像素）',
  chips: '当前筛选条件标签集合',
  circle: '是否渲染为圆形外观',
  citation: '单条引用来源数据（标题、链接与片段）',
  citations: '引用来源列表数据',
  closeDelay: '指针移出后延迟关闭的时间（毫秒）',
  closeOnOutsideClick: '点击组件外部区域时是否自动关闭',
  collapsed: '受控的折叠状态',
  collapseLabel: '折叠按钮显示的无障碍或可见文案',
  color: '主视觉颜色值（如十六进制颜色）',
  colorFrom: '渐变或光束起始颜色',
  colorTo: '渐变或光束结束颜色',
  columnWidths: '各列受控宽度映射（列标识到像素宽度）',
  compact: '是否使用紧凑布局（如省略完整数字页码按钮）',
  completed: '已完成的项目或步骤数量',
  completionTokens: '模型生成内容消耗的 Token 数量',
  confirmLabel: '二次确认按钮文案；首次点击进入确认态，再次点击才执行操作',
  confirmTimeoutMs: '二次确认状态自动取消的等待时间（毫秒）',
  containerRef: '目标滚动容器或包裹起止端点的定位容器 Ref',
  copiedLabel: '复制成功后按钮短暂显示的文案',
  creatable: '是否允许在选项中直接创建新条目',
  createLabel: '根据输入搜索词生成“新建选项”提示文案的函数',
  currency: '货币单位代码（如 CNY、USD），用于货币格式化',
  currentStepId: '当前步骤的唯一标识',
  curvature: '曲线路径的垂直弯曲程度（占端点距离的比例）',
  danger: '是否使用危险警示样式',
  decorative: '是否作为纯装饰元素渲染（对辅助技术隐藏）',
  dedupeWindowMs: '通知去重时间窗口（毫秒），窗口内相同内容合并计数',
  defaultActiveModes: '非受控模式下初始启用的能力模式标识数组',
  defaultDock: '非受控模式下窗口或面板的初始停靠边缘',
  defaultDuration: '提示消息默认自动关闭时长（毫秒）',
  defaultExpanded: '非受控模式下初始展开状态',
  defaultFlipped: '非受控模式下初始翻面状态',
  defaultFormat: '颜色值初始显示格式',
  defaultIndex: '非受控模式下初始选中的索引位置',
  defaultItem: '非受控列表或集合的初始条目',
  defaultModelId: '非受控模式下初始选中的模型标识，未指定时默认取选项列表第一项',
  defaultPosition: '非受控模式下可拖拽元素的初始坐标位置',
  defaultRect: '非受控模式下浮动窗口的初始位置与尺寸矩形',
  defaultSelectedId: '非受控模式下初始选中项的唯一标识',
  defaultSize: '非受控模式下的初始尺寸（百分比或像素，视具体部件而定）',
  defaultTargetIds: '非受控模式下初始关联的目标标识数组',
  defaultValues: '表单命名字段的初始值集合',
  defaultVisible: '非受控模式下初始可见状态',
  delayDuration: '首次指针悬停到打开提示的延迟（毫秒），键盘聚焦立即打开',
  delayMs: '动效开始前的延迟时间（毫秒）',
  delta: '变化量或差值展示内容',
  deltaTone: '变化量的语义色调（中性、正向或负向）',
  dense: '是否使用更紧凑的间距与排布密度',
  deps: '依赖字段标识数组；这些字段变化时重新校验当前字段',
  detail: '补充细节内容（如按住修饰键或固定展开时显示的原始数值）',
  diff: '审批前预览代码或配置变更的结构化差异行数组',
  direction: '排列、滚动或动画方向',
  dismissLabel: '关闭按钮的无障碍名称文案',
  distance: '位移或进入动画的起始偏移距离（像素）',
  dockThreshold: '拖动触发自动停靠的边缘距离阈值（像素）',
  dockWidth: '停靠面板的宽度（像素）',
  dot: '是否以小圆点样式展示徽标',
  indicator: '替代圆点的非交互装饰图标，不加入无障碍名称',
  pulse: '显式让状态圆点或装饰图标缓慢呼吸，遵循减少动效设置',
  pulsePattern: '状态图标动效形式：整体呼吸或逐段点亮显式标记的 SVG 图形',
  feedback: '真实激活后对唯一显式标记 data-wii-feedback-icon 的图标短暂旋转，不代表操作已完成',
  onData: '真实本地键盘、输入法或安全粘贴产生的终端输入，不执行命令',
  onReady: '终端初始化完成并提供受控写入与适配接口',
  onInputRejected: '不安全或超出大小限制的终端输入被拒时的回调',
  autoFit: '根据容器有效尺寸自动适配终端行列',
  cursorStyle: '终端光标形状（方块、下划线或竖线）',
  scrollback: '终端可回看的历史行数（有界）',
  fontFamily: '终端单宽字体族，默认采用主题的等宽字体',
  fontSize: '终端字体大小（像素）',
  screenReaderMode: '启用终端屏幕阅读器辅助模式',
  draft: '表单草稿本地或异步持久化与挂载恢复配置',
  dynamicHeight: '是否启用列表项动态高度测量（以 itemHeight 或估算函数作为初始值）',
  edges: '允许用户调整尺寸的边缘或方向列表',
  elasticity: '指针悬停时的最大弹性位移距离（像素）',
  emptyText: '无数据或搜索无结果时显示的空状态文案',
  enabled: '是否启用当前功能开关（关闭时保留挂载但不激活效果）',
  enableShortcut: '是否启用快捷键监听与触发',
  entries: '日志或时间线条目列表',
  errorAction: '错误状态下的恢复动作按钮配置',
  errorActions: '按字段名（或表单级键名）映射的错误恢复操作按钮配置',
  errorLabel: '错误提示区域的前缀标签文案',
  estimateItemHeight: '估算未测量列表项高度的函数（像素）',
  expanded: '受控的展开状态',
  expandedRowKeys: '当前展开行的键值数组',
  expandLabel: '展开按钮显示的无障碍或可见文案',
  external: '是否为外部链接或外部跳转目标',
  fade: '是否启用边缘渐隐遮罩效果',
  fallback: '加载中、出错或数据缺失时渲染的兜底内容',
  featured: '是否以特色重点样式高亮展示',
  filterPredicate: '自定义行过滤判定函数，返回是否保留该行',
  filterQuery: '当前受控过滤搜索词',
  flipped: '受控的翻面状态',
  floating: '是否将浮岛固定在视口顶部居中悬浮',
  focusOnError: '提交校验失败后的焦点移动策略（聚焦摘要、首个错误字段或不移动）',
  formatStyle: '数字格式样式（如十进制、货币、百分比）',
  fromRef: '连线或动画起点的元素 Ref',
  front: '翻转卡片正面展示的内容',
  gap: '子元素之间的间距（间距档位或像素数值）',
  getLabel: '从数据项中提取显示文本标签的函数',
  glare: '是否启用表面高光眩光效果',
  glareOpacity: '高光眩光的不透明度百分比（0–100）',
  glareSize: '高光眩光半径占元素尺寸的百分比',
  gradientFrom: '渐变起始颜色值',
  gradientTo: '渐变结束颜色值',
  grain: '纹理噪点图层的不透明度（0 到 1）',
  groups: '侧边栏分组导航配置数组',
  guardUnsavedChanges: '表单有未保存修改时是否拦截关闭或页面刷新',
  hasMore: '是否还有更多数据可加载',
  hourStep: '时间选择器中小时选项的步进间隔',
  html: '富文本粘贴时可用的 HTML 内容或异步生成函数（与纯文本并列写入剪贴板）',
  idempotencyKey: '生成幂等键的工厂函数，避免重复提交产生重复副作用',
  imageUrl: '图片资源的 URL 地址',
  indicatorMotion: '选中指示器移动缓动方式（弹性微回弹或平滑标准曲线）',
  initialFocusRef: '弹层打开后初始焦点落点元素的 Ref',
  initialRate: '媒体播放器的初始倍速',
  inspector: '检查器侧边栏或属性面板内容节点',
  intensity: '发光或视觉效果的强度（比例或预设档位）',
  interactive: '是否启用指针跟随高光、悬停抬升或弹性位移等交互效果',
  intervalMs: '循环切换动效的间隔时间（毫秒）',
  itemEstimatedWidth: '列表项预估宽度（像素）',
  justify: '主轴方向的对齐分布方式',
  keepOpen: '切换选中项后是否保持菜单不关闭',
  keys: '快捷键文本或独立按键标签数组（如 ⌘S 或组合键数组）',
  length: '验证码或固定长度输入所需的字符位数',
  limit: '允许显示或处理的最大条目数量',
  lines: '骨架屏渲染的堆叠文本行数（末行缩短宽度）',
  loadingMore: '是否正在加载更多分页数据',
  loopDuration: '完成一轮完整循环动画所需的时长（秒）',
  marks: '滑块刻度标记点配置数组',
  maxDistance: '元素跟随指针移动的最大位移距离（像素）',
  maxHeight: '内容区域允许的最大高度（像素或 CSS 长度）',
  maxItems: '最多直接展示的条目数，超出部分折叠进可展开的省略按钮',
  maxLength: '允许输入的最大字符数限制及计数显示',
  maxRows: '文本域允许自动增长的最大行数',
  maxScale: '停靠栏图标在指针最近处的最大放大倍数',
  maxSelected: '最多允许同时选中的项目数量',
  maxTilt: '卡片 3D 倾斜效果在单轴上的最大旋转角度（度）',
  maxTime: '允许选择的最晚时间边界',
  maxVisible: '同一时间最多同时展示的可见条目数量',
  maxWidth: '容器允许的最大宽度（像素或 CSS 长度）',
  menuDisabled: '是否禁用菜单触发或菜单项交互',
  menuLabel: '菜单触发按钮的无障碍名称文案',
  menuThreshold: '触发菜单折叠收纳的剩余空间阈值',
  meta: '附加元信息展示内容（如时间、状态标签）',
  mimeType: '文件的 MIME 类型标识',
  minHeight: '容器允许的最小高度（像素）',
  minItemWidth: '网格或列表子项允许的最小宽度',
  minSize: '面板或分栏允许的最小尺寸（像素）',
  minTime: '允许选择的最早时间边界',
  minuteStep: '时间选择器中分钟选项的步进间隔',
  minWidth: '容器允许的最小宽度（像素）',
  mobilePlacement: '窄屏移动端下的面板排布位置（底部或侧边）',
  modelId: '当前选中模型的标识，对应模型选项的 id',
  models: '模型选择器配置列表（提供时在底部工具栏显示模型下拉框）',
  modes: '能力开关按钮组配置列表（如深度思考、联网搜索、知识库检索）',
  moreLabel: '展开更多内容按钮的文案',
  multiple: '是否允许同时选择多个文件或选项',
  narrowBreakpoint: '切换到窄屏单列布局的容器宽度阈值（像素）',
  offset: '判定当前激活区块时相对容器顶部的偏移距离（像素）',
  onActiveChange: '当前激活项标识变化时触发的回调',
  onActiveModesChange: '启用的能力模式标识集合变化时触发的回调',
  onAdd: '点击添加按钮请求新增条目时触发的回调',
  onApprove: '确认通过审批时触发的回调（回传审批记录标识）',
  onAttach: '添加附件时触发的上传处理回调（可返回就绪或失败结果）',
  onCallbackError: '主操作已成功但后续成功回调抛错时触发的错误回调（避免误触发重试）',
  onClearAll: '清空全部内容或全部通知时触发的回调',
  onClearQuote: '点击移除引用文本栏时触发的回调',
  onClearSelection: '清空当前选中项集合时触发的回调',
  onCollapsedChange: '折叠状态变化时触发的回调',
  onColumnWidthsChange: '列宽调整变化时触发的回调（回传列宽映射）',
  onComplete: '输入达到完整长度或流程完成时触发的回调',
  onConfirm: '确认操作执行时触发的回调',
  onCreateOption: '创建新选项时触发的回调（回传新选项标签）',
  onDelete: '删除条目时触发的回调（回传条目标识）',
  onDeny: '拒绝审批请求时触发的回调（回传审批记录标识）',
  onDock: '浮动窗口停靠到目标边缘时触发的回调',
  onDraftRestore: '本地或异步草稿恢复成功时触发的回调',
  onDragCommit: '拖拽结束并提交最终位置时触发的回调',
  onEnded: '媒体播放结束或流程结束时触发的回调',
  onEnter: '输入框按下回车键时触发的回调',
  onError: '发生错误或媒体加载失败时触发的回调',
  onExpandedChange: '展开状态变化时触发的回调',
  onExpandedRowKeysChange: '展开行键值集合变化时触发的回调',
  onFeedback: '用户对消息提交点赞或点踩反馈时触发的回调',
  onFieldChange: '表单内字段值变更时触发的回调（回传字段标识与新值）',
  onFieldReset: '表单内指定字段被重置时触发的回调',
  onFilesSelected: '文件选择完成时触发的回调（回传所选文件数组）',
  onFlippedChange: '卡片翻面状态变化时触发的回调',
  onHiddenColumnIdsChange: '隐藏列标识集合变化时触发的回调',
  onIndexChange: '当前激活索引变化时触发的回调',
  onInvalid: '表单校验未通过时触发的回调（回传字段错误集合与当前值）',
  onLayoutCommit: '布局调整结束并提交时触发的回调（回传布局或位置尺寸数据）',
  onLoadChildren: '展开树节点时异步加载其子节点列表的回调',
  onLoadMore: '滚动触底或点击加载更多时请求下一页数据的回调',
  onModelChange: '选中模型变更时触发的回调（回传新模型标识）',
  onModEnter: '按下修饰键组合加回车（如 Cmd/Ctrl+Enter）时触发的回调',
  onOpen: '引用来源或目标被打开查看时触发的回调',
  onPageSizeChange: '每页条数变更时触发的回调',
  onPause: '媒体暂停或计时暂停时触发的回调',
  onPlay: '媒体开始播放时触发的回调',
  onPositionChange: '拖拽位置实时变化时触发的回调',
  onPrimaryClick: '主操作按钮被点击时触发的回调',
  onQueryChange: '搜索查询词变化时触发的回调',
  onRemove: '移除当前条目、附件或元素时触发的回调',
  onRemoveChip: '移除指定筛选标签时触发的回调（回传标签标识）',
  onReorder: '列表项拖拽排序完成时触发的回调（回传新顺序数组）',
  onResume: '恢复执行中断任务时触发的异步或同步回调',
  onRetryStep: '重试指定执行步骤时触发的回调（回传步骤标识）',
  onSave: '保存编辑结果时触发的回调（支持异步返回 Promise）',
  onSelectCommand: '用户选中斜杠快捷指令时触发的回调',
  onSelectedIdChange: '选中项标识变化时触发的回调',
  onSend: '用户提交消息内容时触发的回调（回传文本、附件与模型配置载荷）',
  onSizeChange: '面板或分栏尺寸实时变化时触发的回调',
  onSizeCommit: '尺寸拖拽结束并确认提交时触发的回调',
  onSpeak: '触发语音朗读时执行的回调',
  onStepClick: '点击流程步骤项时触发的回调（回传步骤标识与索引）',
  onStop: '点击停止按钮中止流式生成或进行中的操作时触发的回调',
  onSuccess: '异步操作成功后触发的回调',
  onTargetIdsChange: '目标元素标识集合变化时触发的回调',
  onTimeUpdate: '媒体播放当前时间更新时触发的回调',
  onToolToggle: '工具启用状态切换时触发的回调（回传工具标识）',
  onValuesChange: '表单内任意字段值变化时触发的回调（回传全部当前值）',
  onVisibleChange: '组件可见性变化时触发的回调',
  onVoiceToggle: '点击切换语音听写开关时触发的回调',
  once: '进入视口触发一次后是否不再重复播放动效',
  openDelay: '悬停触发浮层打开前的等待延迟（毫秒）',
  output: '工具或命令执行的输出文本内容',
  padding: '容器内边距（像素数值或 CSS 长度）',
  pageSizeOptions: '分页器可选的每页条数选项列表',
  paneId: '分栏窗格的唯一标识',
  panels: '工作台面板布局与内容定义数组',
  pathColor: '路径或连线的描边颜色',
  paused: '是否暂停动画运行而不卸载组件节点',
  pauseOnHover: '指针悬停时是否暂停自动轮播或计时',
  peaks: '音频波形的归一化振幅数组（0–1），未提供时绘制确定性兜底波形',
  pendingLabel: '异步操作进行中按钮显示的等待文案',
  perspective: '3D 变换透视景深距离（像素）',
  picker: '日期选择器的粒度（日、月、年或日期时间）',
  position: '受控的坐标位置（如左上角 x、y）',
  preventWheelChange: '聚焦时是否阻止鼠标滚轮误改数值',
  previewText: '代码或配置变更前展示的预览文本',
  progress: '任务进度百分比（0–100），渲染为紧凑进度环或展开进度条',
  promptTokens: '输入提示词消耗的 Token 数量',
  query: '当前搜索或过滤查询字符串',
  quotedText: '显示在输入框上方可移除引用栏中的引用文本',
  radius: '圆角半径或轨道半径（像素）',
  range: '指针影响范围半径（像素）',
  rates: '可选播放倍率数组',
  refraction: '液态玻璃边缘折射的位移强度',
  removable: '是否允许移除当前条目或标签',
  removeLabel: '移除按钮显示的无障碍或可见文案',
  renderExpandedRow: '自定义渲染行下方展开详情内容的函数',
  resetAfterMs: '成功或状态反馈自动恢复默认样式的间隔时间（毫秒）',
  retryLabel: '重试按钮显示的无障碍或可见文案',
  reValidateOn: '已有错误的字段再次触发校验的时机',
  reverse: '是否反向播放动画或反向排列内容',
  rightIcon: '按钮主内容区右侧的后置图标节点，包裹在无障碍隐藏的图标槽位中',
  rowHeight: '行高或网格行轨道高度（像素或 CSS 长度）',
  rowSpan: '卡片或网格项纵向跨行数量',
  saturation: '背景毛玻璃饱和度百分比',
  scaleOnHover: '指针悬停元素时应用的缩放倍率',
  schema: '表单字段与校验规则的结构描述对象',
  scope: '状态或存储隔离的作用域标识',
  scopeKey: '局部状态或持久化命名空间的键值',
  searchPlaceholder: '搜索输入框为空时显示的占位提示文案',
  secondStep: '时间选择器中秒钟选项的步进间隔',
  sections: '页面锚点区块导航配置数组',
  segments: '分段进度条的各段数据配置数组',
  selectable: '是否开启菜单选择模式（选中项成为当前主操作）',
  selectAll: '当前是否处于全选状态',
  selectAllLabel: '全选复选框的可访问标签文案',
  selected: '受控的选中高亮状态',
  selectedId: '当前选中项的唯一标识',
  selectedIds: '当前选中项标识集合数组',
  separator: '分隔符节点或文本内容',
  serverErrors: '服务端下发的字段错误集合（对应字段编辑后自动清除该错误）',
  shortcut: '显示在提示气泡内的键盘快捷键说明（如 ⌘K）',
  showColumnToggle: '是否显示内置的列显隐切换菜单',
  showCount: '是否显示字符计数或数量统计',
  showErrorSummary: '提交校验失败时是否显示顶部错误汇总面板',
  showExternalIcon: '外部链接旁是否显示外链跳转图标',
  showFormatSwitch: '是否允许切换颜色显示格式（HEX、RGB、HSL）',
  showHandle: '是否显示拖拽手柄元素',
  showLabel: '是否显示可见标签文字',
  showPasswordToggle: '密码输入框是否显示明文/密文切换按钮',
  showPath: '是否显示完整路径信息',
  showQuickJumper: '是否显示页码快速跳转输入框',
  showStateIcon: '是否显示当前状态对应的图标',
  showStepper: '数字输入框是否显示上下步进按钮',
  showToday: '日期面板是否显示“今天”快捷按钮',
  showToggle: '是否显示折叠/展开切换按钮',
  showValue: '是否在滑块或进度旁显示当前数值文本',
  showVoice: '是否显示语音听写切换按钮',
  siblingCount: '分页当前页两侧显示的相邻页码按钮数量（默认 1）',
  sidebar: '侧边栏自定义内容区域节点',
  sideOffset: '浮层与触发元素之间的侧边偏移距离（像素）',
  sizeBytes: '文件大小字节数，用于格式化展示体积',
  sizeLabel: '尺寸信息旁边的辅助说明文案',
  skipDelayDuration: '上一条提示关闭后 600 毫秒内，连续指针悬停到打开下一条提示的延迟（毫秒）',
  slashCommands: '输入斜杠 / 时唤起的快捷指令列表',
  softDisabled: '软禁用状态：保持按钮可聚焦（供提示气泡说明禁用原因）但阻止激活',
  sourceTitle: '引用来源或关联文档的标题',
  span: '网格布局中跨列占据的列数或整行标识',
  sparkCount: '点击时迸发的粒子数量',
  spinnerDelay: '加载指示器的延迟显示时间（毫秒）',
  loadingText: '加载中在指示器旁并排显示的辅助文案',
  leftIcon: '按钮或控件主内容区左侧的前置图标节点',
  orientation: '排列或分栏方向（horizontal 水平，vertical 垂直）',
  storageKey: '本地持久化存储使用的键名（用于保存与恢复布局、草稿或面板状态）',
  striped: '是否使用条纹纹理填充进度条或表面',
  durationMs: '动画或过渡效果的持续时长（毫秒）',
  src: '图片、音频等媒体资源的地址',
  stacked: '是否在层叠样式中收拢显示多条消息卡片',
  startAngle: '圆周轨道排布的起始角度（度）',
  statusBar: '底部状态栏内容区域节点',
  strokeWidth: '描边线条宽度（像素）',
  submitTimeoutMs: '表单提交超时时间（毫秒），超时后中止进行中的提交并报告超时',
  submitting: '表单是否处于提交进行中状态',
  subtitle: '副标题或辅助标题文案',
  successDuration: '成功状态提示保留的时长（毫秒），到期后恢复默认状态',
  successLabel: '操作成功后按钮或状态位显示的文案',
  suggestions: '输入为空时显示在输入区上方的快捷提问建议标签',
  summary: '摘要文案或概括性说明内容',
  swatches: '色板预选颜色值数组',
  targetIds: '关联目标元素的标识数组',
  targetTitle: '关联目标对象的标题名称',
  thickness: '环形进度条描边厚度（像素）',
  threshold: '触发效果或状态切换的阈值（如可见比例阈值）',
  timeoutMs: '异步动作超时时间（毫秒），超时后中止并标记失败',
  tool: '单次工具调用的记录数据（名称、参数与状态）',
  tools: '底部工具栏工具按钮配置列表',
  tooltip: '悬停或聚焦时显示的提示气泡文本',
  topScrollbar: '表格内容横向溢出时在表格上方同步显示一条镜像横向滚动条',
  toRef: '连线或动画终点的元素 Ref',
  total: '数据总条数，提供后显示对应总量文案',
  trigger: '触发交互的方式或触发器内容节点',
  triggerMode: '颜色面板等内容的触发方式（内联展开或浮层触发器）',
  typeLabel: '文件或条目类型标签的显示文案',
  underline: '链接下划线显示策略（悬停显示、常显或不显示）',
  unit: '数值单位后缀文本（如 px、%、ms 等）',
  validate: '自定义校验函数，返回错误提示或布尔结果',
  validateFile: '校验单个文件的函数，返回错误提示文本',
  validateOn: '尚无错误的字段首次触发校验的时机',
  validateTag: '校验标签输入是否合法的函数',
  valueProp: '指定表单控件绑定 checked 配对属性还是 value 配对属性',
  version: '版本号文本',
  visible: '受控的可见状态',
  voiceActive: '受控的语音听写激活状态',
  weekStartsOn: '每周起始日（0 代表周日，1 代表周一）',
  width: '容器宽度（像素数值或 CSS 长度）',
  words: '轮换文字动效依次循环展示的词语数组',
  wrap: '是否允许子元素在空间不足时换行',
}

// 源英文 JSDoc 的精确中文翻译（保留源码语义，不原样输出英文说明）。
const JSDOC_ZH = {
  'Optional text shown alongside the spinner while loading.': '加载中在指示器旁并排显示的辅助文案（仅在加载遮罩显示时出现）',
  'Marks a toggle button as pressed (sets aria-pressed and data-pressed).': '标记切换按钮当前处于按下选中状态（同步设置 aria-pressed 与 data-pressed）',
  'Keeps the button focusable (for Tooltip/disabledReason) while preventing activation.': '保持按钮可被聚焦（便于悬停提示说明禁用原因），但阻止点击或键盘激活',
  'Render styles and behavior onto the single child element (e.g. a router Link).': '将样式与交互行为合并到唯一子元素上（例如路由链接），不额外包裹按钮节点',
  'Value identifier when used inside a selectable ButtonGroup.': '在可选择按钮组内使用时的值标识，用于匹配组内选中值',
  'Optional 2-step confirmation label; first click enters confirm state, second click executes.': '可选的二次确认按钮文案：首次点击进入确认态，再次点击才真正执行操作',
  'Auto-cancels confirm state after this many ms (default 3500).': '确认状态保持该毫秒数后自动取消（默认 3500 毫秒）',
  'Optional timeout (ms) before the active async action is aborted and marked failed.': '可选超时时间（毫秒），超时后中止进行中的异步动作并标记为失败',
  'Called if `onSuccess` throws after the action itself already succeeded (prevents false retry).': '主操作本身已成功但 onSuccess 回调抛错时触发（避免误判为操作失败而重试）',
  'Optional hover/focus tooltip text; defaults to none unless provided or shortcut is set.': '悬停或聚焦时显示的气泡提示文案；未显式传入且未设置快捷键时不显示',
  'Optional keyboard shortcut hint displayed inside the tooltip (e.g. \'⌘K\').': '可选的键盘快捷键提示，显示在气泡提示内部（如 ⌘K）',
  'Optional notification dot (`true`) or count/text badge (`number | string`).': '可选通知徽标：布尔值 true 显示小圆点，数字或字符串显示数量或文字徽标',
  'Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref).': '获取底层组件实例引用的 Ref；组件卸载时 React 会将 ref.current 置为 null（或以 null 调用回调 Ref）',
  'Smoothly animate height when body content changes while open.': '弹层打开期间主体内容高度变化时平滑过渡高度动画',
  'Keep menu open after toggling (default true for multi-select checkboxes).': '切换选中状态后保持菜单不关闭（多选复选场景默认开启）',
  'Indicator travel easing: spring overshoots slightly, smooth uses the standard curve.': '选中指示器移动缓动曲线：弹性缓动带轻微过冲，平滑缓动使用标准曲线',
  'Defines a string value that labels the current element.': '定义当前元素的无障碍文本标签，供读屏软件识别',
  'Visually join adjacent buttons with seamless inner edges.': '将相邻按钮在视觉上无缝拼接，消除相邻内侧边缘间隙',
  'Propagate variant, size, disabled, or softDisabled to child Buttons.': '向内部子按钮统一下发视觉变体、尺寸、禁用或软禁用状态',
  'Controlled selected value for segmented/toggle ButtonGroup (matches Button `groupValue`).': '分段或切换按钮组的受控选中值（与按钮的 groupValue 匹配）',
  'When true, selecting an item from the menu makes it the active primary action (GitHub Merge pattern).': '开启后从菜单中选择某项会将其设为当前生效的主操作（合并下拉主按钮模式）',
  'Text (or lazy/async generator) written to the clipboard.': '写入剪贴板的文本内容（支持字符串或惰性/异步生成函数）',
  'Optional HTML representation for rich-text paste alongside plain text.': '可选的 HTML 富文本内容表示，粘贴时与纯文本一并写入剪贴板',
  'Picker granularity: date (YYYY-MM-DD), month (YYYY-MM), year (YYYY), or datetime (YYYY-MM-DDTHH:mm).': '选择器粒度：日（年-月-日）、月（年-月）、年，或日期时间（年-月-日 时:分）',
  'Render full spectrum inline (default) or inside a compact popover trigger.': '色板全谱内联展开渲染（默认），或收进紧凑的浮层触发器中',
  'Show opacity slider and output 8-digit hex when alpha < 1.': '显示透明度调节滑块，并在透明度小于 1 时输出 8 位十六进制颜色',
  'Allow switching display format between HEX, RGB and HSL.': '允许在十六进制、RGB 与 HSL 颜色显示格式之间切换',
  'Show semantic icon by default; pass false to hide or a custom ReactNode.': '默认按语义色调显示对应图标；传布尔 false 隐藏或传自定义节点替换',
  'Allow dismissing the alert.': '是否显示关闭按钮允许用户关闭该警告提示',
  'Render multiple stacked text lines (last line shortened to 70%).': '渲染多行堆叠的骨架文本（最后一行宽度缩短至约 70%）',
  'Optional loading gate: renders children when false, skeleton when true.': '可选加载开关：为 true 时渲染骨架占位，为 false 时直接渲染子内容',
  'Collapse middle items into an expandable ellipsis button when items exceed maxItems.': '当条目数量超过上限时，将中间项折叠进可展开的省略按钮',
  'Current page size (used alongside pageSizeOptions & onPageSizeChange).': '当前每页展示条数（配合每页条数选项与变更回调使用）',
  'Number of sibling page buttons shown around the current page (default 1).': '当前页码两侧各显示多少个相邻页码按钮（默认 1 个）',
  'Show quick page-number jump input.': '是否显示页码快速跳转输入框',
  'Show compact "page / totalPages" layout instead of numbered page buttons.': '使用“当前页 / 总页数”紧凑文本布局替代完整数字页码按钮',
  'Mirror the horizontal scrollbar above the table when content overflows.': '表格内容横向溢出时，在表格上方镜像显示一条横向滚动条',
  'Disable client-side slicing when `rows` already contains only the current server page.': '当传入行数据已仅为服务端当前页结果时，关闭客户端切片分页',
  'Disable client-side sorting when `rows` is already sorted on the server.': '当传入行数据已在服务端完成排序时，关闭客户端排序',
  'Disable client-side filtering when `rows` is already filtered on the server.': '当传入行数据已在服务端完成筛选时，关闭客户端过滤',
  'Controlled hidden column IDs.': '受控的隐藏列标识数组',
  'Show a built-in column visibility toggle menu.': '显示内置的列显隐切换菜单',
  'Render expanded detail content beneath a row.': '自定义渲染行下方展开详情区域的内容函数',
  'Show skeleton placeholder rows while data is loading.': '数据加载期间显示骨架占位行',
  'Show inline error state with optional retry button.': '显示内联错误状态，并可附带重试按钮',
  'Enable dynamic per-row height measurement (uses itemHeight or estimateItemHeight as initial estimate).': '启用逐行动态高度测量（以固定行高或估算函数结果作为初始估计高度）',
  'Initial values for named fields.': '表单各命名字段的初始默认值集合',
  'When validation runs for a field that has no error yet.': '尚无错误的字段首次触发校验的时机',
  'When a field with an existing error is validated again.': '已有错误的字段再次执行重新校验的时机',
  'Called after validation succeeds. May be async; thrown FormSubmitError maps server errors to fields.': '校验通过后触发提交回调（支持异步；抛出的表单提交错误会映射到对应字段）',
  'Server-side field errors; a field\'s error clears when that field is edited.': '服务端返回的字段错误映射；某字段被编辑后自动清除该字段错误',
  'Optional recovery action buttons mapped by field name (or \'_form\').': '可选的错误恢复操作按钮映射，按键名为字段名或表单级标识',
  'Optional timeout (ms) before an active submit is aborted and reported as timed out.': '可选提交超时时间（毫秒），超时后中止当前提交并报告为超时',
  'Persist drafts locally or via an async adapter and restore them on mount.': '将草稿持久化到本地或异步存储适配器，并在组件挂载时恢复',
  'Guard closing/reloading while the form is dirty.': '表单存在未保存修改时拦截关闭或页面刷新',
  'Factory used for idempotency keys; defaults to crypto.randomUUID when available.': '幂等键生成工厂函数；环境支持时默认使用浏览器原生随机 UUID',
  'Re-validate this field whenever any listed dependency field changes (once touched or invalid).': '所列依赖字段发生变化时重新校验当前字段（字段已触碰或处于错误态后生效）',
  'Override whether Form.Control binds `checked` + `onCheckedChange` vs `value` + `onValueChange`.': '覆盖表单控件默认绑定的受控属性对（勾选态配对还是数值配对）',
  'Optional quick-start prompt chips shown above the composer when input is empty.': '输入为空时显示在输入区上方的快捷起步提问标签',
  'Optional slash commands triggered when typing `/`.': '输入斜杠时唤起的可选快捷指令列表',
  'Optional model selector list in the bottom toolbar.': '底部工具栏中的可选模型列表；提供后在工具栏显示模型下拉选择器',
  'Optional capability toggle pills (e.g. deep thinking, web search, RAG).': '可选的能力开关按钮组配置（如深度思考、联网搜索、知识库检索）',
  'Optional quoted reference text displayed as a dismissible bar above the input.': '可选的引用文本，以可移除引用条形式展示在输入框上方',
  'Show voice dictation toggle button.': '是否显示语音听写开关按钮',
  'Optional character limit & counter display.': '可选的最大字符数限制与字数统计显示',
  'Accepted file types for upload/paste/drop.': '允许上传、粘贴或拖入的文件类型（MIME 类型或扩展名）',
  'Optional structured diff lines to preview code or config changes before approving.': '审批前预览代码或配置改动的可选结构化差异行数据',
  '1-indexed line numbers to visually highlight.': '需要视觉高亮的代码行号数组（从 1 开始计数）',
  'Allow collapsing long code blocks while keeping the header & copy action accessible.': '允许折叠长代码块，同时保留头部与复制操作入口可用',
  'Intl.NumberFormat locale; ignored when a custom format function is provided.': '数字格式化的区域语言标识；传入自定义格式化函数时忽略该值',
  'Intl.NumberFormat options for currency, percent, compact and grouping formats.': '数字区域格式化选项（用于货币、百分比、紧凑计数与千分位分组格式）',
  'Radius of the spotlight glow in CSS pixels.': '聚光灯光晕半径（CSS 像素）',
  'Peak glow opacity as a fraction (0–1).': '光晕峰值不透明度比例（0–1）',
  'Words cycled by the rotating variant.': '文字轮换变体依次循环展示的词语数组',
  'Cycle interval for rotating text in milliseconds.': '文字轮换的循环间隔时间（毫秒）',
  'Animation duration for blur/scramble variants in milliseconds.': '模糊或字符扰动等文字变体的动画持续时长（毫秒）',
  'Controlled open state. Omit to use defaultOpen/uncontrolled mode.': '受控的打开状态；不传时使用初始打开属性进入非受控模式',
  'Visual intensity preset; explicit blur/saturation/refraction props override it.': '视觉强度预设档位；显式传入模糊、饱和度或折射属性时会覆盖预设对应值',
  'Displacement strength for the liquid edge refraction.': '液态玻璃边缘折射的位移强度',
  'Backdrop blur radius in CSS pixels.': '背景毛玻璃模糊半径（CSS 像素）',
  'Backdrop saturation percentage.': '背景毛玻璃饱和度百分比',
  'Red/blue channel separation at the refracting edges.': '折射边缘处红蓝颜色通道分离的色散强度',
  'Pointer-following specular highlight and gentle elastic translation.': '是否启用指针跟随的镜面高光与轻柔弹性位移效果',
  'Maximum elastic translation in pixels while hovering.': '悬停时弹性位移的最大距离（像素）',
  'Fraction of the pointer offset from center applied as translation (0–1).': '指针相对中心偏移量转化为元素位移的比例系数（0–1）',
  'Maximum translation in CSS pixels.': '元素跟随指针移动的最大位移距离（CSS 像素）',
  'Scale applied while the pointer is over the element.': '指针悬停在元素上时应用的缩放比例',
  'Optional 0–100 progress; rendered as a compact ring and an expanded bar.': '可选进度百分比（0–100），渲染为紧凑进度环与展开进度条',
  'Positions the island fixed at the top center of the viewport.': '是否将灵动岛固定在视口顶部居中位置',
  'Current progress value; optional when indeterminate.': '当前进度数值；处于不确定进度状态时可选传',
  'Formatted value shown by default.': '默认对外展示的格式化后数值文本',
  'Underlying/raw value revealed while Option (Alt) is held or when pinned by click.': '按住 Alt 键或点击固定展示时揭示的底层原始数值内容',
  'Optional accessible label prefix.': '可选的无障碍标签前缀文案',
  'Disable hint revelation without removing the provider.': '是否启用快捷键提示揭示功能；关闭时不卸载上下文提供者但停用提示',
  'Shortcut text or individual keycaps, e.g. "⌘S" or ["⌘", "S"].': '快捷键文本或独立键帽数组（如 ⌘S 字符串或 ⌘、S 分段数组）',
  'Badge overlays the parent corner; inline flows within the parent (e.g. menu items).': '徽标模式覆盖在父元素角落；内联模式随父内容排布（如菜单项内部）',
  'Scrollable container containing targets marked with data-minimap-section={id}.': '可滚动容器引用，内部包含标记了小地图区块标识的目标节点',
  'Accessible name for the minimap navigation.': '小地图导航区域的无障碍名称',
  'Rail height in CSS pixels.': '导航轨道高度（CSS 像素）',
  'Offset from the container top used to determine the active section.': '判定当前激活区块时相对容器顶部的偏移距离',
  'Glare highlight opacity as a percentage (0–100).': '眩光高光的不透明度百分比（0–100）',
  'Glare radius as a percentage of the element.': '眩光半径占元素尺寸的百分比',
  'Maximum rotation in degrees on each axis.': '卡片在每个旋转轴上的最大倾斜角度（度）',
  'Seconds for one full loop.': '完成一整轮循环所需的秒数',
  'Dock item size in CSS pixels.': '停靠栏项目的基础尺寸（CSS 像素）',
  'Maximum icon scale at pointer proximity centre.': '图标距离指针最近位置时放大的最大倍数',
  'Influence radius in CSS pixels.': '指针影响范围的半径（CSS 像素）',
  'Time in milliseconds the user must hold before confirming.': '确认操作前用户必须持续按住按钮的时长（毫秒）',
  'Called when the user submits; the host controls whether/when to clear `value`.': '用户提交时触发的回调；由宿主控制何时以及是否清空受控输入值',
  'Desktop column count; narrow viewports cap at 2 then 1 column.': '桌面端列数；窄屏视口下自动限制为最多 2 列再降为 1 列',
  'Normalized amplitudes (0–1) for the waveform; a deterministic fallback is drawn when omitted.': '波形归一化振幅数组（0–1）；省略时绘制确定性的兜底波形',
  'Known duration in seconds, used until metadata has loaded.': '已知的音频时长（秒），在媒体元数据加载完成前用于进度显示',
  'Beam length as a fraction of the perimeter (0.1–0.9).': '光束长度占边框周长的比例（0.1–0.9）',
  'Pause the beam without unmounting it.': '暂停边框光束动画运行而不卸载其节点',
  'Orbit radius in CSS pixels.': '圆周轨道半径（CSS 像素）',
  'Positioned container that wraps both endpoints.': '同时包裹连线起止两个端点的定位容器引用',
  'Perpendicular bend as a fraction of the endpoint distance.': '连线垂直弯曲幅度占两端点距离的比例',
  'Turn the lamp on; toggling to true replays the entrance.': '点亮灯光开关；切换为开启状态时重新播放入场动效',
  'Slight lift and ring highlight on pointer hover.': '指针悬停时产生轻微上浮与描边光环高亮效果',
  'Grain layer opacity from 0 to 1.': '纹理噪点图层的不透明度（0 到 1）',
  'Prevent accidental scroll-wheel increments while focused. Defaults to true.': '聚焦时阻止滚轮误触发数值增减（默认开启）',
  'Optional async search. Results replace the visible option list while keeping prior selections.': '可选的异步搜索函数；返回结果替换当前可见选项列表并保留已选值',
  'Optional controlled file list for Form.Control integration.': '可选的受控文件列表，用于与表单控件绑定集成',
  'Maximum number of concurrent uploads. Defaults to 3.': '最大同时并发上传的任务数量（默认 3）',
  'Pattern string: `9` = digit, `a` = letter, `*` = alphanumeric; other characters are literal separators.': '掩码模板规则：9 代表数字、a 代表字母、* 代表字母或数字，其余字符为固定字面分隔符',
  'Allow closing the last open item in `single` mode (default true).': '单选模式下是否允许关闭最后一个已展开项（默认允许）',
}

// 多义属性按组件上下文消歧（键为 `Component.prop` 或 `Component.Member.prop`）。
const COMPONENT_PROP_DESCRIPTIONS = {
  'Card.Root.variant': '表面外观：默认、无底色边框、或无静态阴影的描边',
  'Card.Header.appearance': '标题表面：默认透明或柔和背景',
  'Card.Footer.appearance': '底部表面：默认透明或柔和背景',
  'Card.Header.divider': '在标题面向内容的一侧显示分隔线',
  'Card.Footer.divider': '在底部面向内容的一侧显示分隔线',
  'Card.Header.padding': '标题区域的独立内边距；柔和背景默认中号',
  'Card.Footer.padding': '底部区域的独立内边距；柔和背景默认中号',

  'Dialog.Content.backdropClassName': '附加到当前弹窗遮罩的样式类名',
  'AlertDialog.Content.backdropClassName': '附加到当前确认弹窗遮罩的样式类名',
  'Popover.Content.verticalAnchorRef': '用于上下边界定位的元素引用，横向仍与触发器对齐',
  'Popover.Content.closeOnFocusOutside': '允许 Tab 从触发器进入内容，焦点移出时关闭且不抢回焦点',
  'Popover.Content.collisionPadding': '弹层与可见视口边缘保留的最小距离',
  'Collapsible.Trigger.indicator': '默认触发按钮末端显示随展开状态转动的箭头',
  'Collapsible.Content.keepMounted': '关闭时保留子树与状态，但隐藏内容并禁止聚焦',
  'Accordion.Content.keepMounted': '关闭时保留子树与状态，但隐藏内容并禁止聚焦',
  'SplitPanel.Pane.keepMounted': '窄屏中保留未显示面板的子树，但禁止交互',
  'SplitPanel.Group.narrowPaneId': '窄屏中可见面板的受控标识',
  'SplitPanel.Group.showNarrowTabs': '是否显示内建的窄屏面板切换按钮',
  'WorkspaceTabs.mode': '使用文档标签页语义，或仅在激活后切换的页面导航语义',
  'WorkspaceTabs.trailing': '始终位于可横向滚动的导航区之外的尾部工具',

  'Button.leftIcon': '按钮主内容区左侧的前置图标节点，包裹在带无障碍隐藏标记的图标槽位中',
  'Button.rightIcon': '按钮主内容区右侧的后置图标节点，包裹在带无障碍隐藏标记的图标槽位中',
  'Button.spinnerDelay': '加载转圈的延迟显示毫秒数（默认 150ms）。loading 为 true 期间立即阻止点击与回车/空格重复激活，无需等转圈出现；仅当 loading 持续超过该延迟后才显示加载遮罩，延迟结束前 loading 结束则不显示；spinnerDelay 小于等于 0 时通过 0ms 定时器在下一轮任务尽快显示。遮罩出现时同时展示转圈与 loadingText（若提供），loading 结束即关闭定时器并复位转圈。',
  'Button.variant': '视觉变体风格（未传时优先取按钮组变体，否则默认 secondary）',
  'Button.size': '控件尺寸规格（未传时优先取按钮组尺寸，否则默认 md）',
  'SplitPanel.defaultSize': '窗格初始尺寸百分比（由分栏组读取，默认 50，并按各窗格占比归一化）',
  'SplitPanel.minSize': '窗格允许的最小尺寸（像素，默认 140）',
  'SplitPanel.maxSize': '窗格允许的最大尺寸（像素）',
  'SplitPanel.before': '分割线前侧相邻窗格的唯一标识',
  'SplitPanel.after': '分割线后侧相邻窗格的唯一标识',
  'SplitPanel.Handle.before': '分割线前侧相邻窗格的唯一标识',
  'SplitPanel.Handle.after': '分割线后侧相邻窗格的唯一标识',
  'SplitPanel.label': '窗格的无障碍名称标签（未提供时使用窗格标识）',
  'CardPrimaryAction.type': '主操作按钮的原生按钮类型（button / submit / reset）',
  'Dock.defaultSize': '停靠栏非受控初始尺寸（像素）',
  'Resizable.defaultSize': '可缩放容器非受控初始宽高尺寸',
  'Input.options': '下拉或输入可选项配置列表',
  'NumberInput.options': '数字区域格式化选项（货币、百分比、紧凑与分组规则）',
  'HoverCard.trigger': '浮层触发内容节点',
  'FlipCard.trigger': '卡片翻面触发方式或自定义触发内容',
  'AudioPlayer.duration': '已知音频时长（秒），在媒体元数据加载前用于进度展示',
  'BorderBeam.size': '光束长度占边框周长的比例（0.1–0.9）',
  'Spotlight.size': '聚光灯光晕半径（CSS 像素）',
  'Accordion.collapsible': '单选模式下是否允许收起最后一个已展开项',
  'CodeBlock.collapsible': '是否允许折叠长代码块，同时保留头部与复制按钮可用',
}

// 源码已核实的默认值（字符串形式）。仅收录源码解构默认值或源码中明确的回退默认值。
const GLOBAL_DEFAULTS = {
  disabled: 'false',
  loading: 'false',
  readOnly: 'false',
  required: 'false',
  invalid: 'false',
  fullWidth: 'false',
  streaming: 'false',
  stopped: 'false',
  indeterminate: 'false',
  defaultChecked: 'false',
  defaultCollapsed: 'false',
  defaultExpanded: 'false',
  showCount: 'false',
  showLineNumbers: 'true',
}

const VERIFIED_DEFAULTS = {
  'Button.type': 'button',
  'Button.variant': 'secondary',
  'Button.size': 'md',
  'Button.spinnerDelay': '150',
  'Button.softDisabled': 'false',
  'Button.asChild': 'false',
  'AsyncButton.spinnerDelay': '120',
  'AsyncButton.variant': 'primary',
  'AsyncButton.confirmTimeoutMs': '3500',
  'AsyncButton.successDuration': '1600',
  'CopyButton.variant': 'outline',
  'CopyButton.size': 'sm',
  'CopyButton.resetAfterMs': '1600',
  'Toast.maxVisible': '3',
  'Toast.defaultDuration': '5000',
  'Toast.dedupeWindowMs': '2000',
  'Toast.stacked': 'false',
  'TaskNotifications.maxVisible': '4',
  'TaskNotifications.successDuration': '3600',
  'ShortcutHints.enabled': 'true',
  'ShortcutHints.Hint.variant': 'badge',
  'Radio.orientation': 'vertical',
  'Radio.variant': 'default',
  'SplitPanel.orientation': 'horizontal',
  'SplitPanel.narrowBreakpoint': '560',
  'SplitPanel.Pane.defaultSize': '50',
  'SplitPanel.Pane.minSize': '140',
  'SplitPanel.Pane.collapsible': 'false',
  'SplitPanel.Handle.aria-label': '调整分栏尺寸',
  'Tooltip.delayDuration': '650',
  'Tooltip.skipDelayDuration': '250',
  'HoverCard.openDelay': '120',
  'HoverCard.closeDelay': '150',
  'DataTable.pageSize': '10',
  'Pagination.siblingCount': '1',
  'Dropzone.maxConcurrent': '3',
  'Dropzone.multiple': 'true',
  'FileUpload.multiple': 'true',
  'FilePicker.multiple': 'false',
  'VirtualList.overscan': '4',
  'Tree.itemHeight': '32',
  'Tree.height': '260',
  'DatePicker.weekStartsOn': '1',
  'DateRangePicker.weekStartsOn': '1',
  'TimePicker.hourStep': '1',
  'TimePicker.minuteStep': '5',
  'TimePicker.secondStep': '5',
  'NumberInput.step': '1',
  'NumberInput.preventWheelChange': 'true',
  'Slider.min': '0',
  'Slider.step': '1',
  'RangeSlider.min': '0',
  'RangeSlider.step': '1',
  'AdaptivePanel.breakpoint': '720',
  'AdaptivePanel.width': '360',
  'Input.clearable': 'false',
  'Input.type': 'text',
  'OTPInput.length': '6',
  'HoldButton.holdDurationMs': '1200',
  'IconButton.variant': 'ghost',
  'Badge.variant': 'subtle',
  'Badge.pulse': 'false',
  'Badge.pulsePattern': 'pulse',
  'Terminal.theme': 'dark',
  'Terminal.autoFit': 'true',
  'Terminal.scrollback': '1000',
  'Terminal.cursorStyle': 'block',
  'Terminal.readOnly': 'false',
  'Terminal.disabled': 'false',
  'Terminal.screenReaderMode': 'false',
  'Alert.variant': 'info',
  'Popover.sideOffset': '6',
  'DropdownMenu.sideOffset': '6',
  'Dock.defaultSize': '260',
  'Dock.minSize': '180',
  'Dock.maxSize': '480',
  'GlassSurface.radius': '24',
  'GlassSurface.variant': 'regular',
  'GlassSurface.aberration': '1.6',
  'ClickSpark.radius': '22',
  'ClickSpark.durationMs': '420',
  'OrbitingCircles.radius': '120',
  'OrbitingCircles.startAngle': '0',
  'ScrollReveal.once': 'true',
  'ScrollReveal.threshold': '0.15',
  'ScrollReveal.distance': '20',
  'MagnifyDock.baseSize': '46',
  'MagnifyDock.range': '110',
  'MagnifyDock.maxScale': '1.65',
  'Magnetic.strength': '0.35',
  'Magnetic.maxDistance': '24',
  'TiltCard.maxTilt': '10',
  'TiltCard.perspective': '900',
  'TextureCard.grain': '0.5',
  'BentoGrid.gap': '14',
  'BentoGrid.rowHeight': '140',
  'ChatComposer.defaultActiveModes': '[]',
}

// 数值上限/下限（源码或 JSDoc 明确界定的范围），键为 `Component.prop` 或属性名。
const VERIFIED_LIMITS = {
  'Pagination.page': { min: 1 },
  'DataTable.page': { min: 1 },
  'DynamicIsland.progress': { min: 0, max: 100 },
  'GlareHover.glareOpacity': { min: 0, max: 100 },
  'TextureCard.grain': { min: 0, max: 1 },
  'Spotlight.intensity': { min: 0, max: 1 },
  'Magnetic.strength': { min: 0, max: 1 },
}

// 明确的数值单位（仅在数值含义清晰时写入）。
const PROP_UNITS = {
  spinnerDelay: 'ms',
  durationMs: 'ms',
  delayMs: 'ms',
  delayDuration: 'ms',
  skipDelayDuration: 'ms',
  openDelay: 'ms',
  closeDelay: 'ms',
  confirmTimeoutMs: 'ms',
  submitTimeoutMs: 'ms',
  timeoutMs: 'ms',
  resetAfterMs: 'ms',
  successDuration: 'ms',
  defaultDuration: 'ms',
  dedupeWindowMs: 'ms',
  intervalMs: 'ms',
  holdDurationMs: 'ms',
  sideOffset: 'px',
  itemHeight: 'px',
  baseSize: 'px',
  maxDistance: 'px',
  range: 'px',
  offset: 'px',
  narrowBreakpoint: 'px',
  breakpoint: 'px',
  dockWidth: 'px',
  minHeight: 'px',
  minWidth: 'px',
  minSize: 'px',
  sizeBytes: '字节',
}

const COMPONENT_UNITS = {
  'Button.spinnerDelay': 'ms',
  'AudioPlayer.duration': 's',
  'LogoLoop.loopDuration': 's',
  'GlassSurface.blur': 'px',
  'Spotlight.size': 'px',
  'OrbitingCircles.radius': 'px',
  'GlassSurface.radius': 'px',
  'ClickSpark.radius': 'px',
  'MagnifyDock.range': 'px',
  'Dock.minSize': 'px',
  'Dock.maxSize': 'px',
  'Dropzone.maxSize': '字节',
  'FileUpload.maxSize': '字节',
}

const UNIT_LABELS = { ms: '毫秒', px: '像素', s: '秒', 字节: '字节' }

const WORD_ZH = {
  Active: '激活', Modes: '模式', Mode: '模式', Model: '模型', Label: '标签', Value: '值',
  Values: '值', Open: '展开', Close: '关闭', Collapsed: '折叠', Expanded: '展开', Selected: '选中',
  Selection: '选中项', Checked: '勾选', Flipped: '翻面', Visible: '可见性', Hidden: '隐藏',
  Height: '高度', Width: '宽度', Size: '尺寸', Min: '最小', Max: '最大', Count: '数量',
  Column: '列', Columns: '列', Row: '行', Rows: '行', Page: '页码', Sort: '排序', Order: '顺序',
  Search: '搜索', Query: '查询', Input: '输入', Text: '文本', Content: '内容', File: '文件',
  Files: '文件', Item: '条目', Items: '条目', Option: '选项', Options: '选项', Tag: '标签',
  Tags: '标签', Step: '步骤', Steps: '步骤', Index: '索引', Id: '标识', IDs: '标识', Key: '键值',
  Keys: '键值', State: '状态', Status: '状态', Progress: '进度', Position: '位置', Layout: '布局',
  Rect: '矩形', Dock: '停靠', Target: '目标', Format: '格式', Picker: '选择器',
  Date: '日期', Time: '时间', Range: '范围', Color: '颜色', Switch: '切换',
  Toggle: '切换', Change: '变更', Click: '点击', Press: '按压', Focus: '焦点', Blur: '失焦',
  Enter: '回车', Submit: '提交', Reset: '重置', Clear: '清空', Add: '添加', Remove: '移除',
  Delete: '删除', Create: '创建', Edit: '编辑', Save: '保存', Load: '加载', More: '更多',
  Retry: '重试', Copy: '复制', Paste: '粘贴', Upload: '上传', Download: '下载', Send: '发送',
  Stop: '停止', Pause: '暂停', Play: '播放', Resume: '恢复', Cancel: '取消', Confirm: '确认',
  Approve: '批准', Deny: '拒绝', Dismiss: '关闭', Complete: '完成', Success: '成功', Error: '错误',
  Fail: '失败', Voice: '语音', Speak: '朗读', Feedback: '反馈', Command: '指令',
  Tool: '工具', Tools: '工具', Tone: '色调', Variant: '变体', Shape: '形状', Direction: '方向',
  Orientation: '方向', Side: '方向', Placement: '位置', Align: '对齐', Motion: '动效', Duration: '时长',
  Delay: '延迟', Threshold: '阈值', Limit: '上限', Length: '长度', Lines: '行数', Angle: '角度',
  Radius: '半径', Strength: '强度', Intensity: '强度', Scale: '缩放', Distance: '距离', Opacity: '不透明度',
  Cursor: '光标', Pointer: '指针', Hover: '悬停', Wheel: '滚轮', Drag: '拖拽', Drop: '拖放',
  Field: '字段', Fields: '字段', Form: '表单', Draft: '草稿', Restore: '恢复', Preview: '预览',
  Detail: '详情', Summary: '摘要', Header: '头部', Footer: '底部', Title: '标题', Desc: '描述',
  Description: '描述', Message: '消息', Messages: '消息', Branch: '分支', Branches: '分支',
  Turn: '对话轮次', Session: '会话', Token: '令牌', Tokens: '词元', Citations: '引用', Citation: '引用',
  Attachment: '附件', Attachments: '附件', Chip: '标签', Chips: '标签', Filter: '筛选', Menu: '菜单',
  Panel: '面板', Panels: '面板', Pane: '窗格', Sidebar: '侧边栏', Inspector: '检查器', StatusBar: '状态栏',
  Shortcut: '快捷键', Keycap: '键帽', Pin: '固定', Unpin: '取消固定', Expand: '展开', Collapse: '折叠',
  All: '全部', Primary: '主操作', Secondary: '次要操作', Action: '操作', Submitting: '提交中',
  Pos: '位置', Next: '下一个', Prev: '上一个', Current: '当前', Effective: '生效',
}

function translateWords(raw) {
  const parts = raw.split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/).filter(Boolean)
  const zh = parts.map(w => WORD_ZH[w] ?? WORD_ZH[w[0]?.toUpperCase() + w.slice(1).toLowerCase()] ?? null)
  if (zh.some(x => x === null)) return null
  return zh.join('')
}

function formatTypeString(propType, required) {
  let typeStr = checker.typeToString(propType)
  if (!required) {
    typeStr = typeStr
      .replace(/\s*\|\s*undefined\b/g, '')
      .replace(/\bundefined\s*\|\s*/g, '')
      .trim()
  }
  if (typeStr.length > MAX_TYPE_LEN) typeStr = typeStr.slice(0, MAX_TYPE_LEN)
  return typeStr || checker.typeToString(propType).slice(0, MAX_TYPE_LEN)
}

function nonUndefinedTypes(propType) {
  return propType.isUnion()
    ? propType.types.filter(t => !(t.flags & ts.TypeFlags.Undefined))
    : [propType]
}

function resolveEnumOptions(propType) {
  const parts = nonUndefinedTypes(propType)
  if (parts.length === 0) return undefined
  const isLiteral = t => Boolean(t.flags & (ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral))
  if (!parts.every(isLiteral)) return undefined
  const values = parts.map(t => t.value)
  const sorted = [...new Set(values)].sort((a, b) =>
    typeof a === 'number' && typeof b === 'number'
      ? a - b
      : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0,
  )
  return sorted
}

function isNullableType(propType) {
  return Boolean(propType.flags & ts.TypeFlags.Null) ||
    (propType.isUnion() && propType.types.some(t => Boolean(t.flags & ts.TypeFlags.Null)))
}

function describeProp(propName, typeStr, jsdoc, ctx) {
  const cleanDoc = jsdoc.replace(/\s+/g, ' ').trim()
  let base = ''
  if (cleanDoc && /[\u4e00-\u9fff]/.test(cleanDoc)) {
    base = cleanDoc
  } else if (cleanDoc && JSDOC_ZH[cleanDoc]) {
    base = JSDOC_ZH[cleanDoc]
  }

  const specificKey = ctx.memberName
    ? `${ctx.componentName}.${ctx.memberName}.${propName}`
    : `${ctx.componentName}.${propName}`
  const componentKey = `${ctx.componentName}.${propName}`

  if (!base) {
    base =
      COMPONENT_PROP_DESCRIPTIONS[specificKey] ??
      COMPONENT_PROP_DESCRIPTIONS[componentKey] ??
      PROP_DESCRIPTIONS[propName] ??
      ''
  }

  if (!base) {
    if (propName.startsWith('aria-')) {
      base = `无障碍读屏辅助标注（对应 ${propName} 属性语义）`
    } else if (propName.startsWith('data-')) {
      base = `透传至 DOM 的自定义数据标记属性`
    } else if (propName.startsWith('on') && propName.length > 2 && /[A-Z]/.test(propName[2])) {
      const tail = propName.slice(2)
      const zh = translateWords(tail)
      if (zh) base = `${zh}时触发的回调`
      else if (tail.endsWith('Change') && translateWords(tail.slice(0, -6))) {
        base = `${translateWords(tail.slice(0, -6))}变化时触发的回调`
      } else {
        base = '对应交互或状态变化事件触发的回调函数'
      }
    } else if (propName.startsWith('default') && propName.length > 7 && /[A-Z]/.test(propName[7])) {
      const rest = propName.slice(7)
      const zh = translateWords(rest)
      base = zh ? `非受控模式下${zh}的初始值` : '非受控模式下对应状态的初始默认值'
    } else if (propName.startsWith('show') && propName.length > 4 && /[A-Z]/.test(propName[4])) {
      const zh = translateWords(propName.slice(4))
      base = zh ? `是否显示${zh}` : '是否显示对应辅助元素或信息'
    } else if (propName.startsWith('max') && propName.length > 3 && /[A-Z]/.test(propName[3])) {
      const zh = translateWords(propName.slice(3))
      base = zh ? `${zh}的最大允许上限` : '对应数值允许的最大上限约束'
    } else if (propName.startsWith('min') && propName.length > 3 && /[A-Z]/.test(propName[3])) {
      const zh = translateWords(propName.slice(3))
      base = zh ? `${zh}的最小允许下限` : '对应数值允许的最小下限约束'
    } else if (typeStr.startsWith('boolean')) {
      const zh = translateWords(propName)
      base = zh ? `是否启用${zh}特性` : '控制对应功能特性的布尔开关'
    } else {
      const zh = translateWords(propName)
      base = zh ? `用于设置${zh}的参数` : '用于配置该组件对应能力的参数'
    }
  }

  const defaultKeyCandidates = [specificKey, ctx.memberName ? componentKey : ''].filter(Boolean)
  let defaultValue
  for (const k of defaultKeyCandidates) {
    if (Object.prototype.hasOwnProperty.call(VERIFIED_DEFAULTS, k)) {
      defaultValue = VERIFIED_DEFAULTS[k]
      break
    }
  }
  if (defaultValue === undefined && Object.prototype.hasOwnProperty.call(GLOBAL_DEFAULTS, propName)) {
    defaultValue = GLOBAL_DEFAULTS[propName]
  }
  if (defaultValue === '') defaultValue = undefined

  const unit = COMPONENT_UNITS[specificKey] ?? COMPONENT_UNITS[componentKey] ?? (typeStr.includes('number') ? PROP_UNITS[propName] : undefined)

  const extra = []
  if (unit && !base.includes('像素') && !base.includes('毫秒') && !base.includes('字节') && !base.includes('秒') && !base.includes('（单位')) {
    extra.push(`单位：${UNIT_LABELS[unit] ?? unit}`)
  }
  if (defaultValue !== undefined && !base.includes('默认')) {
    extra.push(`默认：${defaultValue}`)
  }
  const description = extra.length ? `${base}（${extra.join('，')}）` : base
  return { description, defaultValue, unit }
}

function extractPropsFromType(type, typeName, ctx = {}) {
  const props = []
  for (const prop of checker.getPropertiesOfType(type)) {
    const decl = prop.valueDeclaration ?? prop.declarations?.[0]
    if (!decl) continue
    const declFile = decl.getSourceFile().fileName
    if (!declFile.includes('/packages/ui/')) continue
    const propType = checker.getTypeOfSymbolAtLocation(prop, decl)
    const required = !(prop.flags & ts.SymbolFlags.Optional)
    const typeStr = formatTypeString(propType, required)
    const jsdoc = ts.displayPartsToString(prop.getDocumentationComment(checker)).trim()
    const propName = prop.getName()
    const enumOptions = resolveEnumOptions(propType)
    const { description, defaultValue, unit } = describeProp(propName, typeStr, jsdoc, ctx)

    const item = {
      name: propName,
      type: typeStr,
      required,
      description,
    }
    if (enumOptions) item.enumOptions = enumOptions
    if (isNullableType(propType)) item.nullable = true
    if (defaultValue !== undefined) item.defaultValue = String(defaultValue)
    if (unit) item.unit = unit

    // 数值范围：优先使用源码/JSDoc 核实范围；纯数字字面量联合取精确极值。
    const compKey = `${ctx.componentName}.${propName}`
    const verifiedLimit = VERIFIED_LIMITS[compKey] ?? (propName === 'page' ? { min: 1 } : undefined)
    if (verifiedLimit) {
      if (verifiedLimit.min !== undefined) item.min = verifiedLimit.min
      if (verifiedLimit.max !== undefined) item.max = verifiedLimit.max
    } else if (typeStr.includes('number') || enumOptions?.every(v => typeof v === 'number')) {
      const parts = nonUndefinedTypes(propType)
      if (parts.length > 0 && parts.every(t => Boolean(t.flags & ts.TypeFlags.NumberLiteral))) {
        const nums = parts.map(t => Number(t.value))
        item.min = Math.min(...nums)
        item.max = Math.max(...nums)
      }
    }
    props.push(item)
  }
  return { propsType: typeName, props }
}

function getParamTypeOfCallableType(t) {
  const sigs = t.getCallSignatures()
  if (!sigs.length) return null
  const sig = sigs[0]
  const firstParam = sig.getParameters()[0]
  if (!firstParam) return null
  return checker.getTypeOfSymbolAtLocation(firstParam, sig.getDeclaration() || sourceFile)
}

// An intrinsic wrapper may gain its first custom prop without ceasing to
// accept native attributes. Document the native surface alongside such props
// only when the resolved declaration contains the actual React HTMLAttributes
// contract and has not narrowed or omitted any of its members.
function forwardedHtmlAttributes(type, location) {
  const candidates = type.isIntersection() ? type.types : [type]
  const isHtmlBase = part => part.symbol?.getName() === 'HTMLAttributes' &&
    part.symbol.declarations?.some(d => /\/@types\/react\//.test(d.getSourceFile().fileName))
  const html = candidates.find(isHtmlBase) ??
    candidates.flatMap(part => part.getBaseTypes?.() ?? []).find(isHtmlBase)
  if (!html) return null
  const acceptsAll = source => checker.getPropertiesOfType(source).every(original => {
    const actual = type.getProperty(original.name)
    if (!actual) return false
    if (actual === original) return true
    return checker.isTypeAssignableTo(
      checker.getTypeOfSymbolAtLocation(original, location),
      checker.getTypeOfSymbolAtLocation(actual, location),
    )
  })
  if (!acceptsAll(html)) {
    // A declared wrapper may require an otherwise optional native attribute.
    // Keep its precise alias summary, without claiming unrestricted HTML/ref
    // forwarding. Do not accept removed attributes or narrowed defined values.
    if (!type.aliasSymbol || !checker.getPropertiesOfType(html).every(original => {
      const actual = type.getProperty(original.name)
      if (!actual) return false
      if (original === actual) return true
      const oldType = checker.getTypeOfSymbolAtLocation(original, location)
      const newType = checker.getTypeOfSymbolAtLocation(actual, location)
      if (checker.isTypeAssignableTo(oldType, newType)) return true
      return !!(original.flags & ts.SymbolFlags.Optional) && !(actual.flags & ts.SymbolFlags.Optional) && oldType.isUnion() &&
        oldType.types.filter(member => !(member.flags & ts.TypeFlags.Undefined)).every(member => checker.isTypeAssignableTo(member, newType))
    })) return null
    return {}
  }
  const classAttrs = candidates.find(part => part.symbol?.getName() === 'ClassAttributes' &&
    part.symbol.declarations?.some(d => /\/@types\/react\//.test(d.getSourceFile().fileName)))
  // When the old declaration was a direct React.ComponentPropsWithRef
  // its synthetic summary was DetailedHTMLProps rather than an alias.
  // Recover that exact native contract only when the full HTML and ref
  // surfaces are still assignable and refer to the same actual element.
  const element = checker.getTypeArguments(html)[0]
  const nativePropsType = classAttrs && element &&
    checker.getTypeArguments(classAttrs)[0] === element && acceptsAll(classAttrs)
      ? `DetailedHTMLProps<${checker.typeToString(html)}, ${checker.typeToString(element)}>`
      : undefined
  return { nativePropsType }
}

function extractPropsFromCallable(symOrType, fallbackName, ctx = {}) {
  const t = symOrType.getCallSignatures
    ? symOrType
    : checker.getTypeOfSymbolAtLocation(symOrType, sourceFile)
  const sig = t.getCallSignatures()[0]
  if (!sig) return null
  const firstParam = sig.getParameters()[0]
  if (!firstParam) return null
  const paramType = checker.getTypeOfSymbolAtLocation(firstParam, sig.getDeclaration() || sourceFile)
  const realTypeName = paramType.aliasSymbol?.getName() ?? fallbackName
  const extracted = extractPropsFromType(paramType, realTypeName, ctx)
  const nativeForwarding = forwardedHtmlAttributes(paramType, sig.getDeclaration() ?? sourceFile)
  if (extracted.props.length > 0 && !nativeForwarding) return extracted
  // Keep the legacy summary for parts with no custom properties.
  return {
    propsType: realTypeName,
    props: [
      ...extracted.props,
      {
        name: '...props',
        type: checker.typeToString(paramType).slice(0, MAX_TYPE_LEN),
        ...(nativeForwarding?.nativePropsType ? { nativePropsType: nativeForwarding.nativePropsType } : {}),
        required: false,
        description: PROP_DESCRIPTIONS['...props'],
      },
    ],
  }
}

function getCallableMemberTypes(componentName) {
  const runtimeSym = runtimeSymMap.get(componentName)
  if (!runtimeSym) return { selfType: null, members: [] }
  const rtType = checker.getTypeOfSymbolAtLocation(runtimeSym, sourceFile)
  const selfSigs = rtType.getCallSignatures()
  const members = []
  for (const m of checker.getPropertiesOfType(rtType)) {
    const name = m.getName()
    if (!/^[A-Z]/.test(name)) continue
    const mt = checker.getTypeOfSymbolAtLocation(m, sourceFile)
    if (mt.getCallSignatures().length > 0) members.push({ name, type: mt, symbol: m })
  }
  return { selfType: selfSigs.length ? rtType : null, members }
}

function customPropCountOfCallableType(t) {
  const pt = getParamTypeOfCallableType(t)
  if (!pt) return 0
  return checker.getPropertiesOfType(pt).filter(p => {
    const d = p.valueDeclaration ?? p.declarations?.[0]
    return d && d.getSourceFile().fileName.includes('/packages/ui/') && p.getName() !== '...props'
  }).length
}

function choosePropTarget(members) {
  if (!members.length) return null
  for (const preferred of ['Root', 'Group', 'Provider']) {
    const hit = members.find(m => m.name === preferred && customPropCountOfCallableType(m.type) > 0)
    if (hit) return hit.name
  }
  let best = members[0]
  let bestCount = -1
  for (const m of members) {
    const c = customPropCountOfCallableType(m.type)
    if (c > bestCount) {
      best = m
      bestCount = c
    }
  }
  return best.name
}

// 字段约定（向后兼容新增可选字段）：
// - propTargetMember: 直接函数组件为 null，parts 为 []；复合组件为承载顶层 props 的成员名
//   （目录显式指定时使用指定成员；否则优先 Root / Group / Provider，再选自定义 props 最多的可调用大写成员）。
// - parts: 复合组件全部可调用大写成员数组；parts[].name 为成员短名（如 "Content"），
//   parts[].exportName 为限定访问名（如 "Dialog.Content"）；直接函数组件 parts 为 []。
// - ApiProp 新增可选字段：
//   enumOptions?: Array<string | number> —— 去掉 undefined 后全为 string/number 字面量的联合可选值（保留声明顺序）；
//   nullable?: boolean —— 类型含 null 成员时为 true；
//   defaultValue?: string —— 源码解构或显式回退逻辑核实出的默认值字符串表示（不确定则不写）；
//   unit?: string —— 明确单位（'ms' | 'px' | 's' | '字节'），仅用于单位明确的数值属性；
//   min?: number; max?: number —— 源码/JSDoc 核实或纯数字字面量联合极值得到的数值上下限。
function extractPropsFor(componentName, explicitMember) {
  const { selfType, members } = getCallableMemberTypes(componentName)
  if (explicitMember !== undefined && !members.some(member => member.name === explicitMember)) {
    throw new Error(`Invalid propTargetMember ${componentName}.${explicitMember}`)
  }

  if (!members.length) {
    // 直接函数组件（或命名类型签名兜底）
    if (selfType) {
      const direct = extractPropsFromCallable(selfType, `${componentName}Props`, { componentName })
      if (direct) return { propTargetMember: null, propsType: direct.propsType, props: direct.props, parts: [], targetType: selfType }
    }
    for (const typeName of [`${componentName}Props`, `${componentName}RootProps`]) {
      const sym = typeMap.get(typeName)
      if (!sym) continue
      const extracted = extractPropsFromType(checker.getDeclaredTypeOfSymbol(sym), typeName, { componentName })
      if (extracted.props.length > 0) return { propTargetMember: null, propsType: extracted.propsType, props: extracted.props, parts: [], targetType: null }
    }
    return { propTargetMember: null, propsType: null, props: [], parts: [], targetType: null }
  }

  const parts = members.map(m => {
    const extracted = extractPropsFromCallable(m.type, `${componentName}.${m.name}Props`, {
      componentName,
      memberName: m.name,
    })
    return {
      name: m.name,
      exportName: `${componentName}.${m.name}`,
      propsType: extracted?.propsType ?? null,
      props: extracted?.props ?? [],
    }
  })

  const targetMemberName = explicitMember ?? choosePropTarget(members)
  const target = parts.find(p => p.name === targetMemberName)
  const targetMemberInfo = members.find(m => m.name === targetMemberName)
  return {
    propTargetMember: targetMemberName,
    propsType: target?.propsType ?? null,
    props: target?.props ?? [],
    parts,
    targetType: targetMemberInfo?.type ?? selfType,
  }
}

// 机器属性名/可调用签名校验清单：合并目标部件与所有可调用公开成员（含原生 HTML 属性）。
function collectCallablePropNames(types) {
  const names = new Set()
  for (const t of types) {
    if (!t) continue
    for (const signature of t.getCallSignatures()) {
      const param = signature.getParameters()[0]
      if (!param) continue
      const props = checker.getTypeOfSymbolAtLocation(param, signature.getDeclaration() || sourceFile)
      for (const variant of props.isUnion() ? props.types : [props]) {
        for (const prop of checker.getPropertiesOfType(variant)) names.add(prop.getName())
      }
    }
  }
  return [...names].sort()
}

const propNames = {}
const entries = catalog.components.map(c => {
  const compoundMembers = runtimeMap.get(c.name) ?? []
  if (c.family === 'blocks') {
    return {
      name: c.name,
      family: c.family,
      phase: c.phase,
      status: c.status,
      importSnippet: `registry/blocks/${c.name}.tsx`,
      compoundMembers,
      propTargetMember: null,
      propsType: null,
      props: [],
      parts: [],
    }
  }
  const { propTargetMember, propsType, props, parts, targetType } = extractPropsFor(c.name, c.propTargetMember)
  const { selfType, members } = getCallableMemberTypes(c.name)
  const callableTypes = [
    ...(propTargetMember === null ? [selfType] : [targetType]),
    ...members.map(m => m.type),
  ]
  const names = collectCallablePropNames(callableTypes)
  if (names.length) propNames[c.name] = names.join(' ')
  return {
    name: c.name,
    family: c.family,
    phase: c.phase,
    status: c.status,
    importSnippet: `import { ${c.name} } from '@weimin96/wiui${c.standaloneEntry ? '/' + c.standaloneEntry : ''}'`,
    compoundMembers,
    propTargetMember,
    propsType,
    props,
    parts,
  }
})

// 生成期质量门禁：0 占位说明、100% 含中文、字段语义自检。
const allPropsForCheck = []
for (const entry of entries) {
  for (const p of entry.props) allPropsForCheck.push({ where: entry.name, p })
  for (const part of entry.parts) {
    for (const p of part.props) allPropsForCheck.push({ where: `${entry.name}.${part.name}`, p })
  }
}
for (const { where, p } of allPropsForCheck) {
  assert(p.description && p.description.trim().length > 0, `Empty description for ${where}.${p.name}`)
  assert(!p.description.includes('配置参数'), `Placeholder description for ${where}.${p.name}: ${p.description}`)
  assert(/[\u4e00-\u9fff]/.test(p.description), `Non-Chinese description for ${where}.${p.name}: ${p.description}`)
  assert(!/^(on[A-Z]\w* 事件回调函数|控制 \w+ 开关状态|控制是否显示 [A-Za-z])/.test(p.description), `Half-baked description for ${where}.${p.name}: ${p.description}`)
}

writeFileSync(
  outPath,
  JSON.stringify({ generatedFrom: 'packages/ui/dist/index.d.ts', count: entries.length, components: entries, propNames }, null, 2) + '\n',
)
console.log(
  `Generated API manifest: ${entries.length} components, ${entries.reduce((n, e) => n + e.props.length, 0)} top-level props, ${partsCount(entries)} part entries -> apps/playground/src/api-manifest.json`,
)

function partsCount(list) {
  return list.reduce((n, e) => n + e.parts.length, 0)
}
