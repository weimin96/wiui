# 精品组件与特色组合

本页记录 P5 精品化组件与五个特色组合组件的公开约定。目录状态以 [机器目录](../COMPONENTS.json) 为准，未列在公开入口的成员不得直接引用。

## 精品化组件

|组件|行为与形态|
|---|---|
|AsyncButton|`idle → pending → success/error` 四态闭环。按钮使用同一网格叠放各状态标签，宽度始终按最大标签预留；加载延迟显示旋转图标，成功绘制勾选，失败切换危险色与重试图标。`aria-busy` 在请求期间保持，屏幕阅读器通过独立状态区播报。重复激活只执行一次，卸载后忽略迟到结果，减少动效下取消所有过渡与描边动画。|
|Toast|支持左右双向拖动、速度与距离阈值释放、回弹、悬停/聚焦/后台暂停计时。`stacked` 模式用实测高度形成 30px 可视叠层，悬停或聚焦展开；关闭、超时或滑动移除后，剩余卡片通过 FLIP 与 `margin-top` 过渡补位。危险通知使用 `alert`，拖动超过阈值后以退出过渡移除，关闭按钮与 Esc 立即移除。|
|Dialog|除进入/退出过渡外，监听内容区 DOM 与尺寸变化，在内容增减或字段错误出现时以当前像素高度为起点同步测量自然高度，再过渡到新高度；超过 `max-height` 时中间滚动区接管。`animateSize={false}` 可关闭高度动画；减少动效直接调整。|
|DropdownMenu|支持 `Sub`、`SubTrigger`、`SubContent`。同一面板内用子菜单分组协调悬停：进入触发器 90ms 打开，离开 170ms 关闭，移入子面板取消关闭，打开同级分支立即关闭旧分支；嵌套子菜单拥有独立分组。方向键进入/退出，Escape 只关闭最上层，点击外部关闭整棵菜单树，带输入字符检索与禁用项跳过。|
|Tabs|指示器在布局阶段测量激活项相对列表的几何位置，监听列表与每个 tab 的尺寸、DOM 结构/文本变化、字体加载及窗口变化。首次测量禁用过渡，避免从原点滑入；之后水平/垂直方向平滑移动，默认使用 `indicatorMotion="spring"` 的轻微过冲曲线，可切换 `"smooth"`，支持动态增删 tab 与受控值变化。|
|MorphCard|在收起与展开之间同时转换圆角、边框、表面层级、顶部强调线、阴影与说明区，详情仍使用 `0fr ↔ 1fr` 的网格行高插值。Esc 收起并归还焦点，`inert` 与 `aria-hidden` 阻止收起态进入交互树，减少动效取消过渡。|

## 特色组件

### FloatingInspector

`FloatingInspector` 是可浮动、可磁吸停靠的属性检查器。传入 `boundsRef`（舞台定位容器）、`storageKey` 与 `Inspector.Section/Row` 子节点即可使用。浮动模式复用 `FloatingWindow` 的拖动、缩放、边界裁剪与吸附预览；拖到边缘或点击“停靠”后切换为左/右/底部停靠面板，标题栏提供收起/展开与“浮动”恢复，并持久化停靠侧。`aria-live` 通告停靠结果，停靠态为 `complementary` 区域，浮动态标题栏可键盘移动。

### MagneticWorkspace

`MagneticWorkspace` 在工作台内管理一组 `MagneticPanelDef`。面板默认可浮动、停靠左侧/右侧/底部；浮动状态使用 `FloatingWindow`，拖动到边缘时显示磁吸预览并释放停靠，停靠态可在栏内收起/展开或点击“浮动”恢复。布局与折叠状态按 `storageKey` 版本化持久化，画布宽度变化时自动重排。主画布通过 `children` 传入，可选 `header`、`sidebar`、`statusBar` 复用 `Workspace` 版式。

### AdaptiveActionBar

