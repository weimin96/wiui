import { useRef, useState, type CSSProperties } from 'react'
import {
  AnimatedNumber,
  Button,
  MorphCard,
  Spotlight,
  TextEffect,
  type AIMessage,
  type TreeNode,
} from '@weimin96/wiui'
import { FileManager, type FileManagerRow } from '../../../../registry/blocks/FileManager.js'
import { ChatWorkspace } from '../../../../registry/blocks/ChatWorkspace.js'
import { SettingsPage } from '../../../../registry/blocks/SettingsPage.js'
import {
  Dashboard,
  type DashboardMetric,
  type DashboardTask,
} from '../../../../registry/blocks/Dashboard.js'
import { ApprovalCenter } from '../../../../registry/blocks/ApprovalCenter.js'
import { WorkbenchIDE } from '../../../../registry/blocks/WorkbenchIDE.js'
import { DataStudio } from '../../../../registry/blocks/DataStudio.js'
import { ProfessionalWorkspace } from '../../../../registry/blocks/ProfessionalWorkspace.js'
import type { DemoRegistry } from './types.js'

/* ---------- 共享布局 ---------- */

const stack: CSSProperties = {
  display: 'grid',
  gap: '12px',
  width: '100%',
  minWidth: 0,
}

const row: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  flexWrap: 'wrap',
}

const feedback: CSSProperties = {
  margin: 0,
  fontSize: '0.8125rem',
  lineHeight: 1.5,
  color: 'var(--wii-muted, #606a76)',
}

/* ---------- FileManager ---------- */

const SYNC_FILE_TREE: TreeNode[] = [
  {
    id: 'design',
    label: '设计稿',
    kind: 'folder',
    children: [
      { id: 'home', label: '首页.fig', kind: 'file' },
      { id: 'tokens', label: '色彩令牌.json', kind: 'file' },
    ],
  },
  {
    id: 'docs',
    label: '文档',
    kind: 'folder',
    children: [
      { id: 'changelog', label: '发布说明.md', kind: 'file' },
      { id: 'inventory', label: '组件清单.csv', kind: 'file' },
    ],
  },
]

const SYNC_FILE_ROWS: FileManagerRow[] = [
  { id: 'home', name: '首页.fig', status: '待同步' },
  { id: 'tokens', name: '色彩令牌.json', status: '已同步' },
  { id: 'inventory', name: '组件清单.csv', status: '冲突' },
  { id: 'changelog', name: '发布说明.md', status: '待同步' },
]

const ARCHIVE_FILE_TREE: TreeNode[] = [
  {
    id: 'archive',
    label: '归档',
    kind: 'folder',
    children: [
      {
        id: '2026-q3',
        label: '2026-Q3',
        kind: 'folder',
        children: [{ id: 'summary', label: '季度摘要.md', kind: 'file' }],
      },
      { id: 'snapshot', label: '设计令牌快照.json', kind: 'file' },
    ],
  },
]

const ARCHIVE_FILE_ROWS: FileManagerRow[] = [
  { id: 'summary', name: '季度摘要.md', status: '只读' },
  { id: 'snapshot', name: '设计令牌快照.json', status: '已归档' },
  { id: 'inventory', name: '组件清单.csv', status: '已归档' },
]

async function syncFileRows(ids: string[]) {
  await new Promise<void>(resolve => setTimeout(resolve, 320))
  return ids.map(id => {
    const file = SYNC_FILE_ROWS.find(item => item.id === id)
    if (!file || file.status === '已同步') {
      return { id, status: 'skipped' as const, reason: '内容未变化' }
    }
    if (file.status === '冲突') {
      return { id, status: 'failed' as const, reason: '本地副本已修改' }
    }
    return { id, status: 'success' as const }
  })
}

function FileManagerDemo({ variant }: { variant: string }) {
  const readonly = variant === 'readonly'
  return (
    <div style={{ ...stack, maxWidth: '760px' }}>
      <FileManager
        key={variant}
        tree={readonly ? ARCHIVE_FILE_TREE : SYNC_FILE_TREE}
        rows={readonly ? ARCHIVE_FILE_ROWS : SYNC_FILE_ROWS}
        onBulkSync={readonly ? undefined : syncFileRows}
      />
    </div>
  )
}

