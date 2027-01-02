# @weimin96/wiui

## 0.2.0-beta.1

### Patch Changes

- Promote all 207 catalog components to `stable` with real Chromium light/dark WCAG 2.2 AA verification and fix 17 accessibility/contrast issues (including `Badge` light `success` contrast).
- Refactor high-level components to compose existing WiUI primitives (`Checkbox`, `Input`, `NativeSelect`, `Textarea`, `Slider`, `ColorPicker`, `Button`, `SearchInput`, `CopyButton`, `Progress`, `CodeBlock`, `Badge`, and panel-level `Empty`).
- Add `showHeader` prop to `CodeBlock` and re-export `formatGridTSV` / `parseGridTSV` from `@weimin96/wiui`.
- Updated dependencies
  - @weimin96/wiui-interaction@0.2.0-beta.1
  - @weimin96/wiui-tokens@0.2.0-beta.1

## 0.2.0-beta.0

### Minor Changes

- Add optional heading groups, descriptions and compact spacing to card headers. Grouped headers keep actions reachable when panel space is limited.
- `DiffViewer` supports precomputed line diffs, optional paging, context filtering and change navigation without reconstructing the input files.
- Add a controlled `FileList` with separate file selection and directory opening, aligned metadata columns, and accessible overflow and disabled reason tooltips.
- Add `StatusIndicator` for quiet inline status, opt-in live announcements, segmented icons and keyboard-discoverable details.
- Expand DataGrid (grouping, pivot, formula engine, dynamic row heights, pinned zones, multi-column sort, tree rows, `.xlsx` import/export, batch transaction/approval), DockLayout (popout windows, lifecycle/keepAlive, versioned persistence), Form (multi-step flow, draft migration, `setServerErrors`), AI runtime/components, and enterprise controls.

### Patch Changes

- Updated dependencies
  - @weimin96/wiui-interaction@0.2.0-beta.0
  - @weimin96/wiui-tokens@0.2.0-beta.0

## 0.1.0-beta.0

### Minor Changes

- 8a96ced: 修复嵌套浮层关闭和焦点恢复、AI 消息乱序回放、跨页选择、固定列和动态行高。补齐按需样式及数据表格等控件的多语言消息。
  
  服务端分页应设置 manualPagination，跨查询切换时由宿主复核受控选择。相同文档内的浮层按统一顺序关闭，isolatedOverlays 保留独立计数。
  
  设计变量 JSON 结构有破坏性变化。颜色改为 sRGB 分量对象，尺寸和时间使用 value 与 unit，预设、密度和动效覆盖位于 modes。Figma 交换文件按模式路径区分同名变量，数值不再包含 CSS 单位。读取原始字符串的代码需按发布迁移说明调整。CSS 变量仍可通过原入口引入。

### Patch Changes

- Updated dependencies [8a96ced]
  - @weimin96/wiui-interaction@0.1.0-beta.0
  - @weimin96/wiui-tokens@0.1.0-beta.0
