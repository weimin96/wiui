import { useEffect, useState } from 'react'
import {
  AgentGraph,
  AgentTimeline,
  ApprovalCard,
  ApprovalQueue,
  ArtifactPanel,
  ArtifactViewer,
  Button,
  ChangeReview,
  ChatComposer,
  ChatMessage,
  Citation,
  CodeBlock,
  ContextInspector,
  ConversationList,
  ConversationTree,
  CostBreakdown,
  FileAttachment,
  PromptEditor,
  ReasoningPanel,
  RunInspector,
  RunReplay,
  SourcePreview,
  StreamingText,
  TaskProgress,
  TokenUsage,
  ToolCall,
  ToolCallTree,
  ToolResult,
  type AICitation,
  type AIApprovalRecord,
  type AIToolCallRecord,
  type AIToolStatus,
  type ChangeReviewItem,
  type ConversationItem,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

/* ---------- ChatComposer ---------- */

const DEMO_MODELS = [
  { id: 'wii-pro', label: 'Wii Pro', badge: '推理' },
  { id: 'wii-flash', label: 'Wii Flash', badge: '极速' },
  { id: 'wii-code', label: 'Wii Coder' },
]

const DEMO_MODES = [
  { id: 'deep-think', label: '深度思考' },
  { id: 'web-search', label: '联网搜索' },
  { id: 'kb', label: '知识库' },
]

const DEMO_SLASH_COMMANDS = [
  { id: 'summarize', command: '/summarize', label: '总结要点', description: '提炼核心结论', template: '/summarize 请总结以下内容的核心结论：' },
  { id: 'review', command: '/review', label: '代码审查', description: '检查性能与无障碍', template: '/review 请从无障碍与性能角度审查：' },
  { id: 'translate', command: '/translate', label: '中英互译', description: '保持技术术语准确', template: '/translate 请翻译为英文：' },
]

function ChatComposerDemo({ variant }: { variant: string }) {
  const [value, setValue] = useState('')
  const [events, setEvents] = useState<string[]>([])
  const [streaming, setStreaming] = useState(variant === 'streaming')
  const [voiceActive, setVoiceActive] = useState(false)
  const [quote, setQuote] = useState<string | undefined>(
    variant === 'streaming' ? undefined : 'packages/ui/src/components/chat.tsx: 支持拖拽附件与斜杠指令',
  )

  return (
    <div className="browser-demo-stack browser-demo-wide">
      <ChatComposer
        key={variant}
        value={value}
        onChange={setValue}
        streaming={streaming}
        models={DEMO_MODELS}
        defaultModelId="wii-pro"
        modes={DEMO_MODES}
        defaultActiveModes={['deep-think']}
        slashCommands={DEMO_SLASH_COMMANDS}
        suggestions={['帮我设计可回滚发布方案', '审查这段 React 19 代码', '对比 DataTable 与 VirtualList']}
        quotedText={quote}
        onClearQuote={() => setQuote(undefined)}
        showVoice
        voiceActive={voiceActive}
        onVoiceToggle={() => setVoiceActive(v => !v)}
        maxLength={2000}
        onSend={({ text, modelId, activeModes }) => {
          if (!text.trim()) return
          const meta = [modelId, activeModes?.join('+')].filter(Boolean).join(' · ')
          setEvents(prev => [`已发送（${meta || '默认'}）：${text}`, ...prev].slice(0, 3))
          setValue('')
        }}
        onStop={() => {
          setStreaming(false)
          setEvents(prev => ['已停止生成', ...prev].slice(0, 3))
        }}
      />
      <div className="browser-demo-row">
        <Button size="xs" variant="outline" onClick={() => setStreaming(v => !v)}>
          {streaming ? '切到可发送' : '切换到生成中'}
        </Button>
        {!quote && (
          <Button size="xs" variant="ghost" onClick={() => setQuote('docs/release.md: 离线回退演练规范')}>
            恢复引用上下文
          </Button>
        )}
      </div>
      {events.length > 0 && (
        <span className="browser-demo-feedback" aria-live="polite">
          {events.join(' · ')}
        </span>
      )}
    </div>
  )
}

/* ---------- ChatMessage ---------- */

const ASSISTANT_FULL_TEXT = '已整理三步发布流程：先构建产物，再执行灰度校验，最后切换流量。'

function ChatMessageDemo({ variant }: { variant: string }) {
  const [streaming, setStreaming] = useState(false)
  const [stoppedByUser, setStoppedByUser] = useState(false)
  const [length, setLength] = useState(ASSISTANT_FULL_TEXT.length)
  const stopped = variant === 'stopped' || stoppedByUser

  useEffect(() => {
    if (!streaming || variant !== 'assistant') return
    const timer = window.setInterval(() => {
      setLength(prev => {
        if (prev >= ASSISTANT_FULL_TEXT.length) {
          setStreaming(false)
          return ASSISTANT_FULL_TEXT.length
        }
        return prev + 1
      })
    }, 55)
    return () => window.clearInterval(timer)
  }, [streaming, variant])

  const content =
    variant === 'user'
      ? '请把发布流程拆成可回滚的步骤。'
      : variant === 'stopped'
        ? ASSISTANT_FULL_TEXT.slice(0, 18)
        : ASSISTANT_FULL_TEXT.slice(0, length)

  return (
    <div className="browser-demo-stack browser-demo-wide">
      <ChatMessage
        role={variant === 'user' ? 'user' : 'assistant'}
        content={content}
        streaming={streaming && variant === 'assistant'}
        stopped={stopped}
      >
        {variant === 'assistant' && !streaming && length === ASSISTANT_FULL_TEXT.length && (
          <Citation
            citations={[{ id: 'c1', title: '分发与回退规范', source: 'docs/release.md' }]}
          />
        )}
      </ChatMessage>
      {variant === 'assistant' && (
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            if (streaming) {
              setStreaming(false)
              setStoppedByUser(true)
            } else {
              setStoppedByUser(false)
              setLength(0)
              setStreaming(true)
            }
          }}
        >
          {streaming ? '停止流式' : '模拟流式输出'}
        </Button>
      )}
    </div>
  )
}

