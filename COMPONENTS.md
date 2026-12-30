# 组件地图

候选项按目标交付阶段归类。family 是检索分类，不代表已发布子包。当前成熟度以 [机器目录](COMPONENTS.json) 为准。SplitPanel 在 P1 原型验证，P2 完成交付。P5 创意项按需选做。

|阶段|分类|候选组件|
|---|---|---|
|P1|ui|Button、AsyncButton、IconButton、Input、Tooltip、Card、Toast、Dialog、AlertDialog、Drawer、Popover、DropdownMenu、Tabs|
|P2|workspace|SplitPanel、FloatingWindow、Dock、Toolbar、Sidebar、CommandCenter、ContextMenu、Sortable、Draggable、Resizable、Inspector、Workspace、StatusBar|
|P3|ui|ButtonGroup、SplitButton、Link、CopyButton、Badge、Tag、Avatar、Statistic、Description、Textarea、Select、Checkbox、Radio、Switch、Slider、DatePicker、TimePicker、ColorPicker、Combobox、TreeSelect、HoverCard、Alert、Progress、Skeleton、Spinner、Empty、Result、Breadcrumb、Pagination、Menu、Stack、Grid、ScrollArea、Separator|
|P3|data|Table、DataTable、Tree、VirtualList、Timeline、LogViewer、FileTree、FilePicker、FileUpload、FilePreview、TransferList、Form、FilterBar、BulkActions|
|P4|ai|ChatComposer、ChatMessage、StreamingText、ReasoningPanel、ToolCall、ToolResult、AgentTimeline、TaskProgress、Citation、SourcePreview、FileAttachment、TokenUsage、ApprovalCard、CodeBlock、ArtifactPanel、ConversationList|
|P5|blocks|FileManager、ChatWorkspace、SettingsPage、Dashboard|
|P5|motion|MorphCard、AnimatedNumber、Spotlight、TextEffect、Magnetic|
|P5|flagship|FloatingInspector、MagneticWorkspace、AdaptiveActionBar、TaskNotifications、AdaptivePanel、GlassSurface|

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
