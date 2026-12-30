# 精品组件与特色组合

本页记录 P5 精品化组件与五个特色组合组件的公开约定。目录状态以 [机器目录](../COMPONENTS.json) 为准，未列在公开入口的成员不得直接引用。

## 精品化组件

|组件|行为与形态|
|---|---|
|AsyncButton|`idle → pending → success/error` 四态闭环。按钮使用同一网格叠放各状态标签，宽度始终按最大标签预留；加载延迟显示旋转图标，成功绘制勾选，失败切换危险色与重试图标。`aria-busy` 在请求期间保持，屏幕阅读器通过独立状态区播报。重复激活只执行一次，卸载后忽略迟到结果，减少动效下取消所有过渡与描边动画。|
|Toast|支持左右双向拖动、速度与距离阈值释放、回弹、悬停/聚焦/后台暂停计时。`stacked` 模式用实测高度形成 30px 可视叠层，悬停或聚焦展开；关闭、超时或滑动移除后，剩余卡片通过 FLIP 与 `margin-top` 过渡补位。危险通知使用 `alert`，拖动超过阈值后以退出过渡移除，关闭按钮与 Esc 立即移除。|
|Dialog|除进入/退出过渡外，监听内容区 DOM 与尺寸变化，在内容增减或字段错误出现时以当前像素高度为起点同步测量自然高度，再过渡到新高度；超过 `max-height` 时中间滚动区接管。`animateSize={false}` 可关闭高度动画；减少动效直接调整。|
|DropdownMenu|支持 `Sub`、`SubTrigger`、`SubContent`。同一面板内用子菜单分组协调悬停：进入触发器 90ms 打开，离开 170ms 关闭，移入子面板取消关闭，打开同级分支立即关闭旧分支；嵌套子菜单拥有独立分组。方向键进入/退出，Escape 只关闭最上层，点击外部关闭整棵菜单树，带输入字符检索与禁用项跳过。|
|Tabs|指示器在布局阶段测量激活项相对列表的几何位置，监听列表与每个 tab 的尺寸、DOM 结构/文本变化、字体加载及窗口变化。首次测量禁用过渡，避免从原点滑入；之后水平/垂直方向平滑移动，默认使用 `indicatorMotion="spring"` 的轻微过冲曲线，可切换 `"smooth"`，支持动态增删 tab 与受控值变化。|
|MorphCard|在收起与展开之间同时转换圆角、边框、表面层级、顶部强调线、阴影与说明区，详情仍使用 `0fr ↔ 1fr` 的网格行高插值。Esc 收起并归还焦点，`inert` 与 `aria-hidden` 阻止收起态进入交互树，减少动效取消过渡。|

## 特色组件

### FloatingInspector

`FloatingInspector` 是可浮动、可磁吸停靠的属性检查器。传入 `boundsRef`（舞台定位容器）、`storageKey` 与 `Inspector.Section/Row` 子节点即可使用。浮动模式复用 `FloatingWindow` 的拖动、缩放、边界裁剪与吸附预览；拖到边缘或点击“停靠”后切换为左/右/底部停靠面板，标题栏提供收起/展开与“浮动”恢复，并持久化停靠侧。`aria-live` 通告停靠结果，停靠态为 `complementary` 区域，浮动态标题栏可键盘移动。

### MagneticWorkspace

`MagneticWorkspace` 在工作台内管理一组 `MagneticPanelDef`。面板默认可浮动、停靠左侧/右侧/底部；浮动状态使用 `FloatingWindow`，拖动到边缘时显示磁吸预览并释放停靠，停靠态可在栏内收起/展开或点击“浮动”恢复。布局与折叠状态按 `storageKey` 版本化持久化，画布宽度变化时自动重排。主画布通过 `children` 传入，可选 `header`、`sidebar`、`statusBar` 复用 `Workspace` 版式。

### AdaptiveActionBar

`AdaptiveActionBar` 按真实按钮宽度与容器宽度计算保留项：主操作（`priority: 'primary'`）优先保留，次要操作按原顺序尽量展示，其余进入带计数的“更多”菜单；容器极窄时仍保证首个操作可达。宽度变化带 4px 滞回，容器或标签变化时重新测量；禁用、加载、危险态与图标均透传至按钮/菜单项。`Toolbar.Adaptive` 复用同一实现。

