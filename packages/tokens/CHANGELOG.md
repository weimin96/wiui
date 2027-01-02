# @weimin96/wiui-tokens

## 0.2.0-beta.1

### Patch Changes

- Synchronize fixed workspace release version `0.2.0-beta.1`.

## 0.2.0-beta.0

### Minor Changes

- Align compact action/field size scale tokens, neutral primary palette tokens, logical inline padding token, and W3C DTCG / Figma Variables exports for `0.2.0-beta.0`.

## 0.1.0-beta.0

### Minor Changes

- 8a96ced: 修复嵌套浮层关闭和焦点恢复、AI 消息乱序回放、跨页选择、固定列和动态行高。补齐按需样式及数据表格等控件的多语言消息。
  
  服务端分页应设置 manualPagination，跨查询切换时由宿主复核受控选择。相同文档内的浮层按统一顺序关闭，isolatedOverlays 保留独立计数。
  
  设计变量 JSON 结构有破坏性变化。颜色改为 sRGB 分量对象，尺寸和时间使用 value 与 unit，预设、密度和动效覆盖位于 modes。Figma 交换文件按模式路径区分同名变量，数值不再包含 CSS 单位。读取原始字符串的代码需按发布迁移说明调整。CSS 变量仍可通过原入口引入。
