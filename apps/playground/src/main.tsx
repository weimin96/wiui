import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Layers, Moon, Sun, Monitor, FileText, SlidersHorizontal, X, RotateCcw, MoreVertical } from 'lucide-react'
import { AgentTimeline, AlertDialog, ApprovalCard, AsyncButton, Badge, BulkActions, Button, Card, ChatComposer, ChatMessage, ChatTranscript, Citation, Combobox, CommandCenter, ContextMenu, DataTable, Dialog, Dock, Drawer, DropdownMenu, FileTree, FloatingWindow, IconButton, Input, Inspector, MorphCard, OverflowTooltip, Popover, Sidebar, Slider, Sortable, SplitPanel, StatusBar, Table, Tabs, TextEffect, Toast, ToolCall, Toolbar, Tooltip, UIProvider, UIPortal, Workspace, createAIStore, reduceAIEvents, resolveEffectiveSelection, useToast, type AIEvent, type DataTableColumn, type FloatingDockSide, type SelectionState } from '@wii/ui'
import '@wii/ui/styles.css'
import './style.css'
import catalogData from '../../../COMPONENTS.json'
import apiManifest from './api-manifest.json'
import { SettingsPage } from '../../../registry/blocks/SettingsPage.js'

const themes = [
  ['light', '浅色', Sun], ['dark', '深色', Moon], ['system', '系统', Monitor],
] as const
const densities = [['compact', '紧凑'], ['default', '标准'], ['comfortable', '宽松']] as const
const files = ['组件设计规范', '交互验收清单', '主题变量表']
const shades = ['primary', 'success', 'warning', 'danger', 'muted', 'border'] as const

function Sample({ name, initial }: { name: string; initial: 'light' | 'dark' }) {
  const [theme, setTheme] = useState<typeof themes[number][0]>(initial)
  const [density, setDensity] = useState<typeof densities[number][0]>('default')
  const [query, setQuery] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const matches = files.filter(file => file.includes(query.trim()))

  return <UIProvider theme={theme} density={density}>
    <section aria-label={name} className="sample">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2>{name}</h2>
        <div className="flex gap-1" role="group" aria-label="主题">
          {themes.map(([key, label, Icon]) =>
            <IconButton
              key={key}
              size="sm"
              variant={theme === key ? 'secondary' : 'ghost'}
              aria-label={label}
              aria-pressed={theme === key}
              onClick={() => setTheme(key)}
            >
              <Icon size={16} />
            </IconButton>)}
        </div>
      </div>
      <div className="density flex" role="group" aria-label="信息密度">
        {densities.map(([key, label]) =>
          <Button
            key={key}
            size="sm"
            variant={density === key ? 'secondary' : 'ghost'}
            aria-pressed={density === key}
            onClick={() => setDensity(key)}
          >
            {label}
          </Button>)}
      </div>
      <div className="sheet">
        <div className="flex gap-2 flex-wrap">
          <div style={{ flex: '1 1 160px', minWidth: 0 }}>
            <Input
              type="search"
              aria-label="筛选文件"
              placeholder="筛选文件"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </div>
          <Button variant="primary" onClick={() => dialog.current?.showModal()}>
            <SlidersHorizontal size={15} />查看参数
          </Button>
        </div>
        <ul aria-live="polite">
          {matches.map(file => <li key={file}><FileText />{file}</li>)}
          {!matches.length && <li>没有匹配项<Button size="xs" variant="outline" onClick={() => setQuery('')}>清除筛选</Button></li>}
        </ul>
      </div>
      <div className="flex gap-2" aria-label="语义色">
        {shades.map(key => <div key={key} className="swatch" title={key}
          style={{ backgroundColor: 'var(--wii-' + key + ')' }} />)}
      </div>
      <UIPortal target={document.body}>
        <dialog ref={dialog} aria-label={name + '参数'}>
          <div className="flex items-center justify-between gap-4">
            <h2>{name}参数</h2>
            <button aria-label="关闭" onClick={() => dialog.current?.close()}><X /></button>
          </div>
          <p>主题　{themes.find(t => t[0] === theme)?.[1]}</p>
          <p>密度　{densities.find(d => d[0] === density)?.[1]}</p>
          <code>--wii-primary</code>
        </dialog>
      </UIPortal>
    </section>
  </UIProvider>
}

