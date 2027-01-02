# @weimin96/wiui-tokens

wiui 的设计变量与主题资源：语义颜色、密度、动效变量，以及 W3C DTCG 与 Figma Variables 导出文件。

## 安装

```sh
npm install @weimin96/wiui-tokens@beta
```

当前预览版本为 `0.1.0-beta.0`，稳定版发布后可省略 `@beta`。

## 使用

```css
@import "@weimin96/wiui-tokens/theme.css";
```

- `@weimin96/wiui-tokens/theme.css`：主题 CSS 变量（浅色 / 深色 / 高对比度 / 密度 / 动效）
- `@weimin96/wiui-tokens/tokens.dtcg.json`：W3C Design Tokens Community Group 格式
- `@weimin96/wiui-tokens/figma-variables.json`：Figma Variables 导出

通常由 `@weimin96/wiui` 自动作为依赖安装。

### 占位提示

`--wii-placeholder` 是真实表单占位提示的独立语义色，默认兼顾浅色、深色、常用灰色表面与高对比度。应用可覆盖它而不改变普通辅助文本（`--wii-muted` / `--wii-subtle`）。

### 统一排版角色

在主题样式导入后设置 UIProvider 的 `[data-wii]` 作用域，包含其弹出的 Portal 根。独立设置正文与控件字号，标题、表单标签和状态徽标不需要逐组件改字体。平台字体或经合法许可打包的自定义字体均由应用自己提供。

```css
[data-wii][data-wii-density] {
  --wii-font-sans: system-ui, sans-serif;
  --wii-font-heading: var(--wii-font-sans);
  --wii-font-mono: ui-monospace, monospace;
  --wii-font: 0.8125rem;       /* 密度下的标准控件字号 */
  --wii-type-body: 0.875rem;   /* 正文、表格内容、常规复选/单选标签 */
  --wii-type-label: 0.8125rem;
  --wii-type-caption: 0.75rem;
  --wii-type-title-sm: 1rem;   /* Card / BottomSheet 标题 */
  --wii-type-title-lg: 1.125rem; /* 带框对话框标题 */
  --wii-weight-control: 500;
  --wii-weight-label: 500;
  --wii-weight-medium: 500;
  --wii-weight-strong: 600;
  --wii-weight-heading: 600;
  --wii-weight-body: 400;
  --wii-leading-control: 1.4;
  --wii-leading-label: 1.5;
  --wii-leading-heading: 1.35;
  --wii-leading-prose: 1.55;
}
```

未配置时，`--wii-font` 继续由既有密度决定，`--wii-type-body` 默认引用它；显式的小/大控件仍有独立字号。可选的正文 weight / 各 leading 角色未配置时沿用原控件值或继承值，因此不会为不同形态（单行、段落、标题）强制同一个行高。控制字重、语义标签、较强状态和标题的默认字重分别为 550、550、600、600，常规导航为 500。

源码与文档：[github.com/weimin96/wiui](https://github.com/weimin96/wiui)

基于 [Apache License 2.0](./LICENSE) 开源。

### 紧凑控件高度

桌面工具栏用同一档 `size` 对齐文本按钮、图标按钮和字段，无需在业务 CSS 中分别设置高度：

```tsx
<UIProvider density="compact" preset="studio">
  <Button size="md">应用</Button>
  <IconButton size="md" aria-label="刷新"><RefreshIcon /></IconButton>
  <Input size="md" aria-label="名称" />
  <NativeSelect size="md" aria-label="模式"><option>自动</option></NativeSelect>
</UIProvider>
```

| size | compact（根字号 16px） | 共享变量 |
| --- | ---: | --- |
| xs | 24px | `--wii-control-height-xs` |
| sm | 28px | `--wii-control-height-sm` |
| md | 32px | `--wii-control-height-md` |
| lg | 42px | `--wii-control-height-lg` |

字段（包括带前后缀的输入框、SearchInput 和 PasswordInput）使用后三档。IconButton 为方形；触控预设及粗指针的主控件最小高度为 44px。非紧凑密度不启用这组默认值，仍可在控件外层覆写某一档。仅需调整单类时，`--wii-button-height-md` 仍只影响普通中号按钮，`--wii-field-height` 及其尺寸变量 仍只影响字段。
