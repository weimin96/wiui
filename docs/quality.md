# 质量准入与验证

## 分层检查

|层级|检查方法|失败判断|
|---|---|---|
|目录|pnpm check:docs|路径缺失、名称重复、阶段冲突、规格缺失|
|类型与构建|TS strict、lint、消费端打包|错误调用可编译、内部路径泄露、样式缺失|
|算法|Vitest 固定时钟与输入轨迹|临界值跳变、清理后仍触发、非法尺寸|
|交互|Storybook play 与 Playwright|事件次数、结果、焦点或恢复路径不符|
|视觉|相同环境截图、变化区域人工复核|主题污染、基线漂移、遮挡或裁切|
|可访问性|自动扫描、键盘、读屏与触摸|无名称、无法退出、必须拖动才能完成|
|真实集成|干净消费项目、候选应用试点|升级后丢数据、重复依赖、无法回退|

当前已落地 `pnpm check:docs`、`pnpm check:i18n`、`pnpm lint`、`pnpm typecheck`、`pnpm check:catalog`、`pnpm check:api`、`pnpm check:examples`、`pnpm check:bundles`、`pnpm check:performance`、`pnpm check:next`、`pnpm check:tokens`、`pnpm check:contrast`、`pnpm check:ssr`、`pnpm check:registry`、`pnpm test`、`pnpm build:storybook`、`pnpm test:e2e`（Chromium、Firefox、WebKit）与 `pnpm test:visual`（Chromium 视觉契约基线与像素截图基线）、`pnpm check:consumer` 与 `pnpm check:release`。组件预览区接入 axe，并在 Chromium 扩展为全部 162 个默认预览的浅/深色全量扫描与选中模式、打开命令面板等关键状态扫描；真实消费项目 `wii-ui-demo` 通过离线包构建与 5 条 Chromium 集成 E2E（见 [真实项目接入复盘](real-project.md)）。仍需人工读屏、审阅视觉基线截图与第二个真实项目试点。测试按用户可见角色与名称定位，等待可观察结果，避免固定 sleep。视觉基线不得批量无审阅更新；更新时先运行 `UPDATE_VISUAL=1 pnpm test:visual`（需先 `pnpm build` 且在 macOS 上执行）生成新基线并查看截图附件。像素 PNG 基线位于 `e2e/visual-baselines/darwin/`，录制环境为本仓库开发机 macOS Chromium；不同 macOS 大版本系统字体光栅化可能有细微差异，GitHub `macos-latest` 若超出容差需在目标 runner 上重新录制审阅后更新，Linux CI 仍执行计算样式 JSON 基线。

### 第二阶段工程与性能门禁（已落地）