function ControlsLab() {
  const [name, setName] = useState('记忆条目-默认')
  const [saving, setSaving] = useState(false)
  const [submitCount, setSubmitCount] = useState(0)
  const [failNext, setFailNext] = useState(false)
  const [status, setStatus] = useState('')

  const handleSave = () => {
    if (saving) return
    setSaving(true)
    setStatus('')
    setSubmitCount(c => c + 1)
    setTimeout(() => {
      setSaving(false)
      if (failNext) {
        setStatus('保存失败，修改已保留。请重试。')
      } else {
        setStatus(`已保存「${name}」`)
      }
    }, 350)
  }

  return (
    <section aria-label="P1.1 基础控件" className="sample" style={{ marginTop: '24px' }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2>基础控件：防重复保存与 IME 保护</h2>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={failNext}
              onChange={e => setFailNext(e.target.checked)}
            />
            模拟失败
          </label>
          <IconButton
            aria-label="重置示例"
            onClick={() => {
              setName('记忆条目-默认')
              setSubmitCount(0)
              setStatus('')
            }}
          >
            <RotateCcw aria-hidden="true" />
          </IconButton>
        </div>
      </div>
      <div className="flex gap-2 flex-wrap items-center">
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <Input
            aria-label="条目名称"
            value={name}
            invalid={status.includes('失败')}
            onChange={e => setName(e.target.value)}
            onEnter={handleSave}
          />
        </div>
        <Button variant="primary" loading={saving} onClick={handleSave}>
          保存修改
        </Button>
      </div>
      <p aria-live="polite" data-testid="p1-1-status">
        提交次数：{submitCount}{status ? ` · ${status}` : ''}
      </p>
    </section>
  )
}

function TooltipCardLab() {
  const [narrow, setNarrow] = useState(true)
  const [selected, setSelected] = useState(false)
  const [lastAction, setLastAction] = useState('无')
  const longPath = 'mcp-suite/production/servers/filesystem-readonly-config-v2.json'

  return (
    <section aria-label="P1.2 Tooltip 与 Card" className="sample" style={{ marginTop: '24px' }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2>Tooltip 与 Card：截断感知与独立菜单</h2>
        <Button size="sm" variant="outline" onClick={() => setNarrow(v => !v)}>
          {narrow ? '拉宽容器' : '收窄容器'}
        </Button>
      </div>
      <div style={{ maxWidth: narrow ? '260px' : '100%' }}>
        <Card.Root interactive selected={selected}>
          <Card.Header>
            <Card.Title>
              <Card.PrimaryAction onClick={() => setLastAction('进入详情')}>
                <OverflowTooltip text={longPath} />
              </Card.PrimaryAction>
            </Card.Title>
            <Card.Actions>
              <input
                type="checkbox"
                aria-label="选择配置卡片"
                checked={selected}
                onChange={e => {
                  setSelected(e.target.checked)
                  setLastAction(e.target.checked ? '已勾选' : '取消勾选')
                }}
              />
              <Tooltip.Root>
                <Tooltip.Trigger>
                  <IconButton
                    aria-label="卡片菜单"
                    onClick={() => setLastAction('打开菜单')}
                  >
                    <MoreVertical aria-hidden="true" />
                  </IconButton>
                </Tooltip.Trigger>
                <Tooltip.Content>更多配置操作</Tooltip.Content>
              </Tooltip.Root>
            </Card.Actions>
          </Card.Header>
          <Card.Content>只读文件系统配置 · 最近同步成功</Card.Content>
        </Card.Root>
      </div>
      <p aria-live="polite" data-testid="p1-2-status">最近动作：{lastAction}</p>
    </section>
  )
}

function ToastLab() {
  const toast = useToast()
  const [retried, setRetried] = useState(0)

  return (
    <section aria-label="P1.3 Toast 通知" className="sample" style={{ marginTop: '24px' }}>
      <h2>Toast：异步任务更新、合并计数与失败重试</h2>
      <div className="flex gap-2 flex-wrap">
        <Button
          variant="primary"
          onClick={() => {
            const id = toast.show({ taskId: 'sync-job', title: '正在同步配置…', variant: 'loading' })
            setTimeout(() => {
              toast.update(id, {
                title: '同步失败',
                description: '远端超时，可立即重试。',
                variant: 'danger',
                persistent: true,
                action: {
                  label: '立即重试',
                  onClick: () => {
                    setRetried(c => c + 1)
                    toast.update(id, { title: '重试同步成功', variant: 'success', persistent: false, duration: 4000 })
                  },
                },
              })
            }, 150)
          }}
        >
          启动异步任务
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            for (let i = 0; i < 10; i += 1) {
              toast.show({ dedupeKey: 'err-409', title: '版本冲突 409', variant: 'danger' })
            }
          }}
        >
          触发 10 次同错
        </Button>
      </div>
      <p data-testid="p1-3-retried">已重试：{retried}</p>
    </section>
  )
}

function DialogLab() {
  const [open, setOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [savedName, setSavedName] = useState('工作流配置 v1')
  const [draft, setDraft] = useState(savedName)
  const [error, setError] = useState('')
  const toast = useToast()

  const dirty = draft !== savedName

  return (
    <section aria-label="P1.4 Dialog 与 AlertDialog" className="sample" style={{ marginTop: '24px' }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2>Dialog 与 AlertDialog：脏草稿嵌套确认与失败保留</h2>
        <Dialog.Root
          open={open}
          onOpenChange={(next, { reason }) => {
            if (!next && dirty && reason !== 'submit') {
              setConfirmOpen(true)
              return
            }
            setOpen(next)
            if (next) {
              setDraft(savedName)
              setError('')
            }
          }}
        >
          <Dialog.Trigger>
            <Button variant="primary">编辑配置名称</Button>
          </Dialog.Trigger>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>重命名配置</Dialog.Title>
              <Dialog.Close>
                <IconButton aria-label="关闭弹窗">
                  <X aria-hidden="true" />
                </IconButton>
              </Dialog.Close>
            </Dialog.Header>
            <Dialog.Body>
              <label style={{ display: 'grid', gap: '6px' }}>
                <span>配置名称（含“冲突”将模拟保存失败）</span>
                <Input
                  aria-label="配置名称"
                  value={draft}
                  invalid={Boolean(error)}
                  onChange={e => setDraft(e.target.value)}
                />
              </label>
              {error && (
                <p role="alert" style={{ color: 'var(--wii-danger)', marginTop: '8px' }}>
                  {error}
                </p>
              )}
            </Dialog.Body>
            <Dialog.Footer>
              <Dialog.Close>
                <Button>取消</Button>
              </Dialog.Close>
              <Button
                variant="primary"
                onClick={() => {
                  if (draft.includes('冲突')) {
                    setError('保存失败，修改已保留。请重试。')
                    return
                  }
                  setSavedName(draft)
                  setError('')
                  setOpen(false)
                  toast.show({ title: `已更新为「${draft}」`, variant: 'success' })
                }}
              >
                保存修改
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>
      </div>
      <p data-testid="p1-4-saved">当前名称：{savedName}</p>

      <AlertDialog.Root open={confirmOpen} onOpenChange={next => setConfirmOpen(next)}>
        <AlertDialog.Content>
          <AlertDialog.Header>
            <AlertDialog.Title>放弃未保存的修改？</AlertDialog.Title>
          </AlertDialog.Header>
          <AlertDialog.Description>当前草稿尚未保存，关闭后将丢失修改。</AlertDialog.Description>
          <AlertDialog.Footer>
            <AlertDialog.Cancel>
              <Button>继续编辑</Button>
            </AlertDialog.Cancel>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmOpen(false)
                setOpen(false)
              }}
            >
              放弃修改
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </section>
  )
}

