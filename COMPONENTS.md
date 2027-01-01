# 组件地图

按交付阶段与功能分类登记全部组件。`family` 是检索分类，不代表已发布子包；当前成熟度以 [机器目录](COMPONENTS.json) 为准。候选组件按 P1 至 P5 推进，目录中 `status: preview` 的组件均已实现并配有浏览示例。

|阶段|分类|候选组件|
|---|---|---|
|P1|general|Button、AsyncButton、IconButton|
|P1|form|Input|
|P1|navigation|Tabs|
|P1|feedback|Toast|
|P1|overlay|Tooltip、Dialog、AlertDialog、Drawer、Popover、DropdownMenu|
|P1|layout|Card|
|P2|navigation|Toolbar、Sidebar、CommandCenter|
|P2|overlay|FloatingWindow、ContextMenu|
|P2|layout|SplitPanel、Dock、Resizable、Workspace、StatusBar|
|P2|workspace|Sortable、Draggable、Inspector|
|P3|general|ButtonGroup、SplitButton、Link、CopyButton|
|P3|form|Textarea、Select、Checkbox、Radio、Switch、Slider、DatePicker、TimePicker、ColorPicker、Combobox、TreeSelect、FilePicker、FileUpload、TransferList、Form、FilterBar|
|P3|navigation|Breadcrumb、Pagination、Menu|
|P3|feedback|Alert、Progress、Skeleton、Spinner、Empty、Result|
|P3|overlay|HoverCard|
|P3|data|Badge、Tag、Avatar、Statistic、Description、Table、DataTable、Tree、VirtualList、Timeline、LogViewer、FileTree、FilePreview|
|P3|layout|Stack、Grid、ScrollArea、Separator|
|P3|workspace|BulkActions|
|P4|ai|ChatComposer、ChatMessage、StreamingText、ReasoningPanel、ToolCall、ToolResult、AgentTimeline、TaskProgress、Citation、SourcePreview、FileAttachment、TokenUsage、ApprovalCard、CodeBlock、ArtifactPanel、ConversationList|
|P5|form|OTPInput、InlineEdit、HoldButton、NumberInput、RangeSlider、CheckboxGroup、MultiSelect、DateRangePicker、Dropzone、MaskedInput、SegmentedControl、TagsInput、SearchInput、PasswordInput、InputGroup|
|P5|navigation|WorkspaceTabs、ScrollMinimap、Stepper、MagnifyDock、SidebarNav|
|P5|feedback|TaskNotifications、DynamicIsland、SetupChecklist、ProgressRing、Banner|
|P5|overlay|FloatingInspector、BottomSheet|
|P5|data|RevealValue、ImageGallery、AudioPlayer、KeyValue、DiffViewer、DataGrid|
|P5|layout|BentoGrid、TextureCard、Accordion、Collapsible、DockLayout|
|P5|workspace|MagneticWorkspace、AdaptiveActionBar、AdaptivePanel、PropertyGrid、ShortcutRecorder|
|P5|ai|PromptComposer、ChatTurn、StreamingMarkdown、MessageBranch、ExecutionPlan|
|P5|motion|MorphCard、AnimatedNumber、Spotlight、TextEffect、GlassSurface、Magnetic、ShortcutHints、ClickSpark、GlareHover、TiltCard、ScrollReveal、LogoLoop、BorderBeam、OrbitingCircles、AnimatedBeam、AuroraBackground、LampEffect、FlipCard|
|P5|blocks|FileManager、ChatWorkspace、SettingsPage、Dashboard、ApprovalCenter、WorkbenchIDE|

## 分类说明

- **基础组件（`general`）**：7 项。
- **表单组件（`form`）**：32 项。
- **导航组件（`navigation`）**：12 项。
- **反馈组件（`feedback`）**：12 项。
- **浮层组件（`overlay`）**：11 项。
- **数据展示（`data`）**：19 项。
- **布局与容器（`layout`）**：15 项。
- **工作台组件（`workspace`）**：9 项。
- **AI 交互（`ai`）**：21 项。
- **动效与交互（`motion`）**：18 项。
- **页面模板（`blocks`）**：6 项。

## 选择规则

- 原生语义能满足任务时先用原生元素。触发动作选 Button，切换路由选 Link，二态持久设置选 Switch。
- 读一条说明用 Tooltip，临时交互用 Popover，命令集合用 DropdownMenu，常驻属性用 Inspector。
- 少量静态数据选 Table，大量受控数据选 DataTable。Tree 表达层级，FileTree 添加文件语义，网络读取留给宿主。
- 短反馈用 Toast，页面持续异常用 Alert，批量任务用 TaskProgress。只读状态避免渲染成可点击按钮。
- ReasoningPanel 仅显示允许公开的步骤摘要。模型 SDK、工具权限与审批写入留给消费项目。

## 首批之外的 P1 合同

|组件|设计约束|关键回归|
|---|---|---|
|IconButton|必须有名称，按钮自身管理图标尺寸|无提示也能读出操作，触屏命中不重叠|
|Input|区分受控值与草稿，保留原生表单属性|中文组词、粘贴、清空、错误关联|
|AlertDialog|明确对象和后果，默认焦点落安全选项|外部点击不确认，失败可恢复|
|Drawer|手柄和内容滚动分离|滚至顶部不误关，键盘不遮输入|
|Popover|跟随锚点，碰撞时翻转或限高|容器滚动后仍对齐，锚点消失可退出|
|DropdownMenu|区分命令、选择项与子菜单|方向键进入退出，禁用项不执行|
|Tabs|选中值稳定，延迟内容手动激活|删除活动项有邻近落点，窄屏可定位|

首批六项详见 [标杆规格](docs/pilots.md)。新增目录项须给出阶段、分类和状态。派生组合不单独发布时写入所属组件文档。