/* ---------- StreamingText ---------- */

const STREAMING_SAMPLE = '正在生成发布检查清单：1. 核对类型与目录导出；2. 验证 WCAG 对比度；3. 执行离线回退演练。'

function StreamingTextDemo({ variant }: { variant: string }) {
  const [streaming, setStreaming] = useState(variant === 'streaming')
  const [stopped, setStopped] = useState(variant === 'stopped')
  const [length, setLength] = useState(variant === 'streaming' ? 10 : STREAMING_SAMPLE.length)

  useEffect(() => {
    if (!streaming) return
    const timer = window.setInterval(() => {
      setLength(prev => {
        if (prev >= STREAMING_SAMPLE.length) {
          setStreaming(false)
          return STREAMING_SAMPLE.length
        }
        return prev + 1
      })
    }, 55)
    return () => window.clearInterval(timer)
  }, [streaming])

  return (
    <div className="browser-demo-stack">
      <StreamingText text={STREAMING_SAMPLE.slice(0, length)} streaming={streaming} stopped={stopped} />
      <div className="browser-demo-row">
        <Button
          size="xs"
          variant="primary"
          onClick={() => {
            setStopped(false)
            setLength(0)
            setStreaming(true)
          }}
        >
          重新生成
        </Button>
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            setStreaming(false)
            setStopped(true)
          }}
        >
          停止
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={() => {
            setStreaming(false)
            setStopped(false)
            setLength(STREAMING_SAMPLE.length)
          }}
        >
          标记完成
        </Button>
      </div>
    </div>
  )
}

/* ---------- ReasoningPanel ---------- */

function ReasoningPanelDemo({ variant }: { variant: string }) {
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <ReasoningPanel
        key={variant}
        summary="执行摘要"
        durationMs={1240}
        defaultOpen={variant === 'open'}
        content="已完成公开步骤摘要：读取配置、校验类型签名、运行目标测试。未展示模型内部推理内容。"
      />
    </div>
  )
}

/* ---------- ToolCall ---------- */

function ToolCallDemo({ variant }: { variant: string }) {
  const [status, setStatus] = useState<AIToolStatus>(variant === 'failed' ? 'failed' : 'completed')
  const record: AIToolCallRecord = {
    id: 'tool-1',
    name: 'validate_release',
    status,
    safeArgs: { env: 'staging', target: 'web-console' },
    summary: status === 'completed' ? '配置与产物校验通过' : undefined,
    error: status === 'failed' ? '目标环境未配置发布密钥' : undefined,
  }
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <ToolCall tool={record} />
      <div className="browser-demo-row">
        <Button size="xs" variant="outline" onClick={() => setStatus(status === 'completed' ? 'failed' : 'completed')}>
          {status === 'completed' ? '模拟失败' : '重试并完成'}
        </Button>
      </div>
    </div>
  )
}

/* ---------- ToolResult ---------- */

