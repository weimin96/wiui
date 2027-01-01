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

业务域样式入口包括 `@weimin96/wiui/styles/{base,forms,data,workspace,ai,motion,rtl,a11y}.css`。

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
