# 工程架构与决策

## 最小依赖图

消费应用 → Blocks → data、workspace、ai → ui → tokens。workspace 可引用 interaction，几何计算不引用 React。复杂动效单独按需加载。apps/playground、Storybook、docs、examples 只消费公开入口，不被包反向引用。存在真实复用需求后再拆 core、hooks 和 motion，避免跨包循环及空目录。

|边界|首选|约束与替代|
|---|---|---|
|组件|React 19、TypeScript strict、Base UI|原生优先。已有 Radix 宿主通过边界适配，复杂输入再评估 React Aria|
|样式|Tailwind v4、CSS 变量、CVA、Lucide|构建输出可直接引用的 CSS。消费端无需 Tailwind，禁用库级全局重置|
|反馈与布局|Base UI Toast 或 Sonner、react-resizable-panels|对比手势、焦点、键盘和体积，避免同时运行两套队列|
|定位和动效|内置定位、CSS、Motion|独立定位需求才引入 Floating UI。减少动态效果不依赖 JS 才生效|
|数据|TanStack Table、Virtual|仅数据层加载。宿主适配分页、权限与请求|
|验证|Vite、Storybook、Vitest、Playwright|故事复用一份测试夹具，使用真实消费端查包边界|

## 样式与运行时

组件包以 ESM、声明文件和显式 CSS 子路径交付。React 与 React DOM 作为 peer 并外置。exports 只列支持路径，CSS 标记为副作用，禁止导入即注册全局监听。检查仅导入 Button 的依赖图中没有拖拽、AI、表格和完整图标集合。

主题、语言、密度、方向、Portal 目标按区域提供，简单控件脱离 Provider 仍有默认值。页面级队列和浮层由应用根管理，多个 React 根不共享任务数据。SSR 首次渲染不访问 window、存储或随机 ID，测量延至挂载后。Tauri 或浏览器能力通过宿主回调隔离。

## 决策变更

升级底层库前选相同的键盘、嵌套、滚动和尺寸用例做对照。记录当前失败、候选代价、体积变化和可回退路径。只有公共边界、主题作用域或存储格式改变时才单独写决策记录。
