import { useMemo, useRef, useState } from 'react'
import {
  Bot,
  Database,
  Layers,
  LayoutGrid,
  Menu as MenuIcon,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
} from 'lucide-react'
import {
  Alert,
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
} from '@wii/ui'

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

const MODEL_OPTIONS = [
  { value: 'gemini-3-pro', label: 'Gemini 3 Pro' },
  { value: 'claude-4-sonnet', label: 'Claude 4 Sonnet' },
  { value: 'gpt-5-mini', label: 'GPT-5 Mini' },
]

function filterKbRow(row: KnowledgeBaseRow, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return row.name.toLowerCase().includes(q) || row.owner.toLowerCase().includes(q)
}

function DemoContent({
  theme,
  density,
  onThemeChange,
  onDensityChange,
}: {
  theme: 'light' | 'dark'
  density: 'compact' | 'default' | 'comfortable'
  onThemeChange: (next: 'light' | 'dark') => void
  onDensityChange: (next: 'compact' | 'default' | 'comfortable') => void
}) {
  const toast = useToast()
  const [view, setView] = useState<NavView>('kb')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [lastEvent, setLastEvent] = useState('就绪')

  // Knowledge Base state
  const [rows, setRows] = useState<KnowledgeBaseRow[]>(INITIAL_KB)
  const [query, setQuery] = useState('')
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
  const [notes, setNotes] = useState('优先使用 compact 密度与局部主题变量接入。')

  const { visibleSelectedKeys } = useMemo(
    () =>
      resolveEffectiveSelection(
        rows,
        r => r.id,
        selection.selectedKeys,
        query,
        filterKbRow,
      ),
    [rows, selection.selectedKeys, query],
  )

  const columns: DataTableColumn<KnowledgeBaseRow>[] = useMemo(
    () => [
      { id: 'name', header: '知识库名称', sortable: true, sortValue: r => r.name, cell: r => r.name },
      { id: 'owner', header: '负责团队', sortable: true, sortValue: r => r.owner, cell: r => r.owner },
      { id: 'docs', header: '文档数', sortable: true, sortValue: r => r.docs, cell: r => r.docs },
      {
        id: 'status',
        header: '状态',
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
            variant="outline"
            className="demo-mobile-nav-btn"
            aria-label="打开导航菜单"
            onClick={() => setMobileNavOpen(true)}
          >
            <MenuIcon size={14} /> 菜单
          </Button>
          <Layers size={18} />
          <span>Wii Studio</span>
          <Badge tone="primary" className="demo-dev-only">Demo 接入示例</Badge>
        </div>

        <div className="demo-toolbar-group">
          <Button size="sm" variant="outline" onClick={() => setCmdOpen(true)}>
            <Search size={14} /> 命令面板
          </Button>
          <AsyncButton
            size="sm"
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
          <div className="demo-inline" role="group" aria-label="密度切换">
            {([['compact', '紧凑'], ['default', '标准'], ['comfortable', '宽松']] as const).map(
              ([d, label]) => (
                <Button
                  key={d}
                  size="xs"
                  variant={density === d ? 'primary' : 'outline'}
                  aria-pressed={density === d}
                  onClick={() => onDensityChange(d)}
                >
                  {label}
                </Button>
              ),
            )}
          </div>
          <Button
            size="xs"
            variant="outline"
            aria-label={theme === 'light' ? '切换深色主题' : '切换浅色主题'}
            onClick={() => onThemeChange(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
          </Button>
        </div>
      </header>

      <Workspace
        className="demo-workspace"
        header={
          <div style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div style={{ width: narrowToolbar ? '220px' : '100%', maxWidth: '640px' }}>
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
            <Button size="xs" variant="ghost" className="demo-dev-only" onClick={() => setNarrowToolbar(v => !v)}>
              {narrowToolbar ? '展开工具栏' : '测试窄工具栏'}
            </Button>
          </div>
        }
        sidebar={
          <Sidebar.Root aria-label="主导航">
            <Sidebar.Item active={view === 'kb'} onClick={() => setView('kb')}>
              <Database size={15} /> 知识库管理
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
        inspector={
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
        }
        statusBar={
          <StatusBar.Root data-testid="demo-status-bar">
            <StatusBar.Section>
              <StatusBar.Item>视图: {view.toUpperCase()}</StatusBar.Item>
              <StatusBar.Item>模型: {model}</StatusBar.Item>
              <StatusBar.Item>已选知识库: {visibleSelectedKeys.length}</StatusBar.Item>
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
              <div className="demo-row-between">
                <div>
                  <h1 style={{ margin: 0, fontSize: '1.125rem' }}>企业知识库管理</h1>
                  <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--wii-muted)' }}>
                    演示 DataTable 稳定行键、筛选有效选择范围、BulkActions 失败重试与 Dialog 脏草稿保护。
                  </p>
                </div>
                <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus size={14} /> 新建知识库
                </Button>
              </div>

              <Input
                type="search"
                aria-label="搜索知识库"
                placeholder="按知识库名称或负责团队筛选..."
                value={query}
                onChange={e => setQuery(e.target.value)}
              />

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
                rows={rows}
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
            <>
              <div className="demo-row-between">
                <h1 style={{ margin: 0, fontSize: '1.125rem' }}>空间工作台（SplitPanel + FloatingWindow）</h1>
                {dockedSide && (
                  <Button size="xs" variant="outline" onClick={() => setDockedSide(null)}>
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
            </>
          )}

          {view === 'ai' && session && (
            <>
              <h1 style={{ margin: 0, fontSize: '1.125rem' }}>AI 助手与高风险审批</h1>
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
            <Stack gap="md">
              <h1 style={{ margin: 0, fontSize: '1.125rem' }}>系统设置</h1>
              <Alert variant="info" title="独立消费边界说明">
                本示例位于 demo/ 目录，仅引用 @wii/ui 与 @wii/ui/styles.css，不依赖 Tailwind 或内部源码。
              </Alert>
              <Card.Root>
                <Card.Header>
                  <Card.Title>工作区偏好</Card.Title>
                </Card.Header>
                <Card.Content>
                  <Stack gap="md">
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
                    <Radio.Group
                      aria-label="更新通道"
                      value={releaseChannel}
                      onValueChange={setReleaseChannel}
                    >
                      <Radio.Item value="stable" label="稳定通道 (Stable)" />
                      <Radio.Item value="preview" label="预览通道 (Preview)" />
                    </Radio.Group>
                    <Textarea
                      aria-label="维护备注"
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      rows={3}
                    />
                    <Progress label="配额使用率" value={64} showValue />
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
                  </Stack>
                </Card.Content>
              </Card.Root>
            </Stack>
          )}
        </div>
      </Workspace>

      {/* Create Knowledge Base Dialog with Dirty-Draft Protection */}
      <Dialog.Root open={createOpen} onOpenChange={handleCreateDialogOpenChange}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>新建知识库</Dialog.Title>
            <Dialog.Close>
              <Button variant="ghost" size="xs" aria-label="关闭弹窗">
                ×
              </Button>
            </Dialog.Close>
          </Dialog.Header>
          <Dialog.Body>
            <Stack gap="sm">
              <Input
                aria-label="知识库名称"
                placeholder="例如：移动端接入指南"
                value={draftName}
                onChange={e => setDraftName(e.target.value)}
              />
              <Input
                aria-label="负责团队"
                placeholder="例如：平台研发"
                value={draftOwner}
                onChange={e => setDraftOwner(e.target.value)}
              />
            </Stack>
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
              <Button variant="ghost" size="xs" aria-label="关闭导航菜单">×</Button>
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
  const [density, setDensity] = useState<'compact' | 'default' | 'comfortable'>('compact')

  return (
    <UIProvider theme={theme} density={density}>
      <Toast.Provider stacked>
        <DemoContent
          theme={theme}
          density={density}
          onThemeChange={setTheme}
          onDensityChange={setDensity}
        />
      </Toast.Provider>
    </UIProvider>
  )
}
