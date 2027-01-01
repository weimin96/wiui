# AI 工作台与媒体组件

继续从 Unsloth Studio 等现代 AI 桌面产品中提炼可复用模式，补齐 AI 输入、对话展示、应用侧边栏、图片流与音频播放器。组件为 Wii UI 自有实现，示例里的图片与音频都在浏览器本地生成（内联 SVG 与合成 WAV），不请求外部资源，也不复制上游品牌素材。

## 组件

### PromptComposer（AI 输入框）

对应 AI 工作台中“一个大输入区 + 底部工具栏”的交互模型：

- 自增高多行输入，Enter 发送、Shift+Enter 换行，严格跳过中文输入法组合态；流式生成时发送按钮切换为停止生成，并保留草稿。
- 附件以胶囊芯片展示，支持图片缩略图、文件名与逐项移除；宿主通过 `onAttach` 决定上传流程。
- 工具开关（联网搜索、工具调用、技能等）为可切换胶囊，带 `aria-pressed` 与激活态；模型下拉复用 `DropdownMenu`，选项可带说明与图标。
- 可选语音听写状态：麦克风按钮切换 `voiceActive`，输入区显示正在听写的动态指示；减少动效下指示条静止。
- 布局在窄屏自动换行，所有图标操作具备可访问名称和 32px 以上的点击区域。

### ChatTurn（AI 对话轮次）

- 助手消息：头像、名称、元信息、流式状态标签与内容区；支持富文本子节点（段落、列表、行内代码与代码块样式）。
- 操作区：复制（短暂显示已复制）、重新生成、有帮助/没有帮助（`aria-pressed` 反馈）、朗读，以及宿主自定义 `actions` 插槽；流式生成期间隐藏操作区，避免误操作。
- 用户消息：右对齐气泡、时间元信息与图片/文件附件缩略。
- 错误状态：保留上下文、展示 `role="alert"` 错误条与原位重试按钮；系统消息以居中胶囊展示。
- 减少动效下关闭流式光标与状态点动画。

### SidebarNav（应用侧边栏）

- 品牌区 + 主操作（如“新建对话”）+ 分组导航（当前项、角标、链接/按钮混合、禁用项）+ 最近会话 + 底部用户区插槽。
- 支持受控/非受控折叠为 64px 图标栏，折叠时保留 `aria-label` 与 `title`，主操作和导航居中显示；展开/收起按钮提供 `aria-expanded` 与明确名称。
- 项目激活态使用 `aria-current="page"`；链接带 `href` 时保留原生语义，`onSelect` 可拦截为本地路由切换。
- 宽屏与窄屏均可自适应，面板高度由宿主决定，分组区域在内部滚动。

### ImageGallery（图片流画廊）

- CSS 多列瀑布流，桌面列数可配，窄屏自动降至 2 列与 1 列；图片懒加载并按宽高比预留空间，避免布局抖动。
- 悬停或键盘聚焦时显示底部渐变标题，触屏默认可见；悬停轻微放大图片，减少动效下取消。
- 内置生成中骨架占位（旋转指示 + 扫光）与加载失败占位；真实 `<img>` 加载失败时自动切换为失败状态。
- 点击图片打开复用 `Dialog` 的深色大图预览：关闭按钮、上一张/下一张、计数、标题、左右方向键循环切换（即使焦点尚未落入预览也可工作）、Esc 关闭并把焦点归还到触发的缩略图。
- 预览只纳入已就绪的图片，生成中与失败的占位不会进入可切换序列。

### AudioPlayer（音频播放器）

- 原生 `<audio>` 实际播放，支持播放/暂停、拖动或键盘调整进度、循环切换倍速（默认 1× / 1.25× / 1.5× / 2×）。
- 波形由 `peaks` 或对传入波峰插值生成，未提供时使用确定性装饰波形；已播放部分使用主色，进度条底层为覆盖全宽的 `input[type=range]`，具备可访问名称与时间说明。
- 支持已知时长回退、元数据加载后更新时长、播放失败与加载失败的 `role="alert"` 提示及“重新加载”恢复。
- 默认展示时间与倍速；减少动效下关闭过渡与动画。

## 示例与注册

五个组件按功能归类：`PromptComposer`、`ChatTurn` 属于 **AI 交互**；`SidebarNav` 属于 **导航组件**；`ImageGallery` 与 `AudioPlayer` 属于 **数据展示**。目录总数 127，均有中文显示名。示例在 [demos-media-ai.tsx](../apps/playground/src/browser/demos-media-ai.tsx)，样式在 [ai-media.css](../packages/ui/styles/ai-media.css)。示例内的六张抽象图由内联 SVG 生成，音频由纯 PCM 合成 WAV 并在本地播放；不随包发布任何演示素材。

## 消息回放

`createAIStore` / `reduceAIEvent` / `reduceAIEvents` 按因果序号（`seq`）而非到达顺序收敛同一消息状态。对同一 `runId`（及未指定 `runId`）内的一组事件，任意到达排列得到相同的公开消息字段，`reduceAIEvents(state, events)` 与逐条 `reduceAIEvent` 结果一致。

