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
3. 组件目录变化时同步 `COMPONENTS.json`，并运行 `pnpm generate:entries` 更新组件入口、组件级 CSS 与 `packages/ui/package.json` 的 exports；随后运行 `pnpm check:catalog`、`pnpm check:entries` 与 `pnpm check:publish` 核对公共导出和发布清单。公共 API 变化运行 `pnpm check:api`。
4. 新组件或行为调整需覆盖标准、紧凑、触屏、长文本、键盘操作、异步失败与减少动效等适用场景。
5. 提交前按影响范围运行验证：`pnpm lint`、`pnpm typecheck`、`pnpm test`，交互变更运行 `pnpm test:e2e`，打包或发布相关变更运行 `pnpm check:consumer` 与 `pnpm check:release`。
6. 评审说明实际环境、操作结果、未覆盖风险、影响组件与回退方法。提交信息使用 `feat(ui)`、`fix(interaction)`、`test` 等前缀。

## 组件约定

- 组件保持客户端 UI 职责，不引入业务、路由、网络请求或模型 SDK；这些由宿主应用负责。
- 复用统一的控件、语义样式变量与公共入口，避免全局 CSS 重置或覆盖宿主样式。
- **Playground Dogfooding 规范**：`apps/playground/src/` 内的壳层、参数调试面板与示例必须优先使用 `@weimin96/wiui` 自有组件（`Select`、`Input`、`Textarea`、`Checkbox`、`Slider`、`ColorPicker`、`Button`、`IconButton` 等），禁止手写原生 `<select>`、`<input>`、`<textarea>` 拼装表单控件（已由 `eslint.config.mjs` 的 `no-restricted-syntax` 强制拦截）。
- 组件需提供可访问名称、键盘路径与焦点恢复，并适配 RTL 与减少动效设置。
- 只读 MCP Server 与 CLI 从 `COMPONENTS.json`、公共导出和生成的 API 清单读取信息，保持它们与实际实现一致。

## 交互连续性验收契约

同一工作区里的外观变化或数据更新，不应被用户感知为“重新打开页面”。以下是组件和消费端共同承担的验收条件，不是已通过的功能清单：

| 场景 | 验收条件 | 主要责任 |
| --- | --- | --- |
| 筛选、刷新 | 不调用全局滚动归零；保留外层滚动位置。列表缩短时允许浏览器将内部偏移收敛到合法范围。显式跳页、用户主动定位另测。 | 宿主保留滚动容器；WiUI 不因焦点归还滚动祖先 |
| 主题、密度、字号 | 改外观后选中项、输入草稿、光标和终端会话仍是原对象；不要用主题或字号作为 React `key`。 | Provider / 宿主状态 |
| 异步更新 | 同一资源有已确认结果时，刷新可显示忙碌状态，但不可把“请求中”伪装成“失败”“待确认”或“成功”；切换资源时不可串用旧值。 | 宿主按资源身份处理回执与乱序 |
| 列表刷新、重排 | 用稳定的业务 ID 标识行；仍在列表中的同一项保留选中、编辑和焦点，已删除项不得把焦点或操作转移给错误对象。 | 集合组件 / 宿主 |
| 操作按钮 | 每个操作组突出一个主操作；次要配置用 secondary / outline，工具操作用 ghost 或 IconButton，破坏性操作用 danger。对同层操作使用相同 size 或 ButtonGroup；用图标时仍提供可访问名称。 | WiUI 令牌 / 宿主选择 |
| 失败反馈 | 阻断当前动作或需要修复的错误必须无需悬停即可发现，保留草稿和可用的恢复操作；Tooltip 只补充原因、技术细节或可访问的图标说明，不作为唯一报错渠道。 | WiUI 控件 / 宿主错误分级 |
| 缩放窗口 | 在支持的最窄桌面宽度及触屏预设验证主操作可触达、不被裁切；次要操作可折叠到有名字、可用键盘打开的入口。 | 公共布局 / 宿主视图 |
| 关闭弹层 | Escape 先处理顶层；归还焦点时不改变滚动位置。已失效、隐藏或被隔离的触发器不得重新获焦；若业务删除了原对象，由宿主明确选择相邻项或列表工具栏。点击外部已有目标时尊重用户新的焦点。 | WiUI 弹层 / 宿主失效目标回退 |

