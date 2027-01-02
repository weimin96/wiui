# @weimin96/wiui-interaction

wiui 的零 React 依赖交互算法包：几何计算、吸附、缩放、浮层定位、停靠布局与持久化工具。

## 安装

```sh
npm install @weimin96/wiui-interaction@beta
```

当前预览版本为 `0.2.0-beta.1`，稳定版发布后可省略 `@beta`。

## 使用

```ts
import { computeFloatingPosition } from '@weimin96/wiui-interaction'
```

通常由 `@weimin96/wiui` 自动作为依赖安装；仅在需要独立复用算法时直接引入。

源码与文档：[github.com/weimin96/wiui](https://github.com/weimin96/wiui)

基于 [Apache License 2.0](./LICENSE) 开源。