function ToolResultDemo({ variant }: { variant: string }) {
  return (
    <div className="browser-demo-stack browser-demo-wide">
      {variant === 'error' ? (
        <ToolResult
          name="search_docs"
          status="failed"
          durationMs={812}
          error="索引暂时不可用，请稍后重试。"
        />
      ) : (
        <ToolResult
          name="search_docs"
          status="completed"
          durationMs={438}
          output={'3 条匹配结果\n- 分发与回退规范\n- 灰度发布清单\n- 环境变量约定'}
        />
      )}
    </div>
  )
}

/* ---------- AgentTimeline ---------- */

function AgentTimelineDemo({ variant }: { variant: string }) {
  const steps =
    variant === 'running'
      ? [
          { id: 's1', title: '读取需求与约束', status: 'completed' as const, detail: '已确认目标目录与验证命令' },
          { id: 's2', title: '修改组件实现', status: 'running' as const, detail: '正在写入样式与状态逻辑' },
          { id: 's3', title: '运行浏览器验收', status: 'pending' as const },
        ]
      : [
          { id: 's1', title: '读取需求与约束', status: 'completed' as const, detail: '已确认目标目录与验证命令' },
          { id: 's2', title: '修改组件实现', status: 'completed' as const, detail: '4 个文件已更新' },
          { id: 's3', title: '运行浏览器验收', status: 'completed' as const, detail: '桌面与窄屏路径通过' },
        ]
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <AgentTimeline steps={steps} />
    </div>
  )
}

/* ---------- TaskProgress ---------- */

function TaskProgressDemo({ variant }: { variant: string }) {
  const [completed, setCompleted] = useState(variant === 'failed' ? 3 : 2)
  const [failed, setFailed] = useState(variant === 'failed')
  const total = 5
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <TaskProgress
        title="索引工作区文件"
        completed={completed}
        total={total}
        status={failed ? 'failed' : completed >= total ? 'completed' : 'running'}
        onCancel={() => setFailed(true)}
        onRetry={() => {
          setFailed(false)
          setCompleted(0)
        }}
      />
      <div className="browser-demo-row">
        <Button
          size="xs"
          variant="outline"
          disabled={failed || completed >= total}
          onClick={() => setCompleted(value => Math.min(total, value + 1))}
        >
          完成下一批
        </Button>
        <Button size="xs" variant="ghost" onClick={() => { setFailed(false); setCompleted(2) }}>
          重置
        </Button>
      </div>
    </div>
  )
}

/* ---------- Citation ---------- */

function CitationDemo({ variant }: { variant: string }) {
  const [selected, setSelected] = useState('尚未选择引用')
  const citations: AICitation[] = [
    { id: 'c1', title: '分发与回退规范', source: 'docs/release.md' },
    { id: 'c2', title: '组件接口约定', source: 'docs/component-api.md' },
  ]
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <Citation
        citations={variant === 'single' ? citations.slice(0, 1) : citations}
        onSelect={citation => setSelected(`已定位：${citation.title}`)}
      />
      <span className="browser-demo-feedback" aria-live="polite">{selected}</span>
    </div>
  )
}

/* ---------- SourcePreview ---------- */

function SourcePreviewDemo({ variant }: { variant: string }) {
  const [opened, setOpened] = useState('')
  const citation: AICitation = {
    id: 'src-1',
    title: '分发与回退规范',
    source: 'docs/release.md',
    excerpt: variant === 'excerpt' ? '阶段勾选代表交付物通过对应验证，不能替代单组件成熟度。' : undefined,
  }
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <SourcePreview citation={citation} onOpen={item => setOpened(`已打开 ${item.source}`)} />
      {opened && <span className="browser-demo-feedback">{opened}</span>}
    </div>
  )
}

/* ---------- FileAttachment ---------- */

function FileAttachmentDemo({ variant }: { variant: string }) {
  const [status, setStatus] = useState<'ready' | 'uploading' | 'failed'>(
    variant === 'failed' ? 'failed' : variant === 'uploading' ? 'uploading' : 'ready',
  )
  const [removed, setRemoved] = useState(false)
  return (
    <div className="browser-demo-stack browser-demo-wide">
      {removed ? (
        <div className="browser-demo-row">
          <span className="browser-demo-feedback">附件已移除</span>
          <Button size="xs" variant="outline" onClick={() => { setRemoved(false); setStatus('ready') }}>
            恢复附件
          </Button>
        </div>
      ) : (
        <FileAttachment
          name="发布检查清单.md"
          sizeLabel="18 KB"
          status={status}
          error={status === 'failed' ? '上传中断，可重试' : undefined}
          onRetry={() => setStatus('ready')}
          onRemove={() => setRemoved(true)}
        />
      )}
    </div>
  )
}

/* ---------- TokenUsage ---------- */

