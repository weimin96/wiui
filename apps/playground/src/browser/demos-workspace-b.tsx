import { useRef, useState, type CSSProperties } from 'react'
import {
  Button, CanvasToolbar, CodeEditor, CommandCenter, Draggable, HistoryPanel, Input, Inspector, LayerPanel, MiniMap, MultiWindow, NodeEditor, Resizable, Ruler, SelectionManager, Sortable,
  StatusBar, Switch, Workspace, type CommandItem, type DraggablePosition,
  type ResizableSize, type SortableItemBase,
} from '@weimin96/wiui'
import type { DemoDefinition, DemoRegistry } from './types.js'

const stackStyle: CSSProperties = { display: 'grid', gap: 8, width: '100%', maxWidth: 480, justifyItems: 'start' }
const feedbackStyle: CSSProperties = { color: 'var(--wii-muted, #5b6b64)', fontSize: 12, lineHeight: 1.5 }
const valueStyle: CSSProperties = { fontSize: 13 }
const stageStyle: CSSProperties = {
  position: 'relative', width: '100%', overflow: 'hidden', border: '1px solid var(--wii-border, #e2e8e5)',
  borderRadius: 12, background: 'var(--wii-surface-sunken, #eef2f0)',
}
const workspaceHeaderStyle: CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
  padding: '12px 16px', borderBottom: '1px solid var(--wii-border-subtle, #edf1ef)',
}
const workspaceNavStyle: CSSProperties = { display: 'grid', gap: 4, alignContent: 'start', padding: 12 }
const workspaceMainStyle: CSSProperties = { display: 'grid', gap: 12, alignContent: 'start', padding: 16 }

/* ---------- CommandCenter ---------- */

function CommandCenterDemo({ variant }: { variant: string }) {
  const [open, setOpen] = useState(false)
  const [last, setLast] = useState('尚未执行')
  const [view, setView] = useState('看板')
  const isViews = variant === 'views'
  const items: CommandItem[] = isViews
    ? [
        { id: 'board', label: '切换为看板视图', keywords: ['看板', '视图'], onSelect: () => setView('看板') },
        { id: 'list', label: '切换为列表视图', keywords: ['列表', '视图'], onSelect: () => setView('列表') },
      ]
    : [
        { id: 'save', label: '保存草稿', keywords: ['保存'], onSelect: () => setLast('已保存草稿') },
        { id: 'publish', label: '发布当前版本', keywords: ['发布'], onSelect: () => setLast('已发布 v1.4') },
        { id: 'template', label: '复制为模板', keywords: ['复制', '模板'], onSelect: () => setLast('已复制为模板') },
      ]
  return (
    <div style={stackStyle}>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>{isViews ? '切换视图' : '打开命令中心'}</Button>
      <span style={feedbackStyle}>{isViews ? `当前视图：${view}` : `最近执行：${last}`}</span>
      <CommandCenter open={open} onOpenChange={setOpen} items={items} placeholder="输入命令…" emptyText="没有匹配的命令" />
    </div>
  )
}

const COMMAND_ACTIONS_CODE = `import { useState } from 'react'
import { Button, CommandCenter } from '@weimin96/wiui'

const [open, setOpen] = useState(false)
const [last, setLast] = useState('尚未执行')
<Button size="sm" variant="primary" onClick={() => setOpen(true)}>打开命令中心</Button>
<span>最近执行：{last}</span>
<CommandCenter open={open} onOpenChange={setOpen} items={[
  { id: 'save', label: '保存草稿', onSelect: () => setLast('已保存草稿') },
  { id: 'publish', label: '发布当前版本', onSelect: () => setLast('已发布 v1.4') },
]} />`

const COMMAND_VIEWS_CODE = `import { useState } from 'react'
import { Button, CommandCenter } from '@weimin96/wiui'

const [open, setOpen] = useState(false)
const [view, setView] = useState('看板')
<Button size="sm" variant="primary" onClick={() => setOpen(true)}>切换视图</Button>
<span>当前视图：{view}</span>
<CommandCenter open={open} onOpenChange={setOpen} items={[
  { id: 'board', label: '切换为看板视图', onSelect: () => setView('看板') },
  { id: 'list', label: '切换为列表视图', onSelect: () => setView('列表') },
]} />`

/* ---------- Sortable ---------- */

