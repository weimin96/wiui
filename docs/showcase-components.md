# 展示布局与动效原语

继续从 Aceternity UI、Magic UI、Cult UI、Animata 与 Motion Primitives 等组件库中挑选适合产品官网、落地页与工作台展示区域的模式，结合 shadcn/ui、HeroUI、Park UI 的克制留白、语义色与可访问性标准，以 Wii UI 自有实现补齐以下组件。没有复制上游源码或素材，也没有引入新的运行时依赖。

## 新增组件

| 组件 | 借鉴来源 | 分类 | 行为与边界 |
| --- | --- | --- | --- |
| `BentoGrid` | Magic UI Bento Grid | 布局与容器 | `BentoGrid.Root` + `BentoGrid.Item`；支持 1–6 列、自定义间距与行高、`span`/`rowSpan`、`featured` 重点卡片、`dense` 流式排布；900px 以下降为两列、560px 以下单列并取消跨格，避免窄屏溢出。 |
| `BorderBeam` | Magic UI Border Beam | 动效与交互 | 通过 CSS `@property` 驱动锥形渐变沿圆角容器边缘游走，遮罩只保留边框区域，不阻挡点击；支持弧长、时长、延迟、反向、起止颜色与暂停。减少动效下停止动画并保留静态边线。 |
| `OrbitingCircles` | Magic UI Orbiting Circles | 动效与交互 | `OrbitingCircles.Root` + `OrbitingCircles.Item`；中心枢纽 + 虚线轨道 + 多个独立图标，支持半径、起始角度、时长、延迟与单项反向；外层旋转与内层反向旋转保持图标直立。减少动效时停在起始角度，避免持续运动。 |
| `AnimatedBeam` | Magic UI Animated Beam | 动效与交互 | 基于 `containerRef` / `fromRef` / `toRef` 测量两个节点的真实位置，SVG 二次贝塞尔路径支持 `curvature` 弯曲；ResizeObserver 自动跟随布局变化，线性渐变沿路径以虚线偏移动画流动，支持延迟、反向与起止色；纯装饰 `aria-hidden`，减少动效下显示静态渐变连线。 |
| `AuroraBackground` | Aceternity UI Aurora Background | 动效与交互 | 两层模糊径向渐变缓慢漂移形成极光氛围，支持 `soft` / `vivid` 强度与任意子内容；不依赖图片或 Canvas。减少动效时静止为静态渐变。 |
| `LampEffect` | Aceternity UI Lamp Effect | 动效与交互 | 顶部灯带从中心展开并向内容投射锥形光束，支持 `primary` / `warm` 色调、时长、`active` 重播与左对齐；内容在灯光后轻微去模糊进入，减少动效时直接显示静态光束与完整内容。 |
| `TextureCard` | Cult UI Texture Card | 布局与容器 | 内联 SVG `feTurbulence` 生成的低对比度纸感噪点 + 外描边 + 4px 内缩第二层描边；支持 `grain` 强度与 `interactive` 悬停浮起。纹理纯 CSS 生成，不增加网络资源。 |
| `FlipCard` | Animata Flip Card | 动效与交互 | 3D 翻转正反两面，支持点击、悬停触发、受控/非受控 `flipped`、自定义高度与禁用；使用原生按钮语义，`aria-pressed` 暴露状态，隐藏面 `aria-hidden`，支持 Enter/空格与减少动效（瞬时切换）。 |

## 已有组件覆盖的代表模式

- **3D Card Effect / TiltedCard → `TiltCard`**：指针倾斜、镜面高光与弹簧回正，前几批已实现。
- **Dynamic Island → `DynamicIsland`**：可展开状态胶囊与进度形态。
- **Text Scramble → `TextEffect variant="scramble"`**：逐字解码、减少动效直达终态。
- **Dock → `MagnifyDock`**：按指针距离缩放图标，保留键盘方向导航。
- **Magnetic Button → `Magnetic`**：磁吸位移与弹簧复位。
- **Morphing Dialog / Popover Form → `AdaptivePanel`、`Popover`、`MorphCard`**：覆盖内联面板到模态 Sheet 的状态保持、弹出表单表面与卡片形变；跨层级共享元素 FLIP（从触发卡片真实边界放大到 Dialog）暂未单独提供组件，避免在未验证焦点与滚动锁时仓促加入。
- **Glassmorphism → `GlassSurface`**：已有玻璃材质与边缘折射；未额外加入点击波纹，保持按钮反馈克制。

## 有意未复刻

- **Macbook Scroll**：强绑定笔记本电脑外形与营销长页滚动劫持，属于页面级定制展示而非可复用组件，未纳入公共包。
- WebGL / Canvas 重背景、复杂 SVG 滤镜灾难和全站滚动劫持：性能与包体成本高，已有极光、流光、动态连线与揭示动效覆盖常见需求。
- 未迁移 shadcn/ui 的“复制 Radix 源码到项目”分发模式；Wii UI 仍保持自有语义 Token、复合组件导出与版本化包边界。

## 示例与注册

八个组件按功能归类：`BentoGrid`、`TextureCard` 属于布局与容器；其余六个属于动效与交互。目录总数 135，均提供中文显示名。示例在 [demos-showcase.tsx](../apps/playground/src/browser/demos-showcase.tsx)，样式在 [showcase.css](../packages/ui/styles/showcase.css)。示例中的图表、图形与文案均为本地合成演示内容。