function TokenUsageDemo({ variant }: { variant: string }) {
  const [used, setUsed] = useState(variant === 'quota' ? 9200 : 3200)
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <TokenUsage promptTokens={used} completionTokens={Math.round(used * 0.28)} limit={variant === 'quota' ? 12800 : 32000} />
      <Button size="xs" variant="outline" onClick={() => setUsed(value => Math.min(12000, value + 1200))}>
        增加一次调用
      </Button>
    </div>
  )
}

/* ---------- CodeBlock ---------- */

function CodeBlockDemo({ variant }: { variant: string }) {
  const code =
    variant === 'tsx'
      ? `import { Button, Dialog } from '@weimin96/wiui'\n\nexport function Example() {\n  return (\n    <Dialog.Root>\n      <Dialog.Trigger><Button>打开</Button></Dialog.Trigger>\n      <Dialog.Content><Dialog.Title>示例弹窗</Dialog.Title></Dialog.Content>\n    </Dialog.Root>\n  )\n}`
      : `interface ReleaseConfig {\n  env: 'staging' | 'production'\n  retries: number\n}\n\nconst config: ReleaseConfig = {\n  env: 'staging',\n  retries: 3,\n}`
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <CodeBlock
        key={variant}
        code={code}
        language={variant === 'tsx' ? 'tsx' : 'ts'}
        filename={variant === 'tsx' ? 'Example.tsx' : 'release.ts'}
        showLineNumbers
      />
    </div>
  )
}

/* ---------- ArtifactPanel ---------- */

function ArtifactPanelDemo({ variant }: { variant: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <ArtifactPanel
        title="发布检查清单"
        typeLabel="Markdown"
        version={variant === 'versioned' ? 'v3' : undefined}
        actions={
          <Button size="xs" variant="outline" onClick={() => setCopied(true)}>
            {copied ? '已定位' : '定位原文'}
          </Button>
        }
      >
        <div className="browser-demo-form">
          <strong>发布前检查</strong>
          <span className="browser-demo-feedback">1. 确认工作区没有未保存修改</span>
          <span className="browser-demo-feedback">2. 运行类型检查与单元测试</span>
          <span className="browser-demo-feedback">3. 保存回退版本与验证记录</span>
        </div>
      </ArtifactPanel>
      {copied && <span className="browser-demo-feedback">已在产物面板中定位当前版本</span>}
    </div>
  )
}

/* ---------- ConversationList ---------- */

function ConversationListDemo({ variant }: { variant: string }) {
  const [items, setItems] = useState<ConversationItem[]>([
    { id: 'c1', title: '发布流程检查', updatedAt: '10:24', unreadCount: 2 },
    { id: 'c2', title: '组件接口讨论', updatedAt: '昨天' },
    { id: 'c3', title: '窄屏布局问题', updatedAt: '周一' },
  ])
  const [activeId, setActiveId] = useState('c1')
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <ConversationList
        items={items}
        activeId={activeId}
        onSelect={id => setActiveId(id)}
        onDelete={variant === 'deletable' ? id => setItems(prev => prev.filter(item => item.id !== id)) : undefined}
      />
      <span className="browser-demo-feedback" aria-live="polite">
        当前会话：{items.find(item => item.id === activeId)?.title ?? '未选择'}
      </span>
    </div>
  )
}

/* ---------- ApprovalCard ---------- */

function ApprovalCardDemo({ variant }: { variant: string }) {
  const [approval, setApproval] = useState<AIApprovalRecord>({
    id: 'approval-1',
    target: 'staging 发布工作区',
    impact: '切换灰度流量到新版本，可回滚到上一版本。',
    status: variant === 'approved' ? 'approved' : variant === 'denied' ? 'denied' : 'pending',
  })
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <ApprovalCard
        key={variant}
        approval={approval}
        onApprove={id => setApproval(prev => ({ ...prev, id, status: 'approved' }))}
        onDeny={id => setApproval(prev => ({ ...prev, id, status: 'denied' }))}
      />
      {approval.status !== 'pending' && (
        <span className="browser-demo-feedback" aria-live="polite">
          {approval.status === 'approved' ? '已批准执行' : '已拒绝执行'}
        </span>
      )}
    </div>
  )
}

