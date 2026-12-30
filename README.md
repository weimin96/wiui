# Wii UI

供多个 React 产品共享的界面组件与交互规范。优先解决高密度工作台、异步反馈、浮层与可调整布局。项目名和 @wii 包作用域暂定。

当前处于设计阶段。已有 pnpm 工作区、规范和目录检查，尚无可安装组件或演示服务。使用 Node 24 执行 `node scripts/check-docs.mjs`，也可运行 `pnpm check:docs`，无需安装第三方依赖。

## 从哪里开始

1. 开发者从 [计划](PLAN.md) 的 P0.1 开始。AI 先读 [协作约定](AGENTS.md) 和 [检索入口](llms.txt)。
2. 选择组件时查 [组件地图](COMPONENTS.md) 和 [机器目录](COMPONENTS.json)。查看 [首批交互规格](docs/pilots.md) 后再拟定 API。
3. 设计评审使用 [视觉](DESIGN.md)、[密度](docs/density.md)、[交互](INTERACTION.md)、[动效](MOTION.md)、[无障碍](docs/accessibility.md) 和 [拖拽与吸附](docs/spatial.md)。
4. 工程实现遵循 [架构](docs/architecture.md)、[编码及 API](docs/component-api.md) 与 [贡献流程](CONTRIBUTING.md)。
5. 交付前核对 [展示站](docs/playground.md)、[验收](docs/quality.md)、[分发与迁移](docs/release.md)。研究来源见 [参考索引](docs/references.md)。

## 维护边界

计划维护顺序，机器目录维护单项成熟度，已发布制品与类型声明决定实际可用接口。文档的数值是待验证的起点，调整时同步示例与测试。试点项目只用于确认真实需求，本仓库不自动改动任何消费项目。