- **有效序号窗口**：公开片段使用非负整数序号。存在 `message.start` 时片段需满足 `seq > startSeq`，无 `start` 时首个有效序号为 0；存在终态时片段还需满足 `seq < terminalSeq`。未压缩时 `chunks` 按 `seq` 升序排列，`content` 由窗口内片段按序拼接。`message.start` 迟到会重新裁剪 `<= startSeq` 的片段；`seq` 落在当前有效窗口内但晚到的片段属于合法补发，会被正确插入（包括 `done` 之后补齐窗口内缺口）。超出窗口的片段（如 `seq >= terminalSeq`）不进入正文。
- **终态与权威快照**：`status`、`terminalSeq` 与 `hasAuthoritativeFinalText` 由最高优先级的终态事件决定。先比 `seq`：高 seq `done` 可覆盖更早的 `stop`，低 seq 的迟到 `stop` 不会把更高 seq 的 `done` 退回 `stopped`。同 `seq` 时 `stop` 优先于 `done`；同 `seq` 同为 `done` 时带 `finalText` 的优于不带 `finalText` 的，仍并列则按较小的 `finalText` / `eventId` 字典序确定。当前最高终态为带 `finalText` 的 `done` 时，`finalText` 作为权威快照直接作为 `content` 且 `chunks` 为 `[]`（`hasAuthoritativeFinalText = true`），优先于片段拼接；更高 seq 的不带 `finalText` 的 `done` 可覆盖它并恢复按窗口片段拼接。`lastSeq` 为当前有效窗口内最高片段序号（无片段时为 `-Infinity`）。
- **去重、同序号冲突与压缩**：`eventId` 按会话隔离去重（事件携带 `runId` 时同时按 `runId` 区分，跨会话同名 `eventId` 不冲突），重复 `eventId` 幂等忽略。不同 `eventId` 的公开 `delta` 在同一 `seq` 给出不同文本时，按 `eventId` 字典序（再按文本字典序）小者胜出；`visibility: 'private_reasoning'` 始终不进入公开正文。`compactCompleteMessage` 兼容行为保留：当 `status === 'completed'` 且 `chunks` 恰好从 `startSeq === undefined ? 0 : startSeq + 1` 连续覆盖到 `terminalSeq - 1` 时，`chunks` 清空为 `[]`，`content` 保留完整拼接文本。
- **`runId` 与 `runGeneration` 执行代次**：`AIEvent` 与 `AIMessage` 支持可选 `runId`；`message.start` 与 `AIMessage` 额外支持可选 `runGeneration?: number`（非负整数，由宿主在每次真实重执行时递增）。消息首见非空 `runId` 时绑定该代次；已绑定后，未携带 `runId` 或 `runId` 相同的事件在当前代次处理，携带其他非空 `runId` 的非 `message.start` 事件视为旧代次/跨代次混入而忽略负载（其去重键仍记录）。携带不同非空 `runId` 的 `message.start` 开启新代次时，会同时重置片段索引、`startSeq`、终态、正文、`toolCalls`、`approvals` 与 `citations`，旧执行的审批/工具/引用记录不会进入新消息。一旦消息绑定 `runGeneration`，`message.start` 只有携带更大代次且带唯一 `runId` 才能开启新执行；较小代次、同代次却切换 `runId`、以及绑定代次后缺少代次并试图切换 `runId` 的迟到 `start` 均被忽略并记为 `stale-run-start`。未提供 `runGeneration` 时保留不同 `runId` 开启新代次的兼容合同；已被新代次取代的 `runId` 再次发送迟到 `start`（即使 eventId 不同）也会被拒绝并记为 `stale-run-start`，但从未见过的旧代次 `start` 仍需 `runGeneration` 区分。生产接入建议同时提供唯一 `runId` 与递增 `runGeneration`；新代次的每个事件仍应携带当前 `runId`。- **纯诊断接口**：`getAIEventDiagnostics(events)`（别名 `validateAIEventSequence`）不修改输入，返回 `AIEventDiagnostic[]`（空数组表示无异常）。每条诊断含 `code`、`category`、`severity`、`sessionId`、`messageId`、`eventId`、`seq`、`detail` 与可选 `runId`，通过 `category` 区分：`stale` 为过期/无效事件（`late-delta-after-terminal`、`delta-out-of-window`、`cross-run-event`、`stale-run-start`、`stale-terminal`、`duplicate-event`），不进入有效正文或更高终态；`backfill`（`out-of-order-delta`，`severity: 'info'`）为有效窗口内的晚到/乱序片段，属于合法补发并已生效；`anomaly`（`delta-before-start`、`chunk-seq-conflict`）为可恢复协议异常。诊断只用于观测排查，reducer 对可恢复事件保持稳定收敛。
- **性能与状态兼容**：`seenEvents` 始终是原生 `Set` 并兼容 `structuredClone`。reducer 内部用持久化索引与批内瞬态更新去重，避免单条事件整表复制 `seenEvents`；`seenEvents` 在首次读取（或 `structuredClone`、展开读取）时惰性物化并缓存为原生 Set，不做窗口淘汰，避免重复 `eventId` 再次生效。长输出建议按帧调用 `reduceAIEvents` 批处理增量事件。