const FILE_MANAGER_SYNC_CODE = `// 安装（写入 src/blocks/）：pnpm wii add file-manager
import { FileManager } from './blocks/FileManager'
import type { TreeNode } from '@weimin96/wiui'

const tree: TreeNode[] = [
  {
    id: 'design',
    label: '设计稿',
    kind: 'folder',
    children: [{ id: 'home', label: '首页.fig', kind: 'file' }],
  },
]

export function FileManagerExample() {
  return (
    <FileManager
      tree={tree}
      rows={[
        { id: 'home', name: '首页.fig', status: '待同步' },
        { id: 'tokens', name: '色彩令牌.json', status: '冲突' },
      ]}
      onBulkSync={async ids =>
        ids.map(id =>
          id === 'home'
            ? { id, status: 'success' as const }
            : { id, status: 'failed' as const, reason: '本地副本已修改' },
        )
      }
    />
  )
}`

const FILE_MANAGER_READONLY_CODE = `// 安装（写入 src/blocks/）：pnpm wii add file-manager
import { FileManager } from './blocks/FileManager'
import type { TreeNode } from '@weimin96/wiui'

const tree: TreeNode[] = [
  {
    id: 'archive',
    label: '归档',
    kind: 'folder',
    children: [{ id: 'summary', label: '季度摘要.md', kind: 'file' }],
  },
]

export function ArchiveFileManager() {
  return (
    <FileManager
      tree={tree}
      rows={[{ id: 'summary', name: '季度摘要.md', status: '只读' }]}
    />
  )
}`

/* ---------- ChatWorkspace ---------- */

function createChatMessages(variant: string): AIMessage[] {
  const userMessage: AIMessage = {
    id: 'u1',
    sessionId: 'demo',
    role: 'user',
    status: 'completed',
    lastSeq: 1,
    chunks: [],
    content: '汇总本周新增的 3 个组件，写入发布说明。',
    citations: [],
    toolCalls: [],
    approvals: [],
  }

  if (variant === 'stopped') {
    return [
      userMessage,
      {
        id: 'a1',
        sessionId: 'demo',
        role: 'assistant',
        status: 'stopped',
        lastSeq: 2,
        chunks: [],
        content: '已定位到发布说明第 1 行，正在核对版本号引用…',
        citations: [],
        toolCalls: [
          {
            id: 't1',
            name: 'read_file',
            status: 'completed',
            summary: '读取发布说明',
            safeArgs: { path: 'docs/发布说明.md' },
          },
          {
            id: 't2',
            name: 'replace_text',
            status: 'pending',
            summary: '等待继续生成',
          },
        ],
        approvals: [],
      },
    ]
  }

  return [
    userMessage,
    {
      id: 'a1',
      sessionId: 'demo',
      role: 'assistant',
      status: 'completed',
      lastSeq: 3,
      chunks: [],
      content: '已核对组件清单，写入前需要你确认目标文件。',
      citations: [{ id: 'c1', title: '组件清单', source: 'registry/registry.json' }],
      toolCalls: [
        {
          id: 't1',
          name: 'read_file',
          status: 'completed',
          summary: '读取组件清单',
          safeArgs: { path: 'registry/registry.json' },
        },
        {
          id: 't2',
          name: 'write_file',
          status: 'pending',
          summary: '等待审批后更新发布说明',
        },
      ],
      approvals: [
        {
          id: 'ap1',
          target: '发布说明.md',
          impact: '覆盖第 2 节的组件列表',
          status: 'pending',
        },
      ],
    },
  ]
}

function ChatWorkspaceDemo({ variant }: { variant: string }) {
  const [messages, setMessages] = useState<AIMessage[]>(() => createChatMessages(variant))
  const sentRef = useRef(0)

  const handleSend = (text: string) => {
    sentRef.current += 1
    const nextMessage: AIMessage = {
      id: 'sent-' + sentRef.current,
      sessionId: 'demo',
      role: 'user',
      status: 'completed',
      lastSeq: 0,
      chunks: [],
      content: text,
      citations: [],
      toolCalls: [],
      approvals: [],
    }
    setMessages(prev => [...prev, nextMessage])
  }

  const resolveApproval = (approvalId: string, status: 'approved' | 'denied') => {
    setMessages(prev =>
      prev.map(message =>
        message.approvals.some(item => item.id === approvalId)
          ? {
              ...message,
              approvals: message.approvals.map(item =>
                item.id === approvalId ? { ...item, status } : item,
              ),
            }
          : message,
      ),
    )
  }

  return (
    <div style={{ ...stack, maxWidth: '640px' }}>
      <ChatWorkspace
        messages={messages}
        onSend={handleSend}
        onApprove={id => resolveApproval(id, 'approved')}
        onDeny={id => resolveApproval(id, 'denied')}
      />
    </div>
  )
}

