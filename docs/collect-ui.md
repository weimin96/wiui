# 界面模式借鉴：Collect UI

从 [Collect UI](https://collectui.com/) 的分类索引中挑选与工作台、表单和异步反馈直接相关的模式，转译为 Wii UI 的语义组件。借鉴的是信息结构、状态语法与交互节奏，不复制具体作品、截图或像素值；所有视觉均使用仓库语义 Token，不新增上游运行时依赖。

## 选择原则

- 优先能服务高频产品任务的模式：多对象标签、后台任务状态、验证码验证、行内重命名、设置向导、环形进度。
- 每个组件同时覆盖键盘、触控、窄屏、失败恢复与减少动效，避免只有展示态。
- 视觉材料克制：不使用装饰性玻璃、霓虹或滚动劫持替代任务本身；已有 `GlassSurface` 仅作为可选材质，不作为工作台的默认表皮。

## 组件

### WorkspaceTabs

面向多对象编辑的工作区标签栏。每个标签支持 `dirty` 未保存指示、可选关闭、图标、`closable` 与 `controls` 关联；右侧支持新建标签。指针侧提供关闭按钮与中键关闭；键盘提供左右方向键、Home/End 切换与 Delete/Backspace 关闭。标签超出宽度时出现左右滚动按钮，标签数超过 `menuThreshold` 时提供“全部标签”菜单，避免溢出后无法定位。关闭脏标签的业务确认由宿主处理（示例使用 `AlertDialog`）。

### DynamicIsland

可展开的灵动状态胶囊，用于把后台任务、同步进度或结果收进一个紧凑表面。收起态只展示状态图标、标题、元信息、迷你进度与百分比；点击后在原胶囊位置形变展开详情区、进度条与操作。支持 `status`、`progress`、受控/非受控 `expanded` 与 `floating` 固定定位。Esc 或点击外部收起并归还焦点到胶囊；展开区通过 `grid-template-rows` 过渡，`inert` 与 `aria-hidden` 阻止收起态进入交互树，减少动效时取消过渡与旋转。

### OTPInput

分格验证码输入。支持 4–12 位长度、受控/非受控值、数字过滤、自动前进、整段粘贴、方向键/Home/End 移动、Backspace 回退与 Delete 清除；填满时触发 `onComplete`，失焦或点击空白格会回到首个空位，避免产生断裂状态。输入组通过 `role="group"`、逐格标签与 `aria-invalid` 暴露验证状态，尺寸在 420px 以下自动收紧。

### InlineEdit

点击即改的行内编辑。显示态是可聚焦按钮，入编辑后保留草稿；Enter 提交、Esc 取消，提交前运行 `validate`，异步 `onSave` 失败时保留输入并显示错误，成功后短暂显示“已保存”并通过 Live Region 播报。支持禁用态、占位文案、触屏可见编辑图标与保存中防重复提交；Escape 不误触发外层浮层关闭。

### SetupChecklist

带环形进度的设置向导。头部根据真实 `done` 数量计算进度与完成态；步骤列表区分已完成、当前步骤与待完成，当前步骤通过 `aria-current="step"` 标记，动作按钮由宿主提供。支持折叠/展开、受控/非受控折叠状态、关闭与恢复、页脚动作；折叠时内容 `inert`，所有过渡遵循减少动效变量。

### ProgressRing

基于 SVG 的环形进度指示器，支持 `value/max`、`size/thickness`、语义 `tone`、自定义中心内容与不确定进度。通过 `role="progressbar"` 暴露范围与当前值，不确定态使用 `aria-valuetext="进行中"`；环轨与进度颜色来自语义变量，减少动效下取消补间与旋转。

## 演示与注册

六个组件按功能登记在 `COMPONENTS.json`：WorkspaceTabs 归入导航组件，OTPInput、InlineEdit 归入表单组件，DynamicIsland、SetupChecklist、ProgressRing 归入反馈组件；浏览站侧栏使用这些功能分类。对应示例在 [demos-collect.tsx](../apps/playground/src/browser/demos-collect.tsx)，通过懒加载分组进入浏览站。单元测试覆盖标签键盘与菜单、灵动胶囊焦点与外部关闭、验证码粘贴/退格、行内编辑失败重试、清单完成态与环形进度语义；浏览器测试覆盖成功与失败路径及窄屏布局。
