import { useEffect, useRef, useState } from 'react'
import {
  AlertDialog,
  Button,
  DynamicIsland,
  InlineEdit,
  Input,
  OTPInput,
  ProgressRing,
  SetupChecklist,
  WorkspaceTabs,
  type DynamicIslandStatus,
  type SetupChecklistItem,
  type WorkspaceTab,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

/* ---------- WorkspaceTabs ---------- */

type DemoTab = WorkspaceTab & { content: string }

const INITIAL_TABS: DemoTab[] = [
  { id: 'overview', label: '工作区概览', content: '概览内容', closable: true },
  { id: 'rules', label: '同步规则', dirty: true, content: '同步规则（未保存）', closable: true },
  { id: 'history', label: '变更历史', content: '历史记录', closable: true },
]

const OVERFLOW_TABS: DemoTab[] = [
  { id: 'index', label: '索引配置与分词器选项', content: '索引配置', closable: true },
  { id: 'rules', label: '同步规则与冲突策略', dirty: true, content: '同步规则（未保存）', closable: true },
  { id: 'history', label: '变更历史与回滚记录', content: '历史记录', closable: true },
  { id: 'access', label: '成员权限与访问审计', content: '权限设置', closable: true },
  { id: 'integration', label: '第三方集成与 Webhook', content: '集成设置', closable: true },
  { id: 'billing', label: '用量与账单通知', content: '账单设置', closable: true },
]

function WorkspaceTabsDemo({ variant }: { variant: string }) {
  const initial = variant === 'overflow' ? OVERFLOW_TABS : INITIAL_TABS
  const [tabs, setTabs] = useState<DemoTab[]>(() => [...initial])
  const [activeId, setActiveId] = useState(initial[0]!.id)
  const [pendingClose, setPendingClose] = useState<string | null>(null)
  const [seq, setSeq] = useState(1)
  const activeTab = tabs.find(tab => tab.id === activeId)

  const removeTab = (id: string) => {
    const index = tabs.findIndex(tab => tab.id === id)
    if (index === -1) return
    const next = tabs.filter(tab => tab.id !== id)
    setTabs(next)
    if (activeId === id) {
      const fallbackIndex = Math.max(0, Math.min(index, next.length - 1))
      setActiveId(next[fallbackIndex]?.id ?? '')
    }
  }

  const requestClose = (id: string) => {
    const tab = tabs.find(entry => entry.id === id)
    if (!tab) return
    if (tab.dirty) setPendingClose(id)
    else removeTab(id)
  }

  const addTab = () => {
    const nextSeq = seq + 1
    setSeq(nextSeq)
    const id = `draft-${nextSeq}`
    const tab: DemoTab = { id, label: `未命名草稿 ${nextSeq}`, dirty: true, content: '', closable: true }
    setTabs(prev => [...prev, tab])
    setActiveId(id)
  }

  const pendingTab = pendingClose ? tabs.find(tab => tab.id === pendingClose) : undefined

  return (
    <div className="browser-demo-stack browser-collect-wide">
      <WorkspaceTabs
        key={variant}
        tabs={tabs}
        activeId={activeId}
        onActiveChange={setActiveId}
        onClose={requestClose}
        onAdd={addTab}
        label="工作区文件标签"
      />
      <div className="browser-workspace-panel">
        {activeTab ? (
          <>
            <div className="browser-workspace-panel-head">
              <strong>{activeTab.label}</strong>
              {activeTab.dirty && <span className="browser-demo-feedback">未保存</span>}
            </div>
            <Input
              aria-label={`${activeTab.label}内容`}
              value={activeTab.content}
              placeholder="输入内容会标记为未保存"
              onChange={event => {
                const value = event.target.value
                setTabs(prev =>
                  prev.map(tab =>
                    tab.id === activeTab.id ? { ...tab, content: value, dirty: true } : tab,
                  ),
                )
              }}
            />
          </>
        ) : (
          <span className="browser-demo-feedback">没有打开的标签页，点击右侧 + 新建。</span>
        )}
      </div>

      <AlertDialog.Root
        open={Boolean(pendingClose)}
        onOpenChange={next => {
          if (!next) setPendingClose(null)
        }}
      >
        <AlertDialog.Content>
          <AlertDialog.Header>
            <AlertDialog.Title>放弃未保存的修改？</AlertDialog.Title>
          </AlertDialog.Header>
          <AlertDialog.Description>
            {pendingTab ? `关闭「${pendingTab.label}」将丢失当前修改。` : ''}
          </AlertDialog.Description>
          <AlertDialog.Footer>
            <AlertDialog.Cancel>
              <Button>继续编辑</Button>
            </AlertDialog.Cancel>
            <Button
              variant="danger"
              onClick={() => {
                if (pendingClose) removeTab(pendingClose)
                setPendingClose(null)
              }}
            >
              放弃修改
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </div>
  )
}

/* ---------- DynamicIsland ---------- */

function DynamicIslandDemo({ variant }: { variant: string }) {
  const initialSuccess = variant === 'success'
  const [status, setStatus] = useState<DynamicIslandStatus>(initialSuccess ? 'success' : 'running')
  const [progress, setProgress] = useState(initialSuccess ? 100 : 64)

  const advance = () => {
    const next = Math.min(100, progress + 12)
    setProgress(next)
    if (next >= 100) setStatus('success')
  }

  const reset = () => {
    setStatus(initialSuccess ? 'success' : 'running')
    setProgress(initialSuccess ? 100 : 24)
  }

  return (
    <div className="browser-island-stage">
      <DynamicIsland
        key={variant}
        status={status}
        progress={progress}
        label={status === 'success' ? '索引同步完成' : '正在同步工作区索引'}
        meta={status === 'success' ? '刚刚' : '后台任务'}
        actions={
          <>
            <Button size="xs" variant="ghost" onClick={reset}>
              重置
            </Button>
            <Button size="xs" variant="primary" disabled={status === 'success'} onClick={advance}>
              推进 12%
            </Button>
          </>
        }
      >
        <div className="browser-island-detail">
          <span className="browser-demo-feedback">
            {status === 'success' ? '全部步骤已完成，索引已可用于搜索。' : '步骤 2 / 3 · 正在写入索引分片'}
          </span>
          <ul className="browser-island-steps">
            <li data-done=" ">读取配置与权限</li>
            <li data-active={status === 'running' ? ' ' : undefined} data-done={status === 'success' ? ' ' : undefined}>
              写入索引分片
            </li>
            <li data-done={status === 'success' ? ' ' : undefined}>校验查询结果</li>
          </ul>
        </div>
      </DynamicIsland>
      <span className="browser-demo-feedback">点击胶囊展开详情，Esc 或点击外部收起。</span>
    </div>
  )
}

/* ---------- OTPInput ---------- */

function OTPInputDemo({ variant }: { variant: string }) {
  const length = variant === 'four' ? 4 : 6
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [resendIn, setResendIn] = useState(30)
  const [resetKey, setResetKey] = useState(0)
  const attemptsRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  useEffect(() => {
    if (resendIn <= 0) return
    const timer = setTimeout(() => setResendIn(value => Math.max(0, value - 1)), 1000)
    return () => clearTimeout(timer)
  }, [resendIn])

  const verify = (next: string) => {
    setStatus('verifying')
    setMessage('正在验证验证码…')
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      const attempt = attemptsRef.current
      attemptsRef.current += 1
      if ((variant === 'error' && attempt === 0) || next === '000000') {
        setStatus('error')
        setMessage(
          next === '000000' ? '验证码已失效，请重新发送。' : '验证码不正确，请重新输入。',
        )
        return
      }
      setStatus('success')
      setMessage('验证通过，正在进入工作区。')
    }, 520)
  }

  const resend = () => {
    setResendIn(30)
    setResetKey(value => value + 1)
    setCode('')
    setStatus('idle')
    setMessage('已重新发送验证码。')
    attemptsRef.current = 0
    if (timerRef.current) clearTimeout(timerRef.current)
  }

  return (
    <div className="browser-otp-panel">
      <div className="browser-otp-heading">
        <strong>输入 {length} 位验证码</strong>
        <span className="browser-demo-feedback">已发送至 138****4021</span>
      </div>
      <OTPInput
        key={`${variant}-${resetKey}`}
        length={length}
        label="验证码"
        value={code}
        invalid={status === 'error'}
        disabled={status === 'verifying' || status === 'success'}
        autoFocus
        onValueChange={next => {
          setCode(next)
          if (status === 'error' || status === 'success') {
            setStatus('idle')
            setMessage('')
          }
        }}
        onComplete={verify}
      />
      <div className="browser-otp-footer">
        <span
          className="browser-demo-feedback"
          data-tone={status === 'error' ? 'danger' : status === 'success' ? 'success' : undefined}
          role={status === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {message || '支持粘贴整段验证码、方向键与退格回退。'}
        </span>
        <Button size="xs" variant="ghost" disabled={resendIn > 0} onClick={resend}>
          {resendIn > 0 ? `重新发送（${resendIn}s）` : '重新发送验证码'}
        </Button>
      </div>
      {status !== 'error' && variant === 'error' && (
        <span className="browser-demo-feedback">首次验证会模拟失败，再次输入即可通过。</span>
      )}
    </div>
  )
}