type StepItem = SortableItemBase & { label: string }
type QueueItem = SortableItemBase & { label: string; priority: string }
const STEP_ITEMS: StepItem[] = [
  { id: 'check', label: '校验配置' }, { id: 'snapshot', label: '生成快照' }, { id: 'publish', label: '发布到生产' },
]
const QUEUE_ITEMS: QueueItem[] = [
  { id: 'login', label: '修复登录超时', priority: 'P0' }, { id: 'export', label: '补充导出日志', priority: 'P1' },
  { id: 'docs', label: '更新帮助文档', priority: 'P2' }, { id: 'cache', label: '清理旧缓存', priority: 'P3' },
]

function SortableDemo({ variant }: { variant: string }) {
  const isQueue = variant === 'queue'
  const [steps, setSteps] = useState<StepItem[]>(() => [...STEP_ITEMS])
  const [queue, setQueue] = useState<QueueItem[]>(() => [...QUEUE_ITEMS])
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      {isQueue ? (
        <Sortable
          items={queue} onReorder={setQueue} getLabel={item => item.label} ariaLabel="优先级队列"
          renderItem={item => (
            <span style={{ display: 'inline-flex', gap: 8, alignItems: 'baseline' }}>
              <strong style={{ fontSize: 13 }}>{item.label}</strong> <span style={feedbackStyle}>{item.priority}</span>
            </span>
          )}
        />
      ) : (
        <Sortable
          items={steps} onReorder={setSteps} getLabel={item => item.label} ariaLabel="发布步骤"
          renderItem={(item, { index }) => <span style={{ fontSize: 13 }}>{index + 1}. {item.label}</span>}
        />
      )}
    </div>
  )
}

const SORTABLE_STEPS_CODE = `import { useState } from 'react'
import { Sortable } from '@weimin96/wiui'

type Step = { id: string; label: string }
const [steps, setSteps] = useState<Step[]>([
  { id: 'check', label: '校验配置' }, { id: 'snapshot', label: '生成快照' }, { id: 'publish', label: '发布到生产' },
])
<Sortable items={steps} onReorder={setSteps} getLabel={item => item.label}
  renderItem={(item, { index }) => <span>{index + 1}. {item.label}</span>} />`

const SORTABLE_QUEUE_CODE = `import { useState } from 'react'
import { Sortable } from '@weimin96/wiui'

type Task = { id: string; label: string; priority: string }
const [tasks, setTasks] = useState<Task[]>([
  { id: 'login', label: '修复登录超时', priority: 'P0' }, { id: 'export', label: '补充导出日志', priority: 'P1' },
  { id: 'docs', label: '更新帮助文档', priority: 'P2' },
])
<Sortable items={tasks} onReorder={setTasks} getLabel={item => item.label} ariaLabel="优先级队列"
  renderItem={item => <span>{item.label} · {item.priority}</span>} />`

/* ---------- Draggable ---------- */

function DraggableDemo({ variant }: { variant: string }) {
  const boundsRef = useRef<HTMLDivElement>(null)
  const isSteps = variant === 'steps'
  const [pos, setPos] = useState<DraggablePosition>(() => (isSteps ? { x: 96, y: 56 } : { x: 20, y: 20 }))
  return (
    <div style={stackStyle}>
      <div
        ref={boundsRef}
        style={{
          ...stageStyle, height: 230, maxWidth: 460, backgroundSize: '16px 16px',
          backgroundImage: 'radial-gradient(circle, var(--wii-border-strong, #ccd7d2) 1px, transparent 1px)',
        }}
      >
        <Draggable
          boundsRef={boundsRef} position={pos} onPositionChange={setPos} step={isSteps ? 24 : 16} aria-label="任务卡片"
          style={{
            width: 176, padding: '10px 12px', boxSizing: 'border-box', borderRadius: 10,
            border: '1px solid var(--wii-border, #e2e8e5)', background: 'var(--wii-surface, #fff)',
            boxShadow: 'var(--wii-shadow-xs)',
          }}
        >
          <strong style={{ display: 'block', fontSize: 13 }}>发布检查</strong>
          <span style={{ ...feedbackStyle, display: 'block', marginTop: 2 }}>3 项待确认</span>
        </Draggable>
      </div>
      <span style={feedbackStyle}>
        位置 x {pos.x} · y {pos.y}；{isSteps ? '方向键步进 24px，Shift 加倍' : '拖动或用方向键移动'}；拖动中按 Esc 取消
      </span>
    </div>
  )
}