`AdaptiveActionBar` 按真实按钮宽度与容器宽度计算保留项：主操作（`priority: 'primary'`）优先保留，次要操作按原顺序尽量展示，其余进入带计数的“更多”菜单；容器极窄时仍保证首个操作可达。宽度变化带 4px 滞回，容器或标签变化时重新测量；禁用、加载、危险态与图标均透传至按钮/菜单项。`Toolbar.Adaptive` 复用同一实现。

### TaskNotifications

`TaskNotifications.Provider` 配合 `useTaskNotifications()` 管理任务通知。`start(definition)` 启动任务并返回 id，执行上下文提供 `AbortSignal` 与 `progress(value, stage)`；`cancel` 中止并移除，失败/中断项提供“重试”/“继续”，成功项按 `successDuration` 自动消退。未完成记录写入 `storageKey` 对应的本地存储，重新加载后 `running` 记录转为 `interrupted` 并通过 `onResume(task)` 恢复执行；迟到结果不会覆盖已取消或已重启的任务。

### AdaptivePanel

`AdaptivePanel` 根据容器（`boundsRef` 或自身宿主宽度）与 `breakpoint` 自动转换形态：宽容器渲染内联 `complementary` 侧面板，窄容器渲染带遮罩的底部面板（或 `mobilePlacement="side"` 的侧抽屉）。两种形态共用同一组 DOM 与 `children`，切换不会重建输入状态；窄模式具备焦点陷阱、Esc/遮罩关闭、滚动锁与关闭后的焦点归还，宽模式不抢焦点、不锁滚动。面板内容关闭时卸载，由宿主决定是否保留草稿。

## 材质、数字与微交互

### GlassSurface

受 Liquid Glass 折射思路启发，`GlassSurface` 用内置 SVG `feDisplacementMap` 与归一化位移贴图实现边缘弯折，按 `clear / regular / prominent` 三档提供不同模糊、饱和与折射强度，也可用 `blur / saturation / refraction / aberration` 单独覆盖。表面叠加随指针移动的镜面高光与弹性位移；`interactive={false}` 可关闭指针跟随，减少动效模式取消位移，`prefers-reduced-transparency` 下退回不透明表面。不支持滤镜位移的浏览器保留模糊、着色和边界高光。

### AnimatedNumber

数字变化时不再只做数值插值：组件用 `Intl.NumberFormat` 或 `format` 生成前后文本，按右对齐位置比较字符，只为变化的位生成滚动单元，方向由数值增减决定，其余字符保持静止；动画结束后回到单段文本，屏幕阅读器通过 `aria-label` 读取最终值。支持 `locale`、`options`（货币、百分比、紧凑格式）、`prefix`、`suffix` 与 `durationMs`。减少动效直接显示最终值。

### TextEffect 与 Magnetic

`TextEffect` 在 `reveal / shimmer / highlight` 基础上增加 `split`（逐字符错峰揭示）、`gradient`（缓慢流动的语义渐变）与 `rotating`（通过 `words` 与 `intervalMs` 轮换词组，全部词条叠放占位避免宽度跳动）。`Magnetic` 是独立的吸附包装层：指针偏移按 `strength` 缩放并夹在 `maxDistance` 内，通过 rAF 只写 CSS 变量，离开或取消时用弹簧曲线回正，触屏与减少动效自动停用。

### CopyButton 与 Sortable

`CopyButton` 提供 `idle / copied / error` 三态图标与标签过渡，优先使用 Clipboard API，失败时回退到选区复制；宽度按最长标签预留，完成后按 `resetAfterMs` 自动复位，并支持 `onCopy`、`onError` 与图标模式。`Sortable` 在既有键盘抓取与上下按钮之外新增指针传感器：5px 激活阈值、指针捕获、拖拽浮层、实时目标位置预览、Esc 取消与 Live Region 逐步播报，同时保留撤销与键盘空格抓取路径。

### 动效数学

`@wii/interaction` 新增 `cubicBezier(x1,y1,x2,y2)`（Newton-Raphson + 二分回退，支持 y 轴过冲）、`easings` 预设与纯函数 `stepSpring(state, target, dt, config)`（固定子步积分，避免帧间隔抖动）。这些工具供组件内部与消费端自定义动画复用，不绑定 React 或浏览器全局对象。