/* ---------- InlineEdit ---------- */

function InlineEditDemo({ variant }: { variant: string }) {
  const [name, setName] = useState('发布工作区')
  const [message, setMessage] = useState('')
  const attemptsRef = useRef(0)

  return (
    <div className="browser-collect-card">
      <div className="browser-collect-card-row">
        <span className="browser-demo-feedback">工作区名称</span>
        <InlineEdit
          key={variant}
          value={name}
          label="工作区名称"
          placeholder="输入工作区名称"
          validate={next => {
            const trimmed = next.trim()
            if (!trimmed) return '名称不能为空。'
            if (trimmed.length > 24) return '名称不能超过 24 个字符。'
            if (trimmed === '系统') return '“系统”是保留名称，请换一个。'
            return undefined
          }}
          onSave={async next => {
            attemptsRef.current += 1
            if (variant === 'async' && attemptsRef.current === 1) {
              throw new Error('保存失败，修改已保留。请重试。')
            }
            await new Promise<void>(resolve => setTimeout(resolve, 360))
            setName(next.trim())
            setMessage(`已保存为「${next.trim()}」`)
          }}
        />
      </div>
      <div className="browser-collect-card-row">
        <span className="browser-demo-feedback">点击名称进入编辑；回车保存，Esc 取消。</span>
      </div>
      <span className="browser-demo-feedback" aria-live="polite">
        {message || (variant === 'async' ? '首次保存会模拟网络失败，可在原地重试。' : '输入“系统”或留空可触发校验错误。')}
      </span>
    </div>
  )
}