const DRAGGABLE_BOUNDED_CODE = `import { useRef, useState } from 'react'
import { Draggable, type DraggablePosition } from '@weimin96/wiui'

const boundsRef = useRef<HTMLDivElement>(null)
const [pos, setPos] = useState<DraggablePosition>({ x: 20, y: 20 })
<div ref={boundsRef} style={{ position: 'relative', width: '100%', maxWidth: 440, height: 220, overflow: 'hidden' }}>
  <Draggable boundsRef={boundsRef} position={pos} onPositionChange={setPos} step={16} aria-label="任务卡片">
    发布检查
  </Draggable>
</div>`

const DRAGGABLE_STEPS_CODE = `import { useRef, useState } from 'react'
import { Draggable, type DraggablePosition } from '@weimin96/wiui'

const boundsRef = useRef<HTMLDivElement>(null)
const [pos, setPos] = useState<DraggablePosition>({ x: 96, y: 56 })
<div ref={boundsRef} style={{ position: 'relative', width: '100%', maxWidth: 440, height: 220, overflow: 'hidden' }}>
  <Draggable boundsRef={boundsRef} position={pos} onPositionChange={setPos} step={24} aria-label="任务卡片">
    发布检查
  </Draggable>
</div>`

/* ---------- Resizable ---------- */

function ResizableDemo({ variant }: { variant: string }) {
  const isCorner = variant === 'corner'
  const [size, setSize] = useState<ResizableSize>(() =>
    isCorner ? { width: 360, height: 210 } : { width: 300, height: 172 },
  )
  return (
    <div style={{ display: 'grid', gap: 10, width: '100%', maxWidth: 620 }}>
      <div style={{ ...stageStyle, minHeight: 360, padding: 16, boxSizing: 'border-box', overflow: 'auto' }}>
        <Resizable
          size={size} onSizeChange={setSize} minWidth={220} minHeight={140} maxWidth={520}
          maxHeight={isCorner ? 300 : 280} edges={isCorner ? ['se'] : ['e', 's', 'se']}
        >
          <div style={{ display: 'grid', gap: 8 }}>
            <strong style={{ fontSize: 14 }}>属性面板</strong>
            <span style={valueStyle}>{size.width} × {size.height}px</span>
          </div>
        </Resizable>
      </div>
      <span style={feedbackStyle}>{isCorner ? '拖动右下角；聚焦手柄后按方向键。' : '拖动边缘或右下角；聚焦手柄后按方向键。'}</span>
    </div>
  )
}

const RESIZABLE_STANDARD_CODE = `import { useState } from 'react'
import { Resizable, type ResizableSize } from '@weimin96/wiui'

const [size, setSize] = useState<ResizableSize>({ width: 300, height: 172 })
<div style={{ position: 'relative', width: 560, height: 340 }}>
  <Resizable size={size} onSizeChange={setSize} minWidth={220} minHeight={140} maxWidth={520} maxHeight={280}>
    <strong>属性面板</strong>
  </Resizable>
</div>`

const RESIZABLE_CORNER_CODE = `import { useState } from 'react'
import { Resizable, type ResizableSize } from '@weimin96/wiui'

const [size, setSize] = useState<ResizableSize>({ width: 360, height: 210 })
<div style={{ position: 'relative', width: 560, height: 340 }}>
  <Resizable size={size} onSizeChange={setSize} minWidth={220} minHeight={140} maxWidth={520} maxHeight={300}
    edges={['se']}>
    <strong>属性面板</strong>
  </Resizable>
</div>`

/* ---------- Inspector ---------- */

function InspectorDemo({ variant }: { variant: string }) {
  const [name, setName] = useState(variant === 'invalid' ? '' : '发布检查')
  const [auto, setAuto] = useState(true)
  const error = name.trim() ? undefined : '请输入任务名称'
  return (
    <div style={{ width: '100%', maxWidth: 340 }}>
      <Inspector.Root title="任务属性">
        <Inspector.Section title="基础信息" defaultOpen>
          <Inspector.Row label="名称" error={error}>
            <Input value={name} invalid={Boolean(error)} placeholder="任务名称" onChange={event => setName(event.target.value)} />
          </Inspector.Row>
          <Inspector.Row label="自动发布">
            <Switch checked={auto} onCheckedChange={setAuto} aria-label="自动发布" />
          </Inspector.Row>
        </Inspector.Section>
        <Inspector.Section title="高级选项" defaultOpen={false}>
          <Inspector.Row label="超时时间"><span style={valueStyle}>30 秒</span></Inspector.Row>
          <Inspector.Row label="重试次数"><span style={valueStyle}>2 次</span></Inspector.Row>
        </Inspector.Section>
      </Inspector.Root>
    </div>
  )
}

