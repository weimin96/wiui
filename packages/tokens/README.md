# @weimin96/wiui-tokens

wiui 的设计变量与主题资源：语义颜色、密度、动效变量，以及 W3C DTCG 与 Figma Variables 导出文件。

## 安装

```sh
npm install @weimin96/wiui-tokens
```

## 使用

```css
@import "@weimin96/wiui-tokens/theme.css";
```

- `@weimin96/wiui-tokens/theme.css`：主题 CSS 变量（浅色 / 深色 / 高对比度 / 密度 / 动效）
- `@weimin96/wiui-tokens/tokens.dtcg.json`：W3C Design Tokens Community Group 格式
- `@weimin96/wiui-tokens/figma-variables.json`：Figma Variables 导出

通常由 `@weimin96/wiui` 自动作为依赖安装。

源码与文档：[github.com/weimin96/wiui](https://github.com/weimin96/wiui)

基于 [Apache License 2.0](./LICENSE) 开源。