/* ---------- SetupChecklist ---------- */

const BASE_STEPS: SetupChecklistItem[] = [
  { id: 'profile', title: '完善工作区资料', description: '设置名称、标志与默认时区', done: true },
  { id: 'invite', title: '邀请协作者', description: '至少邀请 1 位成员加入工作区', done: false },
  { id: 'source', title: '连接数据源', description: '验证第一个 MCP 数据源连接', done: false },
  { id: 'notify', title: '配置通知规则', description: '选择需要接收的告警与摘要', done: false },
]

function SetupChecklistDemo({ variant }: { variant: string }) {
  const [steps, setSteps] = useState<SetupChecklistItem[]>(() =>
    BASE_STEPS.map(step => ({
      ...step,
      done: variant === 'complete' ? true : step.done,
    })),
  )
  const [dismissed, setDismissed] = useState(false)
  const items: SetupChecklistItem[] = steps.map(step => ({
    ...step,
    action: (
      <Button
        size="xs"
        variant={step.done ? 'ghost' : 'outline'}
        onClick={() => {
          setSteps(prev =>
            prev.map(entry => (entry.id === step.id ? { ...entry, done: !entry.done } : entry)),
          )
        }}
      >
        {step.done ? '撤销' : '完成'}
      </Button>
    ),
  }))

  if (dismissed) {
    return (
      <div className="browser-collect-card browser-collect-center">
        <span className="browser-demo-feedback">设置向导已关闭</span>
        <Button size="sm" variant="outline" onClick={() => setDismissed(false)}>
          重新显示设置向导
        </Button>
      </div>
    )
  }

  return (
    <div className="browser-collect-wide">
      <SetupChecklist
        key={variant}
        title="工作区设置向导"
        items={items}
        defaultCollapsed={variant === 'collapsed'}
        onDismiss={() => setDismissed(true)}
        footer={
          <Button
            size="xs"
            variant="ghost"
            onClick={() => setSteps(BASE_STEPS.map(step => ({ ...step })))}
          >
            重置进度
          </Button>
        }
      />
    </div>
  )
}