const CHAT_APPROVAL_CODE = `// 安装（写入 src/blocks/）：pnpm wii add chat-workspace
import { useState } from 'react'
import { ChatWorkspace } from './blocks/ChatWorkspace'
import type { AIMessage } from '@weimin96/wiui'

const sessionId = 'demo'

function initialMessages(): AIMessage[] {
  return [
    {
      id: 'm1',
      sessionId,
      role: 'assistant',
      status: 'completed',
      lastSeq: 1,
      chunks: [],
      content: '写入前需要确认目标文件。',
      citations: [],
      toolCalls: [],
      approvals: [
        { id: 'ap1', target: '发布说明.md', impact: '覆盖第 2 节', status: 'pending' },
      ],
    },
  ]
}

export function ChatExample() {
  const [messages, setMessages] = useState(initialMessages)

  const resolve = (approvalId: string, status: 'approved' | 'denied') => {
    setMessages(prev =>
      prev.map(message => ({
        ...message,
        approvals: message.approvals.map(item =>
          item.id === approvalId ? { ...item, status } : item,
        ),
      })),
    )
  }

  return (
    <ChatWorkspace
      messages={messages}
      onSend={text =>
        setMessages(prev => [
          ...prev,
          {
            id: String(prev.length + 1),
            sessionId,
            role: 'user',
            status: 'completed',
            lastSeq: 0,
            chunks: [],
            content: text,
            citations: [],
            toolCalls: [],
            approvals: [],
          },
        ])
      }
      onApprove={id => resolve(id, 'approved')}
      onDeny={id => resolve(id, 'denied')}
    />
  )
}`

const CHAT_STOPPED_CODE = `// 安装（写入 src/blocks/）：pnpm wii add chat-workspace
import { ChatWorkspace } from './blocks/ChatWorkspace'
import type { AIMessage } from '@weimin96/wiui'

const messages: AIMessage[] = [
  {
    id: 'm1',
    sessionId: 'demo',
    role: 'assistant',
    status: 'stopped',
    lastSeq: 2,
    chunks: [],
    content: '已定位到发布说明，生成被中断。',
    citations: [],
    toolCalls: [
      { id: 't1', name: 'read_file', status: 'completed', summary: '读取发布说明' },
      { id: 't2', name: 'replace_text', status: 'pending', summary: '等待继续生成' },
    ],
    approvals: [],
  },
]

export function ChatWorkspaceStoppedExample() {
  return <ChatWorkspace messages={messages} onSend={text => console.info(text)} />
}`

/* ---------- SettingsPage ---------- */

function SettingsPageDemo({ variant }: { variant: string }) {
  const [saved, setSaved] = useState('')
  const initialName = variant === 'validation' ? '' : 'Wii 设计系统'

  return (
    <div style={{ ...stack, maxWidth: '560px' }}>
      <SettingsPage
        key={variant}
        initialWorkspaceName={initialName}
        onSave={payload => {
          setSaved(
            [
              payload.name,
              '同步 ' + payload.syncInterval,
              '密度 ' + payload.density,
              payload.autoSync ? '自动同步开' : '手动同步',
              payload.notify ? '通知开' : '通知关',
              payload.notes.trim() ? '备注已填写' : '备注为空',
            ].join(' · '),
          )
        }}
      />
      {saved && (
        <p style={feedback} aria-live="polite">
          onSave 载荷：{saved}
        </p>
      )}
    </div>
  )
}

const SETTINGS_DEFAULT_CODE = `// 安装（写入 src/blocks/）：pnpm wii add settings-page
import { SettingsPage } from './blocks/SettingsPage'

export function SettingsExample() {
  return (
    <SettingsPage
      initialWorkspaceName="Wii 设计系统"
      onSave={payload => {
        console.log(payload)
      }}
    />
  )
}`

