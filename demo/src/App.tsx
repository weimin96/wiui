import { useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  PanelTop,
  CircleCheck,
  Clock3,
  CircleAlert,
  ListFilter,
  Bot,
  Boxes,
  Braces,
  Database,
  Layers,
  LayoutGrid,
  Menu as MenuIcon,
  Moon,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react'
import {
  AlertDialog,
  ApprovalCard,
  AsyncButton,
  Badge,
  BulkActions,
  Button,
  Card,
  ChatComposer,
  ChatMessage,
  ChatTranscript,
  Checkbox,
  Combobox,
  CommandCenter,
  DataTable,
  Dialog,
  Drawer,
  FloatingWindow,
  Input,
  Inspector,
  Progress,
  Radio,
  Select,
  Sidebar,
  Slider,
  SplitButton,
  SplitPanel,
  Stack,
  StatusBar,
  Switch,
  Textarea,
  Toast,
  ToolCall,
  Toolbar,
  UIProvider,
  Workspace,
  createAIStore,
  reduceAIEvents,
  resolveEffectiveSelection,
  useToast,
  type AIEvent,
  type DataTableColumn,
  type FloatingDockSide,
  type SelectionState,
  type UIPreset,
} from '@weimin96/wiui'

type NavView = 'kb' | 'canvas' | 'ai' | 'settings'

type KnowledgeBaseRow = {
  id: string
  name: string
  owner: string
  docs: number
  status: '已同步' | '待更新' | '异常'
}

const INITIAL_KB: KnowledgeBaseRow[] = [
  { id: 'kb-1', name: '前端组件设计规范库', owner: '设计系统组', docs: 128, status: '已同步' },
  { id: 'kb-2', name: 'MCP 工具协议文档', owner: '平台研发', docs: 86, status: '待更新' },
  { id: 'kb-3', name: '企业安全审计基线', owner: '安全合规', docs: 42, status: '已同步' },
  { id: 'kb-4', name: '空间交互算法说明', owner: '工作台组', docs: 64, status: '异常' },
]

const KB_VISUAL: Record<string, { Icon: typeof BookOpen; tone: string }> = {
  'kb-1': { Icon: BookOpen, tone: 'violet' },
  'kb-2': { Icon: Braces, tone: 'blue' },
  'kb-3': { Icon: ShieldCheck, tone: 'green' },
  'kb-4': { Icon: Boxes, tone: 'amber' },
}

function kbVisual(id: string) {
  return KB_VISUAL[id] ?? { Icon: BookOpen, tone: 'green' }
}

const MODEL_OPTIONS = [
  { value: 'gemini-3-pro', label: 'Gemini 3 Pro' },
  { value: 'claude-4-sonnet', label: 'Claude 4 Sonnet' },
  { value: 'gpt-5-mini', label: 'GPT-5 Mini' },
]

const filters = [
  ['全部', ListFilter], ['已同步', CircleCheck], ['待更新', Clock3], ['异常', CircleAlert],
] as const

function filterKbRow(row: KnowledgeBaseRow, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return row.name.toLowerCase().includes(q) || row.owner.toLowerCase().includes(q)
}

function DemoContent({
  theme,
  density,
  preset,
  onThemeChange,
  onDensityChange,
  onPresetChange,
}: {
  theme: 'light' | 'dark'
  density: 'compact' | 'default' | 'comfortable'
  preset: UIPreset
  onThemeChange: (next: 'light' | 'dark') => void
  onDensityChange: (next: 'compact' | 'default' | 'comfortable') => void
  onPresetChange: (next: UIPreset) => void
}) {
  const toast = useToast()
  const [view, setView] = useState<NavView>('kb')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [lastEvent, setLastEvent] = useState('就绪')

  // Knowledge Base state
  const [rows, setRows] = useState<KnowledgeBaseRow[]>(INITIAL_KB)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'全部' | KnowledgeBaseRow['status']>('全部')
  const filteredRows = useMemo(
    () => statusFilter === '全部' ? rows : rows.filter(row => row.status === statusFilter),
    [rows, statusFilter],
  )
  const [selection, setSelection] = useState<SelectionState>({
    scope: 'page',
    selectedKeys: [],
  })
  const [createOpen, setCreateOpen] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftOwner, setDraftOwner] = useState('平台研发')
  const [failOncePublish, setFailOncePublish] = useState(false)

  // Spatial workbench state
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [model, setModel] = useState('gemini-3-pro')
  const [temperature, setTemperature] = useState(65)
  const [dockedSide, setDockedSide] = useState<FloatingDockSide | null>(null)
  const [layerNote, setLayerNote] = useState('保留草稿：边缘吸附 8px')
  const [narrowToolbar, setNarrowToolbar] = useState(false)

  // AI view state
  const [aiState, setAiState] = useState(() => {
    const base = createAIStore('demo-session')
    const events: AIEvent[] = [
      {
        eventId: 'e-1',
        sessionId: 'demo-session',
        messageId: 'm-1',
        type: 'message.start',
        role: 'assistant',
        seq: 1,
      },
      {
        eventId: 'e-2',
        sessionId: 'demo-session',
        messageId: 'm-1',
        type: 'message.delta',
        seq: 2,
        chunk: '已连接到 Wii Studio 工作区，可直接检索知识库或发起工具审批。',
      },
      {
        eventId: 'e-3',
        sessionId: 'demo-session',
        messageId: 'm-1',
        type: 'tool.update',
        seq: 3,
        toolCallId: 'tool-1',
        name: 'knowledge.search',
        status: 'completed',
        summary: '命中 3 篇文档：docs/spatial.md、FloatingWindow、SplitPanel',
        safeArgs: { query: '空间交互吸附阈值' },
      },
      {
        eventId: 'e-4',
        sessionId: 'demo-session',
        messageId: 'm-1',
        type: 'approval.update',
        seq: 4,
        approval: {
          id: 'apr-1',
          target: '批量重建知识库索引',
          impact: '将重建 2 个过期知识库的向量索引，预计耗时 15 秒。',
          status: 'pending',
        },
      },
      {
        eventId: 'e-5',
        sessionId: 'demo-session',
        messageId: 'm-1',
        type: 'message.done',
        seq: 5,
      },
    ]
    return reduceAIEvents(base, events)
  })
  const [prompt, setPrompt] = useState('')
  const aiSeqRef = useRef(10)

  // Settings state
  const [region, setRegion] = useState('cn-shanghai')
  const [autoSync, setAutoSync] = useState(true)
  const [auditLog, setAuditLog] = useState(true)
  const [releaseChannel, setReleaseChannel] = useState('stable')
  const [notes, setNotes] = useState('')

  const { visibleSelectedKeys } = useMemo(
    () =>
      resolveEffectiveSelection(
        filteredRows,
        r => r.id,
        selection.selectedKeys,
        query,
        filterKbRow,
      ),
    [filteredRows, selection.selectedKeys, query],
  )

  const columns: DataTableColumn<KnowledgeBaseRow>[] = useMemo(
    () => [
      {
        id: 'name',
        header: '知识库名称',
        sortable: true,
        sortValue: r => r.name,
        cell: r => {
          const { Icon, tone } = kbVisual(r.id)
          return (
            <span className="demo-kb-name">
              <span className="demo-kb-icon" data-tone={tone} aria-hidden="true">
                <Icon size={16} />
              </span>
              <span className="demo-kb-label">{r.name}</span>
            </span>
          )
        },
      },
      { id: 'owner', header: '负责团队', sortable: true, sortValue: r => r.owner, cell: r => r.owner },
      {
        id: 'docs',
        header: '文档数',
        sortable: true,
        sortValue: r => r.docs,
        cell: r => <span className="demo-kb-docs">{r.docs}</span>,
      },
      {
        id: 'status',
        header: '同步状态',
        cell: r => (
          <Badge
            tone={r.status === '已同步' ? 'success' : r.status === '待更新' ? 'warning' : 'danger'}
          >
            {r.status}
          </Badge>
        ),
      },
    ],
    [],
  )

  const handleCreateDialogOpenChange = (next: boolean) => {
    if (!next && draftName.trim().length > 0) {
      setDiscardOpen(true)
      return
    }
    setCreateOpen(next)
  }

  const handleCreateSubmit = () => {
    const trimmed = draftName.trim()
    if (!trimmed) return
    const nextRow: KnowledgeBaseRow = {
      id: `kb-${Date.now()}`,
      name: trimmed,
      owner: draftOwner.trim() || '未分组',
      docs: 0,
      status: '待更新',
    }
    setRows(prev => [nextRow, ...prev])
    setStatusFilter('全部')
    setQuery('')
    setDraftName('')
    setCreateOpen(false)
    setLastEvent(`已创建知识库：${trimmed}`)
    toast.show({
      title: '知识库已创建',
      description: `${trimmed} 已加入同步队列`,
      variant: 'success',
    })
  }

  const handleSendPrompt = ({ text }: { text: string }) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const msgId = `m-${++aiSeqRef.current}`
    const replyId = `m-${++aiSeqRef.current}`
    setAiState(prev =>
      reduceAIEvents(prev, [
        { eventId: `ev-${msgId}-1`, sessionId: 'demo-session', messageId: msgId, type: 'message.start', role: 'user', seq: 1 },
        { eventId: `ev-${msgId}-2`, sessionId: 'demo-session', messageId: msgId, type: 'message.delta', seq: 2, chunk: trimmed },
        { eventId: `ev-${msgId}-3`, sessionId: 'demo-session', messageId: msgId, type: 'message.done', seq: 3 },
        { eventId: `ev-${replyId}-1`, sessionId: 'demo-session', messageId: replyId, type: 'message.start', role: 'assistant', seq: 1 },
        {
          eventId: `ev-${replyId}-2`,
          sessionId: 'demo-session',
          messageId: replyId,
          type: 'message.delta',
          seq: 2,
          chunk: `已收到指令「${trimmed}」，当前使用模型 ${model}（温度 ${(temperature / 100).toFixed(2)}）为您分析。`,
        },
        { eventId: `ev-${replyId}-3`, sessionId: 'demo-session', messageId: replyId, type: 'message.done', seq: 3 },
      ]),
    )
    setPrompt('')
    setLastEvent('已发送 AI 指令')
  }

  const handleApprovalDecision = (
    messageId: string,
    approvalId: string,
    target: string,
    impact: string,
    decision: 'approved' | 'denied',
  ) => {
    const seq = ++aiSeqRef.current
    setAiState(prev =>
      reduceAIEvents(prev, [
        {
          eventId: `ev-apr-${seq}`,
          sessionId: 'demo-session',
          messageId,
          type: 'approval.update',
          seq,
          approval: { id: approvalId, target, impact, status: decision },
        },
      ]),
    )
    setLastEvent(decision === 'approved' ? `已批准：${target}` : `已拒绝：${target}`)
    if (decision === 'approved') {
      toast.show({ title: '审批已通过', variant: 'success' })
    }
  }

  const session = aiState.sessions['demo-session']

  return (
    <div className="demo-shell">
      <header className="demo-topbar">
        <div className="demo-brand">
          <Button
            size="xs"
            variant="ghost"
            className="demo-mobile-nav-btn"
            aria-label="打开导航菜单"
            onClick={() => setMobileNavOpen(true)}
          >
            <MenuIcon size={14} /> 菜单
          </Button>
          <span className="demo-brand-mark" aria-hidden="true">
            <Layers size={17} />
          </span>
          <span className="demo-brand-name">Wii Studio</span>
        </div>

        <div className="demo-toolbar-group">
          <Button
            size="sm"
            variant="ghost"
            aria-label="命令面板"
            title="命令面板"
            onClick={() => setCmdOpen(true)}
          >
            <Search size={16} />
          </Button>
          <div className="demo-density" role="group" aria-label="密度切换">
            {([['compact', '紧凑'], ['default', '标准'], ['comfortable', '宽松']] as const).map(
              ([d, label]) => (
                <Button
                  key={d}
                  size="xs"
                  variant={density === d ? 'secondary' : 'ghost'}
                  aria-pressed={density === d}
                  onClick={() => onDensityChange(d)}
                >
                  {label}
                </Button>
              ),
            )}
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="demo-dev-only demo-dev-toggle"
            aria-pressed={narrowToolbar}
            aria-label={narrowToolbar ? '收起窄工具栏' : '测试窄工具栏'}
            title={narrowToolbar ? '收起工具栏' : '展开工具栏'}
            onClick={() => setNarrowToolbar(v => !v)}
          >
            <PanelTop size={16} />
          </Button>
          <AsyncButton
            size="sm"
            variant="outline"
            pendingLabel="发布中"
            successLabel="已发布"
            retryLabel="重试发布"
            action={async () => {
              await new Promise(res => setTimeout(res, 180))
              if (failOncePublish) {
                setFailOncePublish(false)
                toast.show({ title: '发布失败', description: '模拟网络抖动，请重试', variant: 'danger' })
                throw new Error('simulated')
              }
              setLastEvent('工作区配置已发布')
              toast.show({ title: '配置已发布', variant: 'success' })
            }}
          >
            发布配置
          </AsyncButton>
          <Button
            size="sm"
            variant="ghost"
            aria-label={theme === 'light' ? '切换深色主题' : '切换浅色主题'}
            onClick={() => onThemeChange(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </Button>
        </div>
      </header>

      <Workspace
        className="demo-workspace"
        header={
          narrowToolbar ? (
            <div className="demo-workspace-header">
              <div className="demo-narrow-toolbar">
              <Toolbar.Adaptive
                aria-label="工作区自适应工具栏"
                actions={[
                  {
                    id: 'save',
                    label: '保存工作区',
                    priority: 'primary',
                    onSelect: () => {
                      setLastEvent('已保存工作区')
                      toast.show({ title: '工作区已保存', variant: 'success' })
                    },
                  },
                  { id: 'export', label: '导出快照', onSelect: () => setLastEvent('已导出快照') },
                  { id: 'share', label: '分享链接', onSelect: () => setLastEvent('已复制分享链接') },
                  { id: 'reset', label: '重置视图', onSelect: () => setLastEvent('已重置视图') },
                ]}
              />
              </div>
            </div>
          ) : undefined
        }
        sidebar={
          <Sidebar.Root aria-label="主导航">
            <Sidebar.Item active={view === 'kb'} onClick={() => setView('kb')}>
              <Database size={16} /> 知识库管理
            </Sidebar.Item>
            <Sidebar.Item active={view === 'canvas'} onClick={() => setView('canvas')}>
              <LayoutGrid size={15} /> 空间工作台
            </Sidebar.Item>
            <Sidebar.Item active={view === 'ai'} onClick={() => setView('ai')}>
              <Bot size={15} /> AI 助手与审批
            </Sidebar.Item>
            <Sidebar.Item active={view === 'settings'} onClick={() => setView('settings')}>
              <Settings size={15} /> 系统设置
            </Sidebar.Item>
          </Sidebar.Root>
        }
        inspector={view === 'canvas' ? (
          <Inspector.Root title="工作区检查器">
            <Inspector.Section title="模型与采样" defaultOpen>
              <Inspector.Row label="默认模型">
                <Combobox
                  aria-label="默认模型"
                  options={MODEL_OPTIONS}
                  value={model}
                  onValueChange={setModel}
                />
              </Inspector.Row>
              <Inspector.Row label="温度">
                <Slider
                  aria-label="采样温度"
                  min={0}
                  max={100}
                  value={temperature}
                  onValueChange={setTemperature}
                  showValue
                />
              </Inspector.Row>
            </Inspector.Section>
            <Inspector.Section title="发布演练" defaultOpen={false}>
              <Inspector.Row label="首触失败">
                <Switch
                  label="下次发布模拟失败"
                  checked={failOncePublish}
                  onCheckedChange={setFailOncePublish}
                />
              </Inspector.Row>
            </Inspector.Section>
          </Inspector.Root>
        ) : undefined}
        statusBar={
          <StatusBar.Root data-testid="demo-status-bar">
            <StatusBar.Section>
              {(view === 'ai' || view === 'canvas') && <StatusBar.Item>模型: {model}</StatusBar.Item>}
              {view === 'kb' && <StatusBar.Item>已选知识库: {visibleSelectedKeys.length}</StatusBar.Item>}
            </StatusBar.Section>
            <StatusBar.Section align="end">
              <StatusBar.Item>{lastEvent}</StatusBar.Item>
            </StatusBar.Section>
          </StatusBar.Root>
        }
      >
        <div className="demo-main-pane">
          {view === 'kb' && (
            <>
              <div className="demo-page-head">
                <h1 className="demo-page-title">企业知识库管理</h1>
                <Button variant="primary" onClick={() => setCreateOpen(true)}>
                  <Plus size={16} /> 新建知识库
                </Button>
              </div>

              <div className="demo-kb-toolbar">
                <div className="demo-search">
                  <Search size={16} aria-hidden="true" />
                  <Input
                    type="search"
                    aria-label="搜索知识库"
                    placeholder="搜索知识库或负责团队"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>
                <div role="group" aria-label="同步状态筛选" className="demo-filters">
                  {filters.map(([status, Icon]) => (
                    <Button key={status} size="sm" variant="ghost" aria-pressed={statusFilter === status}
                      onClick={() => setStatusFilter(status)}>
                      <Icon size={14} />{status}
                      <span>{status === '全部' ? rows.length : rows.filter(r => r.status === status).length}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <BulkActions
                selectedIds={visibleSelectedKeys}
                onClearSelection={() => setSelection(prev => ({ ...prev, selectedKeys: [] }))}
                actions={[
                  {
                    id: 'sync',
                    label: '批量同步',
                    onExecute: async ids => {
                      await new Promise(res => setTimeout(res, 120))
                      setLastEvent(`已同步 ${ids.length} 个知识库`)
                      return ids.map(id =>
                        id === 'kb-4'
                          ? { id, status: 'failed' as const, reason: '上游索引锁冲突，可重试' }
                          : { id, status: 'success' as const },
                      )
                    },
                  },
                ]}
              />

              <DataTable
                rows={filteredRows}
                columns={columns}
                getRowKey={r => r.id}
                filterQuery={query}
                filterPredicate={filterKbRow}
                selection={selection}
                onSelectionChange={setSelection}
                pageSize={5}
              />
            </>
          )}

          {view === 'canvas' && (
            <UIProvider preset="studio">
              <div className="demo-page-head">
                <h1 className="demo-page-title">空间工作台</h1>
                {dockedSide && (
                  <Button size="sm" variant="outline" onClick={() => setDockedSide(null)}>
                    恢复已停靠浮窗（{dockedSide}）
                  </Button>
                )}
              </div>
              <SplitPanel.Group storageKey="wii-demo-split" narrowBreakpoint={520}>
                <SplitPanel.Pane id="layers" label="图层列表" defaultSize={34} minSize={20}>
                  <Stack gap="sm">
                    <Card.Root>
                      <Card.Header>
                        <Card.Title>基础底图</Card.Title>
                        <Badge tone="success">已加载</Badge>
                      </Card.Header>
                      <Card.Content>支持拖动分割条调整栏宽，刷新后自动恢复。</Card.Content>
                    </Card.Root>
                    <Card.Root>
                      <Card.Header>
                        <Card.Title>标注矢量层</Card.Title>
                        <Badge tone="neutral">42 要素</Badge>
                      </Card.Header>
                    </Card.Root>
                  </Stack>
                </SplitPanel.Pane>
                <SplitPanel.Handle before="layers" after="stage" aria-label="调整工作台分栏" />
                <SplitPanel.Pane id="stage" label="主画布" defaultSize={66} minSize={40}>
                  <div
                    className="demo-dock-layout"
                    style={{
                      display: 'flex',
                      flexDirection:
                        dockedSide === 'bottom'
                          ? 'column'
                          : dockedSide === 'left'
                            ? 'row-reverse'
                            : 'row',
                      gap: '10px',
                      minHeight: '320px',
                    }}
                  >
                    <div ref={stageRef} className="demo-canvas-stage" style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--wii-muted)' }}>
                        拖动浮窗靠近左/右/下边缘触发停靠预览，按 Esc 取消移动或缩放，点击任意浮窗自动置顶。
                      </p>
                      {!dockedSide && (
                        <FloatingWindow
                          id="demo-win-layers"
                          title="属性浮窗"
                          boundsRef={stageRef}
                          defaultRect={{ x: 20, y: 56, width: 230, height: 170 }}
                          onDock={side => {
                            setDockedSide(side)
                            setLastEvent(`属性浮窗已停靠至 ${side}`)
                          }}
                        >
                          <Stack gap="xs">
                            <p style={{ margin: 0, fontSize: '0.8125rem' }}>
                              支持八方向缩放、磁吸辅助线与停靠状态保留。
                            </p>
                            <Input
                              aria-label="属性面板备注"
                              size="sm"
                              value={layerNote}
                              onChange={e => setLayerNote(e.target.value)}
                            />
                          </Stack>
                        </FloatingWindow>
                      )}
                      <FloatingWindow
                        id="demo-win-log"
                        title="实时监控"
                        boundsRef={stageRef}
                        defaultRect={{ x: 160, y: 88, width: 230, height: 150 }}
                      >
                        <p style={{ margin: 0, fontSize: '0.8125rem' }}>当前模型：{model}</p>
                      </FloatingWindow>
                    </div>
                    {dockedSide && (
                      <aside
                        aria-label="已停靠属性面板"
                        data-docked-side={dockedSide}
                        className="demo-dock-aside"
                        style={{
                          flex: dockedSide === 'bottom' ? '0 0 auto' : '0 0 220px',
                          border: '1px solid var(--wii-border)',
                          borderRadius: '10px',
                          background: 'var(--wii-surface)',
                          padding: '10px',
                          display: 'grid',
                          gap: '8px',
                          alignContent: 'start',
                        }}
                      >
                        <div className="demo-row-between">
                          <strong style={{ fontSize: '0.875rem' }}>属性面板（已停靠：{dockedSide}）</strong>
                          <Button size="xs" variant="outline" onClick={() => setDockedSide(null)}>
                            恢复浮窗
                          </Button>
                        </div>
                        <Input
                          aria-label="属性面板备注"
                          size="sm"
                          value={layerNote}
                          onChange={e => setLayerNote(e.target.value)}
                        />
                      </aside>
                    )}
                  </div>
                </SplitPanel.Pane>
              </SplitPanel.Group>
            </UIProvider>
          )}

          {view === 'ai' && session && (
            <>
              <div className="demo-page-head">
                <h1 className="demo-page-title">AI 助手与高风险审批</h1>
              </div>
              <ChatTranscript dependency={session.messages.length}>
                {session.messages.map(msg => (
                  <ChatMessage
                    key={msg.id}
                    role={msg.role}
                    content={msg.content}
                    streaming={msg.status === 'streaming'}
                    stopped={msg.status === 'stopped'}
                  >
                    {msg.toolCalls.map(tc => (
                      <ToolCall key={tc.id} tool={tc} />
                    ))}
                    {msg.approvals.map(apr => (
                      <ApprovalCard
                        key={apr.id}
                        approval={apr}
                        onApprove={() =>
                          handleApprovalDecision(msg.id, apr.id, apr.target, apr.impact, 'approved')
                        }
                        onDeny={() =>
                          handleApprovalDecision(msg.id, apr.id, apr.target, apr.impact, 'denied')
                        }
                      />
                    ))}
                  </ChatMessage>
                ))}
              </ChatTranscript>
              <ChatComposer
                value={prompt}
                onChange={setPrompt}
                onSend={handleSendPrompt}
                placeholder="输入消息..."
              />
            </>
          )}

          {view === 'settings' && (
            <>
              <div className="demo-page-head">
                <h1 className="demo-page-title">系统设置</h1>
              </div>
              <div className="demo-preferences">
                <Card.Root>
                  <Card.Header><Card.Title>外观</Card.Title></Card.Header>
                  <Card.Content>
                    <Radio.Group aria-label="视觉预设" orientation="horizontal" variant="card" className="demo-presets"
                      value={preset} onValueChange={v => onPresetChange(v as UIPreset)}>
                      {([['clean', '现代应用'], ['studio', '专业工作台'], ['expressive', '精品动效']] as const).map(([key, title]) => (
                        <Radio.Item key={key} value={key} label={
                          <span className="demo-preset-label">
                            <span className="demo-preview" data-preview={key} aria-hidden="true">
                              <span className="demo-preview-nav" />
                              <span className="demo-preview-pane"><i /><i /><i /></span>
                            </span>
                            {title}
                          </span>
                        } />
                      ))}
                    </Radio.Group>
                  </Card.Content>
                </Card.Root>
                <Card.Root>
                  <Card.Header><Card.Title>工作区偏好</Card.Title></Card.Header>
                  <Card.Content>
                    <div className="demo-settings-grid">
                      <div className="demo-field">
                        <span className="demo-field-label">部署区域</span>
                        <Select
                          aria-label="部署区域"
                          value={region}
                          onValueChange={setRegion}
                          options={[
                            { value: 'cn-shanghai', label: '华东（上海）' },
                            { value: 'cn-beijing', label: '华北（北京）' },
                            { value: 'us-west', label: '美西（硅谷）' },
                          ]}
                        />
                      </div>
                      <div className="demo-field">
                        <span className="demo-field-label">更新通道</span>
                        <Radio.Group aria-label="更新通道" orientation="horizontal"
                          value={releaseChannel} onValueChange={setReleaseChannel}>
                          <Radio.Item value="stable" label="稳定通道" />
                          <Radio.Item value="preview" label="预览通道" />
                        </Radio.Group>
                      </div>
                      <Switch
                        label="开启自动增量同步"
                        checked={autoSync}
                        onCheckedChange={setAutoSync}
                      />
                      <Checkbox
                        label="记录敏感操作审计日志"
                        checked={auditLog}
                        onChange={e => setAuditLog(e.target.checked)}
                      />
                    </div>
                    <div className="demo-field">
                      <label className="demo-field-label" htmlFor="maintenance">维护备注</label>
                      <Textarea
                        id="maintenance"
                        placeholder="添加备注"
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        rows={2}
                      />
                    </div>
                    <div className="demo-settings-footer">
                      <div className="demo-field">
                        <span className="demo-field-label">配额使用率</span>
                        <Progress label="配额使用率" value={64} showValue />
                      </div>
                      <SplitButton
                        label="保存设置"
                        onPrimaryClick={() => {
                          setLastEvent('系统设置已保存')
                          toast.show({ title: '设置已保存', variant: 'success' })
                        }}
                        items={[
                          {
                            id: 'export-json',
                            label: '导出配置 JSON',
                            onSelect: () => setLastEvent('已导出配置 JSON'),
                          },
                          {
                            id: 'reset-default',
                            label: '恢复默认值',
                            danger: true,
                            onSelect: () => {
                              setRegion('cn-shanghai')
                              setAutoSync(true)
                              setLastEvent('已恢复默认设置')
                            },
                          },
                        ]}
                      />
                    </div>
                  </Card.Content>
                </Card.Root>
              </div>
            </>
          )}
        </div>
      </Workspace>

      {/* Create Knowledge Base Dialog with Dirty-Draft Protection */}
      <Dialog.Root open={createOpen} onOpenChange={handleCreateDialogOpenChange}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>新建知识库</Dialog.Title>
            <Dialog.Close>
              <Button variant="ghost" size="sm" className="demo-dialog-close" aria-label="关闭弹窗">
                <X size={18} />
              </Button>
            </Dialog.Close>
          </Dialog.Header>
          <Dialog.Body>
            <div className="demo-form-stack">
              <div className="demo-field">
                <label className="demo-field-label" htmlFor="kb-create-name">
                  知识库名称
                </label>
                <Input
                  id="kb-create-name"
                  aria-label="知识库名称"
                  placeholder="例如：移动端接入指南"
                  value={draftName}
                  onChange={e => setDraftName(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="demo-field">
                <label className="demo-field-label" htmlFor="kb-create-owner">
                  负责团队
                </label>
                <Input
                  id="kb-create-owner"
                  aria-label="负责团队"
                  placeholder="例如：平台研发"
                  value={draftOwner}
                  onChange={e => setDraftOwner(e.target.value)}
                />
              </div>
            </div>
          </Dialog.Body>
          <Dialog.Footer>
            <Button variant="outline" onClick={() => handleCreateDialogOpenChange(false)}>
              取消
            </Button>
            <Button variant="primary" disabled={!draftName.trim()} onClick={handleCreateSubmit}>
              创建
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>

      <AlertDialog.Root open={discardOpen} onOpenChange={setDiscardOpen}>
        <AlertDialog.Content>
          <AlertDialog.Header>
            <AlertDialog.Title>放弃未保存的知识库草稿？</AlertDialog.Title>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <p style={{ margin: 0 }}>当前已填写「{draftName}」，关闭后内容将丢失。</p>
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <AlertDialog.Cancel>
              <Button variant="outline">继续编辑</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button
                variant="danger"
                onClick={() => {
                  setDraftName('')
                  setDiscardOpen(false)
                  setCreateOpen(false)
                }}
              >
                放弃草稿
              </Button>
            </AlertDialog.Action>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>

      <Drawer.Root open={mobileNavOpen} onOpenChange={next => setMobileNavOpen(next)} side="left">
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Wii Studio 导航</Drawer.Title>
            <Drawer.Close>
              <Button variant="ghost" size="sm" aria-label="关闭导航菜单">
                <X size={18} />
              </Button>
            </Drawer.Close>
          </Drawer.Header>
          <Drawer.Body>
            <Sidebar.Root aria-label="移动端主导航">
              <Sidebar.Item active={view === 'kb'} onClick={() => { setView('kb'); setMobileNavOpen(false) }}>
                <Database size={15} /> 知识库管理
              </Sidebar.Item>
              <Sidebar.Item active={view === 'canvas'} onClick={() => { setView('canvas'); setMobileNavOpen(false) }}>
                <LayoutGrid size={15} /> 空间工作台
              </Sidebar.Item>
              <Sidebar.Item active={view === 'ai'} onClick={() => { setView('ai'); setMobileNavOpen(false) }}>
                <Bot size={15} /> AI 助手与审批
              </Sidebar.Item>
              <Sidebar.Item active={view === 'settings'} onClick={() => { setView('settings'); setMobileNavOpen(false) }}>
                <Settings size={15} /> 系统设置
              </Sidebar.Item>
            </Sidebar.Root>
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>

      <CommandCenter
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        items={[
          { id: 'go-kb', label: '切换到：知识库管理', onSelect: () => setView('kb') },
          { id: 'go-canvas', label: '切换到：空间工作台', onSelect: () => setView('canvas') },
          { id: 'go-ai', label: '切换到：AI 助手与审批', onSelect: () => setView('ai') },
          { id: 'go-settings', label: '切换到：系统设置', onSelect: () => setView('settings') },
          { id: 'new-kb', label: '新建知识库', onSelect: () => setCreateOpen(true) },
        ]}
      />
    </div>
  )
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [density, setDensity] = useState<'compact' | 'default' | 'comfortable'>('default')
  const [preset, setPreset] = useState<UIPreset>('clean')

  return (
    <UIProvider theme={theme} density={density} preset={preset}>
      <Toast.Provider stacked>
        <DemoContent
          theme={theme}
          density={density}
          preset={preset}
          onThemeChange={setTheme}
          onDensityChange={setDensity}
          onPresetChange={setPreset}
        />
      </Toast.Provider>
    </UIProvider>
  )
}
