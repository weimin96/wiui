# Wii UI

供多个 React 产品共享的界面组件与交互规范。优先解决高密度工作台、异步反馈、浮层与可调整布局。项目名和 @wii 包作用域暂定。

## 本地运行

使用 Node 24 和 pnpm 11.22.0，在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的本地地址。左右两个预览区独立切换浅色、深色、系统和密度。输入筛选词可测试空结果与恢复。点击“查看参数”验证跨 DOM 挂载的原生弹窗。刷新回到初始对照状态。

- `pnpm check` 依次执行文档校验、lint、类型检查、生产构建、目录与公开类型比对、Registry 冲突校验、Vitest 单元测试、Storybook 构建、Playwright 浏览器测试、空白消费端打包验证及离线回退演练。
- `pnpm check:docs` 独立验证文档与目录索引，也可直接运行 `node scripts/check-docs.mjs`。
- 专项命令：`pnpm lint`、`pnpm typecheck`、`pnpm check:catalog`、`pnpm check:registry`、`pnpm test`、`pnpm storybook`、`pnpm build:storybook`、`pnpm test:e2e`、`pnpm check:consumer`、`pnpm check:release`。
- packages/tokens 提供主题变量，packages/ui 提供 UIProvider、UIPortal 及 @wii/ui/styles.css。开发服务经 wii-source 条件加载工作区源码，生产构建使用 dist。Portal 传递主题、密度和动效选项，自定义宿主 CSS 变量需另行设置。
- apps/playground 使用原生控件和合成文件名。当前包均为私有，目录里的业务组件尚未实现。

本轮基线为 React 与 React DOM 19.3.1、TypeScript 5.9.3、Vite 7.3.8、Tailwind CSS 4.3.5。主题依赖浏览器支持 light-dark()。实际版本以锁文件为准。空白 Vite 消费端安装本地 tarball 首包增量基线：JS +733 B（gzip +364 B，相对空 React 19 应用 69.35 kB gzip）、CSS +1,210 B（gzip +479 B）。

## 从哪里开始

1. 开发者从 [计划](PLAN.md) 的 P5.1 开始。AI 先读 [协作约定](AGENTS.md) 和 [检索入口](llms.txt)。
2. 选择组件时查 [组件地图](COMPONENTS.md) 和 [机器目录](COMPONENTS.json)。查看 [首批交互规格](docs/pilots.md) 后再拟定 API。
3. 设计评审使用 [视觉](DESIGN.md)、[密度](docs/density.md)、[交互](INTERACTION.md)、[动效](MOTION.md)、[无障碍](docs/accessibility.md) 和 [拖拽与吸附](docs/spatial.md)。
4. 工程实现遵循 [架构](docs/architecture.md)、[编码及 API](docs/component-api.md) 与 [贡献流程](CONTRIBUTING.md)。
5. 交付前核对 [展示站](docs/playground.md)、[验收](docs/quality.md)、[分发与迁移](docs/release.md)。研究来源见 [参考索引](docs/references.md)。

## 维护边界

计划维护顺序，机器目录维护单项成熟度，已发布制品与类型声明决定实际可用接口。文档的数值是待验证的起点，调整时同步示例与测试。试点项目只用于确认真实需求，本仓库不自动改动任何消费项目。