## 第四阶段：专业旗舰组件增强

本阶段不新增机器目录条目，而是在现有精品组件/组合上补足大数据、键盘、失败恢复与窗口管理能力：

|组件|新增约定|
|---|---|
|VirtualList|`ref` 暴露 `VirtualListHandle`（`scrollToIndex` / `scrollToKey` / `getVisibleRange`），支持 `start` / `center` / `end` / `auto` 对齐与 `onRangeChange`。动态/变高与列表头部插入、中间删除时以首个可见行作为滚动锚点；ResizeObserver 测量行高并在帧后清理已移除键的测量缓存；键盘支持 Home/End/PageUp/PageDown。|
|DataTable|`virtualized` + `maxHeight` + `rowHeight` + `overscan` 开启行窗口化，保留语义 `<table>`、粘性表头、`aria-rowcount` / `aria-rowindex` 与上下占位行；`onLoadMore` + `hasMore` + `loadingMore` 提供未知总数/游标增量加载入口；按住 Shift 点击行复选框按当前页顺序范围选择，并保持跨页选择合并规则。展开行模式不与行虚拟化叠加，此时退回完整渲染。|
|PropertyGrid|新增 `range` / `textarea` / `date` 编辑器、`description` 提示、`error` 校验信息（`aria-invalid` + `role=alert`）、`readOnly` / `required` / `placeholder`，数字失焦时按 `min`/`max` 钳制；`collapsibleGroups` 与 `defaultCollapsedGroups` 支持分组折叠，搜索时自动展开匹配结果。|
|CommandCenter|多词模糊匹配按标签命中优先排序（完全匹配 > 前缀 > 包含 > 子序列），标签内命中字符以 `<mark>` 高亮；按 `group` 渲染分组标题，新增 `description`、`disabledReason`（禁用项仍可见但不可执行且键盘跳过）；`trackRecent` / `maxRecent` / `recentItemIds` / `onRecentItemIdsChange` 在空查询时显示“最近使用”，并可通过 `onQueryChange` 受控监听。条目使用 roving active descendant，方向键、PageUp/PageDown、Home/End 与输入法组合态守卫保持不变。|
|StreamingMarkdown|纯 React GFM 扩展：1–6 级标题、分隔线、引用换行、有序/无序/嵌套列表、任务列表复选框、管道表格（含对齐）、图片与安全协议过滤、删除线；`renderCodeBlock({ lang, text, closed })` 可替换代码块渲染，未闭合围栏仍按流式状态呈现，自定义渲染不会被执行 HTML。|
|DiffViewer|`view="split"` 提供左右两栏配对视图（删除/新增按块配对，空位保留占位），`inlineDiff`（默认开启）对配对行做词级 LCS 并以 `mark` 标出变更片段；`inlineDiff={false}` 只保留行级背景。行级 Myers/patience 算法与既有 `computeLineDiff` 合同不变。|
|Tree|无 `onSearch` 时 `searchable` 使用本地过滤并自动展开匹配路径；空结果显示“无匹配节点”；`aria-activedescendant`、`aria-posinset` / `aria-setsize` 与方向键聚焦滚动同步；子节点异步加载失败不会抛出未处理拒绝，节点显示重试入口并回调 `onLoadError(nodeId, error)`。RTL 下方向键与展开图标镜像。|
|Dock|新增 `resizable`（默认开启）与 `onSizeChange`；内侧分隔条支持主指针拖动、双击复位默认尺寸、Home/End 与方向键步进（Shift 加大步长），`aria-valuemin/max/now` 与 `aria-orientation` 同步；物理左右/底部方向不随语言翻转，尺寸与折叠状态继续版本化持久化。|
|FloatingWindow|新增可选 `minimizable` 与 `maximizable`：最小化折叠到标题栏并保留恢复，最大化填满 `boundsRef` 或视口并在还原时恢复原矩形；最大化/最小化期间禁用移动与缩放，不覆盖已持久化的浮动布局。|
|AI 会话组合|`ConversationList` 增加搜索（标题/预览/时间）、预览文本与上下/Home/End 焦点移动；`MessageBranch` 支持左右方向键（RTL 翻转）、Home/End 切换；`ChatTranscript` 增加 `hasEarlier` / `loadingEarlier` / `onLoadEarlier`，顶部按钮或滚动至顶部触发加载更早消息，并在内容前置后按滚动高度差保持阅读锚点。|