### TaskNotifications

`TaskNotifications.Provider` 配合 `useTaskNotifications()` 管理任务通知。`start(definition)` 启动任务并返回 id，执行上下文提供 `AbortSignal` 与 `progress(value, stage)`；`cancel` 中止并移除，失败/中断项提供“重试”/“继续”，成功项按 `successDuration` 自动消退。未完成记录写入 `storageKey` 对应的本地存储，重新加载后 `running` 记录转为 `interrupted` 并通过 `onResume(task)` 恢复执行；迟到结果不会覆盖已取消或已重启的任务。

### AdaptivePanel

`AdaptivePanel` 根据容器（`boundsRef` 或自身宿主宽度）与 `breakpoint` 自动转换形态：宽容器渲染内联 `complementary` 侧面板，窄容器渲染带遮罩的底部面板（或 `mobilePlacement="side"` 的侧抽屉）。两种形态共用同一组 DOM 与 `children`，切换不会重建输入状态；窄模式具备焦点陷阱、Esc/遮罩关闭、滚动锁与关闭后的焦点归还，宽模式不抢焦点、不锁滚动。面板内容关闭时卸载，由宿主决定是否保留草稿。

## 材质、数字与微交互

### GlassSurface

受 Liquid Glass 折射思路启发，`GlassSurface` 用内置 SVG `feDisplacementMap` 与归一化位移贴图实现边缘弯折，按 `clear / regular / prominent` 三档提供不同模糊、饱和与折射强度，也可用 `blur / saturation / refraction / aberration` 单独覆盖。表面叠加随指针移动的镜面高光与弹性位移；`interactive={false}` 可关闭指针跟随，减少动效模式取消位移，`prefers-reduced-transparency` 下退回不透明表面。不支持滤镜位移的浏览器保留模糊、着色和边界高光。

### AnimatedNumber

数字变化时不再只做数值插值：组件用 `Intl.NumberFormat` 或 `format` 生成前后文本，按右对齐位置比较字符，只为变化的位生成滚动单元，方向由数值增减决定，其余字符保持静止；动画结束后回到单段文本，屏幕阅读器通过 `aria-label` 读取最终值。支持 `locale`、`options`（货币、百分比、紧凑格式）、`prefix`、`suffix` 与 `durationMs`。减少动效直接显示最终值。

### TextEffect 与 Magnetic

`TextEffect` 在 `reveal / shimmer / highlight` 基础上增加 `split`（逐字符错峰揭示）、`gradient`（缓慢流动的语义渐变）与 `rotating`（通过 `words` 与 `intervalMs` 轮换词组，全部词条叠放占位避免宽度跳动）。`Magnetic` 是独立的吸附包装层：指针偏移按 `strength` 缩放并夹在 `maxDistance` 内，通过 rAF 只写 CSS 变量，离开或取消时用弹簧曲线回正，触屏与减少动效自动停用。

### CopyButton 与 Sortable

`CopyButton` 提供 `idle / copied / error` 三态图标与标签过渡，优先使用 Clipboard API，失败时回退到选区复制；宽度按最长标签预留，完成后按 `resetAfterMs` 自动复位，并支持 `onCopy`、`onError` 与图标模式。`Sortable` 在既有键盘抓取与上下按钮之外新增指针传感器：5px 激活阈值、指针捕获、拖拽浮层、实时目标位置预览、Esc 取消与 Live Region 逐步播报，同时保留撤销与键盘空格抓取路径。

### 动效数学

`@wii/interaction` 新增 `cubicBezier(x1,y1,x2,y2)`（Newton-Raphson + 二分回退，支持 y 轴过冲）、`easings` 预设与纯函数 `stepSpring(state, target, dt, config)`（固定子步积分，避免帧间隔抖动）。这些工具供组件内部与消费端自定义动画复用，不绑定 React 或浏览器全局对象。

## 验证约定

单元测试覆盖 AsyncButton 宽度稳定与重试、Toast 双向/阈值/叠层、Dialog 动态内容、DropdownMenu 子菜单键盘与悬停、Tabs 动态测量、MorphCard 形状状态，以及五个组合组件的停靠、恢复、焦点和持久化。浏览器验收覆盖独立组件浏览站的预览、变体切换、代码复制、窄屏布局与真实交互路径；平台未测项按 [质量规范](quality.md) 标注。
