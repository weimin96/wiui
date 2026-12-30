# 微交互借鉴：Detail

参考 [Detail](https://detail.design/) 收录的界面细节与 [interface-details](https://github.com/detaildotdesign/skill)（MIT）整理的原则，把“能被感受到但不抢注意力”的考量落到 Wii UI 的组件和样式里。此处不复制原站截图或具体作品，而是实现对应交互原则。

## 采用的细节

### 表格顶部镜像横向滚动条

来源细节：[Top Scroll Thumb of Table](https://detail.design/detail/top-scroll-thumb-of-table)。宽表格的原生横向滚动条在底部，用户看到表头时无法直接拖动横向滚动。`Table.Root` 现在默认在表格上方渲染一条与底部滚动条同步的镜像轨道，仅在内容宽度超过容器时出现；滚动位置双向同步，`aria-hidden` 避免屏幕阅读器重复播报。表格容器增加 `overscroll-behavior-x: contain`，并统一 `box-sizing: border-box`，避免嵌套横向滚动触发页面返回手势。可用 `topScrollbar={false}` 关闭。

### 按住 Option 查看底层数据

来源细节：[Hold Option for Underlying Details](https://detail.design/detail/hold-option-for-underlying-details)。`RevealValue` 默认显示格式化后的值（金额、相对时间、百分比），按住 Alt / Option 时切换为原始数值、汇率、时间戳或采样口径。松开即还原；为了触屏和键盘可达，点击或按 Enter/Space 可固定显示再次切换。使用共享的修饰键状态订阅，不给每个实例重复绑定全局监听，窗口失焦或页面隐藏时自动复位。

### 按住修饰键显示快捷键

来源细节：[Hold to Reveal Shortcut Hint](https://detail.design/detail/hold-to-reveal-shortcut-hint)。`ShortcutHints.Provider` 监听 Meta / Control 的按下状态，`ShortcutHints.Hint` 在按住时显示快捷键徽标，松开隐藏，避免常驻提示造成噪音。`badge` 变体定位在父控件角落，`inline` 变体用于菜单项，未激活时保留占位防止布局跳动；宿主仍通过 `aria-keyshortcuts` 声明真实快捷键。

### 长内容刻度导航

来源细节：[Chat Minimap](https://detail.design/detail/chat-minimap)。`ScrollMinimap` 为长对话或长文档提供刻度式导航：按分段在滚动内容中的真实比例定位刻度；滚动时根据视口顶部位置高亮当前段；悬停或键盘聚焦时显示所有分段名称；点击刻度后平滑滚动到目标并给目标添加短暂的焦点环反馈。组件只读宿主容器，不接管其滚动或内容；支持减少动效（即时跳转且不播放闪烁动画）和 ResizeObserver / MutationObserver 更新。

### 其他顺手补齐的细节

- 卡片与内层控件的圆角保持同心关系，例如分段控件外层 12px、内层 8px（减去 4px 内边距）。
- 可交互按钮与只读可切换值使用不同光标语义：`RevealValue` 默认箭头光标，不用 pointer 伪装导航。
- 滚动区域统一 `overscroll-behavior: contain`，避免滚动链泄漏到页面。
- 焦点始终可见，所有新交互均支持键盘、触屏与 `prefers-reduced-motion`。

## 组件与兼容

新增三个组件并按功能归入标准分类：`RevealValue` 归入数据展示，`ShortcutHints` 归入动效与交互，`ScrollMinimap` 归入导航组件；浏览站按这些功能分类展示。`Table.Root` 的升级保持原 API 兼容，只增加可选 `topScrollbar`。样式集中在 [detail.css](../packages/ui/styles/detail.css)，共享修饰键状态在 `modifier-key.ts`，Demo 在 [demos-detail.tsx](../apps/playground/src/browser/demos-detail.tsx)。