export const aiDemos: DemoRegistry = {
  ChatComposer: {
    summary: '会话输入框，支持发送、停止流式输出与附件状态。',
    variants: [
      { id: 'idle', label: '可发送' },
      { id: 'streaming', label: '生成中' },
    ],
    render: variant => <ChatComposerDemo variant={variant} />,
    code: variant =>
      `import { useState } from 'react'\nimport { ChatComposer } from '@weimin96/wiui'\n\nconst models = [\n  { id: 'wii-pro', label: 'Wii Pro' },\n  { id: 'wii-flash', label: 'Wii Flash' },\n]\nconst modes = [\n  { id: 'deep-think', label: '深度思考' },\n  { id: 'web-search', label: '联网搜索' },\n]\nconst slashCommands = [\n  { id: 'summarize', command: '/summarize', label: '总结要点', template: '/summarize ' },\n]\n\nexport function ChatComposerExample() {\n  const [value, setValue] = useState('')\n  const [streaming, setStreaming] = useState(${variant === 'streaming'})\n  const [quote, setQuote] = useState<string | undefined>(${variant === 'streaming' ? 'undefined' : "'src/components/chat.tsx: 支持附件与斜杠指令'"})\n\n  return (\n    <ChatComposer\n      value={value}\n      onChange={setValue}\n      streaming={streaming}\n      models={models}\n      defaultModelId="wii-pro"\n      modes={modes}\n      defaultActiveModes={['deep-think']}\n      slashCommands={slashCommands}\n      accept="image/*"\n      quotedText={quote}\n      onClearQuote={() => setQuote(undefined)}\n      showVoice\n      maxLength={2000}\n      onSend={async ({ text, modelId, activeModes }) => {\n        // 替换为宿主发送接口；失败时抛出异常，ChatComposer 自动保留草稿\n        console.info('send', { text, modelId, activeModes })\n      }}\n      onStop={() => setStreaming(false)}\n    />\n  )\n}`,
  },
  ChatMessage: {
    summary: '按角色展示会话消息，区分流式、停止与附加引用。',
    variants: [
      { id: 'assistant', label: '助手消息' },
      { id: 'user', label: '用户消息' },
      { id: 'stopped', label: '停止输出' },
    ],
    render: variant => <ChatMessageDemo variant={variant} />,
    code: variant => `<ChatMessage\n  role="${variant === 'user' ? 'user' : 'assistant'}"\n  content="${variant === 'user' ? '请拆解发布步骤。' : '已整理三步发布流程。'}"\n  stopped={${variant === 'stopped' ? 'true' : 'false'}}\n/>`,
  },
  StreamingText: {
    summary: '流式文本展示，带活动光标与停止标记。',
    variants: [
      { id: 'streaming', label: '流式中' },
      { id: 'stopped', label: '已停止' },
      { id: 'done', label: '已完成' },
    ],
    render: variant => <StreamingTextDemo variant={variant} />,
    code: variant => `<StreamingText\n  text="正在生成发布检查清单…"\n  streaming={${variant === 'streaming' ? 'true' : 'false'}}\n  stopped={${variant === 'stopped' ? 'true' : 'false'}}\n/>`,
  },
  ReasoningPanel: {
    summary: '公开执行摘要与耗时，可展开查看允许展示的步骤说明。',
    variants: [
      { id: 'collapsed', label: '收起摘要' },
      { id: 'open', label: '展开摘要' },
    ],
    render: variant => <ReasoningPanelDemo variant={variant} />,
    code: variant => `<ReasoningPanel\n  summary="执行摘要"\n  durationMs={1240}\n  defaultOpen={${variant === 'open' ? 'true' : 'false'}}\n  content="读取配置、校验类型签名并运行目标测试。"\n/>`,
  },
  ToolCall: {
    summary: '工具调用状态与安全参数摘要，区分完成与失败。',
    variants: [
      { id: 'completed', label: '已完成' },
      { id: 'failed', label: '失败' },
    ],
    render: variant => <ToolCallDemo variant={variant} />,
    code: variant => `<ToolCall\n  tool={{\n    id: 'tool-1',\n    name: 'validate_release',\n    status: '${variant}',\n    safeArgs: { env: 'staging', target: 'web-console' },\n  }}\n/>`,
  },
  ToolResult: {
    summary: '工具执行的输出或失败原因，带耗时信息。',
    variants: [
      { id: 'success', label: '成功输出' },
      { id: 'error', label: '失败原因' },
    ],
    render: variant => <ToolResultDemo variant={variant} />,
    code: variant => `<ToolResult\n  name="search_docs"\n  status="${variant === 'error' ? 'failed' : 'completed'}"\n  durationMs={438}\n  ${variant === 'error' ? "error=\"索引暂时不可用，请稍后重试。\"" : "output=\"3 条匹配结果\""}\n/>`,
  },
  AgentTimeline: {
    summary: '按步骤展示代理执行进度与完成状态。',
    variants: [
      { id: 'running', label: '执行中' },
      { id: 'completed', label: '全部完成' },
    ],
    render: variant => <AgentTimelineDemo variant={variant} />,
    code: () => `<AgentTimeline\n  steps={[\n    { id: 's1', title: '读取需求', status: 'completed' },\n    { id: 's2', title: '修改实现', status: 'running' },\n    { id: 's3', title: '运行验收', status: 'pending' },\n  ]}\n/>`,
  },
  TaskProgress: {
    summary: '批量任务进度、取消与失败重试入口。',
    variants: [
      { id: 'running', label: '进行中' },
      { id: 'failed', label: '失败重试' },
    ],
    render: variant => <TaskProgressDemo variant={variant} />,
    code: () => `<TaskProgress\n  title="索引工作区文件"\n  completed={completed}\n  total={5}\n  status={status}\n  onCancel={cancel}\n  onRetry={retry}\n/>`,
  },
  Citation: {
    summary: '回答附带的来源引用标签，可触发定位。',
    variants: [
      { id: 'multi', label: '多条引用' },
      { id: 'single', label: '单条引用' },
    ],
    render: variant => <CitationDemo variant={variant} />,
    code: () => `<Citation\n  citations={[\n    { id: 'c1', title: '分发与回退规范', source: 'docs/release.md' },\n  ]}\n  onSelect={citation => openSource(citation)}\n/>`,
  },
  SourcePreview: {
    summary: '来源摘要卡片，支持查看摘录与打开原文。',
    variants: [
      { id: 'excerpt', label: '含摘录' },
      { id: 'minimal', label: '仅元数据' },
    ],
    render: variant => <SourcePreviewDemo variant={variant} />,
    code: () => `<SourcePreview\n  citation={{\n    id: 'src-1',\n    title: '分发与回退规范',\n    source: 'docs/release.md',\n    excerpt: '阶段勾选代表交付物通过对应验证。',\n  }}\n  onOpen={citation => openSource(citation)}\n/>`,
  },
  FileAttachment: {
    summary: '附件条目，覆盖就绪、上传中、失败重试与移除。',
    variants: [
      { id: 'ready', label: '已就绪' },
      { id: 'uploading', label: '上传中' },
      { id: 'failed', label: '失败重试' },
    ],
    render: variant => <FileAttachmentDemo variant={variant} />,
    code: () => `<FileAttachment\n  name="发布检查清单.md"\n  sizeLabel="18 KB"\n  status={status}\n  error={status === 'failed' ? '上传中断，可重试' : undefined}\n  onRetry={retryUpload}\n  onRemove={removeAttachment}\n/>`,
  },
  TokenUsage: {
    summary: '输入、输出与配额使用量，数字使用等宽排版。',
    variants: [
      { id: 'normal', label: '常规用量' },
      { id: 'quota', label: '接近配额' },
    ],
    render: variant => <TokenUsageDemo variant={variant} />,
    code: () => `<TokenUsage promptTokens={3200} completionTokens={896} limit={32000} />`,
  },
  CodeBlock: {
    summary: '带行号、自动换行与复制的代码区域。',
    variants: [
      { id: 'ts', label: 'TypeScript' },
      { id: 'tsx', label: 'TSX' },
    ],
    render: variant => <CodeBlockDemo variant={variant} />,
    code: () => `<CodeBlock\n  code={source}\n  language="tsx"\n  filename="Example.tsx"\n  showLineNumbers\n  onCopy={code => copied(code)}\n/>`,
  },
  ArtifactPanel: {
    summary: '内容产物面板，带类型、版本与操作区。',
    variants: [
      { id: 'default', label: '基础产物' },
      { id: 'versioned', label: '版本产物' },
    ],
    render: variant => <ArtifactPanelDemo variant={variant} />,
    code: () => `<ArtifactPanel\n  title="发布检查清单"\n  typeLabel="Markdown"\n  version="v3"\n  actions={<Button size="xs">定位原文</Button>}\n>\n  <Checklist />\n</ArtifactPanel>`,
  },
  ConversationList: {
    summary: '会话列表，支持当前会话、未读计数与删除。',
    variants: [
      { id: 'default', label: '默认列表' },
      { id: 'deletable', label: '可删除' },
    ],
    render: variant => <ConversationListDemo variant={variant} />,
    code: () => `<ConversationList\n  items={conversations}\n  activeId={activeId}\n  onSelect={setActiveId}\n  onDelete={removeConversation}\n/>`,
  },
  ApprovalCard: {
    summary: '高风险操作审批，展示对象、影响与批准/拒绝入口。',
    variants: [
      { id: 'pending', label: '等待审批' },
      { id: 'approved', label: '已批准' },
      { id: 'denied', label: '已拒绝' },
    ],
    render: variant => <ApprovalCardDemo variant={variant} />,
    code: () => `<ApprovalCard\n  approval={approval}\n  onApprove={id => updateApproval(id, 'approved')}\n  onDeny={id => updateApproval(id, 'denied')}\n/>`,
  },
  RunInspector: {
    summary: '查看 Agent 单次运行全过程的步骤耗时、Token 消耗与工具输入输出详情。',
    variants: [{ id: 'default', label: '执行过程检查' }],
    render: () => (
      <RunInspector
        title="Agent Run #108"
        totalTokens={2460}
        steps={[
          { id: 's1', title: '检索目标文件', kind: 'tool', status: 'completed', durationMs: 38, input: 'packages/ui/src/components/data-grid.tsx', output: '匹配 1 个文件' },
          { id: 's2', title: '执行单元测试', kind: 'tool', status: 'completed', durationMs: 412, output: '510 passed' },
        ]}
      />
    ),
    code: () => `<RunInspector title="Agent Run #108" steps={runSteps} totalTokens={2460} />`,
  },
  ChangeReview: {
    summary: '多文件 AI 代码变更审阅面板，支持逐文件 Diff 预览与单文件/批量接受拒绝。',
    variants: [{ id: 'default', label: '多文件审阅' }],
    render: () => <ChangeReviewDemo />,
    code: () => `<ChangeReview changes={changes} onDecision={handleDecision} onBatchDecision={handleBatch} />`,
  },
  ToolCallTree: {
    summary: '嵌套与并行 AI 工具调用树，支持一键展开/收起及取消运行中任务。',
    variants: [{ id: 'default', label: '嵌套并行调用' }],
    render: () => (
      <ToolCallTree
        title="Agent 工具调用树"
        nodes={[
          {
            id: 'root',
            name: 'analyze_repo',
            status: 'completed',
            durationMs: 185,
            children: [
              { id: 'c1', name: 'read_file', status: 'completed', durationMs: 28, parallel: true, summary: 'data-grid.tsx' },
              { id: 'c2', name: 'run_vitest', status: 'running', durationMs: 140, parallel: true, summary: '552 tests' },
            ],
          },
        ]}
      />
    ),
    code: () => `<ToolCallTree title="Agent 工具调用树" nodes={toolNodes} onCancelNode={cancelTool} />`,
  },
  ApprovalQueue: {
    summary: '批量风险审批队列，支持按风险等级过滤及多选批量批准/拒绝。',
    variants: [{ id: 'default', label: '批量审批' }],
    render: () => (
      <ApprovalQueue
        items={[
          { id: 'a1', title: '发布 npm 预览包', target: '@weimin96/wiui', impact: '触发 OIDC 自动发布', risk: 'high', status: 'pending', actor: 'ReleaseAgent' },
          { id: 'a2', title: '更新对比度基线', target: 'theme.css', impact: '同步 80 组色板', risk: 'low', status: 'pending', actor: 'DesignAgent' },
        ]}
      />
    ),
    code: () => `<ApprovalQueue items={approvalItems} onDecision={decide} onBatchDecision={decideBatch} />`,
  },
  ConversationTree: {
    summary: '可视化会话分支与版本树，高亮当前活跃路径并支持切换分支。',
    variants: [{ id: 'default', label: '多分支会话' }],
    render: () => (
      <ConversationTree
        activeNodeId="n3"
        nodes={[
          { id: 'n1', parentId: null, role: 'user', label: '优化 DataGrid 编辑身份' },
          { id: 'n2', parentId: 'n1', role: 'assistant', label: '方案 A：使用 rowId 映射' },
          { id: 'n3', parentId: 'n1', role: 'assistant', label: '方案 B：rowId + 冲突回调' },
        ]}
      />
    ),
    code: () => `<ConversationTree nodes={branchNodes} activeNodeId={activeId} onSelectNode={setActiveId} />`,
  },
  ContextInspector: {
    summary: 'AI 会话上下文与引用来源检查面板，支持按类型筛选、Token 预算统计与勾选控制。',
    variants: [{ id: 'default', label: '上下文配额' }],
    render: () => (
      <ContextInspector
        tokenLimit={16000}
        items={[
          { id: '1', label: 'data-grid.tsx', kind: 'file', tokens: 4200, source: 'packages/ui' },
          { id: '2', label: 'WiUI 设计规范', kind: 'memory', tokens: 1850, pinned: true },
          { id: '3', label: 'search_components', kind: 'tool', tokens: 640 },
        ]}
      />
    ),
    code: () => `<ContextInspector items={contextItems} tokenLimit={16000} onToggleInclude={toggleInclude} />`,
  },
  CostBreakdown: {
    summary: 'AI 执行步骤的 Token、缓存命中率、耗时与费用分解卡片。',
    variants: [{ id: 'default', label: '费用明细' }],
    render: () => (
      <CostBreakdown
        items={[
          { id: 'c1', label: '代码检索与规划', model: 'wii-pro', promptTokens: 4800, completionTokens: 920, cachedTokens: 2400, latencyMs: 410, costUsd: 0.024 },
          { id: 'c2', label: '补丁生成与校验', model: 'wii-flash', promptTokens: 2100, completionTokens: 640, cachedTokens: 1200, latencyMs: 190, costUsd: 0.006 },
        ]}
      />
    ),
    code: () => `<CostBreakdown items={costItems} currency="USD" />`,
  },
  ArtifactViewer: {
    summary: '多类型 AI 产物查看器，支持代码、JSON、表格与版本切换。',
    variants: [{ id: 'default', label: '版本产物' }],
    render: () => (
      <ArtifactViewer
        title="release-plan.json"
        kind="json"
        content='{"version":"1.0.0","stable":10}'
        versions={[
          { id: 'v1', label: 'v1', content: '{"version":"0.1.0-beta.0","stable":0}' },
          { id: 'v2', label: 'v2', content: '{"version":"1.0.0","stable":10}' },
        ]}
      />
    ),
    code: () => `<ArtifactViewer title="release-plan.json" kind="json" content={content} versions={versions} />`,
  },
  PromptEditor: {
    summary: '支持变量、文件与斜杠指令快捷插入及解析的 AI 提示词编辑器。',
    variants: [{ id: 'default', label: '结构化提示词' }],
    render: () => (
      <PromptEditor
        defaultValue="/review @data-grid.tsx {{scope}}"
        suggestions={[
          { id: 's1', kind: 'command', label: '/review', insertText: '/review' },
          { id: 's2', kind: 'file', label: '@data-grid.tsx', insertText: '@data-grid.tsx' },
          { id: 's3', kind: 'variable', label: '{{scope}}', insertText: '{{scope}}' },
        ]}
      />
    ),
    code: () => `<PromptEditor suggestions={suggestions} onSubmit={handleSubmit} />`,
  },
  AgentGraph: {
    summary: '多 Agent 任务依赖有向图，展示各节点运行状态与流转关系。',
    variants: [{ id: 'default', label: '协作拓扑' }],
    render: () => (
      <AgentGraph
        selectedNodeId="coder"
        nodes={[
          { id: 'planner', label: 'Planner', role: '架构规划', status: 'completed' },
          { id: 'coder', label: 'Coder', role: '代码实现', status: 'running' },
          { id: 'verifier', label: 'Verifier', role: '回归验证', status: 'idle' },
        ]}
        edges={[
          { id: 'e1', from: 'planner', to: 'coder', label: 'plan' },
          { id: 'e2', from: 'coder', to: 'verifier', label: 'patch' },
        ]}
      />
    ),
    code: () => `<AgentGraph nodes={nodes} edges={edges} onSelectNode={setSelected} />`,
  },
  RunReplay: {
    summary: 'Agent 执行历史回放器，支持时间轴拖动、播放暂停与帧详情检查。',
    variants: [{ id: 'default', label: '执行回放' }],
    render: () => (
      <RunReplay
        frames={[
          { id: 'f1', timestamp: '20:01:02', label: '分析变更范围', kind: 'message', summary: '识别 4 个目标文件' },
          { id: 'f2', timestamp: '20:01:08', label: '运行 Vitest', kind: 'tool', summary: '575 passed', payload: 'pnpm vitest run' },
        ]}
      />
    ),
    code: () => `<RunReplay frames={frames} />`,
  },
}

function ChangeReviewDemo() {
  const [changes, setChanges] = useState<ChangeReviewItem[]>([
    {
      id: 'c1',
      fileName: 'packages/ui/src/components/data-grid.tsx',
      summary: '修复编辑会话行身份映射',
      status: 'pending',
      before: 'row: pos.row',
      after: 'rowId: row.id',
    },
    {
      id: 'c2',
      fileName: 'packages/ui/src/components/form.tsx',
      summary: '刷新时保留脏字段',
      status: 'pending',
      before: 'reset(next)',
      after: 'reset(next, { keepDirtyValues: true })',
    },
  ])
  return (
    <ChangeReview
      changes={changes}
      onDecision={(id, decision) =>
        setChanges(prev => prev.map(item => (item.id === id ? { ...item, status: decision } : item)))
      }
      onBatchDecision={decision =>
        setChanges(prev => prev.map(item => (item.status === 'pending' ? { ...item, status: decision } : item)))
      }
    />
  )
}