边界：万行虚拟化以固定行高为前提；动态变高行由 `ResizeObserver` 实测，未测量前使用估算值。真实读屏、触屏惯性滚动、Safari 弹性滚动与跨平台像素级差异仍需按 P5.16/P5.18 人工验收，不能以 jsdom/Chromium 结果替代。

## 第四轮复审第一阶段修复（R60）

- **AI 执行代次**：`message.start` / `AIMessage` 新增 `runGeneration`；新代次清空片段、终态、工具调用、审批与引用记录，避免上一次执行的授权/工具状态泄漏；已被取代的 `runId` 迟到 `start`、旧代次 `start` 或无代次切换 `runId` 的 `start` 被拒绝并产生 `stale-run-start` 诊断。
- **ChatComposer 草稿所有权**：提交快照记录乐观清空后的草稿修订号与所属失败队列项；自动恢复要求当前草稿完全未编辑且无新附件，显式“恢复草稿”原子替换当前文本与附件（不超过 `maxFiles`），每条并发失败独立展示与重试；重试成功只在输入框仍持有该失败草稿时清空，不会误删碰巧文本相同的新草稿。
- **DataTable 刷新收敛**：虚拟窗口起始索引按当前行数与可视预算钳制，数据从万行缩为少量/空集时同步收敛存储的滚动偏移与 DOM `scrollTop`；从空集恢复时不会跳回旧滚动位置。
- **复杂调参代码同步**：Playground 递归序列化字符串/数值数组、对象与嵌套对象到 JSX 表达式；函数、DOM 节点、非有限数与循环引用跳过。
- **对比度与无障碍门禁**：ChatComposer 激活态能力胶囊改用 `--wii-primary-active` 提升对比度；新增全量 160 预览浅/深色 axe 与关键状态扫描。

## 验证约定

单元测试覆盖 AsyncButton 宽度稳定与重试、Toast 双向/阈值/叠层、Dialog 动态内容、DropdownMenu 子菜单键盘与悬停、Tabs 动态测量、MorphCard 形状状态，以及五个组合组件的停靠、恢复、焦点和持久化。浏览器验收覆盖独立组件浏览站的预览、变体切换、代码复制、窄屏布局与真实交互路径；平台未测项按 [质量规范](quality.md) 标注。

## 第三阶段：旗舰深化组件与运行时

本节登记 `DockLayout`、`DataGrid` 以及作为组合运行时导出的 `MultiObjectInspector` 与 AI 流式会话运行时（`createAIStreamRuntime`、`createFetchStreamTransport`、`createSSEDecoder`、`useAIConversation`）。所有组件沿用统一 Virtualizer、共享撤销事务栈与四语文案；纯布局树、浮动窗口与网格剪贴板/选区计算放在 `@wii/interaction`（无 React、无 DOM 依赖），供宿主自定义外壳时直接复用。

### DockLayout（停靠分栏布局）

