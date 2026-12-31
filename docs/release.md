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

当前 MCP 已提供 `search_components`、`get_component`、`get_design_tokens`、`validate_usage`、`validate_props` 与 `audit_code`（输出文件位置、规则码与证据）；`get_examples`、`get_guidelines`、`check_updates` 与 `install_component` 仍属规划项，不作为已有工具调用。后续安装类工具必须限定项目根、展示文件差异并遵守宿主授权，不能通过检索直接执行安装；本地 CLI 安装与升级能力见下文「Registry Block 安装与升级」。

## 兼容矩阵（实测基线）

|维度|已验证版本|说明|
|---|---|---|
|Node / pnpm|Node 24.22.3 / pnpm 11.22.0|根目录与离线 tarball 消费端实测通过|
|React / React DOM|19.3.1|作为 peerDependencies 外置，消费端单实例验证|
|TypeScript|5.9.3（strict）|消费端无需源码别名直接解析 `.d.ts`|
|Vite / Tailwind CSS|Vite 7.3.8 / Tailwind 4.3.5|消费端不强制 Tailwind，`@wii/ui/styles.css` 独立交付|
|离线安装与回退|`pnpm check:release`|已验证 `0.0.0 → 0.1.0 → 0.0.0` 断网安装、升级、锁文件恢复与构建|
|真实项目接入|`../wii-ui-demo`（独立 Vite 工程）|第三/四阶段离线包升级、5 条 Chromium E2E、锁文件更新与基线离线回退演练；复盘见 [真实项目接入](real-project.md)|

## 设计变量和组件检索

运行 `pnpm tokens:export` 更新两个 JSON 文件，`pnpm check:tokens` 校验它们与主题源码一致。尺寸和时长以数值和单位输出，色彩以 sRGB 分量输出。默认值在根组，预设、密度和减少动效覆盖放在 `modes` 下。Figma 交换文件以轴和模式作为变量路径，rem 按 16px 转换，时间以毫秒计。它只包含可映射的颜色和数值，复合阴影等沿用 CSS。旧版读取字符串的消费代码需适配新的结构。

MCP 与 CLI 返回的 Registry 路径对应源码文件。只有包导出可以直接 import。运行 `pnpm mcp` 提供只读 MCP 工具：`search_components`、`get_component`、`get_design_tokens`、`validate_usage`、`validate_props`、`audit_code`、`get_patterns`、`get_accessibility`、`get_compatibility`。

`validate_usage` 传入 `props` 字符串数组时校验属性名（含原生 HTML 属性清单），无法确定时返回 `valid` 为 `null`；传入属性值对象（或指定 `member`）时与 `validate_props` 走同一套富校验。`validate_props` 入参为 `{ component, props?, member?, code? }`：不传 `member` 时按组件 `propTargetMember` 对应的顶层 `props` 校验（直接函数组件 `propTargetMember` 为 `null`），传 `member` 时校验 `parts` 中同名部件的 `props`。校验规则：

- 错误项（`errors`，含 `prop`、`code`、中文 `message`）：`UNKNOWN_COMPONENT`（未知组件）、`UNKNOWN_MEMBER`（未知部件，返回 `availableMembers`）、`MISSING_REQUIRED_PROP`（非 `children`/`ref` 的必填属性缺失）、`ENUM_VALUE_INVALID`（不在 `enumOptions` 内，附可选值）、`TYPE_MISMATCH`（string/number/boolean/数组/对象基本类型不符）、`MIN_VALUE_EXCEEDED` / `MAX_VALUE_EXCEEDED`（超出 `min`/`max` 数值范围）。必填 `children` 缺失按组件嵌套语义以 `MISSING_CHILDREN` 警告提示；回调函数、Ref 与 DOM 元素引用等 JSON 无法表达的函数/引用类型以 `TYPE_NOT_VERIFIABLE` 警告跳过实现检查。
- 警告项（`warnings`）：`UNKNOWN_PROP` 用于不在目标部件自定义属性、也不在组件可调用属性清单（含原生 HTML 属性）且非 `aria-*` / `data-*` 的属性；因其可能透传至底层 DOM，`UNKNOWN_PROP` 只产生警告而不使 `valid` 变为 `false`。
- 可选 `code` 字符串用于从 TSX 片段对应标签提取字面量属性（显式 `props` 优先；动态 JSX 表达式跳过值与类型比较），属于基础审计，完整类型检查仍以调用方的 TypeScript 编译为准。

`get_component` 返回的 `api` 及顶层 `propTargetMember`、`parts` 来自自动生成的 `apps/playground/src/api-manifest.json`：`propTargetMember` 约定直接组件为 `null`、复合组件为主参数所在成员短名（如 `Root`/`Group`/`Provider`）；`parts` 为全部可调用大写成员（`name` 为成员短名、`exportName` 为如 `Dialog.Content` 的限定名），直接组件 `parts` 为 `[]`。`props` 与 `parts[].props` 中 `enumOptions` 为 `Array<string | number>`，`nullable` 表示类型含 `null`，`defaultValue` 为源码核实默认值的字符串形式，`unit` 为明确单位（如 `'ms'`、`'px'`、`'字节'`），`min`/`max` 为核实的数值范围；无法确定的字段省略不输出。

