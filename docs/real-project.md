# 真实项目接入复盘：wii-ui-demo

本轮以与仓库同级的独立消费工程 `../wii-ui-demo` 作为真实项目，验证第三、四阶段能力在非 monorepo 环境中的升级、接入、缺陷修复与回退。该工程不是 git 仓库，依赖只来自本地 `.tarballs/*.tgz`，Vite 不含 `wii-source` 别名。

## 基线、升级目标与锁文件

| 包 | 基线（P5.4a） | 本轮目标 |
|---|---|---|
| `@wii/ui` | `wii-ui-0.0.0.tgz`，sha256 `37ecb8efa43d9ee6324e2116294cbabd86502dc4dea69c50ff18dcc882a2a7aa` | 当前第四阶段 + 本轮边框修复，sha256 `4aee2e52261d4d96dfefb7edeb3058f7368b3177310219a1964d77d25bcea22a` |
| `@wii/tokens` | `wii-tokens-0.0.0.tgz`，sha256 `05fccbd2bd925d86696f57650657d1e4ce6533bb1b36ee2db61353e40760b927` | 当前 Token 导出，sha256 `52e7b66571bd6c15196d9694f14d696fbcff6355b596e82bf2343390a5960d6c` |
| `@wii/interaction` | `wii-interaction-0.0.0.tgz`，sha256 `9c3d831e6f3f59f9a463462b181c99e8ecf28cf11d7591e9778a1c1d27022d4e` | 当前交互算法，sha256 `b168b882d901fbd86ba19ac6aff337c29fa0b415714f4c68fcc93c5fcbe23ff6` |

- 升级命令：`CI=true pnpm install --update-checksums --no-frozen-lockfile --prefer-offline`。因本地验收包沿用 `0.0.0`，重新打包后 lockfile integrity 变化，必须显式更新校验和，否则 pnpm 报 `ERR_PNPM_TARBALL_INTEGRITY`。
- 正式发布需按 Changesets 提升版本号；`0.0.0` 重打包只用于本地验收，不应当作可追溯发布物。
- 回退演练在基线副本中执行：恢复旧 `.tarballs/`、`pnpm-lock.yaml` 与源码后，`CI=true pnpm install --offline --frozen-lockfile && pnpm build && pnpm test:e2e` 通过，说明锁文件、离线包和旧源码可完整回退。

## 真实项目接入内容

- **宿主级能力**：接入 `UIProvider` 的 `locale`、`preset`、`contrast`；应用提供中文 / English / العربية（RTL）切换，宿主用 `useEffect` 同步 `document.documentElement.lang/dir`。`UIProvider` 负责其根节点与 Portal 子树的方向，`documentElement` 属于宿主职责，文档需明确这一分工。
- **管理控制台**：DataTable 使用 Shift 范围选择；CommandCenter（按钮 + ⌘K/Ctrl+K）作为全局命令入口，覆盖新建数据源、切换三个场景、切换深浅主题、切换高对比度与视觉预设；选中命令后再次打开显示“最近使用”。
- **空间工作台**：删除手写停靠 `<aside>` 与内联样式，改用库内 `Dock`（可键盘/指针缩放、双击复位、可折叠）；FloatingWindow 启用 `minimizable` 与 `maximizable`。停靠/恢复/最小化/最大化期间图层草稿输入保持。
- **配置评审 (AI)**：Tree 本地过滤与选中、DiffViewer `view="split"` 词级高亮、StreamingMarkdown 表格/任务列表、PropertyGrid 折叠分组/范围输入/数值校验/重置组合成第三个业务流。
- **样式边界**：`src/app.css` 只包含 `.ext-*` 宿主壳层与响应式栅格，无任何 `.wii-*` 覆写；760px 以下切为单列，390px 与 RTL 下检查 `scrollWidth - clientWidth <= 2`。

## 发现、修复与集成成本

1. **库缺陷：带边框舞台内 FloatingWindow 最大化溢出 1px**。`boundsRef` 返回的是 border box，但绝对定位窗口的 `left/top` 相对 padding box；最大化宽度直接使用 `getBoundingClientRect()` 导致右侧超出边框并被裁剪。修复为 `getBounds()` 扣除 bounds 元素的左右/上下边框宽度，回归测试 `tests/r59-real-project-integration.test.tsx` 与真实项目 E2E 同时覆盖最大化/还原后的矩形边界。
2. **CommandCenter 回车后重新打开（上一阶段修复的回归）**：在真实项目按钮触发场景中，关闭后焦点归还按钮会被同一次 Enter 默认动作再次激活；第四阶段已改为在输入框 keydown 中 `preventDefault` 后执行命令，本轮真实项目 E2E 覆盖“执行命令 → 重开显示最近使用 → Esc 关闭”。
3. **本地 tarball 升级摩擦**：同版本重新打包必须同时刷新 lockfile integrity；已写入消费项目 README，避免升级时被完整性检查阻断。回退时 tarball 与锁文件必须成对恢复。
4. **宿主方向同步**：真实应用需要自己同步 `html[lang|dir]`；库内 Portal 由 `UIProvider` 包裹并获得同一 `dir/lang`。示例与文档沿用该约定，避免改变库 API。
5. **体积预算**：基线应用为 `299.01 kB JS`（gzip `93.26 kB`）与 `61.18 kB CSS`（gzip `9.92 kB`）。仅升级包、不新增业务功能时为 `385.86 kB JS`（`123.33 kB` gzip）与 `279.25 kB CSS`（`41.90 kB` gzip）；这是全量 `styles.css` 与三/四阶段组件增长的主要成本，按域样式出口可用于后续按需裁剪。接入三条业务流与三语宿主文案后为 `441.26 kB JS`（`140.93 kB` gzip）、`280.45 kB CSS`（`42.17 kB` gzip），新增业务代码约 `+17.6 kB` JS gzip。
6. **重复样式清理**：停靠面板从约 30 行手写 `<aside>` 内联样式替换为 `Dock`，减少宿主维护面；新增样式仅宿主布局与评审栅格，不修改库内部类名。

## 验证证据

- 消费项目：`pnpm build`（`tsc --noEmit` strict + Vite）通过；`pnpm test:e2e` **5 passed**（Chromium，零控制台错误）。覆盖：Shift 范围选择、CommandCenter 命令与最近使用、深色/高对比度/预设、English 与 العربية 切换及 `html[lang|dir]`、390px 与 RTL 下三个业务流无横向溢出、Dock 缩放/复位、FloatingWindow 最小化/最大化/停靠草稿保持、Tree 搜索、分栏 Diff、Markdown 表格/任务列表、PropertyGrid 校验与折叠。
- 主仓库：新增 `tests/r59-real-project-integration.test.tsx`；`pnpm test` **384/384**、lint、typecheck 与 `pnpm check:docs` 通过；完整 E2E **308 passed / 4 skipped**（Chromium/Firefox/WebKit + demo-chromium，4 项跳过为 visual-regression 非 Chromium 3 项与 review-remediation 1 项）。
- 未覆盖：第二个真实产品项目（P5.4b 仍待两个项目复盘）、真实读屏/触屏（P5.16）、万行性能剖析与独立 DockLayout/WindowManager API（P5.18）。

## 结论与后续

本轮证明第三、四阶段能力可以在不修改宿主样式体系、不引入 monorepo 源码别名的情况下接入真实消费工程，并修复了一个带边框舞台的最大化边界缺陷。下一步应把同样的升级/回退演练应用到第二个独立产品项目，按真实反馈决定哪些组合能力升级为稳定组件；在此之前不提升成熟度，也不为单个宿主需求扩张公共 API。
