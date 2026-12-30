# 动效与交互借鉴：React Bits

参考 [React Bits](https://reactbits.dev/) 与 [DavidHDev/react-bits](https://github.com/DavidHDev/react-bits) 的动效与微交互目录，按“对产品工作台有明确用途、可访问、可退化、不显著增加包体”的标准筛选后，以自有实现补齐 Wii UI 的动效与反馈组件。组件遵循仓库语义 Token、`aria-*`、键盘、触屏与 `prefers-reduced-motion` 约定；未复制上游代码或素材，也不新增运行时依赖。

## 新增组件

| 组件 | 对应灵感 | 用途与关键行为 |
| --- | --- | --- |
| `ClickSpark` | ClickSpark | 指针落点释放一圈短促火花；不拦截子元素点击，支持数量、时长、半径、颜色，`disabled` 或减少动效时不触发。 |
| `GlareHover` | GlareHover | 卡片/按钮的指针跟随柔和高光层；`::after` 叠加且 `pointer-events:none`，不改变内容命中区域。 |
| `TiltCard` | TiltedCard | 指针偏移驱动 3D 透视倾斜与镜面高光，离场回正；支持最大角度、缩放、透视距离和关闭高光。 |
| `ScrollReveal` | ScrollReveal / AnimatedContent | IntersectionObserver 进入视口揭示，支持方向、距离、时长、延迟、模糊与 `once` 切换；无 IO 或减少动效时直达终态。 |
| `LogoLoop` | LogoLoop | 无缝循环的水平标识/公告轨道；悬停与聚焦暂停，副本 `inert`/`aria-hidden` 避免重复 Tab 与播报，减少动效下停止滚动并可横向读取。 |
| `Stepper` | Stepper | 横向/纵向多步骤流程；自动由 `currentStepId` 推导完成/当前/待完成，也支持显式 `error`、`disabled`、`optional` 状态；提供 `onStepClick` 时可键盘点击跳转。 |
| `MagnifyDock` | Dock | 图标根据指针距离平滑放大的快捷底座；支持角标、选中态、禁用态，工具栏方向键/Home/End 在图标间移动焦点；减少动效下不放大。 |
| `HoldButton` | HoldButton | 按住进度填满才确认的危险/发布按钮；指针与键盘（Space/Enter）均可长按，提前松开、移出、取消或失焦即取消；带实时进度和读屏说明。 |

## 增强的已有组件

- `TextEffect` 新增 `blur` 与 `scramble` 变体：前者为进入时的模糊上浮，后者用 rAF 逐字解码；减少动效下直接显示最终文本，读屏通过 `aria-label` 获取最终文案。既有的 `split`、`rotating`、`gradient`、`shimmer`、`reveal` 与 `Magnetic`、`AnimatedNumber`、`CopyButton`、`GlassSurface` 已覆盖 React Bits 的拆分文本、轮播文字、渐变/闪光文本、磁吸、数字滚动与复制反馈等高频用途。

## 有意未复刻

React Bits 全量目录包含大量 WebGL/Canvas 背景、粒子、流体、文字变形和自定义光标（如 Aurora、SplashCursor、Ballpit、VariableProximity、ASCIIText 等）。这些效果对高密度工作台的产品任务帮助有限，且包体与性能成本高，未纳入本次精选。后续如确有品牌页/营销页需求，可按独立、懒加载模块引入，不放进默认导出依赖链。

## 演示与注册

八个组件按功能登记：ClickSpark、GlareHover、TiltCard、ScrollReveal、LogoLoop 归入动效与交互，Stepper、MagnifyDock 归入导航组件，HoldButton 归入表单组件；浏览站显示功能分类，不显示来源站名称。示例在 [demos-reactbits.tsx](../apps/playground/src/browser/demos-reactbits.tsx) 并按分组懒加载。样式集中在 [reactbits.css](../packages/ui/styles/reactbits.css)；`TextEffect` 新变体样式同文件。减少动效同时识别 `UIProvider` 的 `motion="reduced"` 与系统 `prefers-reduced-motion`。
