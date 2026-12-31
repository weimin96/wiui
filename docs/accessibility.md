# 无障碍与输入合同

以 WCAG 2.2 AA 为设计目标，并提供高对比度增强模式（文字与关键控件达到 AAA 目标）。普通文字对比度目标至少 4.5:1，大字和关键控件边界至少 3:1。焦点环建议 2px、外距 2px，检查亮暗底色、强制颜色和裁切容器。优先原生语义，交互节点有稳定名称，描述与错误用唯一 ID 关联。

## 高对比度与输入方式

- `UIProvider` 支持 `contrast="system" | "more"`，输出 `data-wii-contrast`；显式 `more` 与系统 `prefers-contrast: more` 都会启用更深的文字、边框、主色与图表色 Token，文字与状态色对比度达到 7:1，控件边界达到 4.5:1。
- `packages/ui/styles/a11y.css` 在高对比度下把焦点轮廓提升到 3px；`forced-colors: active` 下使用系统高亮色并保留原生边框；`prefers-reduced-transparency: reduce` 下移除玻璃表面模糊。
- `UIProvider` 的 `preset="touch"` 输出 44px 触摸目标 Token，并在按钮、输入、选择器、开关与表格行上使用 `max(控件尺寸, 触摸目标)` 计算最小高度；`preset="studio"` 使用更紧凑的 8px 控件圆角、表格等宽数字与 32px 控件高度。
- RTL 方向通过 `dir` 与 CSS 逻辑属性处理，方向键导航在 Tabs、SegmentedControl、Tree、Toolbar、OTPInput 等组件中随视觉方向翻转，详见 [国际化与 RTL](i18n.md)。
- `pnpm check:contrast` 同时验证基础与高对比度两套 Token 的亮暗对比度；`tests/r57-rtl-themes.test.tsx` 验证 RTL 浮层对齐、键盘翻转与属性透传。

|对象|键盘与读屏预期|
|---|---|
|按钮和链接|按钮 Enter、Space，链接 Enter。图标按钮独立命名，装饰 SVG 隐藏|
|Dialog|标题命名，Tab 和反向 Tab 在模态内循环。长内容聚焦开头标题，危险操作优先安全选项。关闭回到触发器或最近合理位置|
|菜单和 Tabs|单一 Tab 停靠点，方向键移动，Home/End 到边界。延迟面板用 Enter 或 Space 确认。菜单关闭恢复触发器焦点|
|提示|聚焦和悬停可见，Esc 可关，移入提示不会立即消失，不在内部放可聚焦控件|
|分隔条|可聚焦 separator，声明方向、受控区域、当前值与上下限。方向键调整，Home/End 到边界，提供按钮复位|
|通知|普通反馈礼貌播报，急迫错误才使用 alert。轮询进度和流式内容按里程碑合并，不抢焦点|
|拖放|提供移动到、上移下移等单击替代。键盘可开始、改变位置、取消与确认，播报目标和最终位置|

- `e2e/a11y-full-catalog.spec.ts` 在 Chromium 对全部 160 个组件默认预览执行浅色与深色（等待有限进入动画结束）WCAG 2.2 AA axe 扫描，并覆盖 ChatComposer 多模式选中、CommandCenter 打开状态等关键交互状态；无限循环动画不影响有限动画等待。
- `ChatComposer` 激活态能力胶囊文字使用 `--wii-primary-active`，在浅色软主色背景上达到 4.5:1 以上；axe 门禁会在选中状态下复查。

自动扫描后进行纯键盘正反遍历、200% 文字放大、减少动态效果、触屏无悬停、VoiceOver + Safari 与 NVDA + Windows 验证。记录浏览器版本、读出的名称、顺序和焦点归宿。自动扫描通过不能代替人工验证。参考 [W3C APG](https://www.w3.org/WAI/ARIA/apg/patterns/) 与 [WCAG 2.2](https://www.w3.org/TR/WCAG22/)。
