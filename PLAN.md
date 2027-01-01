# 产品与实施计划

## 目标和取舍

让同一个组件在紧凑桌面工作台、普通管理页和触屏环境保持相同语义。产品可以换主题、密度与业务内容，升级后仍保留焦点、草稿、选中项和使用习惯。第一轮验证两个任务：操作员在窄面板中改名并处理保存失败，开发者在宽屏工作台调整分栏后重新打开。

首轮不开发后台服务、可视化搭建器、全量图标包或通用工作流。优先解决真实操作障碍。创意特效单独实验，避免进入基础依赖。

## P0 工程与设计基线（约 1–2 周）

- [x] P0.0 建立私有工作区、协作入口、机器目录和文档校验。
- [x] P0.1 在 packages/tokens 定义语义 CSS 变量，packages/ui 暴露样式入口。创建 apps/playground，选择 React 19、TS strict、Vite、Tailwind v4 兼容组合，记录实测版本与锁文件。先用原生控件展示主题，不发布临时 Button。
- [x] P0.2 做亮暗、系统跟随、三档密度、局部覆盖、Portal 继承和减少动效样例。验证两个并排区域切换互不污染，刷新无错误主题闪现。
- [x] P0.3 建立类型、lint、Vitest、Storybook、浏览器与构建检查。以一个故意溢出的样例确认测试能失败，修复后再纳入 CI。文档检查继续独立运行。
- [x] P0.4 在空白 Vite 消费端安装本地打包产物。验证无需源码别名、无需扫描库源码、无重复 React、无全局 reset。记录首包基线。

出口为全新检出后可按 README 安装、运行、测试和复现双主题样例。首个功能提交只做 P0.1，后续按依赖推进。

## P1 精品基础组件（约 2–4 周）

|任务|依赖|交付与验收|
|---|---|---|
|✅ P1.1|P0|Button、IconButton、Input。连续保存只提交一次，IME 回车不误提交|
|✅ P1.2|P1.1|Tooltip、Card。标题截断可读，菜单与主入口独立，触屏可操作|
|✅ P1.3|P1.1|Toast。异步任务按 ID 更新，失败后能重试，隐藏标签页暂停计时|
|✅ P1.4|P1.1、P1.3|Dialog、AlertDialog。保存失败保留草稿，嵌套关闭顺序正确|
|✅ P1.5|P1.4|Drawer、Popover、DropdownMenu、Tabs。滚动与滑动不冲突，键盘按组件模式导航|
|✅ P1.6|P1.2、P1.4|SplitPanel 试验。完成窄屏切换、键盘调宽和尺寸恢复，反馈进入 P2|

先做单条完整流程，再补变体。使用 Agent Memory 的记忆编辑或 MCP Suite 的配置卡片作为候选场景。先在独立示例复现，获准接入后比较新旧操作步数、重复请求、焦点丢失及样式覆盖量。失败时保留旧入口。

## P2 空间交互和工作台（约 3–5 周）

- [x] P2.1 基于分栏试验确定尺寸、存储版本、容器变化和方向策略。交付 SplitPanel 与复位入口。
- [x] P2.2 在 packages/interaction 提取纯几何逻辑，用固定输入轨迹验证吸附、解除、取消、缩放与冲突优先级。
- [x] P2.3 FloatingWindow、Dock、Toolbar、Sidebar 共用边界和布局恢复。使用 Modra 属性面板与 DevBridge 任务详情验证，150% 缩放下主操作始终可达。
- [x] P2.4 补充 Sortable、CommandCenter、ContextMenu。键盘可完成排序和撤销，中文输入中不抢快捷键。

出口为相同布局在宽屏、窄屏、窗口重开及外屏移除后都能恢复。记录拖动性能与内存曲线。

## P3 数据密集应用（约 4–6 周）