`audit_code` 入参为 `{ code, filePath? }`：`code` 为必填 TSX/TS 源码字符串（缺失或非字符串按 JSON-RPC `-32602` 返回错误），`filePath` 默认 `'Component.tsx'`，仅用于回显与位置归属，不读取宿主文件。工具基于 TypeScript AST（不解析字符串里的伪 JSX/import）返回 `{ valid, filePath, summary: { errors, warnings }, diagnostics }`，诊断按 `(line, column, code)` 排序，含 `code`、`rule`（`syntax`/`import`/`props`/`composition`）、`severity`、中文 `message`、1-based `line`/`column`，并附 `tag`/`prop`、`evidence`、`suggestion`；`valid` 仅在 `summary.errors === 0` 时为 `true`。规则码包括：`SYNTAX_ERROR`（语法错误仍返回完整结果）；`BLOCK_AS_PACKAGE`（从 `@wii/ui` 导入 Registry Block，建议先 `wii add <block>` 安装到 `src/blocks/` 再从 `./blocks/<Name>` 引入）、`UNKNOWN_IMPORT`（值导入不在包 `dist/index.js` 运行时导出中，`import type` 与 `type` specifier 除外）、`DEEP_IMPORT`（非 `package.json` `exports` 公开 CSS 出口的深子路径导入）；属性检查复用 `validate_props` 枚举/类型/`min`/`max` 逻辑（`ENUM_VALUE_INVALID`、`TYPE_MISMATCH`、`MIN_VALUE_EXCEEDED` / `MAX_VALUE_EXCEEDED`）并包含 `UNKNOWN_PROP`（warning）、`MISSING_REQUIRED_PROP`（排除 `children`/`ref`/`key`/`...props`/`on*`，有 spread 时跳过）、`CONTROLLED_UNCONTROLLED_CONFLICT`（`value`/`defaultValue`、`open`/`defaultOpen`、`checked`/`defaultChecked` 同时显式传入）；`INVALID_COMPOSITION` 按组件源码 `must be used inside` context 约束检查 `Radio.Item`、`SplitPanel.*`、`Dialog.*`、`DropdownMenu.*`、`Accordion.*` 等部件的必需祖先 Root/Group/Provider（Fragment、条件渲染与 `.map` 回调内保持外层祖先栈）。静态审计按 JSX 词法祖先栈工作，把子部件拆到独立辅助函数再回调渲染的写法超出词法栈边界；别名标签与 `<UI.Button>` 命名空间标签不做跨名映射。

## Registry Block 安装与升级

Registry Block 通过 `pnpm wii`（`scripts/wii-cli.mjs`）安装与升级。`--target <dir>` 指定消费端目标根目录（默认 `process.cwd()`），目标文件写入 `resolve(targetBase, file.target)` 并校验必须位于该目录内。

- 安装：`pnpm wii add <block> [--target <dir>] [--dry-run] [--json] [--force]`。默认不覆盖已存在文件（冲突退出码 1）；`--dry-run` 只输出计划（action 为 `create`/`conflict`/`overwrite`）而不写目标文件、锁或基线，退出码 0。实际安装会从 `targetBase` 向上查找最近的 `package.json`，检查 `dependencies`/`devDependencies`/`peerDependencies` 是否声明了条目 `dependencies`（任意版本范围含 `workspace:*`、`file:` 均算已声明）；未声明或未找到 `package.json` 时给出 `warnings` 与警告提示但不阻断安装，同时原样返回 `styleImports`。
- 锁文件与基线：每次实际 `add` 或成功 `update` 后原子更新 `<targetBase>/.wii/registry-lock.json`（`schemaVersion: 1`，记录每个 block 的 `version` 与各 `file.target` 的上游 sha256，无时间戳）与 `<targetBase>/.wii/registry-base/<block>/<file.target>` 上游原文快照（作为下次三方合并的 `base`）。
- 升级：`pnpm wii update <block> [--target <dir>] [--dry-run] [--json] [--force]` 以基线快照（`base`）、本地文件（`local`）、仓库最新源文件（`upstream`）做三方合并，两侧均改时调用系统 `git merge-file`。所有文件先在内存预计算，仅当没有任何文件冲突或缺基线时才统一落盘；`action` 包括 `up-to-date`（本地已等于上游）、`up-to-date-local`（上游未变、完整保留本地修改）、`updated`（本地未改、直接更新为上游）、`merged`（干净合并保留双方修改）、`conflict`（冲突，默认不写目标与锁/基线，JSON `preview` 提供带冲突标记的预览）、`needs-baseline`（无基线快照无法安全合并）与 `forced`（`--force` 用上游覆盖并刷新锁/基线）。非 dry-run 遇冲突或 `needs-baseline` 整次不写文件并以退出码 1 结束；`--dry-run` 始终退出 0 且不写盘（block 不存在或路径非法除外，退出码非零）。无基线且本地与上游不一致时默认拒绝覆盖，需先重新用带基线记录的 `add` 建立基线或显式 `--force` 覆盖。
- 机器可读输出：`add --json` 与 `update --json` 的 stdout 只输出 JSON（`add` 含 `version`/`dependencies`/`styleImports`/`files`/`warnings`；`update` 含 `files[].action`/`conflictCount`/`preview`、数字 `conflicts` 与 `warnings`）。人类可读的 `Added ...` 行（在 `--json` 时）、警告与冲突恢复建议输出到 stderr。

## API 兼容性门禁

`pnpm check:api`（`scripts/check-api-compat.mjs`）将当前生成的 API Manifest 与已提交的 `scripts/api-baseline.json` 比对。属性删除、可选变必填、类型收窄（忽略可选属性 `undefined` 表述差异）、枚举可选值删除、新增必填属性、部件或组件删除属于破坏性变更并以退出码 1 阻断门禁；默认值变化与主调参成员变化列为警告；新增可选属性、部件或组件属于非破坏性新增。完成迁移说明并确认变更后运行 `node scripts/check-api-compat.mjs --update-baseline` 更新基线。