const SETTINGS_VALIDATION_CODE = `// 安装（写入 src/blocks/）：pnpm wii add settings-page
import { SettingsPage } from './blocks/SettingsPage'

export function EmptyNameSettings() {
  return (
    <SettingsPage
      initialWorkspaceName=""
      onSave={payload => console.log(payload)}
    />
  )
}`

/* ---------- Dashboard ---------- */

const RUNNING_METRICS: DashboardMetric[] = [
  { id: 'running', label: '处理中', value: '3' },
  { id: 'done', label: '今日完成', value: '9' },
  { id: 'failed', label: '失败', value: '1' },
]

const RUNNING_TASKS: DashboardTask[] = [
  { id: 't1', title: '索引刷新', status: '处理中' },
  { id: 't2', title: '文档快照', status: '排队中' },
  { id: 't3', title: '令牌校验', status: '已完成' },
  { id: 't4', title: '权限同步', status: '失败' },
  { id: 't5', title: '组件清单导出', status: '处理中' },
  { id: 't6', title: '发布说明生成', status: '排队中' },
]

const HEALTHY_METRICS: DashboardMetric[] = [
  { id: 'running', label: '处理中', value: '0' },
  { id: 'done', label: '今日完成', value: '14' },
  { id: 'failed', label: '失败', value: '0' },
]

const HEALTHY_TASKS: DashboardTask[] = [
  { id: 't1', title: '索引刷新', status: '已完成' },
  { id: 't2', title: '文档快照', status: '已完成' },
  { id: 't3', title: '令牌校验', status: '已完成' },
  { id: 't4', title: '权限同步', status: '已完成' },
]

function DashboardDemo({ variant }: { variant: string }) {
  const [refreshedAt, setRefreshedAt] = useState('')
  const healthy = variant === 'healthy'

  return (
    <div style={{ ...stack, maxWidth: '820px' }}>
      <Dashboard
        metrics={healthy ? HEALTHY_METRICS : RUNNING_METRICS}
        tasks={healthy ? HEALTHY_TASKS : RUNNING_TASKS}
        onRefresh={() => {
          setRefreshedAt(new Date().toLocaleTimeString('zh-CN', { hour12: false }))
        }}
      />
      <p style={feedback} aria-live="polite">
        {refreshedAt ? `最近刷新 ${refreshedAt}` : '尚未刷新'}
      </p>
    </div>
  )
}

const DASHBOARD_RUNNING_CODE = `// 安装（写入 src/blocks/）：pnpm wii add dashboard
import {
  Dashboard,
  type DashboardMetric,
  type DashboardTask,
} from './blocks/Dashboard'

const metrics: DashboardMetric[] = [
  { id: 'running', label: '处理中', value: '3' },
  { id: 'done', label: '今日完成', value: '9' },
]

const tasks: DashboardTask[] = [
  { id: 't1', title: '索引刷新', status: '处理中' },
  { id: 't2', title: '文档快照', status: '排队中' },
]

export function DashboardExample() {
  return (
    <Dashboard
      metrics={metrics}
      tasks={tasks}
      onRefresh={() => console.log('refresh')}
    />
  )
}`

const DASHBOARD_HEALTHY_CODE = `// 安装（写入 src/blocks/）：pnpm wii add dashboard
import {
  Dashboard,
  type DashboardMetric,
  type DashboardTask,
} from './blocks/Dashboard'

const metrics: DashboardMetric[] = [
  { id: 'running', label: '处理中', value: '0' },
  { id: 'done', label: '今日完成', value: '14' },
]

const tasks: DashboardTask[] = [
  { id: 't1', title: '索引刷新', status: '已完成' },
  { id: 't2', title: '文档快照', status: '已完成' },
]

export function HealthyDashboard() {
  return <Dashboard metrics={metrics} tasks={tasks} />
}`

/* ---------- MorphCard ---------- */