- [x] P3.1 定义稳定行键、分页、排序、过滤、选择受控协议。DataTable 区分当前页和全量选择，筛选后不得隐式扩大范围。
- [x] P3.2 Tree、FileTree 和 VirtualList 在万条样本下验证定位、按需展开、虚拟焦点及滚动锚点。过期查询不能覆盖新结果。
- [x] P3.3 Form、FileUpload、批量动作保留有效输入，展示成功、跳过和失败明细，仅重试失败项。上传协议和权限由宿主实现。
- [x] P3.4 用企业知识库目录与 MCP Suite 数据源列表验证。更新单行后保留列宽、筛选、页码与选中态，删除末行回到有效页。

## P4 AI 交互（约 3–5 周）

- [x] P4.1 定义与模型无关的会话、消息、片段和工具事件模型。按会话与事件 ID 去重，处理乱序、停止、重连和最终确认。
- [x] P4.2 ChatComposer、ChatMessage、StreamingText 支持组合输入、附件失败恢复、增量渲染。用户向上阅读时冻结跟随，回到底部再恢复。
- [x] P4.3 ToolCall、Citation、ApprovalCard 和 AgentTimeline 分开呈现等待、执行、部分完成、拒绝与失败。审批展示对象及影响，执行由宿主授权。
- [x] P4.4 使用合成事件回放长会话、跨会话迟到消息和断线重连。停止后不追加旧片段，不展示私密推理或原始敏感参数。

## P5 分发与维护（持续）

- [x] P5.1 私有 npm、Changesets、兼容矩阵和离线消费验证。完成旧版本回退演练。
- [x] P5.2 自建 shadcn Registry 分发 Blocks，提供预览、差异、冲突和迁移示例。
- [x] P5.3 展示站复用 Storybook 用例，目录与公开类型自动比对。先提供只读搜索和示例，再评估 CLI 与 UI MCP。
- [x] P5.4a 外部独立消费应用（`wii-ui-demo`）通过离线 tarball 安装、运行、升级与回退验证。
- [ ] P5.4b 复盘两个真实产品项目的升级成本、重复样式和交互缺陷。遇到单项目需求优先保留在组合层。
- [x] P5.5 精品化 AsyncButton、Toast、Dialog、DropdownMenu、Tabs、MorphCard，沉淀五个特色组合组件；Playground 默认提供独立组件浏览站，工程验证区独立保留。
- [x] P5.6 借鉴 Liquid Glass、Motion、Number Flow、dnd-kit、Animate UI、React Bits 与 bezier-easing，实现 GlassSurface、逐位数字滚轮、磁吸包装、复制三态、指针排序及动效数学。
- [x] P5.7 优化 Playground 构建：组件示例按分组懒加载并在悬停预取，工程验证区独立分包，消除超大单 chunk 构建告警。
- [x] P5.8 实现 WorkspaceTabs、DynamicIsland、OTPInput、InlineEdit、SetupChecklist、ProgressRing，按功能归入导航、表单与反馈分类。
- [x] P5.9 从 Detail 借鉴微交互：Table 顶部镜像滚动条、RevealValue 按住查看原始值、ShortcutHints 按住显示快捷键、ScrollMinimap 长内容刻度导航。
- [x] P5.10 从 React Bits 精选复刻 ClickSpark、GlareHover、TiltCard、ScrollReveal、LogoLoop、Stepper、MagnifyDock、HoldButton，并为 TextEffect 增加 blur/scramble 变体。
- [x] P5.11 按行业功能分类重组组件目录与浏览站侧栏：基础组件、表单组件、导航组件、反馈组件、浮层组件、数据展示、布局与容器、工作台组件、AI 交互、动效与交互、页面模板。
- [x] P5.12 参考 Unsloth Studio 的视觉语言刷新 Soft Mint 设计 Token 与核心组件样式：温暖纸白、薄荷主色、胶囊控件、发丝线卡片与 24px 浮层。

## 排期与决策