function OverlaysTabsLab() {
  const [menuResult, setMenuResult] = useState('无')

  return (
    <section aria-label="P1.5 浮层与标签页" className="sample" style={{ marginTop: '24px' }}>
      <h2>Drawer、Popover、DropdownMenu 与 Tabs</h2>
      <div className="flex gap-2 flex-wrap">
        <Drawer.Root side="right">
          <Drawer.Trigger>
            <Button variant="outline">打开抽屉</Button>
          </Drawer.Trigger>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>侧边抽屉</Drawer.Title>
              <Drawer.Close>
                <IconButton aria-label="关闭抽屉">
                  <X aria-hidden="true" />
                </IconButton>
              </Drawer.Close>
            </Drawer.Header>
            <Drawer.Body>抽屉内容可独立滚动。</Drawer.Body>
            <Drawer.Footer>
              <Drawer.Close>
                <Button>完成</Button>
              </Drawer.Close>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer.Root>

        <Popover.Root>
          <Popover.Trigger>
            <Button variant="outline">打开气泡</Button>
          </Popover.Trigger>
          <Popover.Content>
            <p style={{ margin: '0 0 8px' }}>气泡内可放置交互控件。</p>
            <Popover.Close>
              <Button size="sm" variant="primary">
                知道了
              </Button>
            </Popover.Close>
          </Popover.Content>
        </Popover.Root>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <Button variant="outline">更多菜单</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={() => setMenuResult('已复制')}>复制路径</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setMenuResult('已归档')}>归档条目</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>
      <p data-testid="p1-5-menu">菜单操作：{menuResult}</p>

      <Tabs.Root defaultValue="spec">
        <Tabs.List aria-label="工作区标签">
          <Tabs.Trigger value="spec">规格</Tabs.Trigger>
          <Tabs.Trigger value="history">历史</Tabs.Trigger>
          <Tabs.Trigger value="access">权限</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="spec">规格详情视图</Tabs.Content>
        <Tabs.Content value="history">变更历史视图</Tabs.Content>
        <Tabs.Content value="access">访问权限视图</Tabs.Content>
      </Tabs.Root>
    </section>
  )
}