function MorphCardDemo({ variant }: { variant: string }) {
  const [confirmed, setConfirmed] = useState(false)
  const [controlledExpanded, setControlledExpanded] = useState(false)

  const detail = (
    <div style={{ display: 'grid', gap: '8px' }}>
      <span>增量上传 · 冲突时保留本地副本 · 单文件上限 50 MB</span>
      <div>
        <Button
          size="xs"
          variant={confirmed ? 'primary' : 'outline'}
          onClick={() => setConfirmed(value => !value)}
        >
          {confirmed ? '已确认策略' : '确认策略'}
        </Button>
      </div>
    </div>
  )

  if (variant === 'controlled') {
    return (
      <div style={{ ...stack, maxWidth: '520px' }}>
        <div style={row}>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setControlledExpanded(value => !value)}
          >
            {controlledExpanded ? '收起详情' : '展开详情'}
          </Button>
          <span style={feedback} aria-live="polite">
            {controlledExpanded ? '受控状态：已展开' : '受控状态：已收起'}
          </span>
        </div>
        <MorphCard
          title="同步策略"
          summary="增量上传，冲突时保留本地副本。"
          detail={detail}
          expanded={controlledExpanded}
          onExpandedChange={setControlledExpanded}
        />
      </div>
    )
  }

  const defaultExpanded = variant === 'default-expanded'

  return (
    <div style={{ ...stack, maxWidth: '520px' }}>
      <MorphCard
        key={variant}
        title={defaultExpanded ? '发布通道' : '同步策略'}
        summary={defaultExpanded ? '稳定通道，每周二自动发布。' : '增量上传，冲突时保留本地副本。'}
        detail={detail}
        defaultExpanded={defaultExpanded}
      />
    </div>
  )
}

const MORPH_CARD_UNCONTROLLED_CODE = `import { MorphCard } from '@weimin96/wiui'

<MorphCard
  title="同步策略"
  summary="增量上传，冲突时保留本地副本。"
  detail={<p>单文件上限 50 MB。</p>}
/>`

const MORPH_CARD_DEFAULT_EXPANDED_CODE = `import { MorphCard } from '@weimin96/wiui'

<MorphCard
  defaultExpanded
  title="发布通道"
  summary="稳定通道，每周二自动发布。"
  detail={<p>发布窗口：周二 02:00。</p>}
/>`

const MORPH_CARD_CONTROLLED_CODE = `import { useState } from 'react'
import { Button, MorphCard } from '@weimin96/wiui'

export function ControlledCard() {
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <Button onClick={() => setExpanded(value => !value)}>
        {expanded ? '收起详情' : '展开详情'}
      </Button>
      <MorphCard
        title="同步策略"
        summary="增量上传，冲突时保留本地副本。"
        detail={<p>单文件上限 50 MB。</p>}
        expanded={expanded}
        onExpandedChange={setExpanded}
      />
    </>
  )
}`

/* ---------- AnimatedNumber ---------- */

function formatPercent(value: number) {
  return value.toFixed(1) + '%'
}

function AnimatedNumberDemo({ variant }: { variant: string }) {
  const percent = variant === 'percent'
  const [value, setValue] = useState(percent ? 24.5 : 1280)

  return (
    <div style={{ ...stack, maxWidth: '420px' }}>
      <div style={{ fontSize: '2rem', fontWeight: 650, lineHeight: 1.15 }}>
        {percent ? (
          <AnimatedNumber value={value} durationMs={800} format={formatPercent} />
        ) : (
          <AnimatedNumber value={value} />
        )}
      </div>
      <div style={row}>
        {percent ? (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setValue(current => Math.max(0, Number((current - 10).toFixed(1))))}
            >
              减 10%
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setValue(current => Math.min(100, Number((current + 10).toFixed(1))))}
            >
              加 10%
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setValue(24.5)}>
              重置
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setValue(current => Math.max(0, current - 100))}
            >
              减 100
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setValue(current => current + 100)}
            >
              加 100
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setValue(1280)}>
              重置
            </Button>
          </>
        )}
      </div>
      <p style={feedback}>{percent ? '目标值 ' + formatPercent(value) : '目标值 ' + value.toLocaleString()}</p>
    </div>
  )
}

const ANIMATED_NUMBER_COUNTER_CODE = `import { useState } from 'react'
import { AnimatedNumber, Button } from '@weimin96/wiui'

export function Counter() {
  const [value, setValue] = useState(1280)

  return (
    <>
      <AnimatedNumber value={value} />
      <Button onClick={() => setValue(current => current + 100)}>加 100</Button>
    </>
  )
}`