时间为单人持续投入的粗估，按验收结果调整。P3 与 P4 可在 P1 稳定后按需求独立推进。P5 的本地制品检查从 P0 开始。若工期不足，依次延后特效、更多变体和自动化分发，保留输入、恢复、焦点和跨端验证。

每个任务用可还原的独立变更交付。在任务或 PR 中记录基线、复现步骤、实际测量、剩余限制及撤回办法。阶段勾选代表交付物通过对应验证，不能替代单组件成熟度。

- [x] P5.13 补齐 AI 工作台与媒体组件：PromptComposer、ChatTurn、SidebarNav、ImageGallery、AudioPlayer。
- [x] P5.14 新增展示布局与动效原语：BentoGrid、BorderBeam、OrbitingCircles、AnimatedBeam、AuroraBackground、LampEffect、TextureCard、FlipCard。
- [x] P5.15 第三阶段设计与交互系统：四语言全量组件文案与 `Intl` 格式化 API、`check:i18n` 文案门禁、逻辑属性与方向键/浮层/图标 RTL 适配、Studio/Touch 预设增强、高对比度 Token 与系统偏好/强制颜色支持、四模式 Figma 变量导出、视觉契约基线与 Chromium 截图附件。
- [ ] P5.16 真机读屏（VoiceOver / NVDA / TalkBack）、iOS / Android 触屏与 Figma 实文件导入验收；记录设备、系统版本与缺陷修复后再提升对应组件成熟度。
- [x] P5.17 第四阶段专业旗舰组件增强：VirtualList 滚动锚定、命令式定位与测量缓存回收；DataTable 行虚拟化、Shift 范围选择与增量加载；PropertyGrid 可折叠分组、range/textarea、提示与校验；CommandCenter 模糊排序高亮、分组、禁用原因与最近使用；StreamingMarkdown GFM 表格、嵌套任务列表与自定义代码块渲染；DiffViewer 分栏视图与行内词级差异；Tree 本地筛选、`aria-activedescendant` 与加载失败恢复；Dock 指针/键盘缩放；FloatingWindow 可选最小化/最大化；会话列表搜索、分支键盘导航与历史加载滚动锚点。
- [ ] P5.18 旗舰组件深度验收：真实万行以上性能剖析、跨浏览器读屏实测、独立 DockLayout/WindowManager 布局编排 API、真实 AI 流式接入与虚拟化消息列表；根据证据再决定是否新增独立目录组件与提升成熟度。
- [x] P5.19 真实项目接入复盘（`wii-ui-demo`）：升级第三/四阶段离线 tarball，接入宿主三语与 RTL/高对比度/预设、全局 CommandCenter、Dock、FloatingWindow 最小化/最大化、Tree + 分栏 DiffViewer + StreamingMarkdown + PropertyGrid 评审流；移除重复停靠样式，修复带边框舞台内最大化溢出 1px 的缺陷，记录锁文件校验、体积预算与离线回退演练。
- [x] P5.20 第四轮复审第一阶段（R60）：AI 新代次隔离工具/审批/引用并拒绝迟到旧 start；ChatComposer 按提交维护失败队列与草稿所有权，防止新旧附件混合与 `maxFiles` 突破；DataTable 数据缩小时收敛虚拟窗口与滚动；Playground 数组/对象/嵌套参数同步到示例代码；修复 ChatComposer 选中态对比度并扩展全量浅/深色 axe 与关键状态扫描；macOS 自动化临时目录清理改为退避重试。
- [x] P5.21 第四轮复审第二阶段（工程与性能深化）：统一 `virtualRange` 窗口计算与输入归一化（DataTable、VirtualList、Tree/FileTree）并修复虚拟列表键与滚动夹取边界；10 万行表格与动态高度渲染预算、AI 多轮回放与 GC 内存剖析、100 次嵌套浮层卸载资源检查、CSS 按域体积与 JS 依赖图门禁、macOS Chromium 像素基线门禁、111 个可运行示例逐个独立文档消费端渲染、Next.js App Router SSR/RSC 宿主验证并接入 `pnpm check` 与 CI。
- [x] P5.22 统一 Virtualizer 覆盖补全与本机多轮实测方法：将 `LogViewer`（可变换行高度、`aria-live` 阅读态切换）、`ConversationList`（跨窗口键盘焦点索引定位）、`ChatTranscript`（跟随底部/上滚冻结/变高前插锚点、`tabIndex` 键盘可达）与 `MultiSelect` 无分组下拉接入统一虚拟窗口，新增内部共享 `useVirtualWindow` 与 `buildItemOffsets`/`clampScrollOffset`/`scrollOffsetToIndex`/`findIndexAtOffset` 纯函数；修复 MultiSelect 大 padding 撑高 `<ul>` 盒子、嵌套 spacer `<li>` 与虚拟滚动区不可 Tab 聚焦问题。性能门禁升级为本机环境记录 + 多轮预热/实测离散度（medianOfP95、轮间极值、DOM 峰值、视口覆盖率与 DOM 增删节点数、AI 多轮 GC 堆采样、两批浮层循环与全虚拟组件卸载 GC 对照）并落盘 JSON 报告，新增三引擎 `e2e/unified-virtual.spec.ts` 与 axe 门禁。
- [x] P5.23 第三阶段旗舰深化组件与运行时：新增目录组件 `DockLayout`（停靠树/标签组/比例分隔条/拖拽与下拉等价停靠/浮动窗口互转/版本化 localStorage，纯 `dock-layout.ts` 与 `window-manager.ts` 引擎位于 `@wii/interaction`，溢出的可滚动 tabpanel `tabIndex=0` 可键盘滚动）与 `DataGrid`（统一 `virtualRange` 固定行高虚拟化、可编辑单元格 `text/number/select/boolean`、鼠标拖拽与 Shift+箭头矩形选区、TSV 跨引号换行解析与原子粘贴/清空、校验失败保留编辑态与可见错误、`createUndoRedoHistory` 单步撤销/重做，纯 `grid-engine.ts` 位于 `@wii/interaction`）；导出 `MultiObjectInspector`（基于 `PropertyGrid` 的 mixed 多值计算与 `indeterminate` 布尔混合态、按各目标独立改前值精确还原、连续输入 500ms 合并、`Ctrl/Cmd+Z` 整批原子撤销/重做、不复活已删除目标，修复全局 mixed 徽标对比度到 `--wii-primary-active`）；导出 AI 会话流式运行时 `createSSEDecoder`/`createFetchStreamTransport`/`createAIStreamRuntime`/`useAIConversation`（不绑定模型厂商，增量 UTF-8 与 CRLF SSE 解码、`[DONE]` 哨兵、可注入 scheduler 帧合批、代次隔离、AbortSignal 与 token 双重迟到丢弃、断线指数退避重试携带 `lastEventId/lastSeq` 游标去重、停止保留已收正文并中止底层连接、失败经 `message.stop`+`disconnected`+`errors` 收敛不卡 streaming）；新增 `@wii/interaction` 共享 `createUndoRedoHistory`；新增三引擎 `e2e/stage3-flagship.spec.ts`（Playground 真实预览中的编辑/粘贴/撤销/校验与 DockLayout 拖拽合并/分隔条键盘/下拉停靠/浮动收回/axe）和 `e2e/ai-stream-runtime.spec.ts`（真实 Node HTTP SSE 多字节跨 TCP 分片、`socket.destroy` 断线游标重连、主动停止断连、HTTP 400 失败收敛、流式消息渲染进自动虚拟化的 `ChatTranscript`），补齐 Playground 示例与文档、目录计数（162 项）。剩余未覆盖边界：真机读屏、Windows WebView2 与 `macos-latest` 托管 runner 像素基线仍未实测；`DockLayout` 极窄分栏（约 60px 级）会自动收缩并把标签推到横向滚动而不隐藏，面板内容区极小宽度下的可用性需结合真实项目反馈调整默认拆分配比。
