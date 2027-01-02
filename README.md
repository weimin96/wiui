# wiui

[![CI](https://github.com/weimin96/wiui/actions/workflows/ci.yml/badge.svg)](https://github.com/weimin96/wiui/actions/workflows/ci.yml)
[![Website](https://img.shields.io/badge/website-weimin96.github.io%2Fwiui-blue.svg)](https://weimin96.github.io/wiui/)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

**简体中文** | [English](README.en.md)

面向 AI 原生应用、专业工作台和数据密集型软件的 React 19 组件与交互系统，包名 `@weimin96/wiui`。

> A React UI and interaction system for AI-native applications, professional workspaces, and data-intensive software.

## 简介

wiui 提供一套共享的界面组件、交互算法与设计变量，围绕四大能力方向构建：

- **WiUI Core**：高可靠交互原语、表单内核、无障碍与焦点管理。
- **WiUI Data**：双向虚拟化可编辑 `DataGrid`、`DataTable`、事务撤销重做与大数据量渲染。
- **WiUI Workspace**：空间布局（`DockLayout`、`SplitPanel`、`FloatingWindow`）、`PropertyGrid` 与统一 `CommandRegistry` 命令系统。
- **WiUI AI**：流式状态运行时、增量 `StreamingMarkdown`、`ExecutionPlan`、`ApprovalCard` 与代码变更审阅工作流。

组件自带样式，不依赖 Tailwind，可直接接入任意 React 19 项目。

当前为 `0.2.0-beta.0` 版本（npm `beta` 标签）：`COMPONENTS.json` 登记的 207 项组件与 Registry Blocks（199 个组件 + 8 个旗舰页面模板）均已实现，其中 **207 项**已通过真实 Chromium 浅/深色 WCAG 2.2 AA 与单测门禁进入 `stable` 成熟度，**0 项**处于 `beta` 成熟度，**0 项**处于 `preview` 成熟度。

在线体验：[weimin96.github.io/wiui](https://weimin96.github.io/wiui/)

## 特性

- **完整组件集**：基础控件、表单内核、弹出层、`DataTable`、`VirtualList`、空间工作台（`SplitPanel`、`FloatingWindow`、`Workspace`、`Inspector`）、AI 原生界面（`StreamingText`、`ExecutionPlan`、`ApprovalCard`、`DiffViewer`）及 shadcn Registry Blocks。
- **可访问性**：WCAG 2.2 AA 对比度校验，Chromium / Firefox / WebKit 下的 axe 与 ARIA 契约测试，完整的键盘导航与焦点恢复。
- **国际化**：默认仅内置 `zh-CN`；`en-US`、`ja-JP`、`ar-SA` 语言包按需从 `@weimin96/wiui/locale/*` 引入，阿拉伯语自动启用 RTL。
- **主题与密度**：`clean` / `studio` / `expressive` / `touch` 视觉预设，浅色、深色与系统主题，紧凑、标准、宽松三档密度。
- **无需 Tailwind**：支持全量 `styles.css`、业务域 `styles/{base,forms,data,workspace,ai,motion,rtl,a11y}.css` 与组件级 `styles/<component>.css`；同时提供 `@weimin96/wiui/<component>` 组件独立入口。
- **工具链**：机器可读目录 `COMPONENTS.json`、W3C DTCG 与 Figma Variables 设计变量导出、只读 MCP Server 与命令行工具。
- **范围边界（明确不做）**：WiUI 坚持代码优先（Code-first），**明确不提供、不维护独立 Figma 组件库（`.fig` 设计稿资产）**；设计变量通过 JSON 导出，组件视觉规范以代码和在线 Playground 校准矩阵为唯一事实源。

## 环境要求

- Node.js 24
- pnpm 11.22.0
- React 与 React DOM 19（作为 `peerDependencies`）

## 安装

当前预览版本通过 npm `beta` 标签安装：

```sh
npm install @weimin96/wiui@beta
# 或固定版本
npm install @weimin96/wiui@0.2.0-beta.0
```

## 快速开始

```sh
git clone https://github.com/weimin96/wiui.git
cd wiui
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的本地地址即可浏览组件、切换变体、主题与语言。访问 `/?view=lab` 进入工程验证区；`pnpm dev:demo` 启动 4174 端口的独立示例应用。

首次运行浏览器测试前安装 Playwright 浏览器：

```sh
pnpm exec playwright install chromium firefox webkit
```

## 使用示例

```tsx
import { Button, Dialog, UIProvider } from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

export function App() {
  return (
    <UIProvider theme="light" density="default">
      <Dialog.Root>
        <Dialog.Trigger>
          <Button variant="primary">新建条目</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>新建条目</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>表单内容</Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
    </UIProvider>
  )
}
```

### 行内状态

```tsx
import { StatusIndicator } from '@weimin96/wiui/status-indicator'
import '@weimin96/wiui/styles/status-indicator.css'

export function StatusLine() {
  return <>
    <StatusIndicator tone="success" label="可连接" />
    <StatusIndicator loading label="连接中" />
    <StatusIndicator tone="danger" label="失败" description="目标文件已存在" iconOnly />
  </>
}
```

状态与文案由应用决定。默认不播报；重要状态变化可加 `announce`。未提供 `icon` 时显示圆点，`loading` 优先显示单个 Spinner。自定义 SVG 使用 `motion="stagger"` 时，只给可动部分添加 `data-wii-motion-segment`，通过 `--wii-motion-segment-index` 指定顺序。减少动态效果时仍保留图形与含义。

`iconOnly` 自动保留可访问名称和键盘提示。响应式布局也可通过稳定的 `[data-wii-status-label]` 选择器仅视觉隐藏文字；不要用 `display: none` 把名称一同隐藏。

### 文件列表

```tsx
import { useState } from 'react'
import { FileList, type FileListRow } from '@weimin96/wiui/file-list'
import '@weimin96/wiui/styles/file-list.css'

export function Files({ rows, openFolder }: {
  rows: FileListRow[]
  openFolder: (row: FileListRow) => void
}) {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  return <FileList rows={rows} selectedKeys={selectedKeys}
    onSelectionChange={setSelectedKeys} onOpen={openFolder}
    density="compact" />
}
```

与管理完整目录视图的 FileExplorer 不同，FileList 只渲染传入的平面列表，不查询文件系统、不递归、不排序或内部分页。键必须唯一且稳定，跨页选择由宿主保留或重置。文件夹名称独立打开，复选框仅变更选择；`selectionDisabled` 与 `openDisabled` 可分别禁用，`disabled` 同时禁用，原因通过对应的 `...Reason` 提供。

默认大小与修改时间是宿主预格式化的字符串，用 `showSize` / `showModified` 选择显示，或传入自定义 `columns`（包含 key、label、width、align、render）。`showHeader` 控制表头外观，隐藏时保留原生表格列语义；`getSelectionLabel` 可覆盖默认本地化名称。长文件名只在实际溢出时显示 Tooltip，不增加非必要提示。文件的名称可随对应复选框选择；默认只有文件夹可打开，文件显式设置 `openable: true` 可启用打开。批量限制、授权和实际操作必须由宿主校验。

在工作区中引用本地包：

```json
{
  "dependencies": {
    "@weimin96/wiui": "workspace:*"
  }
}
```

## 按需引入

根入口支持 Tree Shaking；需要更小的开发解析范围或精确控制样式时，可以使用组件独立入口与组件级样式：

```tsx
import { Button } from '@weimin96/wiui/button'
import '@weimin96/wiui/styles/button.css'
```

重型组件可配合 `React.lazy` 动态加载：

```tsx
const DataTable = lazy(() =>
  import('@weimin96/wiui/data-table').then(module => ({ default: module.DataTable }))
)
```

组件级 CSS 由 `scripts/generate-public-entries.mjs` 从现有样式源自动生成，包含所需的设计变量、基础规则、状态与关键帧，因此无需手工维护重复样式。

## 受控产品场景

应用负责领域状态、授权和任务生命周期，WiUI 负责视觉、交互与无障碍语义。以下组件可复用到桌面工作台、管理后台等场景：

- 受控 `Toast.Notification` 的关闭按钮可用 `dismissLabel` 区分具体通知（默认使用本地化关闭标签）；`onDismiss` 仍由宿主负责移除通知以及必要的焦点恢复。
- `Tooltip.Trigger` 在打开时保留并去重元素已有的 `aria-describedby`，追加提示 ID；关闭后恢复原值。持久权限/安全说明不会被短暂提示替换。提示按实际尺寸进行窗口边缘翻转/偏移、长文本换行并跟随锚点；默认不拦截其他控件的指针点击。 鼠标首次悬停延迟默认 650ms；提示关闭后的 600ms 内继续悬停其他提示，延迟默认 250ms；键盘聚焦立即打开。需要更快的应用可通过 `delayDuration`、`skipDelayDuration` 显式覆盖（例如保留旧值 `400`、`80`）。
- 原生表单用 `NativeSelect`：直接接受原生 `<option>`、`<optgroup>`、`value`、`onChange`、`name`、`ref` 与表单重置。需要多行列表时传数字 `size` 或 `multiple`；视觉尺寸用 `sm / md / lg`。单选框的闭合态箭头遵循主题文字颜色、逻辑方向和文字留白，系统原生下拉、多选列表及强制颜色模式保持平台语义。真实占位提示使用独立且满足输入表面对比度的 `--wii-placeholder` 颜色，不影响正文与辅助说明。可编辑的空输入框占位提示始终预留少量逻辑方向间距（`--wii-placeholder-gap` 默认 0.3125rem，兼容旧变量），焦点切换不会跳动，实际内容及选区不移动。普通 `Input` 可显式设置 `shape="rounded"`（面板圆角）或 `shape="pill"`（胶囊圆角），前后缀外壳保持一致。
- `Button` / `IconButton` 的普通 `secondary`、`outline`、`ghost` 操作可在宿主作用域统一设置可选 `--wii-button-neutral-hover` 与 `--wii-button-neutral-active`，无需修改全局选中表面色。未设置时保持各样式原有颜色；主操作、危险操作、链接、持久选中、禁用和键盘焦点不受影响。 对刷新等真实操作可显式传 `feedback="rotate"` 并在单个图标标记 `data-wii-feedback-icon`，点击/键盘激活后短暂旋转（520ms × 动效缩放），不改变请求时长、加载语义或文字位置；如仍真实加载，在一次完整旋转自然结束后再交接加载指示（仅视觉等待；业务忙碌状态即时生效）。
- 轻量状态文字可用 `Badge variant="plain" tone="success" dot`，移除胶囊底色和边距，保留高对比文字与单个 6px 语义色点；未传 `dot` 时无点；`indicator={<Wifi size={14} />}` 可替换圆点为装饰图标。仅真实在线/进行中状态显式使用 `pulse` 才缓慢呼吸，遵循全局动效缩放和减少动效设置；图标只改变透明度，不移动布局。`pulsePattern="stagger"` 让 SVG 中显式标记 `data-wii-motion-segment` 的片段按 `--wii-motion-segment-index`（从 0 起）逐段点亮；不标记的片段保持静止。其他 Badge 样式保持不变。
- 高密度列表可用 `Checkbox size="sm"`（14px）；默认 `md` 为 18px，`lg` 为 22px，仅调整图形，保留原生输入、标签、键盘焦点与点击热区。旧数字 `size` 仍按原生属性传递，视觉维持默认尺寸。
- 审批类普通弹窗用 `Dialog.Root closeOnOutsideClick={false}`，`Dialog.Content initialFocus="[data-default-deny]:not(:disabled)"`。`onOpenChange` 携带关闭原因，繁忙时由受控状态拒绝关闭；安全授权逻辑仍属于应用。模态背景及新增非所属 portal 被隔离。
- 排版可在消费方UIProvider作用域覆盖 --wii-font-sans、--wii-font-display、--wii-font-mono；组件Card/Dialog/BottomSheet标题使用 --wii-font-heading（默认sans）与 --wii-weight-heading（默认600），不内置业务字体。列表图标用 Avatar fallback/icon/shape="rounded"/decorative，避免邻近文字被重复朗读。
- 复制用 CopyButton value（原始文本或按需异步加载），只在点击后解析，单飞与实际写入回执控制反馈，可用 writer 提供宿主剪贴板接口（拒绝须抛错）。KeyValue 使用相同复制时序，不再把不支持剪贴板误报为成功。业务凭据仍由宿主显式授权/读取，不能用Alt自动显露。
- 持久业务通知用 `Toast.Viewport placement="bottom-end"` + `Toast.Notification`：业务通过条件渲染控制存在，`onDismiss` 手动关闭，`actions` 和 `children` 承载详情、重试等内容，不启动计时器；可选 `tooltip` 是根元素原生 title 提示，不替代无障碍文本。普通短暂反馈仍用 `Toast.Provider/useToast`。
- 纯列表或业务自管选择用 `DataTable selectable={false} pagination={false}`，完整保留列、排序、筛选、展开、虚拟化与按需增量加载；不生成隐藏的选择列和页脚导航。固定列用 `resizable={false}` 完全移除调整列宽控件；单个列可设置 `resizable: true/false` 覆盖全表默认值，排序、列宽配置及粘性列仍有效。拥有自己的展开按钮时用 `showExpandControl={false}` + 受控 `expandedRowKeys` 保留详情行。
- 工作台分栏用 `SplitPanel`：`defaultSize` 是相对百分比，`minSize/maxSize` 是两端窗格各自的像素调整约束；键盘 Home/End、指针和分隔条的 ARIA 范围共享同一套边界计算。百分比布局及持久化格式不变。
- 保留日志、草稿与滚动容器用 `Tabs.Content forceMount`，非激活面板仍挂载但不可见、不可聚焦；其内部的独立 portal 生命周期由业务控制。

本地开发可先在 WiUI 工作树运行 `pnpm install --frozen-lockfile` 与 `pnpm build:ui`，再由消费项目的**仅本机**开发配置链接 package 目录或临时 `pnpm pack` 产物。Vite 跨工作树链接时将 `react` / `react-dom` 配置为 dedupe，避免重复 React 实例。不要提交机器绝对路径或临时 tarball；可复现的 CI 必须锁定已发布版本或可访问的精确源码。

## 独立交互终端（可选）

`Terminal` 是真实 VT 终端组件，采用 [xterm.js 6.0.0](https://github.com/xtermjs/xterm.js/releases) 与 Fit 0.11.0（MIT）。仅该独立入口才加载终端引擎和样式；核心 `@weimin96/wiui` 与 `styles.css` 不包含终端。需要终端的消费方显式安装两个 optional peer：

```sh
pnpm add @xterm/xterm@6.0.0 @xterm/addon-fit@0.11.0
```

```tsx
import { Terminal, type TerminalHandle } from '@weimin96/wiui/terminal'
import '@weimin96/wiui/styles/terminal.css'
import { useRef } from 'react'

function WorkbenchTerminal() {
  const terminal = useRef<TerminalHandle>(null)
  return (
    <div style={{ height: 320, minHeight: 0, minWidth: 0 }}>
      <Terminal ref={terminal} aria-label="交互终端"
        onReady={handle => { void handle.write('Terminal ready\r\n$ ').catch(() => undefined) }}
        onData={data => { /* 仅将真实本地输入交给已授权的 PTY */ }}
        onResize={({ cols, rows }) => { /* 同步已授权 PTY 的有效行列 */ }} />
    </div>
  )
}
```

- `write(string | Uint8Array)` 返回实际解析完成 Promise；宿主逐块 await 可获得背压（单块最多 64 Ki、待写有界）。`reset()`、`clear()` 与输出严格串行；前者还清除流式 VT / UTF-8 状态，后者只清显示。卸载会取消未完成的操作。组件不连接网络、不创建 shell、不执行命令、不做本地回显。
- 有明确高度的容器内自动适配，`getSize()` 在获得有效测量前为 `null`；`fit()` / `resize()` 返回有效行列。默认暗色终端，可设 `theme="light"` / `"system"`，并覆盖 `--wii-terminal-background`、`--wii-terminal-foreground`、`--wii-terminal-font-family` 与 `--wii-terminal-font-size`。默认历史 1000 行，有界至 10000；尊重减少动效、可设置 `screenReaderMode`。Tab 保留终端补全，Ctrl+Shift+Tab 可离开终端。
- 安全边界：默认严格流式 VT **显示**白名单（ANSI 颜色、光标、擦除、滚动、受限模式），不支持 OSC 标题/剪贴板/外链、DCS、终端查询回复、鼠标/焦点上报或窗口操作。只允许用户明确触发的安全单行粘贴（UTF-8 8 KiB 含括号粘贴包装，拒绝换行、控制/bidi 字符及拖放）。`readOnly` / `disabled` 禁止输入但保留选区和主动复制；真实授权、远端输入校验、会话生存期和审计始终由宿主负责。

## 多语言

默认内置 `zh-CN`。其他语言按需引入并传给 `UIProvider`：

```tsx
import { UIProvider } from '@weimin96/wiui'
import { enUS } from '@weimin96/wiui/locale/en-US'

<UIProvider locale="en-US" messages={enUS}>
  <App />
</UIProvider>
```

可选语言包：`locale/zh-CN`、`locale/en-US`、`locale/ja-JP`、`locale/ar-SA`。`locale` 只负责数字、日期等 `Intl` 格式与文本方向，`messages` 提供对应文案；升级自 0.0.0 时，原来仅写 `locale="en-US"` 的代码需要同时传入 `messages={enUS}`（切换语言时同步切换 `messages`），开发环境缺少语言包会输出提示。

## 仓库结构

| 路径 | 说明 |
| --- | --- |
| `packages/ui` | `@weimin96/wiui`：组件、样式与公共类型 |
| `packages/interaction` | `@weimin96/wiui-interaction`：零 React 依赖的几何吸附、缩放、浮层定位与持久化算法 |
| `packages/tokens` | `@weimin96/wiui-tokens`：语义颜色、密度与动效变量 |
| `packages/cli` | `@weimin96/wiui-cli`：独立项目初始化（`init`）、诊断（`doctor`）与模板安装（`add`）CLI |
| `apps/playground` | 组件浏览站、文档中心（`?view=docs`）与工程验证区（`?view=lab`） |
| `demo` | 不依赖 Tailwind 的独立接入示例 |
| `registry` | 自建 shadcn Registry Blocks |
| `stories` / `tests` / `e2e` | Storybook 故事、Vitest 单元测试、Playwright 浏览器测试 |

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 启动组件浏览站 |
| `pnpm dev:demo` | 启动独立示例应用 |
| `pnpm build` | 类型检查并构建浏览站与示例应用 |
| `pnpm build:ui` | 构建组件包并生成 API 清单 |
| `pnpm lint` / `pnpm typecheck` | 代码检查与类型检查 |
| `pnpm test` | Vitest 单元测试 |
| `pnpm test:e2e` | Playwright 交互与无障碍测试（Chromium、Firefox、WebKit） |
| `pnpm test:visual` | Chromium 视觉回归 |
| `pnpm storybook` / `pnpm build:storybook` | 启动 / 构建 Storybook |
| `pnpm check:catalog` | 校验组件目录与公共导出 |
| `pnpm check:api` | 公共 API 兼容性门禁 |
| `pnpm check:contrast` | 校验浅色 / 深色语义色对比度 |
| `pnpm check:tokens` | 校验设计变量导出与主题预设一致 |
| `pnpm check:ssr` | 纯 Node 环境 SSR 渲染校验 |
| `pnpm check:consumer` | 空白消费端安装与打包验证 |
| `pnpm check:release` | 离线升级与回退演练 |
| `pnpm wii help` | 组件检索、信息查询、Registry Block 安装与升级 CLI |
| `pnpm codemod` | 自动迁移工具（升级 `UIProvider` 语言包与已弃用属性） |
| `pnpm mcp` | 启动只读 MCP Server |

`pnpm check` 依次执行 lint、类型检查、构建、目录与公开类型比对、API 兼容性、示例编译、包体积、性能、Next.js SSR / RSC、设计变量、对比度、纯 Node SSR、Registry、单元测试、Storybook、Playwright、消费端打包与离线回退演练。

## 贡献

欢迎提交 Issue 与 Pull Request。开始之前请阅读 [贡献指南](CONTRIBUTING.md) 与 [行为准则](CODE_OF_CONDUCT.md)；安全问题请按 [安全策略](SECURITY.md) 私下报告。

## 许可证

基于 [Apache License 2.0](LICENSE) 开源，Copyright © 2026 wiui Contributors，归属说明见 [NOTICE](NOTICE)。