/* ---------- ProgressRing ---------- */

function ProgressRingDemo({ variant }: { variant: string }) {
  const [value, setValue] = useState(64)
  const tone = variant === 'overview' ? 'primary' : value >= 100 ? 'success' : value < 30 ? 'danger' : 'primary'

  if (variant === 'overview') {
    return (
      <div className="browser-ring-stage">
        <div className="browser-ring-item">
          <ProgressRing value={25} size={40} thickness={5} label="解析进度" />
          <span className="browser-demo-feedback">40px</span>
        </div>
        <div className="browser-ring-item">
          <ProgressRing value={64} size={64} thickness={7} label="同步进度" tone="warning" />
          <span className="browser-demo-feedback">64px · warning</span>
        </div>
        <div className="browser-ring-item">
          <ProgressRing value={100} size={92} thickness={9} label="发布进度" tone="success" />
          <span className="browser-demo-feedback">92px · success</span>
        </div>
      </div>
    )
  }

  if (variant === 'indeterminate') {
    return (
      <div className="browser-ring-stage">
        <div className="browser-ring-item">
          <ProgressRing value={0} size={72} thickness={7} label="正在加载分析结果" indeterminate />
          <span className="browser-demo-feedback">正在加载分析结果</span>
        </div>
        <div className="browser-ring-item">
          <ProgressRing value={0} size={44} thickness={5} label="正在准备导出" indeterminate tone="warning">
            <span className="browser-demo-feedback">…</span>
          </ProgressRing>
          <span className="browser-demo-feedback">自定义中心内容</span>
        </div>
      </div>
    )
  }

  return (
    <div className="browser-ring-stage">
      <div className="browser-ring-item">
        <ProgressRing
          value={value}
          size={104}
          thickness={9}
          tone={tone}
          label="导出进度"
        />
        <div className="browser-demo-row">
          <Button size="sm" variant="outline" onClick={() => setValue(current => Math.max(0, current - 12))}>
            -12
          </Button>
          <Button size="sm" variant="primary" onClick={() => setValue(current => Math.min(100, current + 12))}>
            +12
          </Button>
        </div>
        <span className="browser-demo-feedback">当前 {value}% · 满值时切换为成功色调</span>
      </div>
    </div>
  )
}

