# 贡献指南

## 开发环境

使用 Node 24 与 pnpm 11.22.0，在仓库根目录执行：

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

首次运行浏览器测试前执行 `pnpm exec playwright install chromium firefox webkit`。

## 修改流程

1. 先查阅 `COMPONENTS.json` 确认组件成熟度，并核对现有实现、调用方与测试。`planned` 条目不能生成安装指引或作为已实现导出使用。
2. 行为变更同时更新实现、示例与测试：交互示例位于 `apps/playground` 与 `demo`，对应示例代码由 `pnpm check:examples` 编译校验。
3. 组件目录变化时同步 `COMPONENTS.json`，并运行 `pnpm check:catalog` 核对公共导出。公共 API 变化运行 `pnpm check:api`。
4. 新组件或行为调整需覆盖标准、紧凑、触屏、长文本、键盘操作、异步失败与减少动效等适用场景。
5. 提交前按影响范围运行验证：`pnpm lint`、`pnpm typecheck`、`pnpm test`，交互变更运行 `pnpm test:e2e`，打包或发布相关变更运行 `pnpm check:consumer` 与 `pnpm check:release`。
6. 评审说明实际环境、操作结果、未覆盖风险、影响组件与回退方法。提交信息使用 `feat(ui)`、`fix(interaction)`、`test` 等前缀。

## 组件约定

- 组件保持客户端 UI 职责，不引入业务、路由、网络请求或模型 SDK；这些由宿主应用负责。
- 复用统一的控件、语义样式变量与公共入口，避免全局 CSS 重置或覆盖宿主样式。
- 组件需提供可访问名称、键盘路径与焦点恢复，并适配 RTL 与减少动效设置。
- 只读 MCP Server 与 CLI 从 `COMPONENTS.json`、公共导出和生成的 API 清单读取信息，保持它们与实际实现一致。