function SplitPanelWorkspaceLab() {
  const [items, setItems] = useState([
    { id: 'mem-1', name: 'agent-memory/prod/user-preferences-long-title-2026.json', version: 1 },
    { id: 'mem-2', name: 'mcp-suite/servers/knowledge-base-readonly-config.json', version: 2 },
  ])
  const [activeId, setActiveId] = useState('mem-1')
  const [renameOpen, setRenameOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const activeItem = items.find(i => i.id === activeId) ?? items[0]!

  const openRename = (item: typeof activeItem) => {
    setActiveId(item.id)
    setDraft(item.name)
    setError('')
    setRenameOpen(true)
  }

  return (
    <section aria-label="P1.6 SplitPanel 工作台" className="sample" style={{ marginTop: '24px' }}>
      <h2>SplitPanel 试验与跨组件验收</h2>
      <SplitPanel.Group storageKey="wii-playground-split-v1" narrowBreakpoint={520}>
        <SplitPanel.Pane id="list" label="记忆列表" defaultSize={38} minSize={180}>
          <div style={{ display: 'grid', gap: '8px' }}>
            {items.map(item => (
              <Card.Root key={item.id} interactive selected={item.id === activeId}>
                <Card.Header>
                  <Card.Title>
                    <Card.PrimaryAction onClick={() => setActiveId(item.id)}>
                      <OverflowTooltip text={item.name} />
                    </Card.PrimaryAction>
                  </Card.Title>
                  <Card.Actions>
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger>
                        <IconButton aria-label={`操作 ${item.id}`}>
                          <MoreVertical aria-hidden="true" />
                        </IconButton>
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Content>
                        <DropdownMenu.Item onSelect={() => openRename(item)}>
                          重命名
                        </DropdownMenu.Item>
                      </DropdownMenu.Content>
                    </DropdownMenu.Root>
                  </Card.Actions>
                </Card.Header>
                <Card.Content>版本 v{item.version}</Card.Content>
              </Card.Root>
            ))}
          </div>
        </SplitPanel.Pane>
        <SplitPanel.Handle before="list" after="detail" aria-label="调整工作区分栏" />
        <SplitPanel.Pane id="detail" label="对象详情" defaultSize={62} minSize={200}>
          <div style={{ display: 'grid', gap: '12px' }}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <strong data-testid="p1-6-active-name">{activeItem.name}</strong>
              <SplitPanel.ResetButton />
            </div>
            <p>当前版本：v{activeItem.version}</p>
            <div>
              <Button variant="primary" onClick={() => openRename(activeItem)}>
                重命名当前项
              </Button>
            </div>
          </div>
        </SplitPanel.Pane>
      </SplitPanel.Group>

      <Dialog.Root open={renameOpen} onOpenChange={next => setRenameOpen(next)}>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>重命名记忆条目</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>
            <Input
              aria-label="记忆名称"
              value={draft}
              invalid={Boolean(error)}
              onChange={e => setDraft(e.target.value)}
            />
            {error && (
              <p role="alert" style={{ color: 'var(--wii-danger)', marginTop: '8px' }}>
                {error}
              </p>
            )}
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Close>
              <Button>取消</Button>
            </Dialog.Close>
            <Button
              variant="primary"
              onClick={() => {
                if (draft.includes('冲突')) {
                  setError('版本冲突，修改已保留。请重试。')
                  return
                }
                setItems(prev =>
                  prev.map(i =>
                    i.id === activeItem.id ? { ...i, name: draft, version: i.version + 1 } : i,
                  ),
                )
                setRenameOpen(false)
                toast.show({ title: '记忆条目已更新', variant: 'success' })
              }}
            >
              保存重命名
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </section>
  )
}

function WorkspaceP2Lab() {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [narrowStage, setNarrowStage] = useState(false)
  const [activeNav, setActiveNav] = useState('inspector')
  const [lastRun, setLastRun] = useState('待命')

  return (
    <section aria-label="P2.3 空间工作台" className="sample" style={{ marginTop: '24px' }}>
      <h2>FloatingWindow、Dock、Toolbar 与 Sidebar</h2>
      <Toolbar.Root aria-label="工作台主操作">
        <Toolbar.Button variant="primary" onClick={() => setLastRun('已执行同步')}>
          执行任务
        </Toolbar.Button>
        <Toolbar.Button variant="outline" onClick={() => setNarrowStage(v => !v)}>
          {narrowStage ? '恢复宽舞台' : '模拟外屏移除/缩窄'}
        </Toolbar.Button>
        <Toolbar.Separator />
        <span data-testid="p2-3-status">状态：{lastRun}</span>
      </Toolbar.Root>

      <div className="grid gap-3 md:grid-cols-[180px_minmax(0,1fr)_220px]">
        <Sidebar.Root storageKey="wii-pg-sidebar-v1">
          <Sidebar.Header>
            <strong>导航</strong>
            <Sidebar.Toggle />
          </Sidebar.Header>
          <Sidebar.Nav>
            <Sidebar.Item active={activeNav === 'inspector'} onClick={() => setActiveNav('inspector')}>
              Modra 属性
            </Sidebar.Item>
            <Sidebar.Item active={activeNav === 'tasks'} onClick={() => setActiveNav('tasks')}>
              DevBridge 任务
            </Sidebar.Item>
          </Sidebar.Nav>
        </Sidebar.Root>

        <div
          ref={stageRef}
          data-testid="p2-3-stage"
          style={{
            position: 'relative',
            minHeight: '240px',
            width: narrowStage ? '260px' : '100%',
            maxWidth: '100%',
            border: '1px dashed var(--wii-border)',
            borderRadius: '8px',
            overflow: 'hidden',
          }}
        >
          <FloatingWindow
            id="modra-props"
            title="Modra 属性面板"
            boundsRef={stageRef}
            storageKey="wii-pg-fw-v1"
            defaultRect={{ x: 16, y: 16, width: 220, height: 150 }}
            minWidth={180}
            minHeight={120}
          >
            <p style={{ margin: 0 }}>支持方向键移动、拖拽磁吸与边界裁剪。</p>
          </FloatingWindow>
        </div>

        <Dock title="DevBridge 任务详情" storageKey="wii-pg-dock-v1">
          <p style={{ margin: 0 }}>任务 #108 · 当前视图：{activeNav}</p>
        </Dock>
      </div>
    </section>
  )
}

function CommandsSortableLab() {
  const [cmdOpen, setCmdOpen] = useState(false)
  const [lastCmd, setLastCmd] = useState('无')
  const [ctxResult, setCtxResult] = useState('无')
  const [steps, setSteps] = useState([
    { id: 'step-1', title: '1. 读取索引' },
    { id: 'step-2', title: '2. 校验规则' },
    { id: 'step-3', title: '3. 发布预览' },
  ])

  return (
    <section aria-label="P2.4 排序、命令中心与右键菜单" className="sample" style={{ marginTop: '24px' }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2>Sortable、CommandCenter 与 ContextMenu</h2>
        <Button variant="primary" size="sm" onClick={() => setCmdOpen(true)}>
          打开命令中心 (⌘K)
        </Button>
      </div>

      <CommandCenter
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        items={[
          { id: 'sync', label: '立即同步配置', shortcut: '⌘S', onSelect: () => setLastCmd('立即同步配置') },
          { id: 'clean', label: '清理缓存', onSelect: () => setLastCmd('清理缓存') },
        ]}
      />
      <p data-testid="p2-4-cmd">最近命令：{lastCmd}</p>

      <Sortable
        items={steps}
        onReorder={setSteps}
        getLabel={item => item.title}
        renderItem={item => <span>{item.title}</span>}
      />

      <ContextMenu.Root>
        <ContextMenu.Trigger>
          <div
            tabIndex={0}
            data-testid="p2-4-ctx-zone"
            style={{
              padding: '12px',
              border: '1px dashed var(--wii-border)',
              borderRadius: '8px',
            }}
          >
            在此右键或按 Shift+F10 打开上下文菜单（最近：{ctxResult}）
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item onSelect={() => setCtxResult('复制节点')}>复制节点</ContextMenu.Item>
          <ContextMenu.Item onSelect={() => setCtxResult('锁定位置')}>锁定位置</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>
    </section>
  )
}

type McpSourceRow = { id: string; name: string; status: string; docs: number }

function DataDenseP3Lab() {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [widths, setWidths] = useState<Record<string, number>>({ name: 160 })
  const [selection, setSelection] = useState<SelectionState>({ scope: 'page', selectedKeys: [] })
  const [rows, setRows] = useState<McpSourceRow[]>([
    { id: 'ds-1', name: 'MCP-研发知识库', status: '就绪', docs: 120 },
    { id: 'ds-2', name: 'MCP-安全审计库', status: '就绪', docs: 48 },
    { id: 'ds-3', name: 'MCP-产品设计库', status: '待同步', docs: 86 },
  ])

  const columns: DataTableColumn<McpSourceRow>[] = [
    { id: 'name', header: '数据源名称', width: 160, sortable: true, sortValue: r => r.name, cell: r => r.name },
    { id: 'status', header: '状态', cell: r => r.status },
    { id: 'docs', header: '文档数', sortable: true, sortValue: r => r.docs, cell: r => r.docs },
    {
      id: 'ops',
      header: '操作',
      cell: r => (
        <div className="flex gap-1">
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              setRows(prev =>
                prev.map(item =>
                  item.id === r.id ? { ...item, status: '已更新', docs: item.docs + 1 } : item,
                ),
              )
            }
          >
            更新 {r.id}
          </Button>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => setRows(prev => prev.filter(item => item.id !== r.id))}
          >
            删除 {r.id}
          </Button>
        </div>
      ),
    },
  ]

  const { visibleSelectedKeys } = resolveEffectiveSelection(
    rows,
    r => r.id,
    selection.selectedKeys,
    query,
    (r, q) => r.name.includes(q),
  )

  return (
    <section aria-label="P3 数据密集工作台" className="sample" style={{ marginTop: '24px' }}>
      <h2>企业知识库目录与 MCP Suite 数据源</h2>
      <div className="grid gap-3 md:grid-cols-[200px_minmax(0,1fr)]">
        <FileTree
          height={210}
          nodes={[
            {
              id: 'kb-dir',
              label: '企业知识库',
              kind: 'folder',
              children: [
                { id: 'kb-arch', label: '架构决策.md', kind: 'file' },
                { id: 'kb-sec', label: '权限矩阵.md', kind: 'file' },
              ],
            },
          ]}
        />
        <div style={{ display: 'grid', gap: '8px', minWidth: 0 }}>
          <Input
            aria-label="筛选 MCP 数据源"
            placeholder="筛选 MCP 数据源…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <BulkActions
            selectedIds={visibleSelectedKeys}
            onClearSelection={() => setSelection({ scope: 'page', selectedKeys: [] })}
            actions={[
              {
                id: 'sync-ds',
                label: '批量同步',
                onExecute: async ids => ids.map(id => ({ id, status: 'success' as const })),
              },
            ]}
          />
          <DataTable
            rows={rows}
            columns={columns}
            getRowKey={r => r.id}
            page={page}
            onPageChange={setPage}
            pageSize={2}
            filterQuery={query}
            filterPredicate={(r, q) => r.name.includes(q)}
            selection={selection}
            onSelectionChange={setSelection}
            columnWidths={widths}
            onColumnWidthsChange={setWidths}
          />
        </div>
      </div>
    </section>
  )
}

