# 视觉语言对比与 Soft Mint 刷新

## 参考对象：Unsloth Studio

参考 [unslothai/unsloth](https://github.com/unslothai/unsloth) 仓库中的 Studio 前端与官方文档界面。它值得借鉴的不是某个单独组件，而是一套克制的视觉系统：

- **温暖纸白表面**：浅色背景接近 `#fefefd`，不使用冷灰；深色模式是中性炭黑 `#181818`、卡片 `#272727`。
- **薄荷绿主色**：高饱和但不刺眼的 `#17b88b` 只用于主操作、选中状态和少量强调，大面积区域保持中性。
- **细描边替代重阴影**：卡片是白色加约 8–10% 前景色的发丝线描边，圆角约 16px；弹窗约 24px，依赖背景模糊和留白分层，而不是多层投影。
- **胶囊控件**：按钮、单行输入框、标签页轨道、筛选器与徽章使用完整胶囊圆角；卡片与弹窗才使用大圆角矩形容器。
- **安静的辅助操作**：次级按钮使用前景色 5% 的淡洗背景，而非重边框；危险按钮使用 10% 红色淡底加红色文字。
- **排版层级**：正文使用系统无衬线 / Inter，标题字重 600–650 并收紧字距；小号元数据保持可读，不靠极低对比度制造层级。

### 刷新前的 Wii UI

原有视觉已经统一，但整体偏“冷、硬、密”：冷灰画布 `#f6f7f9`、深森林绿 `#09765d` 实心主按钮叠加渐变与深色描边、8–12px 直角圆角、带边框的次级按钮和更明显的阴影。它适合高密度后台，却缺少 Unsloth 那种轻松、圆润和呼吸感。

### 刷新后的 Soft Mint 方案

只借鉴设计决策与视觉方向，没有复制 Unsloth 的源码、素材或 Logo。所有实现仍是 Wii UI 自己的 Token 与样式：

- **色彩**：画布改为温暖纸白 `#f4f5f2`（深色 `#121413`），表面 `#fffefd`（深色 `#1b1d1c`）；主色换成更清新的薄荷绿 `#0b7f63`（深色 `#46d6aa`）。
- **可访问性修正**：Unsloth 的 `#17b88b` 搭配白色文字对比度约 2.5:1，不适合直接作为普通文字按钮。Soft Mint 保持同一色相，但将浅色主色压深到 `#0b7f63`，对白色文字约 4.9:1；深色模式反向使用亮薄荷配深色文字。
- **几何**：单行输入框、按钮、标签页、开关、徽章统一胶囊化；卡片 16px、浮层 24px。`clean / studio / expressive` 三个预设同步更新，不再回退到旧的 8px 控件。
- **层次**：卡片与面板改为发丝线描边加无阴影；只有菜单、弹窗、Toast 与悬浮窗口使用柔和投影。主按钮只保留极轻的 1px 投影，不再使用渐变和深色描边。
- **危险操作**：改为淡红底 + 红色文字（Unsloth 模式），仍保留 `on-danger` 实心色 Token 供需要高强调的宿主使用。
- **标签页**：水平标签页从底部下划线改为浅灰胶囊轨道 + 白色滑动指示胶囊，原有尺寸测量、弹簧过渡与减少动效逻辑保持不变。
- **输入控件**：单行输入、Select、Combobox 触发器为胶囊形；Textarea 保持 16px 圆角以承载多行内容；聚焦使用薄荷色边线与 3px 柔光环。
- **反馈组件**：Alert 改为无重边框的淡色表面；Progress 轨道更细（6px）；Badge/Tag 统一为胶囊；Empty 去掉虚线边框；Toast、Popover、Menu 使用 16–18px 容器圆角与发丝线描边。
- **排版**：新增 `--wii-font-sans` 与 `--wii-font-display`，采用 Inter → 系统无衬线的本地字体栈，不加载远程字体，也不会阻塞首屏。
- **浏览站外壳**：顶部加入低强度薄荷径向光晕，品牌标记圆化，搜索框、分段切换与“工程验证”入口统一为胶囊或淡洗按钮；侧栏分组与条目保持克制。

实现集中在 [packages/tokens/theme.css](../packages/tokens/theme.css) 与新增的 [packages/ui/styles/soft.css](../packages/ui/styles/soft.css)，浏览站外壳在 [apps/playground/src/browser/browser.css](../apps/playground/src/browser/browser.css) 末尾覆盖。组件的 DOM 结构、公开 API、键盘行为与减少动效约定均未改变。

## 验证

`pnpm check` 全量通过：122 个组件、42 个测试文件、146 个单元测试、46 个 Playwright 测试；逐页检查全部 122 个组件在 `1280 / 390 / 320` 宽度下无运行时错误与横向溢出，并人工查看浅色、深色下的按钮、输入、卡片、标签页、弹窗、表格、选择器与开关。

## 第三阶段：主题、高对比度与视觉回归

在 Soft Mint 基础上补全设计系统纵深：

- **主题预设**：`clean` 保持胶囊圆角；`studio` 采用 8px 控件圆角、6px 基础圆角、32px 控件与等宽数字（`tabular-nums`）；`expressive` 保留弹性缓动与大圆角；`touch` 使用 44px 触摸目标、15px 正文与更舒缓的动效时长。预设选择器使用 `[data-wii][data-wii-preset=…]` 明确覆盖密度默认值。
- **排版与数据色**：新增 `--wii-font-mono`、`--wii-font-numeric`、行高/字距 Token、六组分类图表色 `--wii-chart-1…6` 与正负数据变化色；基础文字栈补充 Noto Sans SC/JP/Arabic 与 Tahoma 回退。
- **高对比度**：`data-wii-contrast="more"` 与 `prefers-contrast: more` 同步切换文字、表面、边框、主色、危险/成功/警告/信息与图表 Token；`a11y.css` 提供 3px 焦点轮廓、强制颜色与减少透明度的兜底。
- **设计变量导出**：`pnpm tokens:export` 生成 `packages/tokens/tokens.dtcg.json` 与 `packages/tokens/figma-variables.json`，Figma 模式扩展为 `Light / Dark / High Contrast Light / High Contrast Dark` 四种；新增色板、尺寸与排版数值均进入变量清单并通过唯一性检查。
- **视觉回归**：`tests/r57-rtl-themes.test.tsx` 锁定 RTL 与主题契约；`e2e/visual-regression.spec.ts` 对亮色/暗色、高对比度、Studio、Touch、紧凑密度与阿拉伯 RTL 记录关键组件的计算样式与根方向基线（`e2e/visual-baselines/design-system.json`），并把预览截图作为测试附件保留供人工复核。需要更新基线时运行 `UPDATE_VISUAL=1 pnpm exec playwright test e2e/visual-regression.spec.ts --project=chromium`，更新前后必须人工查看截图差异。

验证：`pnpm check:i18n`、`pnpm check:tokens`、`pnpm check:contrast`、`pnpm test` 与 `pnpm test:e2e`。真实设备读屏、iOS/Android 触屏与 Figma 实文件导入仍需在发布前人工验收。