const INSPECTOR_FILLED_CODE = `import { useState } from 'react'
import { Inspector, Input, Switch } from '@weimin96/wiui'

const [name, setName] = useState('发布检查')
const [auto, setAuto] = useState(true)
<Inspector.Root title="任务属性" style={{ maxWidth: 320 }}>
  <Inspector.Section title="基础信息" defaultOpen>
    <Inspector.Row label="名称"><Input value={name} onChange={e => setName(e.target.value)} /></Inspector.Row>
    <Inspector.Row label="自动发布"><Switch checked={auto} onCheckedChange={setAuto} /></Inspector.Row>
  </Inspector.Section>
  <Inspector.Section title="高级选项" defaultOpen={false}>
    <Inspector.Row label="超时时间"><span>30 秒</span></Inspector.Row>
  </Inspector.Section>
</Inspector.Root>`

const INSPECTOR_INVALID_CODE = `import { useState } from 'react'
import { Inspector, Input, Switch } from '@weimin96/wiui'

const [name, setName] = useState('')
const [auto, setAuto] = useState(true)
const error = name.trim() ? undefined : '请输入任务名称'
<Inspector.Root title="任务属性" style={{ maxWidth: 320 }}>
  <Inspector.Section title="基础信息" defaultOpen>
    <Inspector.Row label="名称" error={error}>
      <Input value={name} invalid={Boolean(error)} onChange={e => setName(e.target.value)} />
    </Inspector.Row>
    <Inspector.Row label="自动发布"><Switch checked={auto} onCheckedChange={setAuto} /></Inspector.Row>
  </Inspector.Section>
  <Inspector.Section title="高级选项" defaultOpen={false}>
    <Inspector.Row label="超时时间"><span>30 秒</span></Inspector.Row>
  </Inspector.Section>
</Inspector.Root>`

/* ---------- Workspace ---------- */

const EDITOR_NAV = [
  { id: 'content', label: '发布内容' }, { id: 'rules', label: '发布规则' }, { id: 'history', label: '发布记录' },
]
const REVIEW_NAV = [
  { id: 'summary', label: '发布摘要' }, { id: 'diff', label: '变更文件' }, { id: 'checks', label: '检查结果' },
]
const EDITOR_COPY: Record<string, string> = {
  rules: '目标环境：生产\n灰度比例：20%\n发布前需确认审批。',
  history: 'v1.3 · 已发布\nv1.2 · 已发布',
}
const REVIEW_COPY: Record<string, string> = {
  summary: '本次发布包含 3 个文件的变更，等待审核确认。',
  diff: 'src/release.ts · src/publish.ts · README.md',
  checks: '类型检查通过；冒烟测试通过。',
}