- **任务与非目标**：面向 IDE、工作台和可编排工具面板，用户通过拖动标签或等价菜单把面板停靠到组内标签或四边、调整分栏比例、把面板转为浮动窗口再收回，并在刷新后恢复布局。`Dock` 是 macOS 式应用/工具栏或侧边尺寸栏；`FloatingWindow` 是单个独立浮动窗口外壳；`DockLayout` 组合多组停靠树与浮动层，不替代 `SplitPanel` 的简单固定分栏。
- **结构与语义**：外层为带可访问名称的 `region`（`data-wii-dock-layout`）；分栏分隔线为可聚焦 `separator`（`aria-orientation`、`aria-valuemin/max/now`）；每个停靠组为 `.wii-dock-group`（`data-dock-group-id`），含 `tablist`/`tab`（支持 `ArrowLeft/Right`、`Home`、`End` 键盘切换）与 `tabpanel`；非激活组内面板保持挂载并以 `hidden` 隐藏以保留草稿。浮窗复用 `FloatingWindow`（含 `minimizable`、`maximizable`、`onDock` 与共享 `scope` 层级管理），不在同一时刻在停靠组和浮窗内重复渲染同一面板实例。
- **主要属性**：
  - `panels: Array<{ id: string; title: string; content: ReactNode; closable?: boolean }>`：受控面板清单；面板增删通过 `reconcileDockTree` 自动补入新面板并清理已移除面板，不残留死引用。
  - `defaultLayout?: DockNode | null`：初始停靠树；`storageKey?: string` 存在时优先读取 `schemaVersion = 1` 版本化存储并通过严格校验；损坏 JSON、版本不符或非法比例回退默认布局，不抛异常。
  - `defaultFloatingPanels`：初始浮动项；`onLayoutChange(tree)` 提交停靠树变化；`onPanelClose(panelId)` 在显式关闭面板时回调；`height` 默认 `480`。
  - `ref` 暴露 `DockLayoutHandle`：`dockPanel`、`floatPanel`、`getTree`。
- **操作与键盘等价路径**：标签 `draggable` 拖到目标组时按 `computeDockDropZone` 判定四边或中心并显示 `data-drop-zone` 视觉预览；键盘与读屏用户通过组内 `select.wii-dock-actions` 完成同等的左/右/上/下停靠、浮动与关闭。分隔条支持指针拖动及方向键步进、`Home`/`End` 极值调整。浮动窗口触发 `onDock` 时停靠回根边缘；浮窗关闭按钮默认把面板收回停靠区末尾组而非销毁业务面板。
- **非目标与边界**：不做任意跨应用进程窗口管理；分栏比例最小份额有限制（防止拖没相邻面板），不承诺像素级跨显示器 DPI 记忆；移动端超窄屏下停靠组内横向滚动由内容区承担。

### DataGrid（可编辑数据网格）

- **任务与非目标**：面向预算表、排期与批量属性录入等“直接改单元格、框选一片、粘贴一块、一次撤销”的任务。只读浏览、分页报表、行详情展开继续选 `DataTable`；`DataGrid` 不内置服务端 SQL/CRUD、公式引擎或跨行合并单元格，数据持久化归宿主所有。
- **结构与语义**：`role="grid"` 滚动容器带 `aria-rowcount`/`aria-colcount`/`aria-activedescendant`/`aria-multiselectable` 与 `tabIndex=0`，内部行 `role="row"` + `aria-rowindex`，列头 `role="columnheader"`，单元格 `role="gridcell"` + `aria-colindex`/`aria-selected`/`data-active`。大列表基于统一 `virtualRange` 固定行高窗口化（`rowHeight` 默认 `36`、`overscan` 默认 `5`）。
- **主要属性**：
  - `rows: DataGridRow[]`（`{ id: string, [columnId]: string|number|boolean|undefined }`）、`columns: DataGridColumn[]`（`id`、`header`、`width`、`editable`、`type: 'text'|'number'|'boolean'|'select'`、`options`、`defaultValue`、`validate(value, row)`）。
  - `onRowsChange(nextRows, meta)` 每次事务只调用一次，`meta.source` 为 `'edit' | 'paste' | 'clear' | 'undo' | 'redo'`，`meta.cells` 列出 `{ rowId, columnId, before, after }`。宿主未更新 `rows` 时不擅自回退本地幽灵数据。
  - `height`（默认 `360`）、`ariaLabel`、`onSelectionChange(rect)`。