const ANIMATED_NUMBER_PERCENT_CODE = `import { useState } from 'react'
import { AnimatedNumber, Button } from '@weimin96/wiui'

export function Percent() {
  const [value, setValue] = useState(24.5)

  return (
    <>
      <AnimatedNumber value={value} durationMs={800} format={n => n.toFixed(1) + '%'} />
      <Button onClick={() => setValue(current => current + 10)}>加 10%</Button>
    </>
  )
}`

/* ---------- Spotlight ---------- */

const spotlightPanel: CSSProperties = {
  display: 'grid',
  gap: '6px',
  alignContent: 'center',
  width: '100%',
  minHeight: '148px',
  boxSizing: 'border-box',
  padding: '20px',
  border: '1px solid var(--wii-border, #e4e4e7)',
  borderRadius: '12px',
  backgroundColor: 'var(--wii-surface, #fff)',
}

const spotlightRow: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px 14px',
  border: '1px solid var(--wii-border, #e4e4e7)',
  borderRadius: '10px',
  backgroundColor: 'var(--wii-surface, #fff)',
}

const SPOTLIGHT_ITEMS = [
  { id: 'build', label: '构建产物', status: '已完成' },
  { id: 'preview', label: '文档预览', status: '排队中' },
  { id: 'types', label: '类型检查', status: '已完成' },
]

function SpotlightDemo({ variant }: { variant: string }) {
  if (variant === 'list') {
    return (
      <div style={{ ...stack, maxWidth: '480px' }}>
        {SPOTLIGHT_ITEMS.map(item => (
          <Spotlight key={item.id} style={spotlightRow}>
            <span>{item.label}</span>
            <span style={feedback}>{item.status}</span>
          </Spotlight>
        ))}
      </div>
    )
  }

  return (
    <div style={{ ...stack, maxWidth: '420px' }}>
      <Spotlight role="group" aria-label="部署状态" style={spotlightPanel}>
        <span style={feedback}>部署状态</span>
        <strong style={{ fontSize: '1.5rem', fontWeight: 650, lineHeight: 1.2 }}>
          3 / 3 节点在线
        </strong>
        <span style={feedback}>最近检查 2 分钟前</span>
      </Spotlight>
    </div>
  )
}

const SPOTLIGHT_PANEL_CODE = `import { Spotlight } from '@weimin96/wiui'

<Spotlight
  style={{
    padding: 20,
    border: '1px solid var(--wii-border)',
    borderRadius: 12,
  }}
>
  <strong>3 / 3 节点在线</strong>
  <p>最近检查 2 分钟前</p>
</Spotlight>`

const SPOTLIGHT_LIST_CODE = `import { Spotlight } from '@weimin96/wiui'

const items = [
  { id: 'build', label: '构建产物', status: '已完成' },
  { id: 'preview', label: '文档预览', status: '排队中' },
]

export function SpotlightListExample() {
  return (
    <div style={{ display: 'grid', gap: 8, maxWidth: 480 }}>
      {items.map(item => (
        <Spotlight
          key={item.id}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '12px 14px',
            borderRadius: 10,
          }}
        >
          <span>{item.label}</span>
          <span>{item.status}</span>
        </Spotlight>
      ))}
    </div>
  )
}`

/* ---------- TextEffect ---------- */

const textStyle: CSSProperties = {
  fontSize: '1.0625rem',
  fontWeight: 600,
  lineHeight: 1.6,
}