function WorkspaceDemo({ variant }: { variant: string }) {
  const isReview = variant === 'review'
  const nav = isReview ? REVIEW_NAV : EDITOR_NAV
  const [section, setSection] = useState(nav[0]?.id ?? '')
  const [title, setTitle] = useState('版本 1.4')
  const [done, setDone] = useState(false)
  const current = nav.find(item => item.id === section)?.label ?? ''
  const actionLabel = isReview ? (done ? '已通过' : '通过审核') : done ? '已发布' : '发布版本'
  const stateLabel = isReview ? (done ? '已通过' : '待审核') : done ? '已发布' : '草稿'
  const body = !isReview && section === 'content' ? (
    <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 500 }}>
      版本名称
      <Input value={title} onChange={event => setTitle(event.target.value)} />
    </label>
  ) : (
    <p style={{ ...feedbackStyle, margin: 0, fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
      {isReview ? REVIEW_COPY[section] : EDITOR_COPY[section]}
    </p>
  )
  return (
    <div
      style={{
        width: '100%', maxWidth: 920, overflow: 'hidden', borderRadius: 12,
        border: '1px solid var(--wii-border-subtle, #edf1ef)', background: 'var(--wii-surface, #fff)',
      }}
    >
      <Workspace
        header={
          <header style={workspaceHeaderStyle}>
            <strong style={{ fontSize: 14 }}>{isReview ? '审核工作区' : '发布工作区'}</strong>
            <Button size="sm" variant="primary" disabled={done} onClick={() => setDone(true)}>{actionLabel}</Button>
          </header>
        }
        sidebar={
          <nav aria-label={isReview ? '审核导航' : '发布导航'} style={workspaceNavStyle}>
            {nav.map(item => (
              <Button
                key={item.id} size="sm" variant={section === item.id ? 'secondary' : 'ghost'}
                aria-current={section === item.id ? 'page' : undefined} style={{ justifyContent: 'flex-start' }}
                onClick={() => setSection(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </nav>
        }
        inspector={
          <Inspector.Root
            title={isReview ? '审核属性' : '发布属性'}
            style={{ height: '100%', border: 0, borderRadius: 0, boxShadow: 'none' }}
          >
            <Inspector.Section title="基础" defaultOpen>
              <Inspector.Row label="环境"><span style={valueStyle}>生产</span></Inspector.Row>
              <Inspector.Row label={isReview ? '检查' : '版本'}>
                <span style={valueStyle}>{isReview ? '通过' : title.trim() || '未命名'}</span>
              </Inspector.Row>
            </Inspector.Section>
            <Inspector.Section title="高级" defaultOpen={false}>
              <Inspector.Row label="回滚"><span style={valueStyle}>保留上一版本</span></Inspector.Row>
            </Inspector.Section>
          </Inspector.Root>
        }
        statusBar={
          <StatusBar.Root>
            <StatusBar.Section>
              <StatusBar.Item>{current}</StatusBar.Item>
              <StatusBar.Item>{isReview ? '生产环境' : title.trim() || '未命名'}</StatusBar.Item>
            </StatusBar.Section>
            <StatusBar.Section align="end"><StatusBar.Item>{stateLabel}</StatusBar.Item></StatusBar.Section>
          </StatusBar.Root>
        }
      >
        <div style={workspaceMainStyle}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{current}</h3>
          {body}
        </div>
      </Workspace>
    </div>
  )
}

const WORKSPACE_EDITOR_CODE = `import { useState } from 'react'
import { Button, Input, Inspector, StatusBar, Workspace } from '@weimin96/wiui'

const [title, setTitle] = useState('版本 1.4')
const [done, setDone] = useState(false)
<Workspace
  header={<div><strong>发布工作区</strong><Button size="sm" onClick={() => setDone(true)}>发布版本</Button></div>}
  sidebar={<nav aria-label="发布导航"><Button variant="ghost" size="sm">发布内容</Button></nav>}
  inspector={<Inspector.Root title="发布属性"><Inspector.Section title="基础">
    <Inspector.Row label="版本"><span>{title}</span></Inspector.Row>
  </Inspector.Section></Inspector.Root>}
  statusBar={<StatusBar.Root><StatusBar.Item>{done ? '已发布' : '草稿'}</StatusBar.Item></StatusBar.Root>}
>
  <label>版本名称<Input value={title} onChange={e => setTitle(e.target.value)} /></label>
</Workspace>`

const WORKSPACE_REVIEW_CODE = `import { useState } from 'react'
import { Button, Inspector, StatusBar, Workspace } from '@weimin96/wiui'

const [done, setDone] = useState(false)
<Workspace
  header={<div><strong>审核工作区</strong><Button size="sm" onClick={() => setDone(true)}>通过审核</Button></div>}
  sidebar={<nav aria-label="审核导航"><Button variant="ghost" size="sm">发布摘要</Button></nav>}
  inspector={<Inspector.Root title="审核属性"><Inspector.Section title="基础">
    <Inspector.Row label="环境"><span>生产</span></Inspector.Row>
    <Inspector.Row label="检查"><span>通过</span></Inspector.Row>
  </Inspector.Section></Inspector.Root>}
  statusBar={<StatusBar.Root><StatusBar.Item>{done ? '已通过' : '待审核'}</StatusBar.Item></StatusBar.Root>}
>
  <p>本次发布包含 3 个文件的变更，等待审核确认。</p>
</Workspace>`

/* ---------- Registry ---------- */

const demos: Record<string, DemoDefinition> = {
  CommandCenter: {
    summary: '模态命令面板，支持筛选、键盘选择与命令回调。',
    variants: [{ id: 'actions', label: '常用命令' }, { id: 'views', label: '视图切换' }],
    render: variant => <CommandCenterDemo key={variant} variant={variant} />,
    code: variant => (variant === 'views' ? COMMAND_VIEWS_CODE : COMMAND_ACTIONS_CODE),
  },
  Sortable: {
    summary: '可拖拽或键盘重排的列表，带撤销与位置播报。',
    variants: [{ id: 'steps', label: '发布步骤' }, { id: 'queue', label: '优先级队列' }],
    render: variant => <SortableDemo key={variant} variant={variant} />,
    code: variant => (variant === 'queue' ? SORTABLE_QUEUE_CODE : SORTABLE_STEPS_CODE),
  },
  Draggable: {
    summary: '在容器边界内拖动或用方向键移动，拖动中可按 Esc 取消。',
    variants: [{ id: 'bounded', label: '边界拖拽' }, { id: 'steps', label: '键盘步进' }],
    render: variant => <DraggableDemo key={variant} variant={variant} />,
    code: variant => (variant === 'steps' ? DRAGGABLE_STEPS_CODE : DRAGGABLE_BOUNDED_CODE),
  },
  Resizable: {
    summary: '通过手柄或方向键调整面板尺寸。',
    variants: [{ id: 'standard', label: '边角调整' }, { id: 'corner', label: '角点调整' }],
    render: variant => <ResizableDemo key={variant} variant={variant} />,
    code: variant => (variant === 'corner' ? RESIZABLE_CORNER_CODE : RESIZABLE_STANDARD_CODE),
  },
  Inspector: {
    summary: '属性检查器，支持分区折叠与行内校验。',
    variants: [{ id: 'filled', label: '已填写' }, { id: 'invalid', label: '必填校验' }],
    render: variant => <InspectorDemo key={variant} variant={variant} />,
    code: variant => (variant === 'invalid' ? INSPECTOR_INVALID_CODE : INSPECTOR_FILLED_CODE),
  },
  Workspace: {
    summary: '头部、侧栏、主区域、检查器与状态栏组成完整工作区。',
    variants: [{ id: 'editor', label: '发布工作区' }, { id: 'review', label: '审核工作区' }],
    render: variant => <WorkspaceDemo key={variant} variant={variant} />,
    code: variant => (variant === 'review' ? WORKSPACE_REVIEW_CODE : WORKSPACE_EDITOR_CODE),
  },
  HistoryPanel: {
    summary: '统一操作历史面板，支持展示人工与 AI 事务记录并提供撤销/重做。',
    variants: [{ id: 'default', label: '事务时间线' }],
    render: () => (
      <HistoryPanel
        title="操作历史"
        cursor={1}
        entries={[
          { id: '1', label: '修改网格间距 8px → 12px', source: 'user', domain: 'inspector', timestamp: 1 },
          { id: '2', label: 'AI 优化停靠分栏比例', source: 'ai', domain: 'layout', timestamp: 2 },
        ]}
      />
    ),
    code: () => `<HistoryPanel title="操作历史" bus={transactionBus} />`,
  },
  LayerPanel: {
    summary: '层级图层面板，支持搜索过滤、分组折叠、可见性与锁定切换。',
    variants: [{ id: 'default', label: '图层树' }],
    render: () => (
      <LayerPanel
        title="场景图层"
        selectedId="l1"
        layers={[
          {
            id: 'g1',
            name: '矢量底图',
            type: 'group',
            children: [
              { id: 'l1', name: '道路网络', visible: true, locked: false, opacity: 0.9 },
              { id: 'l2', name: '建筑轮廓', visible: true, locked: true, opacity: 0.75 },
            ],
          },
        ]}
      />
    ),
    code: () => `<LayerPanel title="场景图层" layers={layers} selectedId={selectedId} onSelect={setSelectedId} />`,
  },
  MiniMap: {
    summary: '工作区与画布交互式缩略图，实时呈现节点位置与当前视口框。',
    variants: [{ id: 'default', label: '画布导航' }],
    render: () => (
      <MiniMap
        bounds={{ x: 0, y: 0, width: 1000, height: 600 }}
        viewport={{ x: 140, y: 80, width: 320, height: 220 }}
        nodes={[
          { id: 'n1', x: 80, y: 90, width: 220, height: 140, tone: 'primary', selected: true },
          { id: 'n2', x: 420, y: 120, width: 260, height: 160 },
          { id: 'n3', x: 240, y: 340, width: 300, height: 150, tone: 'warning' },
        ]}
      />
    ),
    code: () => `<MiniMap nodes={nodes} viewport={viewport} onViewportChange={setViewport} />`,
  },
  SelectionManager: {
    summary: '跨面板统一多选上下文与工具栏，支持全选、清空与范围选择。',
    variants: [{ id: 'default', label: '多对象选择' }],
    render: () => (
      <SelectionManager orderedIds={['layer-1', 'layer-2', 'layer-3']} defaultSelectedIds={['layer-1']}>
        <div style={{ padding: 10, fontSize: 13 }}>工作区对象容器（支持统一选中状态同步）</div>
      </SelectionManager>
    ),
    code: () => `<SelectionManager orderedIds={ids} onSelectedIdsChange={setSelected}>{children}</SelectionManager>`,
  },
  NodeEditor: {
    summary: '可视化节点连线流图编辑器，支持端口连接与键盘微调位移。',
    variants: [{ id: 'default', label: '流程拓扑' }],
    render: () => (
      <NodeEditor
        selectedNodeId="n2"
        nodes={[
          { id: 'n1', title: 'DataSource', subtitle: 'CSV / API', x: 24, y: 40 },
          { id: 'n2', title: 'FilterEngine', subtitle: 'AND / OR', x: 230, y: 40 },
          { id: 'n3', title: 'DataGrid', subtitle: '2D Virtual', x: 436, y: 40 },
        ]}
        edges={[
          { id: 'e1', fromNode: 'n1', toNode: 'n2' },
          { id: 'e2', fromNode: 'n2', toNode: 'n3' },
        ]}
      />
    ),
    code: () => `<NodeEditor nodes={nodes} edges={edges} selectedNodeId={selectedId} onSelectNode={setSelectedId} />`,
  },
  CanvasToolbar: {
    summary: '画布浮动工具栏，集成工具切换、缩放控制、适配视口与网格吸附。',
    variants: [{ id: 'default', label: '编辑器工具栏' }],
    render: () => (
      <CanvasToolbar
        activeToolId="select"
        zoomPercent={100}
        snapToGrid
        tools={[
          { id: 'select', label: '选择', shortcut: 'V' },
          { id: 'pan', label: '抓手', shortcut: 'H' },
          { id: 'connect', label: '连线', shortcut: 'C' },
        ]}
      />
    ),
    code: () => `<CanvasToolbar tools={tools} activeToolId={tool} zoomPercent={zoom} onSelectTool={setTool} />`,
  },
  Ruler: {
    summary: '高精度画布标尺，支持缩放比例、主次刻度与实时光标位置指示。',
    variants: [{ id: 'default', label: '水平标尺' }],
    render: () => <Ruler orientation="horizontal" length={360} step={50} cursorPosition={140} />,
    code: () => `<Ruler orientation="horizontal" length={360} step={50} cursorPosition={cursorX} />`,
  },
  CodeEditor: {
    summary: '带行号、Tab 缩进与行级诊断标记的轻量级代码编辑器。',
    variants: [{ id: 'default', label: 'TypeScript 片段' }],
    render: () => (
      <CodeEditor
        filename="grid.ts"
        language="typescript"
        defaultValue={'const total = rows.reduce((a, b) => a + b.amount, 0)\nconsole.log(total)'}
        diagnostics={[{ line: 2, severity: 'warning', message: 'Avoid console.log in production' }]}
      />
    ),
    code: () => `<CodeEditor filename="grid.ts" value={code} onChange={setCode} diagnostics={diagnostics} />`,
  },
  MultiWindow: {
    summary: '多窗口工作台管理器，支持平铺/层叠切换、最小化与独立窗口弹出。',
    variants: [{ id: 'default', label: '双窗格工作台' }],
    render: () => (
      <MultiWindow
        windows={[
          { id: 'w1', title: '源码编辑器', content: <div style={{ fontSize: 13 }}>data-grid.tsx</div> },
          { id: 'w2', title: '属性检查器', content: <div style={{ fontSize: 13 }}>已选中 2 列</div> },
        ]}
      />
    ),
    code: () => `<MultiWindow windows={windows} onPopoutWindow={popout} onCloseWindow={close} />`,
  },
}

export const workspaceBDemos: DemoRegistry = demos
