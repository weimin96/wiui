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

当前已落地 `pnpm check:docs`、`pnpm check:i18n`、`pnpm lint`、`pnpm typecheck`、`pnpm check:catalog`、`pnpm check:api`、`pnpm check:examples`、`pnpm check:tokens`、`pnpm check:contrast`、`pnpm check:ssr`、`pnpm check:registry`、`pnpm test`、`pnpm build:storybook`、`pnpm test:e2e`（Chromium、Firefox、WebKit）与 `pnpm test:visual`（Chromium 视觉契约基线）、`pnpm check:consumer` 与 `pnpm check:release`。组件预览区接入 axe，并在 Chromium 扩展为全部 160 个默认预览的浅/深色全量扫描与选中模式、打开命令面板等关键状态扫描；真实消费项目 `wii-ui-demo` 通过离线包构建与 5 条 Chromium 集成 E2E（见 [真实项目接入复盘](real-project.md)）。仍需人工读屏、审阅视觉基线截图与第二个真实项目试点。测试按用户可见角色与名称定位，等待可观察结果，避免固定 sleep。视觉基线不得批量无审阅更新；更新时先运行 `UPDATE_VISUAL=1` 生成新基线并查看测试附件截图。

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
