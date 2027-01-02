# @weimin96/wiui

面向高密度工作台、数据密集型应用与 AI 原生界面的 React 19 组件库与交互系统。

## 安装

当前预览阶段使用 npm `beta` 标签安装：

```sh
npm install @weimin96/wiui@beta
# 或指定预览版本
npm install @weimin96/wiui@0.1.0-beta.0
```

稳定版发布后可直接使用 `npm install @weimin96/wiui`。React 与 React DOM 19 作为 peer dependencies 由宿主提供。

## 快速使用

```tsx
import { Button, UIProvider } from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

export function App() {
  return (
    <UIProvider theme="light" density="default">
      <Button variant="primary">新建条目</Button>
    </UIProvider>
  )
}
```

## 按需引入

根入口支持 Tree Shaking；也可以使用组件独立入口与组件级样式：

```tsx
import { Button } from '@weimin96/wiui/button'
import '@weimin96/wiui/styles/button.css'
```

普通 Button 的水平内边距可通过单一 CSS 长度 `--wii-button-padding-inline` 定制（例如 `0px` 对齐全宽列表内容）。该 token 优先于各尺寸与前后图标的原默认值，不改变 IconButton 的独立方形几何。 普通中号 Button（含 CopyButton）另可通过 CSS 长度 `--wii-button-height-md` 与表单及紧凑工具栏独立定高；未配置这一单类覆盖时，按钮与 IconButton、Input、NativeSelect 可通过 `--wii-control-height-{xs,sm,md,lg}` 统一高度。紧凑密度默认 24/28/32/42px（根字号 16px；字段从 sm 起），其他密度保留既有默认值，粗指针仍至少 44px。

`Button variant="primary" tone="neutral"` 默认保持文字/表面反转的高对比强调。若宿主主题有单独的中性色主操作色板，可覆盖 `--wii-button-neutral-primary-bg`、`--wii-button-neutral-primary-fg`、`--wii-button-neutral-primary-hover` 与 `--wii-button-neutral-primary-active`；这四项不影响品牌主按钮、危险按钮或普通 neutral hover/active。 软表面危险按钮可另外通过 `--wii-button-danger-fg` 指定常驻、悬停及按压时的文字/图标前景色；危险底色、实体危险按钮、告警和徽章不受影响，未配置时原主题各状态颜色不变。

需要带边框的 outline 控件可选用 `--wii-button-outline-bg` 和 `--wii-button-outline-border`，仅改变 outline 的静止表面及普通边框，保留 hover/active 和键盘焦点。持久按下的 Button/IconButton 可选用 `--wii-button-pressed-bg`、`--wii-button-pressed-border`、`--wii-button-pressed-hover`、`--wii-button-pressed-active`；例如以已填充的图标表达 pressed、将背景和边框设为 transparent，并明确用中性 hover/active 色响应指针。未配置时以上 token 均保留现有主题外观和交互，aria-pressed/disabled 保持不变。

`DataTable` 与 `Table` 可选用 `--wii-table-header-bg` 为列标题单独指定表面色，包括固定列和虚拟滚动表头；表体、滚动容器、已选择行、排序及原有悬停状态不受影响。未配置时沿用原主题。

业务域样式入口包括 `@weimin96/wiui/styles/{base,forms,data,workspace,ai,motion,rtl,a11y}.css`。JS 不自动载入 CSS：使用完整样式、对应业务域入口或组件级 CSS。基础 `base.css` 包含 Button、Input、Badge、Progress、Spinner 和 ProgressRing 的必要规则及进度环动效；打包门禁验证实际导入图，消费者构建检查真实 SVG 描边和尺寸，不将工作台或 AI 样式塞入 base。

## 可选交互终端

终端独立入口（核心组件不加载 xterm）。使用前显式安装精确的 MIT optional peer：

```sh
npm install @xterm/xterm@6.0.0 @xterm/addon-fit@0.11.0
```

```tsx
import { Terminal } from '@weimin96/wiui/terminal'
import '@weimin96/wiui/styles/terminal.css'

<div style={{ height: 320 }}>
  <Terminal aria-label="交互终端"
    onReady={handle => { void handle.write('Terminal ready\r\n$ ').catch(() => undefined) }} />
</div>
```