- **交互与原子规则**：
  - 单击激活单元格；鼠标在单元格间拖动或 `Shift + 方向键` 扩展矩形选区；方向键/Home/End/PageUp/PageDown 移动焦点并把目标行滚入视口；`Ctrl/Cmd+A` 全选；非编辑态可打印字符直接以该字符开始输入；`Enter`/`F2` 进入编辑。
  - 编辑器内 `Enter`（`Shift+Enter` 向上）提交并上下移动，`Tab`（`Shift+Tab`）提交并左右移动，`Escape` 取消不写数据。数字列非法数字或 `validate` 返回错误时保持编辑态并显示 `aria-invalid` 与可见错误信息，不写入半有效值。
  - 剪贴板 TSV 往返支持双引号、内嵌换行与制表符；粘贴块超出边界的部分自动裁剪，**任一目标单元格不可编辑或校验失败则整批拒绝且不产生任何修改**；合法块一次写入、一条撤销记录。`Delete`/`Backspace` 清空选区内可编辑格也为一次事务。
  - 撤销/重做基于 `@wii/interaction` 的 `createUndoRedoHistory`：一次批量粘贴或清空按一次 `Ctrl/Cmd+Z` 全部撤回；外部已删除的行在撤销时跳过不复活。
- **样式与无障碍**：样式包含在 `@wii/ui/styles.css`（源文件 `tables.css`）；选中态不只靠颜色，激活格另有内描边，复制/粘贴结果经 `role="status"` live region 通告。虚拟 grid 在 Chromium/Firefox/WebKit 通过交互与 axe 门禁。

### 多对象 Inspector 事务（`MultiObjectInspector`）

- **任务与非目标**：选中多个画布对象或图层后统一修改属性，正确处理多值（mixed）状态，修改作为一次事务写入全部目标并可一步撤销/重做。它是 `PropertyGrid` 的受控事务组合器（导出入口为 `@wii/ui`，非独立目录条目）；单对象纯表单属性仍直接用 `PropertyGrid`。
- **主要属性**：`targets`（含 `id` 的目标记录数组）、`fields`（`PropertyGridField` 去掉 `value`/`mixed` 的字段描述）、`onTargetsChange(nextTargets, meta)`、`title`、`searchable`、`collapsibleGroups`。
- **mixed 与事务语义**：各目标字段值 `Object.is` 全部相等时显示该值；不一致时显示 mixed 标记、数字/文本 placeholder 或下拉“多个值”项，布尔复选框为 `indeterminate` + `aria-checked="mixed"`。修改一个字段把同一新值应用到全部 targets，但撤销栈为每个目标单独记录改前/改后值——**对原本是 mixed 的属性执行撤销会恢复每个对象各自不同的原值**。
- **合并与外部变更边界**：文本/数字/范围/颜色连续输入在 500ms 同字段窗口内合并为一条 undo 事务；下拉与布尔离散修改各自成笔；无实际变化的写入不入栈也不清空 redo。撤销只作用于当前仍存在的目标 id，不复活外部已删除对象。键盘 `Ctrl/Cmd+Z`、`Ctrl/Cmd+Shift+Z`、`Ctrl+Y` 在 Inspector 内统一执行整批原子撤销/重做并阻止冒泡，避免退化成单个文本框的原生局部撤销。

### AI Conversation Runtime（传输无关流式会话运行时）

详见 [AI 工作台与媒体组件](ai-media-components.md) 的流式运行时章节。导出 `createSSEDecoder`（增量 UTF-8/CRLF/多行 `data:` 解码器）、`createFetchStreamTransport`（基于标准 `fetch` 的 SSE/字节流适配，不绑定模型厂商）、`createAIStreamRuntime`（带游标断线重试、代次隔离、AbortSignal 与 token 双重迟到丢弃、批处理调度、终止状态收敛的纯外部 store）与 `useAIConversation`（基于 `useSyncExternalStore` 的 React 绑定，返回 `messages` 可直接渲染进 `ChatTranscript`，超过 60 个子块时自动启用统一虚拟窗口）。
