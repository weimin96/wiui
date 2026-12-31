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

当前已落地 `pnpm check:docs`、`pnpm check:i18n`、`pnpm lint`、`pnpm typecheck`、`pnpm check:catalog`、`pnpm check:api`、`pnpm check:examples`、`pnpm check:bundles`、`pnpm check:performance`、`pnpm check:next`、`pnpm check:tokens`、`pnpm check:contrast`、`pnpm check:ssr`、`pnpm check:registry`、`pnpm test`、`pnpm build:storybook`、`pnpm test:e2e`（Chromium、Firefox、WebKit）与 `pnpm test:visual`（Chromium 视觉契约基线与像素截图基线）、`pnpm check:consumer` 与 `pnpm check:release`。组件预览区接入 axe，并在 Chromium 扩展为全部 160 个默认预览的浅/深色全量扫描与选中模式、打开命令面板等关键状态扫描；真实消费项目 `wii-ui-demo` 通过离线包构建与 5 条 Chromium 集成 E2E（见 [真实项目接入复盘](real-project.md)）。仍需人工读屏、审阅视觉基线截图与第二个真实项目试点。测试按用户可见角色与名称定位，等待可观察结果，避免固定 sleep。视觉基线不得批量无审阅更新；更新时先运行 `UPDATE_VISUAL=1 pnpm test:visual`（需先 `pnpm build` 且在 macOS 上执行）生成新基线并查看截图附件。像素 PNG 基线位于 `e2e/visual-baselines/darwin/`，录制环境为本仓库开发机 macOS Chromium；不同 macOS 大版本系统字体光栅化可能有细微差异，GitHub `macos-latest` 若超出容差需在目标 runner 上重新录制审阅后更新，Linux CI 仍执行计算样式 JSON 基线。

### 第二阶段工程与性能门禁（已落地）

- 统一虚拟窗口计算：`packages/ui/src/components/virtualizer.ts` 的 `virtualRange` 供 `DataTable`、`VirtualList`、`Tree`（及内部复用 `Tree` 的 `FileTree`）共用，处理变量高度二分、视口/overscan 夹取以及非有限尺寸/滚动输入归一化；其他组件（如 `LogViewer` 长日志）尚未全部迁移到该引擎。`VirtualList` 动态高度缓存以 Map 存储并按 key 回收，收缩/替换数据时同步浏览器原生滚动夹取与锚点。
- `pnpm check:bundles`（`scripts/check-bundles.mjs` + `scripts/bundle-baseline.json`）：分别测量全部公开 CSS 出口按域 gzip 体积与 `Button`/`Dialog`/`DataTable`/`Workspace`/`ChatComposer` 单入口 JS gzip 增量（React 外置），单入口预算为基线 +10%，并比对打入的 JS 模块清单（依赖图）防止新增未审阅模块混入基础组件路径。确认合理体积变化后需人工审阅更新 `bundle-baseline.json`。
- `pnpm check:performance`：先以 `node --expose-gc` 跑 `benchmark-ai.mjs`（500 轮、51,000 个事件包含乱序补发与重复事件回放的最终一致性断言，以及长会话存活堆增量 <128 MiB、释放会话后驻留增量 <8 MiB），再运行 `check-performance.mjs` 在真实 Chromium 测量：100,000 行 `DataTable` 与 10,000 行动态高度 `VirtualList` 滚动定位到可见行的 p95 <100ms 且视口 DOM 行数有界（峰值 ≤40）；100,000 行缩为 3 行滚动位置收敛；连续 100 次嵌套 Dialog + BottomSheet 开关与卸载后强制 GC，监听器数、DOM 节点数（±10）与堆增长（<2 MiB）不持续增长。
- `pnpm check:examples`：364/364 变体通过严格类型检查，并将全部 111 个可运行模块/Registry 示例与 2 个实时调参示例共 113 个用例分别放进独立新文档的 Chromium 页面逐个渲染验证（非只挂在同一 DOM 里），零页面运行时错误。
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