function AIInteractionP4Lab() {
  const [store, setStore] = useState(() => createAIStore('s1'))
  const session = store.sessions.s1!

  const replaySynthetic = () => {
    const events: AIEvent[] = [
      { type: 'connection.state', sessionId: 's1', eventId: 'conn-1', status: 'reconnecting', seq: 0 },
      { type: 'connection.state', sessionId: 's1', eventId: 'conn-2', status: 'connected', seq: 1 },
      { type: 'message.start', sessionId: 's1', eventId: 'm1-start', messageId: 'm1', role: 'assistant', seq: 2 },
      // Out of order chunks + duplicate + private reasoning + cross-session late message
      { type: 'message.delta', sessionId: 's1', eventId: 'm1-c2', messageId: 'm1', seq: 4, chunk: '并生成回滚方案。' },
      { type: 'message.delta', sessionId: 's1', eventId: 'm1-c1', messageId: 'm1', seq: 3, chunk: '已完成安全检查，' },
      { type: 'message.delta', sessionId: 's1', eventId: 'm1-c1', messageId: 'm1', seq: 3, chunk: '已完成安全检查，' },
      { type: 'message.delta', sessionId: 's1', eventId: 'm1-priv', messageId: 'm1', seq: 5, chunk: 'SECRET_REASONING', visibility: 'private_reasoning' },
      { type: 'message.delta', sessionId: 's2', eventId: 's2-late', messageId: 'm99', seq: 6, chunk: 'CROSS_SESSION_LEAK' },
      {
        type: 'tool.update',
        sessionId: 's1',
        eventId: 't1-done',
        messageId: 'm1',
        seq: 7,
        toolCallId: 't1',
        name: 'audit_config',
        status: 'completed',
        safeArgs: { env: 'staging' },
        rawSensitiveArgs: { token: 'sk-live-secret' },
        summary: '校验通过',
      },
      {
        type: 'citation.add',
        sessionId: 's1',
        eventId: 'cit-1',
        messageId: 'm1',
        seq: 8,
        citation: { id: 'c1', title: '分发与回退规范', source: 'docs/release.md' },
      },
      {
        type: 'approval.update',
        sessionId: 's1',
        eventId: 'ap-1',
        messageId: 'm1',
        seq: 9,
        approval: {
          id: 'ap-deploy',
          target: 'staging-mcp-router',
          impact: '热更新路由配置（零停机）',
          status: 'pending',
        },
      },
    ]
    setStore(prev => reduceAIEvents(prev, events))
  }

  const stopAndInjectLateChunk = () => {
    setStore(prev =>
      reduceAIEvents(prev, [
        { type: 'message.stop', sessionId: 's1', eventId: 'm1-stop', messageId: 'm1', seq: 10 },
        { type: 'message.delta', sessionId: 's1', eventId: 'm1-late', messageId: 'm1', seq: 11, chunk: 'LATE_AFTER_STOP' },
      ]),
    )
  }

  return (
    <section aria-label="P4 AI 交互回放" className="sample" style={{ marginTop: '24px' }}>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2>AI 合成事件回放、审批与流式对话</h2>
        <div className="flex gap-2 flex-wrap">
          <Button size="sm" variant="primary" onClick={replaySynthetic}>
            回放合成事件
          </Button>
          <Button size="sm" variant="outline" onClick={stopAndInjectLateChunk}>
            停止并注入迟到片段
          </Button>
        </div>
      </div>

      <AgentTimeline
        steps={[
          { id: 'st-1', title: '事件去重与乱序重组', status: session.messages.length > 0 ? 'completed' : 'pending' },
          { id: 'st-2', title: `连接状态：${session.connection}`, status: session.connection === 'connected' ? 'completed' : 'running' },
        ]}
      />

      <ChatTranscript dependency={session.messages.map(m => m.content + m.status).join('|')} height={260}>
        {session.messages.map(msg => (
          <ChatMessage
            key={msg.id}
            role={msg.role}
            content={msg.content}
            streaming={msg.status === 'streaming'}
            stopped={msg.status === 'stopped'}
          >
            {msg.toolCalls.map(t => (
              <ToolCall key={t.id} tool={t} />
            ))}
            <Citation citations={msg.citations} />
            {msg.approvals.map(a => (
              <ApprovalCard
                key={a.id}
                approval={a}
                onApprove={id =>
                  setStore(prev =>
                    reduceAIEvents(prev, [
                      {
                        type: 'approval.update',
                        sessionId: 's1',
                        eventId: `ap-ok-${id}`,
                        messageId: msg.id,
                        seq: 99,
                        approval: { ...a, status: 'approved' },
                      },
                    ]),
                  )
                }
                onDeny={id =>
                  setStore(prev =>
                    reduceAIEvents(prev, [
                      {
                        type: 'approval.update',
                        sessionId: 's1',
                        eventId: `ap-no-${id}`,
                        messageId: msg.id,
                        seq: 99,
                        approval: { ...a, status: 'denied' },
                      },
                    ]),
                  )
                }
              />
            ))}
          </ChatMessage>
        ))}
      </ChatTranscript>

      <ChatComposer
        onSend={({ text }) => {
          const id = `user-${Date.now()}`
          setStore(prev =>
            reduceAIEvents(prev, [
              { type: 'message.start', sessionId: 's1', eventId: `${id}-s`, messageId: id, role: 'user', seq: 0 },
              { type: 'message.done', sessionId: 's1', eventId: `${id}-d`, messageId: id, seq: 1, finalText: text },
            ]),
          )
        }}
      />
    </section>
  )
}

