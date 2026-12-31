# Wii UI

供多个 React 产品共享的界面组件与交互规范。优先解决高密度工作台、异步反馈、浮层与可调整布局。项目名和 @wii 包作用域暂定。

## 本地运行

使用 Node 24 和 pnpm 11.22.0，在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的本地地址。左右两个预览区独立切换浅色、深色、系统和密度。输入筛选词可测试空结果与恢复。点击“查看参数”验证跨 DOM 挂载的原生弹窗。刷新回到初始对照状态。

- `pnpm check` 依次执行文档校验、lint、类型检查、生产构建、目录与公开类型比对、API 兼容性门禁、示例编译与消费端渲染验证、包体积与依赖图门禁、性能与内存预算、Next.js SSR/RSC 宿主验证、设计变量一致性、颜色对比、纯 Node SSR、Registry 冲突校验、Vitest 单元测试、Storybook 构建、Playwright 三引擎浏览器测试与 axe 扫描、空白消费端打包验证及离线回退演练。
- `pnpm check:docs` 独立验证文档与目录索引，也可直接运行 `node scripts/check-docs.mjs`。
- 专项命令：`pnpm dev:demo`、`pnpm build:demo`、`pnpm lint`、`pnpm typecheck`、`pnpm check:i18n`、`pnpm check:catalog`、`pnpm check:api`、`pnpm check:examples`、`pnpm check:bundles`、`pnpm check:performance`、`pnpm check:next`、`pnpm check:registry`、`pnpm test`、`pnpm storybook`、`pnpm build:storybook`、`pnpm test:e2e`、`pnpm test:visual`、`pnpm check:consumer`、`pnpm check:release`。
- `packages/tokens` 提供语义颜色、密度与动效变量；`packages/interaction` 提供零 React 依赖的几何吸附、缩放、浮层定位与持久化算法；`packages/ui` 提供基础、工作台、数据与 AI 组件及 `@wii/ui/styles.css`；`registry/` 提供自建 shadcn Registry Blocks。开发服务经 `wii-source` 条件加载工作区源码，生产构建使用 `dist`。
- `apps/playground` 默认是独立组件浏览站：按分类检索组件、切换变体、切换中文 / English / 日本語 / العربية RTL 与高对比度/Studio/Touch 预设、查看独立预览并复制示例代码；访问 `/?view=lab` 进入工程验证区。[demo](demo/README.md) 为不依赖 Tailwind 的独立消费接入示例应用（`pnpm dev:demo` 启动于 4174 端口）。当前所有包均为私有 `0.0.0`，目录登记的全部 160 项组件/Blocks 均已实现并处于 `preview` 阶段（`0` 项 `planned`）。

本轮基线为 React 与 React DOM 19.3.1、TypeScript 5.9.3、Vite 7.3.8、Tailwind CSS 4.3.5。主题依赖浏览器支持 `light-dark()`。实际版本以锁文件为准。空白 Vite 消费端的 UIProvider、Button + Dialog + DataTable 实际体积由 `pnpm check:consumer` 测量，另外检查按需样式和窄屏滚动。首次运行浏览器检查前执行 `pnpm exec playwright install chromium firefox webkit`。

## 从哪里开始

1. 开发者从 [计划](PLAN.md) 的 P5.4（真实项目接入复盘）、[精品组件规范](docs/flagship.md) 与 [Collect UI 借鉴记录](docs/collect-ui.md)、[Detail 借鉴记录](docs/detail-design.md)、[React Bits 借鉴记录](docs/reactbits.md) 与 [视觉语言对比与 Soft Mint 刷新](docs/visual-language.md) 与 [AI 工作台与媒体组件](docs/ai-media-components.md)、[展示布局与动效原语](docs/showcase-components.md)、[表单体系](docs/forms.md)、[异步交互行为规范](docs/async-patterns.md) 与 [真实项目接入复盘](docs/real-project.md) 开始。AI 先读 [协作约定](AGENTS.md) 和 [检索入口](llms.txt)。
2. 选择组件时查 [组件地图](COMPONENTS.md) 和 [机器目录](COMPONENTS.json)。查看 [首批交互规格](docs/pilots.md) 后再拟定 API。
3. 设计评审使用 [视觉](DESIGN.md)、[密度](docs/density.md)、[交互](INTERACTION.md)、[动效](MOTION.md)、[无障碍](docs/accessibility.md) 和 [拖拽与吸附](docs/spatial.md)。
4. 工程实现遵循 [架构](docs/architecture.md)、[编码及 API](docs/component-api.md)、[国际化与 RTL](docs/i18n.md) 与 [贡献流程](CONTRIBUTING.md)。
5. 交付前核对 [展示站](docs/playground.md)、[验收](docs/quality.md)、[分发与迁移](docs/release.md)。研究来源见 [参考索引](docs/references.md)。

## 维护边界

计划维护顺序，机器目录维护单项成熟度，已发布制品与类型声明决定实际可用接口。文档的数值是待验证的起点，调整时同步示例与测试。试点项目只用于确认真实需求，本仓库不自动改动任何消费项目。
