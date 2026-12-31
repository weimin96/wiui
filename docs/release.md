# 分发、升级与回退

## 所有权

稳定组件、样式与行为由版本化 npm 包统一维护。需要宿主改动的整页、组合表单和工作台使用 shadcn Registry 分发源码。复制后的文件由消费项目维护，引用公共包，不能再内嵌另一份基础组件。@wii 只是拟用命名，首发前核实作用域和内网仓库权限。

## 发布顺序

1. Changesets 记录影响包与迁移。补丁修复兼容缺陷，次版本增加向后兼容能力，移除属性、改变默认操作、破坏 CSS 变量或事件次序按破坏性变更处理。预发布阶段也明确标注。
2. 检查声明、exports、CSS、许可证、依赖树和打包文件清单。先做本地 tarball，再在干净 Vite 应用与已有 Tailwind 项目分别测试安装、主题覆盖、Portal 和卸载。记录 React、宿主、浏览器及包版本组合。
3. 先用内部预览渠道验证一个页面。升级前保存旧锁文件和布局样本。按首次打开、编辑失败、重新打开、切换主题、版本回退执行。确认后再推广至其他项目。
4. Registry 条目列出来源版本、文件目标、依赖、别名及样式条件。先预览差异，目标有本地改动则三方合并或写入临时目录。禁止静默覆盖。内网镜像同时保存索引、包、依赖、校验值、许可证和迁移文档，断网安装复验。
5. 出现回归先停推广，固定上个可用版本并恢复对应样式与锁文件。复制源码按差异逆向合并，保留宿主修改。新布局放版本化键，验证旧键仍可读。问题版本保留追溯记录。

## 自动化接口

目录可支持 search_components、get_component、get_examples、get_design_tokens 与 get_guidelines。check_updates 输出兼容差异，audit_ui 输出位置、规则与证据。后续 install_component 必须限定项目根、展示文件差异并遵守宿主授权，不能通过检索直接执行安装。

## 兼容矩阵（实测基线）

|维度|已验证版本|说明|
|---|---|---|
|Node / pnpm|Node 24.22.3 / pnpm 11.22.0|根目录与离线 tarball 消费端实测通过|
|React / React DOM|19.3.1|作为 peerDependencies 外置，消费端单实例验证|
|TypeScript|5.9.3（strict）|消费端无需源码别名直接解析 `.d.ts`|
|Vite / Tailwind CSS|Vite 7.3.8 / Tailwind 4.3.5|消费端不强制 Tailwind，`@wii/ui/styles.css` 独立交付|
|离线安装与回退|`pnpm check:release`|已验证 `0.0.0 → 0.1.0 → 0.0.0` 断网安装、升级、锁文件恢复与构建|

## 设计变量和组件检索

运行 `pnpm tokens:export` 更新两个 JSON 文件，`pnpm check:tokens` 校验它们与主题源码一致。尺寸和时长以数值和单位输出，色彩以 sRGB 分量输出。默认值在根组，预设、密度和减少动效覆盖放在 `modes` 下。Figma 交换文件以轴和模式作为变量路径，rem 按 16px 转换，时间以毫秒计。它只包含可映射的颜色和数值，复合阴影等沿用 CSS。旧版读取字符串的消费代码需适配新的结构。

MCP 与 CLI 返回的 Registry 路径对应源码文件。只有包导出可以直接 import。运行 `pnpm mcp` 提供只读 MCP 工具：`search_components`、`get_component`、`get_design_tokens`、`validate_usage`、`validate_props`、`get_patterns`、`get_accessibility`、`get_compatibility`。

`validate_usage` 传入 `props` 字符串数组时校验属性名（含原生 HTML 属性清单），无法确定时返回 `valid` 为 `null`；传入属性值对象（或指定 `member`）时与 `validate_props` 走同一套富校验。`validate_props` 入参为 `{ component, props?, member?, code? }`：不传 `member` 时按组件 `propTargetMember` 对应的顶层 `props` 校验（直接函数组件 `propTargetMember` 为 `null`），传 `member` 时校验 `parts` 中同名部件的 `props`。校验规则：

- 错误项（`errors`，含 `prop`、`code`、中文 `message`）：`UNKNOWN_COMPONENT`（未知组件）、`UNKNOWN_MEMBER`（未知部件，返回 `availableMembers`）、`MISSING_REQUIRED_PROP`（非 `children`/`ref` 的必填属性缺失）、`ENUM_VALUE_INVALID`（不在 `enumOptions` 内，附可选值）、`TYPE_MISMATCH`（string/number/boolean/数组/对象基本类型不符）、`MIN_VALUE_EXCEEDED` / `MAX_VALUE_EXCEEDED`（超出 `min`/`max` 数值范围）。必填 `children` 缺失按组件嵌套语义以 `MISSING_CHILDREN` 警告提示；回调函数、Ref 与 DOM 元素引用等 JSON 无法表达的函数/引用类型以 `TYPE_NOT_VERIFIABLE` 警告跳过实现检查。
- 警告项（`warnings`）：`UNKNOWN_PROP` 用于不在目标部件自定义属性、也不在组件可调用属性清单（含原生 HTML 属性）且非 `aria-*` / `data-*` 的属性；因其可能透传至底层 DOM，`UNKNOWN_PROP` 只产生警告而不使 `valid` 变为 `false`。
- 可选 `code` 字符串用于从 TSX 片段对应标签提取字面量属性（显式 `props` 优先；动态 JSX 表达式跳过值与类型比较），属于基础审计，完整类型检查仍以调用方的 TypeScript 编译为准。

`get_component` 返回的 `api` 及顶层 `propTargetMember`、`parts` 来自自动生成的 `apps/playground/src/api-manifest.json`：`propTargetMember` 约定直接组件为 `null`、复合组件为主参数所在成员短名（如 `Root`/`Group`/`Provider`）；`parts` 为全部可调用大写成员（`name` 为成员短名、`exportName` 为如 `Dialog.Content` 的限定名），直接组件 `parts` 为 `[]`。`props` 与 `parts[].props` 中 `enumOptions` 为 `Array<string | number>`，`nullable` 表示类型含 `null`，`defaultValue` 为源码核实默认值的字符串形式，`unit` 为明确单位（如 `'ms'`、`'px'`、`'字节'`），`min`/`max` 为核实的数值范围；无法确定的字段省略不输出。
