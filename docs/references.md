# 开源研究索引

从真实问题挑选参考。记录上游版本、可复现现象、适用条件与放弃理由。采用依赖或复制源码前检查该版本许可、资产和署名要求，保留通知及修改记录。下面仅为研究入口。

|主题|源码或说明|研究任务|
|---|---|---|
|视觉语言|[Unsloth](https://github.com/unslothai/unsloth)、[Studio 前端](https://github.com/unslothai/unsloth/tree/main/studio/frontend)、[Unsloth Docs](https://docs.unsloth.ai/)|温暖纸白表面、薄荷主色、胶囊控件、发丝线卡片与 24px 弹窗圆角；Soft Mint 在此基础上校正了主色对比度并适配既有 Token|
|展示与动效原语|[Aceternity UI](https://ui.aceternity.com/)、[Magic UI](https://magicui.design/)、[Cult UI](https://www.cult-ui.com/)、[Animata](https://animata.design/)、[Motion Primitives](https://motion-primitives.com/)、[shadcn/ui](https://ui.shadcn.com/)、[HeroUI](https://www.heroui.com/)、[Park UI](https://park-ui.com/)|便当盒网格、流光边框、轨道环绕、动态连线、极光背景、灯光标题、纸感纹理卡片与翻转卡片；已有 TiltCard、DynamicIsland、MagnifyDock、TextEffect scramble、Magnetic、AdaptivePanel 与 GlassSurface 覆盖其余代表模式|
|组件系统|[coss ui](https://github.com/cosscom/ui)、[Radix Themes](https://github.com/radix-ui/themes)、[shadcn](https://ui.shadcn.com/docs/registry)|样式组合、密度、源码与包的边界|
|灵感索引|[Collect UI](https://collectui.com/)、[分类索引](https://collectui.com/categories)、[Detail](https://detail.design/)、[interface-details](https://github.com/detaildotdesign/skill)、[React Bits](https://reactbits.dev/)、[DavidHDev/react-bits](https://github.com/DavidHDev/react-bits)|工作区标签、灵动状态胶囊、表格顶部滚动条、按住显示底层值/快捷键、长内容小地图，以及点击火花、指针高光/倾斜、揭示、循环、步进器、放大底座与按住确认等模式提炼|
|交互基座|[Base UI Dialog](https://base-ui.com/react/components/dialog)、[Drawer](https://base-ui.com/react/components/drawer)、[React Aria](https://github.com/adobe/react-spectrum)|嵌套焦点、吸附点、键盘拖放|
|动效|[Animate UI](https://github.com/imskyleen/animate-ui)、[Motion](https://github.com/motiondivision/motion)、[Motion Primitives](https://github.com/ibelick/motion-primitives)、[Number Flow](https://github.com/barvian/number-flow)、[React Bits](https://github.com/DavidHDev/react-bits)、[bezier-easing](https://github.com/gre/bezier-easing)、[Magic UI](https://github.com/magicuidesign/magicui)|中断过渡、弹簧曲线、数字变化、特效降级|
|材质|[Liquid Glass React](https://github.com/rdev/liquid-glass-react)、[Glass UI 讨论](https://developer.apple.com/design/human-interface-guidelines/materials)|边缘折射、镜面高光、透明度与减少动效降级|
|消息|[Sonner](https://github.com/emilkowalski/sonner)、[作者文章](https://emilkowal.ski/ui/building-a-toast-component)|高度不同的消息如何堆叠和滑动|
|手势|[Vaul](https://github.com/emilkowalski/vaul)、[抽屉设计文章](https://emilkowal.ski/ui/building-a-drawer-component)、[use-gesture](https://github.com/pmndrs/use-gesture)|Vaul 仅研究，重点复现滚动与软键盘冲突|
|工作台|[dnd-kit](https://github.com/clauderic/dnd-kit)、[分栏](https://github.com/bvaughn/react-resizable-panels)、[原生拖放](https://github.com/atlassian/pragmatic-drag-and-drop)、[cmdk](https://github.com/pacocoursey/cmdk)|排序和自由定位分工、最小尺寸、命令搜索|
|企业体验|[Carbon](https://carbondesignsystem.com/components/data-table/usage/)、[Interfaces](https://github.com/raunofreiberg/interfaces)、[shadcn-admin](https://github.com/satnaing/shadcn-admin)|行高、信息层次、可操作性|
|会话与测试|[assistant-ui](https://github.com/assistant-ui/assistant-ui)、[Storybook](https://storybook.js.org/docs/writing-tests/interaction-testing)|消息组合、滚动所有权、场景断言|

控件样式参考 [shadcn/ui Button](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/button.tsx) 的图标间距与键盘焦点、[Dialog](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/dialog.tsx) 的遮罩和内容分层（[MIT](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md)）。通知参考 [Sonner 的堆叠样式](https://github.com/emilkowalski/sonner/blob/main/src/styles.css)（[MIT](https://github.com/emilkowalski/sonner/blob/main/LICENSE.md)）区分前景内容、背景轮廓和拖动反馈。Wii UI 使用自己的语义变量、测量逻辑和浮层生命周期，未引入上游运行时依赖。

材质与动效研究采用自有实现：`GlassSurface` 自行生成 SVG 位移贴图与折射滤镜，`AnimatedNumber` 自行实现逐位滚动与 `Intl.NumberFormat` 格式化，`Magnetic` 用指针偏移驱动 CSS 变量，`Sortable` 扩展指针传感器、拖拽浮层与 Live Region，`@wii/interaction` 提供 `cubicBezier` 求解与弹簧积分。借鉴上游公开文档与可实现思路，不复制其源码或近似组件，因此无需继承 Animate UI / React Bits 的 Commons Clause 组件再分发限制；引用上游时仍按各自 MIT 等许可标注来源。