- 统一虚拟窗口计算：评审架构图中的 7 类消费者 `VirtualList`、`DataTable`、`Tree`、`FileTree`（复用 `Tree`）、`LogViewer`、`ConversationList`、`ChatTranscript` 以及 `MultiSelect` 无分组选项下拉均共用 `packages/ui/src/components/virtualizer.ts` 的 `virtualRange`，并统一复用 `buildItemOffsets`（含 gap 前缀偏移）、`clampScrollOffset`、`scrollOffsetToIndex`（支持 auto/start/center/end 与变高 offsets）、`findIndexAtOffset` 纯函数。变量高度长列表（`LogViewer` 长换行日志、`ConversationList`、`ChatTranscript` 任意子块）复用内部 Hook `packages/ui/src/components/use-virtual-window.ts`（单实例行 ResizeObserver + 容器 `clientHeight` 观测、按 key 测量缓存提交后回收、同节点 ref 早退避免内联 ref 每帧 unobserve/observe 和同步布局读取、按 DOM 真实 `scrollHeight - clientHeight` 夹取、变高 `scrollToIndex` 测量后有界微调落点）。小数据默认走原非虚拟路径（`LogViewer`/`ConversationList` 超过 80/60 项自动开启，`ChatTranscript` 子项超过 60 个或显式 `virtualized` 开启，均支持 `virtualized={true/false}` 覆盖）；非虚拟 DOM 与既有测试保持兼容。仍需注意的真实边界：`MultiSelect` 有分组（`hasGroups`）时为保留分组标题语义不做扁平虚拟化；一次性短列表展示组件（如 `Timeline`）本就不虚拟化。读屏与键盘合同：虚拟 `LogViewer`/`ChatTranscript` 在底部跟随时 `aria-live="polite"`、上滚阅读历史时切 `aria-live="off"` 避免滚动重挂载历史被朗读为新消息；两者均可 `Tab` 聚焦滚动（`tabIndex=0`，LogViewer 有四语默认 `aria-label`）；`ConversationList` 跨窗口 Arrow/Home/End 按索引定位目标并 focus；`ChatTranscript` 前插历史对显式 key 持续保持锚点、对位置 key 做一次索引偏移恢复（后续底部追加不拉动阅读位置）。`MultiSelect` 用扁平 `<li role="presentation">` spacer 替代 `<ul>` 大 padding（修复原 padding 撑高盒子导致视口与窗口测量失真，并消除嵌套 `<li>` hydration 警告）。
- `pnpm check:bundles`（`scripts/check-bundles.mjs` + `scripts/bundle-baseline.json`）：分别测量全部公开 CSS 出口按域 gzip 体积与 `Button`/`Dialog`/`DataTable`/`Workspace`/`ChatComposer` 单入口 JS gzip 增量（React 外置），单入口预算为基线 +10%，并比对打入的 JS 模块清单（依赖图）防止新增未审阅模块混入基础组件路径（副作用为零的虚拟化模块在仅导入 ChatComposer 等入口时可被 tree-shake 排除，已由依赖图比对实证）。确认合理体积变化后运行 `node scripts/check-bundles.mjs --update-baseline` 更新基线并审阅输出各项涨跌百分比。
- `pnpm check:performance`（本机门禁实测，非跨设备排名）：所有测量输出机器/运行时环境（macOS 版本、CPU 型号与核数、内存、Node 与 Chromium 版本）并把完整逐轮数据写入 gitignored 的 `node_modules/.cache/wii-benchmarks/performance-report.json` 与 `ai-benchmark-report.json`（不放在 `test-results/`，避免随后运行的 Playwright 清空 outputDir 时删除报告）。先以 `node --expose-gc` 跑 `benchmark-ai.mjs`（未提供 `global.gc` 直接失败，不静默跳过内存检查）：5,000 事件 reducer 批次计时 2 轮预热 + 8 轮实测报告 median/p95/min/max；500 轮、51,000 个含乱序补发与重复事件回放的最终一致性断言，长会话堆做 3 轮 GC 采样（中位存活增量 <128 MiB、中位释放后驻留 <8 MiB、最差释放驻留 <16 MiB）。随后在真实 Chromium 测量 5 个虚拟场景（10 万行 `DataTable`、1 万行动态 `VirtualList`、2 万行可变高度 `LogViewer`、5,000 子块 `ChatTranscript`、1 万行 `ConversationList`）：各做 2 轮预热 + 4~5 轮独立测量，以**视口覆盖率 ≥50% 且 ≥2 行与视口相交**作为单步可见完成条件（避免中心点落进行间 4px gap 误判空白，或个别行未重排就提前结束），报告中位 p95 的中位数、轮间最小/最大 p95、DOM 峰值、最低视口覆盖率与 MutationObserver 实测 DOM 增删节点/步；预算为 `medianOfP95 < 100ms`、单轮 `maxRoundP95 < 200ms`、各场景 DOM 峰值有界、最低覆盖率 ≥50%。行为检查覆盖 10 万行缩为 3/0 行滚动归零、筛选至 2 条日志恢复、`aria-live` 切换、上滚追加冻结与前插锚点、跨窗口键盘 End/Home/Arrow/Enter。资源检查为 5 次热身后两批各 100 次嵌套 Dialog + BottomSheet 开关并卸载强制 GC 的批间对照，以及全部虚拟组件同时挂载滚动后卸载 GC 的两轮对照（监听器不增长、DOM 节点差 ≤10、堆增长 <2 MiB）。跨引擎行为与无障碍门禁见 `e2e/unified-virtual.spec.ts`（Chromium/Firefox/WebKit 三引擎验证上述虚拟组件与 axe 扫描）。
- `pnpm check:examples`：366/366 变体通过严格类型检查，并将全部 113 个可运行模块/Registry 示例与 2 个实时调参示例共 115 个用例分别放进独立新文档的 Chromium 页面逐个渲染验证（非只挂在同一 DOM 里），零页面运行时错误。
- `pnpm check:next`（`tests/next-host`）：Next.js App Router（当前 `16.5.3`）生产构建后启动 `next start`，在无 JavaScript 浏览器上下文验证服务端 HTML 直出包含 DataTable 单元格文本，在启用 JS 页面验证 hydration 计数器点击、Dialog 打开/关闭、跨路由 `text/x-component` RSC 导航响应及零 console/page 错误；结束时优雅停止服务进程（超时强制回收）。
- `pnpm test:visual` 像素门禁：在 macOS Chromium 上对 7 个主题/密度/RTL 场景同时执行计算样式 JSON 基线与像素截图 `toMatchSnapshot`（`maxDiffPixels: 25`，动画关闭与减少动效设置），CI 独立 `visual` job 在 macOS 运行并上传失败 diff 附件。

## 场景矩阵

每项覆盖默认、禁用、聚焦、长中文和无空格路径。异步项覆盖慢请求、失败、重试、空结果、部分成功、卸载后迟到。重点组合包括深色紧凑 150%、浅色触屏 390px、窄容器 320px、200% 缩放、强制颜色和减少动效。按 [密度边界](density.md) 补齐阈值前后。

浏览器自动化覆盖 Chromium、Firefox、WebKit。另在 Safari、Windows WebView2、macOS WKWebView 和目标触屏设备复验平台特有行为，模拟引擎不能代替真机结论。记录 OS、版本、宽度、缩放、输入方式与实际结果。

## 性能基线

用生产构建比较空应用、单 Button、Dialog 与完整工作台的 gzip 增量和依赖图。相同硬件预热后各跑 5 次记录中位数。首轮将单按钮额外 JS 5 KiB、60Hz 拖动帧间隔 p95 20ms 作为调查阈值，记录设备再调整。反复开关 100 次核对残留 DOM、监听器和定时器，长列表记录万行滚动的渲染节点数。回归先定位，再决定优化或解释取舍。

## 成熟度

评分权重合计 100。视觉 12，交互 15，密度布局 10，动效 8，API 10，无障碍 10，性能 10，异常处理 7，跨端 8，测试 5，文档 5。每项按具备证据的通过用例占适用用例比例计分，未验证不加分，不适用说明原因并按适用权重归一。保留用例与证据，避免凭观感自评。

|状态|进入条件|
|---|---|
|planned|仅有需求|
|experimental|可运行原型，允许变化|
|preview|主要行为、示例和失败恢复已验证|
|beta|≥80，至少一个真实项目试用|
|stable|≥90，声明支持的平台通过，制品可安装且可回退|
|featured|≥95，两个独立项目复用并有升级证据|

焦点陷阱、关键操作不可达、数据丢失、重复写入、跨会话泄露、严重裁切和持续泄漏均阻止稳定发布。报告写清步骤、预期、实际、证据、失败和未测范围。