export const collectDemos: DemoRegistry = {
  WorkspaceTabs: {
    summary: '面向多对象编辑的工作区标签栏，支持脏状态、关闭确认、溢出滚动与全部标签菜单。',
    variants: [
      { id: 'standard', label: '多标签与脏状态' },
      { id: 'overflow', label: '溢出与滚动' },
    ],
    render: variant => <WorkspaceTabsDemo variant={variant} />,
    code: variant => `const [tabs, setTabs] = useState<WorkspaceTab[]>([
  { id: 'overview', label: '工作区概览', closable: true },
  { id: 'rules', label: '同步规则', dirty: true, closable: true },
${variant === 'overflow' ? "  { id: 'history', label: '变更历史', closable: true },\n  { id: 'access', label: '成员权限', closable: true },\n  { id: 'billing', label: '用量与账单', closable: true }," : ''}
])\n\n<WorkspaceTabs\n  tabs={tabs}\n  activeId={activeId}\n  onActiveChange={setActiveId}\n  onClose={handleClose}\n  onAdd={addTab}\n/>`,
  },
  DynamicIsland: {
    summary: '可展开的灵动状态胶囊，把后台任务进度、结果与操作收进一个形变表面。',
    variants: [
      { id: 'running', label: '任务进度' },
      { id: 'success', label: '完成状态' },
    ],
    render: variant => <DynamicIslandDemo variant={variant} />,
    code: variant => `<DynamicIsland\n  status="${variant === 'success' ? 'success' : 'running'}"\n  progress={${variant === 'success' ? '100' : '64'}}\n  label="${variant === 'success' ? '索引同步完成' : '正在同步工作区索引'}"\n  meta="后台任务"\n  actions={<Button size="xs">查看详情</Button>}\n>\n  <SyncSteps />\n</DynamicIsland>`,
  },
  OTPInput: {
    summary: '分格验证码输入，支持自动前进、整段粘贴、方向键、退格与失败态。',
    variants: [
      { id: 'six', label: '6 位验证码' },
      { id: 'four', label: '4 位验证码' },
      { id: 'error', label: '失败与重试' },
    ],
    render: variant => <OTPInputDemo variant={variant} />,
    code: variant => `const [code, setCode] = useState('')\n<OTPInput\n  length={${variant === 'four' ? 4 : 6}}\n  value={code}\n  invalid={invalid}\n  onValueChange={setCode}\n  onComplete={verify}\n/>`,
  },
  InlineEdit: {
    summary: '点击即改的行内编辑，保留草稿并处理校验、异步保存失败与重试。',
    variants: [
      { id: 'standard', label: '校验与保存' },
      { id: 'async', label: '异步失败重试' },
    ],
    render: variant => <InlineEditDemo variant={variant} />,
    code: () => `<InlineEdit\n  value={name}\n  label="工作区名称"\n  validate={next => (next.trim() ? undefined : '名称不能为空。')}\n  onSave={async next => {\n    await saveWorkspace(next)\n    setName(next)\n  }}\n/>`,
  },
  SetupChecklist: {
    summary: '带环形进度和可折叠步骤的设置向导，可逐步完成并恢复进度。',
    variants: [
      { id: 'onboarding', label: '设置向导' },
      { id: 'collapsed', label: '默认收起' },
      { id: 'complete', label: '全部完成' },
    ],
    render: variant => <SetupChecklistDemo variant={variant} />,
    code: () => `<SetupChecklist\n  title="工作区设置向导"\n  items={steps.map(step => ({\n    ...step,\n    action: <Button size="xs" onClick={() => complete(step.id)}>完成</Button>,\n  }))}\n  footer={<Button size="xs" variant="ghost">重置进度</Button>}\n/>`,
  },
  ProgressRing: {
    summary: '环形进度指示器，支持语义色调、自定义中心、尺寸与不确定状态。',
    variants: [
      { id: 'single', label: '可调进度' },
      { id: 'overview', label: '多尺寸与色调' },
      { id: 'indeterminate', label: '不确定进度' },
    ],
    render: variant => <ProgressRingDemo variant={variant} />,
    code: variant =>
      variant === 'indeterminate'
        ? `<ProgressRing\n  indeterminate\n  size={72}\n  thickness={7}\n  label="正在加载分析结果"\n/>`
        : variant === 'overview'
          ? `<>\n  <ProgressRing value={25} size={40} thickness={5} label="解析进度" />\n  <ProgressRing value={64} size={64} thickness={7} tone="warning" label="同步进度" />\n  <ProgressRing value={100} size={92} thickness={9} tone="success" label="发布进度" />\n</>`
          : `<ProgressRing value={progress} size={104} thickness={9} label="导出进度" />`,
  },
}