## AI Conversation Runtime（真实流式接入与虚拟化消息列表）

基础 UI 不内置任何模型厂商 SDK，也不假设 OpenAI 等私有协议。运行时只要求宿主提供一个 `transport` 函数（或使用基于标准 `fetch` 的 `createFetchStreamTransport`），把服务端返回的字节流解析为 SSE 帧并映射为协议 `AIEvent`（`message.start`、`message.delta`、`message.done`、`message.stop`、`tool.update`、`citation.add`、`approval.update`、`connection.state`）。

### 传输与 wire 约定

- 默认 `mapStreamData` 约定 SSE `data:` 负载为单个 `AIEvent` JSON、`AIEvent[]` JSON 数组，或 `{ "events": AIEvent[] }`；`data: [DONE]` 作为流结束哨兵。非协议 JSON 帧或结构缺 `type`/`eventId` 的条目通过 `onDiagnostic` 报告并跳过该帧，不中断整个流。宿主对接自定义模型网关时用 `mapStreamData(data, context)` 显式转换成协议 `AIEvent`，转换在库外完成。
- `createFetchStreamTransport` 默认发送 `POST` JSON（`Content-Type: application/json`），body 包含 `{ sessionId, messageId, runId, runGeneration, attempt, payload, resume }`；非 2xx 响应抛出 `name === 'AIStreamHTTPError'` 并带数值 `status` 的错误。自定义鉴权 header 或请求体通过 `headers` / `buildBody` 传入，跨域 SSE 由服务端设置 CORS 与 `Cache-Control: no-cache`。
- SSE 解码器处理跨 TCP 包切开的 UTF-8 多字节字符（中文/emoji）、CRLF/LF/CR 换行、多行 `data:` 合并与 `:` 心跳注释忽略；服务端 `id:` 字段被追踪为断线游标 `lastEventId`。

### 代次、批处理、重试与停止语义

- **新代次隔离**：每次 `start` 为会话递增 `runGeneration`，遵循协议 R60 的代次绑定规则；重新生成同一 `messageId` 时旧代次迟到的 `start`、delta、工具调用、审批与引用被拒绝。同一会话启动新 `messageId` 的流前会先终止并结束旧的未完成流式消息，避免旧消息永久停在 `streaming`。
- **批处理合帧**：delta 事件先入队，经可注入 `scheduler`（默认宏任务/setTimeout 0）合并成一次 `reduceAIEvents` 批量归约，N 个增量只触发一次 React 订阅通知；流结束、重试前或调用 `flush()` 时立即同步冲刷剩余批次。
- **断线重试与游标**：网络错误、HTTP `5xx` 与 `429` 按有界指数退避重试（默认最多 `2` 次），其他 `4xx` 立即失败。第 `attempt > 1` 次调用向 `transport` 传入 `resume: { lastEventId, lastSeq }`，重放事件依赖协议 `eventId` 去重保证正文不重复；重试期间会话连接状态为 `reconnecting`，恢复后为 `connected`。
- **停止与正常收尾**：`stop` 先同步冲刷已收到的合法片段，再派发 `message.stop` 使消息进入 `'stopped'` 终态，随后 abort 底层 fetch 与退避定时器；即使宿主 transport 忽略 `AbortSignal` 继续吐数据，也会被 token/active 守卫直接丢弃。服务端流正常 EOF 或收到 `[DONE]` 但未发终态时，运行时自动补发一次 `message.done`（若已是完成/停止终态则不重复发），保证消息不会永久停留在 `streaming`。
- **不可恢复失败**：协议 `AIEvent` 无 `message.error` 变体，运行时对彻底失败的流先保留已收正文，记录 `errors[sessionId]`，将连接状态置为 `'disconnected'` 并发送 `message.stop` 使消息进入明确的 `'stopped'` 终态而非假完成；宿主 UI 可通过 `error` 展示失败原因与重试按钮。重试操作由宿主重新调用 `start({ messageId: 同一消息或新消息 })` 发起新代次。

### React 接入与虚拟化渲染

`useAIConversation` 基于 `useSyncExternalStore` 订阅运行时快照，返回 `{ state, session, messages, connection, error, activeRun, start, stop, flush }`；组件卸载自动 `dispose` 全部流、定时器与订阅。渲染层将 `messages` 映射为带稳定 `key` 的 `<ChatMessage>` 放进 `<ChatTranscript>`（子项超过 60 自动虚拟化），流式正文增量只改变最后一条消息属性而不把上千条历史消息重建出 DOM；`ChatTranscript` 的跟随底部与上滚冻结行为与本运行时的增量到达协同工作。真机跨浏览器验证覆盖本机 Node `http` SSE 服务器的多字节 TCP 分片、断线 `socket.destroy()` 后带游标重连、主动 `stop` 中止连接及停止后正文零增长。