**怎么验证：** 对同一资源先留下可观测的现场（非零滚动、草稿、选择范围、稳定元素引用），再执行更新、切换外观、缩窗或关闭弹层，比较前后。动画结束后的截图不能检测单帧错误状态：关键中间态应注入可控制的延迟或乱序响应并观察渲染过程。焦点、滚动与尺寸变化应至少在 Chromium 和 WebKit 真浏览器中验证；不要把 jsdom 的布局结果当作浏览器验收。

最小公共回归：构建 Playground / Demo 后执行 `pnpm exec playwright test e2e/interaction-continuity.spec.ts --project=chromium --project=webkit`。业务端另测自己的筛选、原生窗口与异步回执；这些测试不能由组件库替代。

受控 `Dialog.Content` / `AlertDialog.Content` 没有 Trigger、或提交后原列表行会消失时，可通过 `returnFocusRef` 明确一个仍可操作的目标（例如队列筛选按钮）。组件优先尝试该 ref，失效时尝试原触发器；不会猜测下一行。

## 发布与部署

- **网站**：推送到 `main` 且改动涉及 `apps/playground`、`packages`、`COMPONENTS.json` 或构建配置时，自动构建组件包并以 `/wiui/` 为基础路径构建 `apps/playground`，部署到 <https://weimin96.github.io/wiui/>；也可在 Actions 中手动触发。
- **CI**：推送到 `main` 或提交 Pull Request 时执行 lint、构建、静态契约校验、单元测试以及 Chromium + Demo 的 Playwright 测试；跳过纯文档改动，并在同一分支有新提交时取消旧运行。需要完整发布门禁时手动运行 `CI` 并设置 `full=true`，会追加 Storybook、示例编译、包体积、性能、Next.js、消费端打包与离线回退演练。
- **视觉回归**：`Visual Regression` 在 macOS runner 上每周运行一次，也可手动触发；设置 `update_visual=true` 可在该 runner 上重新录制像素基线。
- **版本管理**：`@weimin96/wiui`、`@weimin96/wiui-interaction`、`@weimin96/wiui-tokens` 使用 Changesets 固定版本组，三个包始终保持同一版本；首次公开预览为 `0.1.0-beta.0`（`.changeset/pre.json` 处于 `beta` 预发布模式）。
- **npm 发布**：CI 使用 npm Trusted Publishing（GitHub Actions OIDC，`id-token: write`），不保存 `NPM_TOKEN`。本地与 Release workflow 共用 `scripts/release.mjs`：`pnpm release --dry-run` 核对三个包的固定版本与标签、构建并校验生成物/i18n/发布清单，运行独立消费端与离线升级回退演练，最后模拟按依赖顺序发布；实际发布时去掉 `--dry-run`（Actions 手动触发时把 `dry_run` 设为 `false`）或发布 GitHub Release（标签需与版本一致，例如 `v0.1.0-beta.0`），含预发布标识的版本自动使用对应 dist-tag（如 `beta`）。版本号通过 `pnpm version-packages` 维护。
- **首次发布与 Trusted Publishing 绑定**：npm 要求包已存在才能登记 Trusted Publisher，因此三个包的 `0.1.0-beta.0` 需维护者在本机执行 `npm login --registry=https://registry.npmjs.org`（浏览器 / 2FA 批准）后，按 tokens → interaction → ui 顺序运行 `pnpm --filter <包名> publish --access public --tag beta --no-git-checks` 完成首发。随后在 npmjs.com 各包 Settings → Trusted Publishing 添加 GitHub Actions：owner `weimin96`、repository `wiui`、workflow `release.yml`（或执行 `npm trust github <包名> --repo weimin96/wiui --file release.yml --allow-publish`）。绑定后即可仅通过 GitHub Actions OIDC 发布后续版本。
- **语言包与样式**：默认只打包 `zh-CN` 文案，其他语言位于 `@weimin96/wiui/locale/*`；组件级样式由 `scripts/generate-public-entries.mjs` 按源码导入闭包自动包含依赖组件样式（如 AsyncButton、ChatComposer 会带入 Button），生成到 `packages/ui/styles/components/`。请修改 `packages/ui/styles/*.css` 源文件后重新生成，不要直接编辑生成文件；`pnpm check:consumer` 会在真实 Chromium 中对比全量样式与各组件独立样式的关键计算样式。