通过 `onData` 接受真实用户输入，通过 `onResize` 获取有效行列，宿主把已授权 PTY 的输出逐块 `await handle.write(...)`。`reset()` 与 `clear()` 同样可等待；终端不执行命令。默认严格 VT 显示白名单，不执行 OSC/DCS、剪贴板/标题/外链/窗口或设备查询回复。粘贴仅接受用户明确触发的安全单行（含包装最多 8 KiB）；`readOnly` / `disabled` 阻断输入但保留选择与主动复制。详见 [xterm.js 官方 API](https://xtermjs.org/docs/api/terminal/classes/terminal/) 与仓库说明。

## 固定紧凑导航栏

使用 `Sidebar.Root variant="rail"` 选择固定窄栏；不传 variant 时保留普通列表及原折叠行为。图标由宿主提供，`Sidebar.Item` 的 children 是可访问的文字标签，`active` 自动设置 `aria-current="page"`。

```tsx
<Sidebar.Root variant="rail" aria-label="主导航">
  <Sidebar.Header><BrandMark /></Sidebar.Header>
  <Sidebar.Nav>
    <Sidebar.Item active icon={<HomeIcon />}>首页</Sidebar.Item>
    <Sidebar.Item icon={<FilesIcon />}>文件</Sidebar.Item>
    <Sidebar.Item disabled icon={<HistoryIcon />}>历史</Sidebar.Item>
  </Sidebar.Nav>
  <Sidebar.Footer><IconButton aria-label="账号"><UserIcon /></IconButton></Sidebar.Footer>
</Sidebar.Root>
```

默认宽度 68px、点击目标高度至少 44px，短容器内导航独立滚动。可以在宿主覆盖 `--wii-sidebar-rail-width`、`--wii-sidebar-rail-item-height`、`--wii-sidebar-rail-icon-size`、`--wii-sidebar-rail-font-size`、`--wii-sidebar-rail-surface`、`--wii-sidebar-rail-active-color` 和 `--wii-sidebar-rail-active-bg`。选中颜色定位在图标底和逻辑边缘，hover 复用中性按钮 token；暗色、RTL、高对比度与减少动效保持一致。没有默认折叠按钮。

选择 `railAppearance="plain"` 可获得更轻的 60px 窄栏、20px 线性图标及常规字重标签，选中仅强调文字和图标（普通状态不绘制色块和边线）。`railAlign="center"` 将导航项在 header 与 footer 之间居中，空间不足时自然从首项滚动。默认 gap 在窄高容器自动压缩；`--wii-sidebar-rail-gap`、`--wii-sidebar-rail-font-weight`、`--wii-sidebar-rail-active-weight`、`--wii-sidebar-rail-border` 可覆盖该表现。两项均可独立选择，不修改普通列表或原 rail 默认样式。

## 可交互列表与设置行

`List.Root` 提供视觉列表（默认垂直，`orientation="horizontal"` 横向滚动）。`List.Item` 有 `onClick` 时是真实原生按钮，其 ref、ARIA、键盘事件都作用于主按钮；没有回调时仅为展示行。将独立操作放进 `actions`，不要把按钮放入可点击主行。选中由宿主控制；显式 selected 用 `aria-pressed`，可通过 `aria-current` 表达当前页面或对象。Title 是按钮名称，Meta 与 Trailing 构成附属描述，并保留宿主显式的无障碍属性。虚拟列表的 listbox/option 内使用展示槽，不额外嵌套主按钮。

```tsx
<List.Root density="compact" dividers>
  <List.Item selected onClick={selectTask}
    actions={<List.Actions><Button size="xs" onClick={copyTask}>复制</Button></List.Actions>}>
    <List.Content><List.Title>项目构建</List.Title><List.Meta>工作区 A</List.Meta></List.Content>
    <List.Trailing><Badge tone="success" variant="plain">完成</Badge></List.Trailing>
  </List.Item>
</List.Root>
```

`SettingsGroup` 与 `SettingsRow` 提供分组、行分隔及控件列，按每行容器宽度自适应上下排列。通过 `htmlFor` 将 label 与控件真实关联；用 `labelAdornment` 独立放置帮助按钮。业务表单仍自行管理验证和提交；`disabled` 是原生 fieldset 禁用，嵌套控件可通过显式 `descriptionId` / `errorId` 关联提示，并保留已有 aria-describedby。

```tsx
<SettingsGroup title="连接" density="compact">
  <SettingsRow label="连接模式" htmlFor="connection-mode" controlWidth={240}>
    <NativeSelect id="connection-mode"><option>自动</option><option>手动</option></NativeSelect>
  </SettingsRow>
  <SettingsRow label="自动连接" htmlFor="automatic">
    <Switch id="automatic" />
  </SettingsRow>
</SettingsGroup>
```

## 工具栏弹层与工作区导航

`Popover.Content` 可分开定位两个轴：例如工具栏按钮下的面板，横向对齐按钮的逻辑末端，纵向避开整条工具栏。空间不足时自动翻转和避让；`closeOnFocusOutside` 让 Tab 从触发器进入面板、焦点移出时关闭，Escape 回到触发器。

```tsx
const toolbarRef = useRef<HTMLDivElement>(null)
return (
  <div ref={toolbarRef}>
    <Popover.Root>
      <Popover.Trigger><Button>筛选</Button></Popover.Trigger>
      <Popover.Content aria-label="筛选" align="end" side="bottom" sideOffset={8}
        collisionPadding={12} verticalAnchorRef={toolbarRef} closeOnFocusOutside>
        <Checkbox label="只看未读" />
      </Popover.Content>
    </Popover.Root>
  </div>
)
```

`Dialog.Content` 和 `AlertDialog.Content` 支持 `size="sm" | "md" | "lg"`、`backdropClassName`；不指定时保持既有宽度。尺寸与遮罩样式不改变初始焦点、模态隔离或关闭策略。

```tsx
<WorkspaceTabs mode="navigation" tabs={pages} activeId={page}
  onActiveChange={setPage} label="工作区" trailing={<ToolsMenu />} />
```

默认模式用于可关闭的文档标签页；`navigation` 模式用于切换页面，以 `aria-current="page"` 表示当前页。方向键、Home、End 只移动焦点，Enter 或点击才换页；`trailing` 中的工具始终在可滚动导航之外。

分栏在窄屏可由业务列表控制：`SplitPanel.Group appearance="plain" narrowPaneId={currentPane} showNarrowTabs={false}`。给需保留的 `SplitPanel.Pane` 加 `keepMounted`，即可在进入详情并返回后保留列表筛选、滚动或草稿。折叠表单同样可用 `Collapsible.Content keepMounted` 或 `Accordion.Content keepMounted`。关闭时内容隐藏且不可交互，但其 React 生命周期继续；不要用隐藏替代停止任务或回收资源。

## 紧凑工作台面板

```tsx
<Card.Root variant="outline" padding="none" gap="none">
  <Card.Header appearance="subtle" divider>
    <Card.Title>记录</Card.Title>
    <Card.Actions><Button size="xs">刷新</Button></Card.Actions>
  </Card.Header>
  <DataTable {...tableProps} />
  <Card.Footer appearance="subtle" divider padding="sm">
    <Button variant="ghost">更多</Button>
  </Card.Footer>
</Card.Root>
```

`outline` 提供清晰边框、无静态阴影的表面，保持选中、错误及交互反馈。标题与底部各自支持 `appearance="subtle"`、`divider` 及 `padding="none" | "sm" | "md" | "lg"`；subtle 默认 md，普通标题不增加内边距。分隔线位于面向内容的一侧，首尾贴边表面自动匹配容器圆角，无需裁剪整个面板。可通过 `--wii-card-section-pad-block`、`--wii-card-section-pad-inline`、`--wii-card-section-surface` 调整统一密度和表面色。

## 多语言

默认内置 `zh-CN`。`locale` 仅负责 `Intl` 格式与文字方向；切换语言时必须同时传入对应 `messages` 语言包：

```tsx
import { UIProvider } from '@weimin96/wiui'
import { enUS } from '@weimin96/wiui/locale/en-US'

<UIProvider locale="en-US" messages={enUS}>...</UIProvider>
```

可用的语言包为 `locale/zh-CN`、`locale/en-US`、`locale/ja-JP`、`locale/ar-SA`。与 0.0.0 不同，单独设置 `locale="en-US"` 不再自动加载英文文案；开发环境缺少语言包时会给出提示。

## 仓库

源码、组件浏览站与完整文档：[github.com/weimin96/wiui](https://github.com/weimin96/wiui)

在线体验：[weimin96.github.io/wiui](https://weimin96.github.io/wiui/)

基于 [Apache License 2.0](./LICENSE) 开源。

### 组合工具栏

`Toolbar.Root` 内的操作默认使用同一组 roving 焦点：Tab 进入当前操作，方向键移到其他可用操作（RTL 自动反转），Home / End 跳首尾。包含文本输入、筛选器或开关的区域使用 `Toolbar.Group navigation="native"`，不接管这些控件的原生焦点和输入按键。

```tsx
<Toolbar.Root aria-label="文件操作" size="md" variant="plain">
  <Toolbar.Group aria-label="操作">
    <Toolbar.Button>上传</Toolbar.Button>
    <Toolbar.IconButton aria-label="刷新" tooltip="刷新"><RefreshIcon /></Toolbar.IconButton>
    <Toolbar.Separator />
    <Toolbar.Button disabled>删除</Toolbar.Button>
  </Toolbar.Group>
  <Toolbar.Spacer />
  <Toolbar.Group align="end" navigation="native">
    <Input size="md" aria-label="筛选文件" />
  </Toolbar.Group>
</Toolbar.Root>
```

按钮和图标按钮继承 Root 的 size（默认 sm），可按需覆盖。字段使用相同 size 对齐；`variant="plain"` 适合已带背景或边框的面板，默认保留原有框式外观。Group 默认允许换行，align="end" 按逻辑方向对齐，Spacer 弹性填充余量。纯动作列表需要窄宽度收纳时使用已有 `Toolbar.Adaptive`：优先保留能容纳的主操作，空间不足时更多菜单仍可访问所有操作；同样支持 size 和 variant。