function TextEffectDemo({ variant }: { variant: string }) {
  const [replayKey, setReplayKey] = useState(0)
  const [slow, setSlow] = useState(false)
  const [marked, setMarked] = useState(true)

  if (variant === 'shimmer') {
    return (
      <div style={{ ...stack, maxWidth: '480px' }}>
        <div
          style={
            slow
              ? ({ ...row, '--wii-motion-scale': '4' } as CSSProperties)
              : row
          }
        >
          <TextEffect variant="shimmer" style={textStyle}>
            正在汇总 18 个来源…
          </TextEffect>
        </div>
        <div style={row}>
          <Button
            size="sm"
            variant={slow ? 'primary' : 'outline'}
            onClick={() => setSlow(value => !value)}
          >
            {slow ? '慢放中 0.25x' : '慢放 0.25x'}
          </Button>
        </div>
      </div>
    )
  }

  if (variant === 'highlight') {
    return (
      <div style={{ ...stack, maxWidth: '480px' }}>
        <p style={{ margin: 0, lineHeight: 1.7 }}>
          部署窗口定于{' '}
          {marked ? (
            <TextEffect variant="highlight">周四 02:00</TextEffect>
          ) : (
            <span>周四 02:00</span>
          )}{' '}
          开始，预计持续 15 分钟。
        </p>
        <div style={row}>
          <Button size="sm" variant="outline" onClick={() => setMarked(value => !value)}>
            {marked ? '取消高亮' : '高亮时间'}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ ...stack, maxWidth: '480px' }}>
      <div style={row}>
        <TextEffect key={replayKey} variant="reveal" style={textStyle}>
          配置已同步到 3 个节点
        </TextEffect>
        <Button size="sm" variant="outline" onClick={() => setReplayKey(key => key + 1)}>
          重播
        </Button>
      </div>
    </div>
  )
}

const TEXT_EFFECT_REVEAL_CODE = `import { useState } from 'react'
import { Button, TextEffect } from '@weimin96/wiui'

export function Reveal() {
  const [replayKey, setReplayKey] = useState(0)

  return (
    <>
      <TextEffect key={replayKey} variant="reveal">
        配置已同步到 3 个节点
      </TextEffect>
      <Button onClick={() => setReplayKey(key => key + 1)}>重播</Button>
    </>
  )
}`

const TEXT_EFFECT_SHIMMER_CODE = `import { TextEffect } from '@weimin96/wiui'

{/* 外层容器设置 --wii-motion-scale: 4 可慢放至 0.25x */}
<TextEffect variant="shimmer" style={{ fontSize: '1.0625rem', fontWeight: 600 }}>
  正在汇总 18 个来源…
</TextEffect>`

const TEXT_EFFECT_HIGHLIGHT_CODE = `import { TextEffect } from '@weimin96/wiui'

<p>
  部署窗口定于 <TextEffect variant="highlight">周四 02:00</TextEffect> 开始，预计持续 15 分钟。
</p>`

/* ---------- Registry ---------- */