function CatalogExplorerP5Lab() {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'preview' | 'planned'>('all')
  const [showAll, setShowAll] = useState(false)
  const [selectedName, setSelectedName] = useState<string>('Button')
  const [slowMotion, setSlowMotion] = useState(false)
  const [replayKey, setReplayKey] = useState(0)

  const matches = catalogData.components.filter(c => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false
    const q = query.trim().toLowerCase()
    if (!q) return true
    return `${c.name} ${c.family} ${c.phase}`.toLowerCase().includes(q)
  })
  const visibleMatches = showAll ? matches : matches.slice(0, 16)
  const selectedApi = apiManifest.components.find(c => c.name === selectedName) ?? apiManifest.components[0]

  return (
    <section aria-label="P5.3 组件目录只读检索" className="sample" style={{ marginTop: '24px' }}>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2>组件目录与自动 API / 动效实验室（96 项）</h2>
        <div className="flex gap-1" role="group" aria-label="按成熟度筛选">
          {([
            ['all', '全部'],
            ['preview', '已可用'],
            ['planned', '规划中'],
          ] as const).map(([key, label]) => (
            <Button
              key={key}
              size="xs"
              variant={statusFilter === key ? 'primary' : 'outline'}
              onClick={() => setStatusFilter(key)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      <Input
        type="search"
        aria-label="检索组件目录"
        placeholder="输入组件名、阶段或分类（如 Button、P4、blocks）"
        value={query}
        onChange={e => setQuery(e.target.value)}
      />

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p data-testid="p5-catalog-count">
          共匹配 {matches.length} 项（当前展示 {visibleMatches.length} 项）
        </p>
        {matches.length > 16 && (
          <Button size="xs" variant="outline" onClick={() => setShowAll(v => !v)}>
            {showAll ? '收起至前 16 项' : `展开全部 ${matches.length} 项`}
          </Button>
        )}
      </div>

      <div className="grid gap-2 md:grid-cols-2" style={{ maxHeight: '300px', overflowY: 'auto' }}>
        {visibleMatches.map(item => (
          <Card.Root key={item.name} selected={item.name === selectedName}>
            <Card.Header>
              <Card.Title>{item.name}</Card.Title>
              <div className="flex items-center gap-1">
                <span className="wii-status-pill" data-status={item.status === 'preview' ? 'completed' : 'pending'}>
                  {item.phase} · {item.status}
                </span>
                <Button size="xs" variant="ghost" onClick={() => setSelectedName(item.name)}>
                  查看 API
                </Button>
              </div>
            </Card.Header>
            <Card.Content>
              {item.status === 'planned' ? (
                <span>规划中（暂无公开导出）</span>
              ) : item.family === 'blocks' ? (
                <code>registry/blocks/{item.name}.tsx</code>
              ) : (
                <code>{`import { ${item.name} } from '@wii/ui'`}</code>
              )}
            </Card.Content>
          </Card.Root>
        ))}
      </div>

      {selectedApi && (
        <div
          aria-label="组件 API 详情"
          role="region"
          style={{ marginTop: '12px', padding: '12px', border: '1px solid var(--wii-border)', borderRadius: '8px' }}
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <strong>
              {selectedApi.name} {selectedApi.propsType ? `(${selectedApi.propsType})` : ''}
            </strong>
            <code>{selectedApi.importSnippet}</code>
          </div>
          {selectedApi.compoundMembers.length > 0 && (
            <p style={{ margin: '6px 0', fontSize: '0.8125rem' }}>
              子组件：{selectedApi.compoundMembers.map(m => `${selectedApi.name}.${m}`).join('、')}
            </p>
          )}
          {selectedApi.props.length > 0 ? (
            <div style={{ marginTop: '8px' }}>
              <Table.Root>
                <Table.Header>
                  <Table.Row>
                    <Table.Head>Prop</Table.Head>
                    <Table.Head>类型</Table.Head>
                    <Table.Head>必填</Table.Head>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {selectedApi.props.map(p => (
                    <Table.Row key={p.name}>
                      <Table.Cell><code>{p.name}</code></Table.Cell>
                      <Table.Cell><code>{p.type}</code></Table.Cell>
                      <Table.Cell>{p.required ? '是' : '否'}</Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </div>
          ) : (
            <p style={{ margin: '6px 0 0', fontSize: '0.8125rem', color: 'var(--wii-muted)' }}>
              {selectedApi.family === 'blocks' ? 'Registry 组合模板，源码见上方路径。' : '使用标准 HTML/复合子组件 Props。'}
            </p>
          )}
        </div>
      )}

      <div
        aria-label="R16 交互动效实验室"
        role="region"
        style={{
          marginTop: '12px',
          padding: '12px',
          border: '1px solid var(--wii-border)',
          borderRadius: '8px',
          display: 'grid',
          gap: '10px',
          ...(slowMotion
            ? ({
                '--wii-motion-scale': '4',
              } as Record<string, string>)
            : undefined),
        }}
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <strong>交互动效实验室（MorphCard / TextEffect）</strong>
          <div className="flex items-center gap-2">
            <Button size="xs" variant="outline" onClick={() => setReplayKey(k => k + 1)}>
              重播动画
            </Button>
            <Button size="xs" variant={slowMotion ? 'primary' : 'outline'} onClick={() => setSlowMotion(v => !v)}>
              {slowMotion ? '慢放中 (0.25x)' : '切换慢放 (0.25x)'}
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <TextEffect key={replayKey} variant="reveal" data-testid="r16-text-reveal">渐显文本效果</TextEffect>
          <TextEffect variant="shimmer" data-testid="r16-text-shimmer">流光扫描状态</TextEffect>
        </div>
        <MorphCard
          title="展开查看真实高度过渡"
          summary="基于 CSS Grid 0fr → 1fr 平滑插值，Esc 关闭并归还焦点。"
          detail={<p style={{ margin: 0 }}>这里是被平滑展开的详情区域，支持慢放与减少动效降级。</p>}
        />
      </div>
    </section>
  )
}

function SettingsPageR4Lab() {
  return (
    <section aria-label="R4 完整设置页验收" className="sample" style={{ marginTop: '24px' }}>
      <h2>完整设置页验收（Select / Switch / Checkbox / Radio / Textarea / SplitButton）</h2>
      <SettingsPage initialWorkspaceName="Wii 生产工作区" />
    </section>
  )
}

function WorkbenchR5Lab() {
  const [narrowToolbar, setNarrowToolbar] = useState(false)
  const [model, setModel] = useState('gemini-3')
  const [opacity, setOpacity] = useState(80)
  const [lastCmd, setLastCmd] = useState('就绪')
  const [dockedSide, setDockedSide] = useState<FloatingDockSide | null>(null)
  const [failOnce, setFailOnce] = useState(true)
  const multiStageRef = useRef<HTMLDivElement | null>(null)

  return (
    <section aria-label="R5 高密度工作台验收" className="sample" style={{ marginTop: '24px' }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2>高密度工作台（Workspace / Toolbar.Adaptive / Inspector / AsyncButton / Multi-Window）</h2>
        <div className="flex items-center gap-2">
          <AsyncButton
            size="sm"
            pendingLabel="同步中"
            successLabel="已同步"
            retryLabel="重试同步"
            action={async () => {
              await new Promise(res => setTimeout(res, 140))
              if (failOnce) {
                setFailOnce(false)
                setLastCmd('同步失败，等待重试')
                throw new Error('transient')
              }
              setLastCmd('异步同步成功')
            }}
          >
            异步同步
          </AsyncButton>
          <Button size="sm" variant="outline" onClick={() => setNarrowToolbar(v => !v)}>
            {narrowToolbar ? '恢复宽工具栏' : '收窄工具栏'}
          </Button>
          <Badge tone="primary">{lastCmd}</Badge>
        </div>
      </div>
      <div style={{ marginTop: '12px' }}>
        <Workspace
          header={
            <div data-testid="adaptive-toolbar-box" style={{ width: narrowToolbar ? '220px' : '100%' }}>
              <Toolbar.Adaptive
                aria-label="R5 自适应操作栏"
                actions={[
                  { id: 'save', label: '保存', priority: 'primary', onSelect: () => setLastCmd('已执行：保存') },
                  { id: 'export', label: '导出', onSelect: () => setLastCmd('已执行：导出') },
                  { id: 'share', label: '分享', onSelect: () => setLastCmd('已执行：分享') },
                  { id: 'copy', label: '复制', onSelect: () => setLastCmd('已执行：复制') },
                  { id: 'delete', label: '删除', danger: true, onSelect: () => setLastCmd('已执行：删除') },
                ]}
              />
            </div>
          }
          inspector={
            <Inspector.Root title="R5 属性检查器">
              <Inspector.Section title="推理配置" defaultOpen>
                <Inspector.Row label="模型">
                  <Combobox
                    aria-label="推理模型"
                    options={[
                      { value: 'gemini-3', label: 'Gemini 3 Pro' },
                      { value: 'claude-4', label: 'Claude 4 Sonnet' },
                      { value: 'gpt-5', label: 'GPT-5 Mini' },
                    ]}
                    value={model}
                    onValueChange={setModel}
                  />
                </Inspector.Row>
                <Inspector.Row label="不透明度">
                  <Slider
                    aria-label="图层不透明度"
                    min={0}
                    max={100}
                    value={opacity}
                    onValueChange={setOpacity}
                    showValue
                  />
                </Inspector.Row>
              </Inspector.Section>
              <Inspector.Section title="高级选项" defaultOpen={false}>
                <Inspector.Row label="缓存策略">
                  <span>只读快照</span>
                </Inspector.Row>
              </Inspector.Section>
            </Inspector.Root>
          }
          statusBar={
            <StatusBar.Root data-testid="r5-status-bar">
              <StatusBar.Section>
                <StatusBar.Item>当前模型: {model}</StatusBar.Item>
                <StatusBar.Item>不透明度: {opacity}%</StatusBar.Item>
              </StatusBar.Section>
              <StatusBar.Section align="end">
                <StatusBar.Item>{lastCmd}</StatusBar.Item>
              </StatusBar.Section>
            </StatusBar.Root>
          }
        >
          <div
            ref={multiStageRef}
            style={{ position: 'relative', padding: '16px', minHeight: '220px', overflow: 'hidden' }}
          >
            <strong>主画布工作区</strong>
            <p className="wii-muted" style={{ marginTop: '6px' }}>
              收窄工具栏时主操作「保存」始终保留；支持多浮窗置顶切换与靠边停靠。
              {dockedSide ? `（浮窗已停靠至 ${dockedSide}）` : ''}
            </p>
            {dockedSide && (
              <Button size="xs" variant="outline" onClick={() => setDockedSide(null)} style={{ marginTop: '8px' }}>
                恢复浮窗
              </Button>
            )}
            {!dockedSide && (
              <FloatingWindow
                id="r5-win-1"
                title="图层浮窗"
                boundsRef={multiStageRef}
                defaultRect={{ x: 16, y: 64, width: 220, height: 140 }}
                onDock={side => {
                  setDockedSide(side)
                  setLastCmd(`浮窗已停靠：${side}`)
                }}
              >
                <p style={{ margin: 0, fontSize: '0.8125rem' }}>点击「停靠」或拖向边缘停靠。</p>
              </FloatingWindow>
            )}
            <FloatingWindow
              id="r5-win-2"
              title="历史浮窗"
              boundsRef={multiStageRef}
              defaultRect={{ x: 120, y: 76, width: 220, height: 140 }}
            >
              <p style={{ margin: 0, fontSize: '0.8125rem' }}>点击任意浮窗自动置顶。</p>
            </FloatingWindow>
          </div>
        </Workspace>
      </div>
    </section>
  )
}

function App() {
  const [globalTheme, setGlobalTheme] = useState<'light' | 'dark' | 'system'>('light')
  const [globalDensity, setGlobalDensity] = useState<'compact' | 'default' | 'comfortable'>('default')
  const [reduced, setReduced] = useState(false)
  return <UIProvider theme={globalTheme} density={globalDensity} motion={reduced ? 'reduced' : 'system'}>
    <Toast.Provider>
      <header><div className="wrap flex items-center justify-between flex-wrap gap-3">
        <strong className="flex items-center gap-2"><Layers color="#1d4ed8" /> Wii UI</strong>
        <div className="flex items-center flex-wrap gap-3">
          <div className="flex items-center gap-1" role="group" aria-label="全局主题">
            {([['light', '浅色'], ['dark', '深色'], ['system', '系统']] as const).map(([key, label]) => (
              <Button
                key={key}
                size="xs"
                variant={globalTheme === key ? 'primary' : 'outline'}
                aria-pressed={globalTheme === key}
                onClick={() => setGlobalTheme(key)}
              >
                {label}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="全局密度">
            {([['compact', '紧凑'], ['default', '标准'], ['comfortable', '宽松']] as const).map(([key, label]) => (
              <Button
                key={key}
                size="xs"
                variant={globalDensity === key ? 'primary' : 'outline'}
                aria-pressed={globalDensity === key}
                onClick={() => setGlobalDensity(key)}
              >
                {label}
              </Button>
            ))}
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={reduced}
            onChange={event => setReduced(event.target.checked)} />减少动效</label>
        </div>
      </div></header>
      <main className="wrap">
        <h1>主题与密度</h1>
        <div className="grid gap-5 md:grid-cols-2">
          <Sample name="预览 A" initial="light" />
          <Sample name="预览 B" initial="dark" />
        </div>
        <ControlsLab />
        <TooltipCardLab />
        <ToastLab />
        <DialogLab />
        <OverlaysTabsLab />
        <SplitPanelWorkspaceLab />
        <WorkspaceP2Lab />
        <CommandsSortableLab />
        <DataDenseP3Lab />
        <AIInteractionP4Lab />
        <SettingsPageR4Lab />
        <WorkbenchR5Lab />
        <CatalogExplorerP5Lab />
      </main>
    </Toast.Provider>
  </UIProvider>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
