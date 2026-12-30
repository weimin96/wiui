# Wii Studio Demo (`demo/`)

独立示例应用，演示消费项目如何仅通过公共入口接入 `@wii/ui`（不依赖 Tailwind，不引用内部源码，不覆写组件内部 CSS）。

## 启动与构建

在仓库根目录执行：

```bash
# 本地开发预览（http://localhost:4174）
pnpm dev:demo

# 类型检查与生产构建
pnpm build:demo
```

## 演示场景

- **知识库管理**：`DataTable`、`resolveEffectiveSelection`、`BulkActions`（部分失败重试）、`Dialog` + `AlertDialog` 脏草稿保护、`Toast` 堆叠通知。
- **空间工作台**：`Workspace`、`Toolbar.Adaptive`、`SplitPanel`、`FloatingWindow`（多窗置顶 + 靠边停靠）、`Inspector`（`Combobox` + `Slider`）、`StatusBar`。
- **AI 助手与审批**：`createAIStore` / `reduceAIEvents`、`ChatTranscript`、`ChatMessage`、`ToolCall`、`ApprovalCard`、`ChatComposer`。
- **系统设置**：`Select`、`Switch`、`Checkbox`、`Radio`、`Textarea`、`Progress`、`SplitButton`、`Alert`。