export const blocksMotionDemos: DemoRegistry = {
  FileManager: {
    summary: '目录树与文件表格并排，支持选择文件后批量同步。',
    variants: [
      { id: 'sync', label: '可批量同步' },
      { id: 'readonly', label: '只读归档' },
    ],
    render: variant => <FileManagerDemo key={variant} variant={variant} />,
    code: variant => (variant === 'readonly' ? FILE_MANAGER_READONLY_CODE : FILE_MANAGER_SYNC_CODE),
  },
  ChatWorkspace: {
    summary: '把消息、工具调用与审批收在同一条对话流里。',
    variants: [
      { id: 'approval', label: '工具调用与审批' },
      { id: 'stopped', label: '中断后继续' },
    ],
    render: variant => <ChatWorkspaceDemo key={variant} variant={variant} />,
    code: variant => (variant === 'stopped' ? CHAT_STOPPED_CODE : CHAT_APPROVAL_CODE),
  },
  SettingsPage: {
    summary: '按分组收集工作区配置，保存前校验必填项。',
    variants: [
      { id: 'default', label: '标准工作区' },
      { id: 'validation', label: '空名称校验' },
    ],
    render: variant => <SettingsPageDemo key={variant} variant={variant} />,
    code: variant => (variant === 'validation' ? SETTINGS_VALIDATION_CODE : SETTINGS_DEFAULT_CODE),
  },
  Dashboard: {
    summary: '指标卡、任务表格与活动摘要组成的状态总览。',
    variants: [
      { id: 'running', label: '运行中队列' },
      { id: 'healthy', label: '全部完成' },
    ],
    render: variant => <DashboardDemo key={variant} variant={variant} />,
    code: variant => (variant === 'healthy' ? DASHBOARD_HEALTHY_CODE : DASHBOARD_RUNNING_CODE),
  },
  ApprovalCenter: {
    summary: 'AI 与企业审批中心模板：整合状态横幅、筛选、代码 Diff 与批准/拒绝工作流。',
    variants: [{ id: 'default', label: '待处理审批队列' }],
    render: () => (
      <div style={{ maxWidth: 680 }}>
        <ApprovalCenter
          items={[
            {
              id: 'ap-1',
              title: '更新生产环境对比度 Token',
              actor: 'Agent · DesignAuditor',
              target: 'packages/tokens/theme.css',
              risk: 'medium',
              status: 'pending',
              before: '--wii-control-border: light-dark(#dcded9, #3b423e);',
              after: '--wii-control-border: light-dark(#8f9690, #68756d);',
            },
          ]}
        />
      </div>
    ),
    code: () => `<ApprovalCenter items={approvalItems} onDecision={(id, decision) => submitDecision(id, decision)} />`,
  },
  WorkbenchIDE: {
    summary: '专业工作台模板：组合多文档标签、代码 Diff、执行计划、属性网格与快捷键录入。',
    variants: [{ id: 'default', label: '标准工作台' }],
    render: () => (
      <div style={{ maxWidth: 760 }}>
        <WorkbenchIDE workspaceName="Wii Studio" />
      </div>
    ),
    code: () => `<WorkbenchIDE workspaceName="Wii Studio" />`,
  },
  DataStudio: {
    summary: '数据工作台模板：结合搜索筛选、双向虚拟化可编辑 DataGrid、变更统计状态栏与 TSV 导出。',
    variants: [{ id: 'default', label: '标准数据工作台' }],
    render: () => (
      <div style={{ maxWidth: 760 }}>
        <DataStudio title="WiUI Data Studio" />
      </div>
    ),
    code: () => `<DataStudio title="WiUI Data Studio" />`,
  },
  ProfessionalWorkspace: {
    summary: '专业工作台旗舰模板：结合可撤销 DockLayout、属性面板、命令中心与统一事务撤销总线。',
    variants: [{ id: 'default', label: '旗舰专业工作台' }],
    render: () => (
      <div style={{ maxWidth: 760 }}>
        <ProfessionalWorkspace workspaceName="WiUI Professional Workspace" />
      </div>
    ),
    code: () => `<ProfessionalWorkspace workspaceName="WiUI Professional Workspace" />`,
  },
  MorphCard: {
    summary: '单张卡片内切换摘要与详情，支持受控展开与 Esc 收起。',
    variants: [
      { id: 'uncontrolled', label: '点击展开' },
      { id: 'default-expanded', label: '默认展开' },
      { id: 'controlled', label: '受控展开' },
    ],
    render: variant => <MorphCardDemo key={variant} variant={variant} />,
    code: variant =>
      variant === 'controlled'
        ? MORPH_CARD_CONTROLLED_CODE
        : variant === 'default-expanded'
          ? MORPH_CARD_DEFAULT_EXPANDED_CODE
          : MORPH_CARD_UNCONTROLLED_CODE,
  },
  AnimatedNumber: {
    summary: '数值变化时缓动过渡，减少动效时直接显示目标值。',
    variants: [
      { id: 'counter', label: '整数增减' },
      { id: 'percent', label: '百分比慢放' },
    ],
    render: variant => <AnimatedNumberDemo key={variant} variant={variant} />,
    code: variant => (variant === 'percent' ? ANIMATED_NUMBER_PERCENT_CODE : ANIMATED_NUMBER_COUNTER_CODE),
  },
  Spotlight: {
    summary: '指针移动时在容器内更新跟随光斑。',
    variants: [
      { id: 'panel', label: '卡片跟随' },
      { id: 'list', label: '列表行' },
    ],
    render: variant => <SpotlightDemo key={variant} variant={variant} />,
    code: variant => (variant === 'list' ? SPOTLIGHT_LIST_CODE : SPOTLIGHT_PANEL_CODE),
  },
  TextEffect: {
    summary: '为短文本提供渐显、流光和高亮三种强调方式。',
    variants: [
      { id: 'reveal', label: 'reveal 渐显' },
      { id: 'shimmer', label: 'shimmer 流光' },
      { id: 'highlight', label: 'highlight 高亮' },
    ],
    render: variant => <TextEffectDemo key={variant} variant={variant} />,
    code: variant =>
      variant === 'shimmer'
        ? TEXT_EFFECT_SHIMMER_CODE
        : variant === 'highlight'
          ? TEXT_EFFECT_HIGHLIGHT_CODE
          : TEXT_EFFECT_REVEAL_CODE,
  },
}

export default blocksMotionDemos
