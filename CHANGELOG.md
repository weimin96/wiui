# Changelog

All notable changes to wiui are documented in this file.
Current packages are published as pre-release `0.2.0-beta.1` (npm `beta` tag).

## 0.2.0-beta.1

### Stability & Accessibility

- 全部 **207/207** 目录组件通过真实 Chromium 明暗双主题 WCAG 2.2 AA、零报错、零横向溢出与 67 组件纯 Node SSR 验证，统一推进至 `stable` 成熟度。
- 修复 17 项真实浏览器无障碍问题（`Badge` 浅色 `success`/`primary` 对比度、`PromptEditor`/`Heatmap` 前景色、`Calendar`/`Heatmap` ARIA 网格、`Cascader`/`List`/`NodeEditor`/`AgentGraph` 可访问名称、`ContextInspector` 进度条标签与 `LogoLoop` 滚动区域焦点）。

### Component Composition & Dogfooding

- 高阶组件全面复用现有 WiUI 基础与功能组件（`Checkbox`、`Input`、`NativeSelect`、`Textarea`、`Slider`、`ColorPicker`、`Button`、`SearchInput`、`CopyButton`、`Progress`、`CodeBlock`、`Badge` 及面板级 `Empty`），消除重复原生实现。
- `CodeBlock` 新增 `showHeader` 属性支持无头部嵌入复用；`@weimin96/wiui` 导出 `formatGridTSV` / `parseGridTSV` 供 Registry Blocks 直接使用。
- Playground 全面自举 WiUI 表单控件，新增 ESLint `no-restricted-syntax` 规则防止回退；全局实时主题覆盖支持独立调节控件圆角与容器圆角，顶栏外观控制收敛为统一 `Popover`。

## 0.2.0-beta.0

### Packaging & Ecosystem

- 四个可发布包（`@weimin96/wiui`、`@weimin96/wiui-interaction`、`@weimin96/wiui-tokens`、`@weimin96/wiui-cli`）统一发布 `0.2.0-beta.0`（`beta` 标签），并将 `@weimin96/wiui-cli` 纳入 Changesets 固定版本组
- 新增独立 CLI 与零依赖只读 MCP Server 包 `@weimin96/wiui-cli`，内置模板资产与 `init` / `doctor` / `add` 工作流
- 新增 WiUI Codemod 自动迁移工具、DocsHub 文档中心与 `check:docs-sync` / `check:rc` 端到端打包校验

### Added

- **Workspace & Layout Composition**: `DockLayout` 独立浏览器弹出窗口、面板生命周期与 `keepAlive`、版本迁移与多工作区存储；`CommandRegistry` 作用域栈；`Card` 响应式标题组与紧凑操作栏；`WorkspaceTabs` 导航与常驻操作位；`Sidebar` 紧凑图标栏与弹性居中导航；`MultiWindow` 多窗口管理。
- **Data & Enterprise Controls**: `DataGrid` 分组/透视/公式引擎、动态行高虚拟化、固定列分区、多列排序、树形行展开（`getSubRows`）、服务端数据源 Hook（`useDataGridServerDataSource`）、批量事务/审批撤销重做与零依赖 OOXML Excel（`.xlsx`）导入导出；新增 `FileList`（独立文件选中与目录打开）、`StatusIndicator`（静态/运行态统一状态指示）、`DiffViewer` 预计算 diff 分页与变更导航、`EditableTable`、`TreeGrid`、`SchemaForm`、`Scheduler`、`RichTextEditor`、`CodeEditor`、`NodeEditor`、`CanvasToolbar`、`Ruler`、`MiniChart`、`Calendar`、`FileExplorer`、`Cascader`、`JSONEditor`、`ChartLegend`、`ChartTooltip` 及 ECharts 主题适配器。
- **Form & AI Runtime**: `Form` 多步向导、版本化草稿迁移、`setServerErrors` 及与 Grid/PropertyGrid 共享的校验 Schema；`AIStreamRuntime` 历史恢复与 OpenAI Responses 有状态工具调用适配器；新增 `ArtifactViewer`、`PromptEditor`、`AgentGraph`、`RunReplay`、`ContextInspector`、`CostBreakdown`、`MiniMap`；`ChatComposer` 全面升级（斜杠指令、模型/能力切换、引用栏、拖拽粘贴缩略图、语音与字数统计）。
- **Registry Blocks & Quality Gates**: 升级 `DataStudio`、`ProfessionalWorkspace`、`ChatWorkspace` 旗舰模板；新增 100k×200 DataGrid / 58KB StreamingMarkdown / 200-field Form 真实浏览器性能基准与 Firefox/WebKit 跨浏览器无障碍 E2E 门禁。

## 0.1.0-beta.0

### Packaging

- 三个包采用统一版本（`fixed`），首次以 `beta` 标签发布 `0.1.0-beta.0`
- 新增 156 个组件独立入口（`@weimin96/wiui/<component>`）与组件级 CSS（`@weimin96/wiui/styles/<component>.css`）
- 默认仅打包 `zh-CN` 文案，`en-US`、`ja-JP`、`ar-SA` 改为按需语言包子路径
- 移除发布包中无效的 `wii-source` 条件，开发期源码解析移至工作区别名
- 发布包补齐 README、LICENSE、NOTICE，并新增发布清单校验

### Added

- **Form Kernel & Advanced Controls**: External `FormStore` with `useSyncExternalStore` fine-grained field subscriptions, `createForm<Values>()`, Standard Schema validation, `Form.ErrorSummary`, async validation cancellation, draft persistence/restore, `FieldArray`, `NumberInput`, `RangeSlider`, `CheckboxGroup`, `MultiSelect`, `DateRangePicker`, `Dropzone`, `MaskedInput`, and custom popover `DatePicker` / `TimePicker` / `ColorPicker`.
- **Async Interaction Patterns**: `useLatestAsync`, `useOptimisticAction`, `useIdempotentAction`, `useAsyncDialog`, `usePaginatedState`, `useScopedState`, and async interaction patterns.
- **Core Primitives & Layout**: `Slot`, `Accordion`, `Collapsible`, `SegmentedControl`, `TagsInput`, `SearchInput`, `PasswordInput`, `InputGroup`, `BottomSheet` (150 cataloged components total).
- **Internationalization, Touch & Isolation**: `LocaleProvider` (`zh-CN`, `en-US`, `ja-JP`, `ar-SA` with automatic RTL direction), `touch` visual preset, `createOverlayManager()` multi-root overlay isolation, and 6 domain CSS entrypoints (`base/forms/data/workspace/ai/motion.css`).
- **Quality, Tooling & AI Ecosystem**: `pnpm check:contrast` (22 WCAG 2.2 AA token pairs), Chromium ARIA contract audit (`e2e/a11y-audit.spec.ts`), SSR `renderToString` tests, property-based AI/DataTable invariants, read-only wiui MCP Server (`pnpm mcp`), and wiui CLI (`pnpm wii`).

### Fixed
- Eliminated AI protocol cross-session composite key collisions on colon-containing IDs and out-of-order terminal state regressions.
- Prevented `Button asChild disabled` child click bypass via `Slot` event interception order.
- Fixed `DataTable` cross-page selection scope (`cross-page`), server-side manual pagination/sorting/filtering, and multi-column sticky `pinned` offsets.
- Fixed `VirtualList` dynamic height overlap using `ResizeObserver` per-row tracking.
- Fixed `AsyncButton` accessible name preservation during default pending state and isolated `onSuccess` UI errors from business request retries.
- Removed the 24-prop truncation limit in `scripts/generate-api-manifest.mjs`.
