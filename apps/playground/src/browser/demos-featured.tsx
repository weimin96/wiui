import { useRef, useState } from 'react'
import {
  Copy,
  Download,
  Save,
  Share2,
  Trash2,
  X,
} from 'lucide-react'
import {
  AdaptiveActionBar,
  AdaptivePanel,
  AlertDialog,
  AsyncButton,
  Badge,
  Button,
  Dialog,
  DropdownMenu,
  FloatingInspector,
  IconButton,
  Input,
  Inspector,
  MagneticWorkspace,
  Slider,
  Switch,
  Tabs,
  TaskNotifications,
  Textarea,
  Toast,
  useTaskNotifications,
  useToast,
  type AdaptiveToolbarAction,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

/* ---------- AsyncButton ---------- */

function AsyncButtonDemo({ variant }: { variant: string }) {
  const [runs, setRuns] = useState(0)
  const [message, setMessage] = useState('等待操作')
  const failedOnce = useRef(false)
  const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))
  const action =
    variant === 'error'
      ? async () => {
          setRuns(count => count + 1)
          await wait(700)
          if (!failedOnce.current) {
            failedOnce.current = true
            setMessage('首次提交失败')
            throw new Error('模拟网络错误')
          }
          setMessage('重试提交成功')
        }
      : async () => {
          setRuns(count => count + 1)
          await wait(variant === 'slow' ? 1600 : 550)
          setMessage('保存成功')
        }
  return (
    <div className="browser-demo-stack">
      <AsyncButton
        action={action}
        pendingLabel={variant === 'slow' ? '正在上传大文件' : '保存中'}
        successLabel="已保存"
        retryLabel="重试保存"
        onSuccess={() => undefined}
      >
        保存修改
      </AsyncButton>
      <span className="browser-demo-feedback" aria-live="polite">
        {message} · 提交 {runs} 次
      </span>
    </div>
  )
}

/* ---------- Toast ---------- */

function ToastAsyncDemo() {
  const toast = useToast()
  const [retried, setRetried] = useState(0)
  return (
    <div className="browser-demo-stack">
      <div className="browser-demo-row">
        <Button
          variant="primary"
          onClick={() => {
            const id = toast.show({ taskId: 'browser-sync', title: '正在同步配置…', variant: 'loading' })
            setTimeout(() => {
              toast.update(id, {
                title: '同步失败',
                description: '远端超时，配置草稿已保留。',
                variant: 'danger',
                persistent: true,
                action: {
                  label: '立即重试',
                  onClick: () => {
                    setRetried(value => value + 1)
                    toast.update(id, {
                      title: '重试同步成功',
                      description: '配置已写入工作区。',
                      variant: 'success',
                      persistent: false,
                      duration: 4000,
                      action: undefined,
                    })
                  },
                },
              })
            }, 500)
          }}
        >
          启动异步任务
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            for (let i = 0; i < 4; i += 1) {
              toast.show({ dedupeKey: 'browser-conflict', title: '版本冲突 409', variant: 'warning' })
            }
          }}
        >
          合并重复错误
        </Button>
      </div>
      <span className="browser-demo-feedback">已重试 {retried} 次</span>
    </div>
  )
}

function ToastStackDemo() {
  const [count, setCount] = useState(0)
  const toast = useToast()
  const titles = ['索引已更新', '附件上传完成', '规则校验通过', '快照已归档', '同步任务完成']
  return (
    <div className="browser-demo-stack">
      <Button
        variant="primary"
        onClick={() => {
          for (let i = 0; i < 4; i += 1) {
            setCount(value => value + 1)
            toast.show({
              title: titles[i] ?? '任务完成',
              description: i === 1 ? '悬停通知堆叠可展开，关闭任意一条观察补位。' : undefined,
              variant: i === 2 ? 'success' : 'info',
              persistent: true,
            })
          }
        }}
      >
        弹出 4 条通知
      </Button>
      <Button variant="outline" onClick={() => toast.dismissAll()}>
        清空通知
      </Button>
      <span className="browser-demo-feedback">本轮已发送 {count} 条</span>
    </div>
  )
}

function ToastSwipeDemo() {
  const toast = useToast()
  return (
    <div className="browser-demo-stack">
      <Button
        variant="primary"
        onClick={() => {
          toast.show({
            title: '拖动这条通知',
            description: '向左或向右拖动超过阈值释放即可移除，未超过阈值会回弹。',
            variant: 'info',
            persistent: true,
          })
        }}
      >
        显示可拖动通知
      </Button>
      <span className="browser-demo-feedback">支持鼠标、触摸与触控笔</span>
    </div>
  )
}

function ToastStackProviderDemo() {
  return (
    <Toast.Provider stacked maxVisible={4}>
      <ToastStackDemo />
    </Toast.Provider>
  )
}

function ControlledToastDemo() {
  const [visible, setVisible] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  return <>
    <Button ref={triggerRef} onClick={() => { setExpanded(false); setVisible(true) }}>显示持久通知</Button>
    <Toast.Viewport placement="bottom-end">
      {visible && <Toast.Notification
        variant="danger"
        title="同步失败"
        dismissLabel="关闭同步失败通知"
        onDismiss={() => { setVisible(false); triggerRef.current?.focus() }}
        actions={<Button size="xs" variant="ghost" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>详情</Button>}
      >
        {expanded ? '网络超时，请重新连接。' : null}
      </Toast.Notification>}
    </Toast.Viewport>
  </>
}

function ExplicitDialogDemo() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  return <Dialog.Root open={open} closeOnOutsideClick={false} onOpenChange={next => { if (!busy) setOpen(next) }}>
    <Dialog.Trigger><Button>查看授权请求</Button></Dialog.Trigger>
    <Dialog.Content initialFocus="[data-default-deny]:not(:disabled)">
      <Dialog.Header><Dialog.Title>确认请求</Dialog.Title></Dialog.Header>
      <Dialog.Body>
        <details><summary>查看详情</summary><button type="button">复制详情</button></details>
      </Dialog.Body>
      <Dialog.Footer>
        <Dialog.Close><Button data-default-deny disabled={busy}>拒绝请求</Button></Dialog.Close>
        <Button variant="primary" onClick={() => setBusy(value => !value)}>{busy ? '完成' : '开始处理'}</Button>
      </Dialog.Footer>
    </Dialog.Content>
  </Dialog.Root>
}

/* ---------- Dialog ---------- */

function DialogDemo({ variant }: { variant: string }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('工作流配置')
  const [saved, setSaved] = useState('工作流配置')
  const [extra, setExtra] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const dirty = draft !== saved || note !== ''
  return (
    <div className="browser-demo-stack">
      <Dialog.Root
        open={open}
        onOpenChange={(next, { reason }) => {
          if (!next && variant === 'dirty' && dirty && reason !== 'submit') {
            setConfirmOpen(true)
            return
          }
          setOpen(next)
          if (next) setError('')
        }}
      >
        <Dialog.Trigger>
          <Button variant="primary">{variant === 'dirty' ? '编辑名称与备注' : '打开动态内容弹窗'}</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>{variant === 'dirty' ? '重命名配置' : '编辑同步规则'}</Dialog.Title>
            <Dialog.Close>
              <IconButton aria-label="关闭弹窗">
                <X aria-hidden="true" />
              </IconButton>
            </Dialog.Close>
          </Dialog.Header>
          <Dialog.Body>
            <div className="browser-demo-form">
              <label className="browser-demo-field">
                <span>配置名称</span>
                <Input
                  value={draft}
                  invalid={Boolean(error)}
                  onChange={event => setDraft(event.target.value)}
                />
              </label>
              {variant === 'dynamic' && extra && (
                <>
                  <p className="browser-demo-callout" role="status">
                    已展开高级设置，弹窗高度应平滑变化且底部操作保持可达。
                  </p>
                  <label className="browser-demo-field">
                    <span>备注说明</span>
                    <Textarea
                      rows={3}
                      value={note}
                      placeholder="补充同步范围或排除规则"
                      onChange={event => setNote(event.target.value)}
                    />
                  </label>
                  <label className="browser-demo-field">
                    <span>冲突策略</span>
                    <Textarea rows={2} defaultValue="保留远端版本并记录差异" />
                  </label>
                </>
              )}
              {error && (
                <p className="browser-demo-error" role="alert">
                  {error}
                </p>
              )}
            </div>
          </Dialog.Body>
          <Dialog.Footer>
            {variant === 'dynamic' && (
              <Button variant="ghost" onClick={() => setExtra(value => !value)}>
                {extra ? '收起高级设置' : '展开高级设置'}
              </Button>
            )}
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
                setSaved(draft)
                setNote('')
                setError('')
                setOpen(false)
              }}
            >
              保存修改
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
      <span className="browser-demo-feedback">
        当前名称：{saved}
        {variant === 'dirty' ? '（输入“冲突”可模拟保存失败）' : ''}
      </span>

      {variant === 'dirty' && (
        <AlertDialog.Root open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>放弃未保存的修改？</AlertDialog.Title>
            </AlertDialog.Header>
            <AlertDialog.Description>关闭后当前草稿将丢失。</AlertDialog.Description>
            <AlertDialog.Footer>
              <AlertDialog.Cancel>
                <Button>继续编辑</Button>
              </AlertDialog.Cancel>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirmOpen(false)
                  setOpen(false)
                  setDraft(saved)
                  setNote('')
                }}
              >
                放弃修改
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Root>
      )}
    </div>
  )
}

/* ---------- DropdownMenu ---------- */

function MenuDemo({ variant }: { variant: string }) {
  const [result, setResult] = useState('尚未选择')
  return (
    <div className="browser-demo-stack">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          <Button variant="outline">{variant === 'submenu' ? '导出为' : '更多操作'}</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          {variant === 'submenu' ? (
            <>
              <DropdownMenu.Item onSelect={() => setResult('已复制分享链接')}>复制分享链接</DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => setResult('已打开预览')}>打开预览</DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Sub>
                <DropdownMenu.SubTrigger>导出为</DropdownMenu.SubTrigger>
                <DropdownMenu.SubContent>
                  <DropdownMenu.Item onSelect={() => setResult('已导出 CSV')}>CSV 文件</DropdownMenu.Item>
                  <DropdownMenu.Item onSelect={() => setResult('已导出 JSON')}>JSON 文件</DropdownMenu.Item>
                  <DropdownMenu.Item onSelect={() => setResult('已导出 Markdown')}>Markdown 文档</DropdownMenu.Item>
                </DropdownMenu.SubContent>
              </DropdownMenu.Sub>
              <DropdownMenu.Sub>
                <DropdownMenu.SubTrigger>发送到</DropdownMenu.SubTrigger>
                <DropdownMenu.SubContent>
                  <DropdownMenu.Item onSelect={() => setResult('已发送到工作区')}>当前工作区</DropdownMenu.Item>
                  <DropdownMenu.Item onSelect={() => setResult('已发送到归档区')}>归档区</DropdownMenu.Item>
                </DropdownMenu.SubContent>
              </DropdownMenu.Sub>
              <DropdownMenu.Item disabled>版本历史（不可用）</DropdownMenu.Item>
            </>
          ) : (
            <>
              <DropdownMenu.Item onSelect={() => setResult('已重命名')}>重命名</DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => setResult('已复制路径')}>复制路径</DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => setResult('已收藏')}>收藏</DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item danger onSelect={() => setResult('已移入回收站')}>
                移入回收站
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <span className="browser-demo-feedback" aria-live="polite">
        {result}
      </span>
    </div>
  )
}

/* ---------- Tabs ---------- */

function TabsDemo({ variant }: { variant: string }) {
  const [tabs, setTabs] = useState([
    { value: 'overview', label: '概览', body: '概览面板显示当前工作区摘要。' },
    { value: 'history', label: '变更历史', body: '变更历史保留最近 20 次提交。' },
    { value: 'access', label: '访问权限', body: '访问权限由工作区管理员维护。' },
  ])
  const [value, setValue] = useState('overview')
  const [seq, setSeq] = useState(1)
  const active = tabs.find(tab => tab.value === value) ?? tabs[0]
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <Tabs.Root value={value} onValueChange={setValue} orientation={variant === 'vertical' ? 'vertical' : 'horizontal'}>
        <Tabs.List aria-label="工作区标签">
          {tabs.map(tab => (
            <Tabs.Trigger key={tab.value} value={tab.value}>
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {variant === 'preserve'
          ? tabs.map(tab => <Tabs.Content key={tab.value} value={tab.value} forceMount>
            <label>{tab.label}<Input aria-label={`${tab.label}草稿`} defaultValue={tab.body} /></label>
          </Tabs.Content>)
          : active && <Tabs.Content value={active.value}>{active.body}</Tabs.Content>}
      </Tabs.Root>
      <div className="browser-demo-row">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            const next = seq + 1
            setSeq(next)
            const item = {
              value: `custom-${next}`,
              label: next % 2 === 0 ? `动态标签 ${next}` : `新增长标签 ${next}`,
              body: `这是动态添加的第 ${next} 个标签页。`,
            }
            setTabs(prev => [...prev, item])
            setValue(item.value)
          }}
        >
          添加标签
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={tabs.length <= 1}
          onClick={() => {
            const index = tabs.findIndex(tab => tab.value === value)
            const next = tabs.filter(tab => tab.value !== value)
            setTabs(next)
            setValue(next[Math.max(0, index - 1)]?.value ?? next[0]!.value)
          }}
        >
          移除当前标签
        </Button>
      </div>
    </div>
  )
}

/* ---------- FloatingInspector ---------- */

function FloatingInspectorDemo({ variant }: { variant: string }) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [name, setName] = useState('选中的图层')
  const [opacity, setOpacity] = useState(86)
  const [locked, setLocked] = useState(false)
  return (
    <div className="browser-inspector-stage" ref={stageRef}>
      <div className="browser-stage-canvas">
        <div className="browser-stage-object" style={{ opacity: locked ? 1 : opacity / 100 }}>
          <span className="browser-stage-object-chip">选中对象</span>
          <strong>{name || '未命名对象'}</strong>
          <span>{locked ? '已锁定' : `不透明度 ${opacity}%`}</span>
        </div>
      </div>
      <FloatingInspector
        key={variant}
        title="对象属性"
        boundsRef={stageRef}
        defaultDock={variant === 'docked' ? 'right' : null}
        defaultRect={{ x: 18, y: 18, width: 272, height: 232 }}
        minWidth={240}
        minHeight={180}
      >
        <Inspector.Section title="基础设置" defaultOpen>
          <Inspector.Row label="名称">
            <Input value={name} onChange={event => setName(event.target.value)} aria-label="对象名称" />
          </Inspector.Row>
          <Inspector.Row label="不透明度">
            <Slider
              min={0}
              max={100}
              value={opacity}
              onValueChange={setOpacity}
              showValue
              aria-label="对象不透明度"
            />
          </Inspector.Row>
          <Inspector.Row label="锁定位置">
            <Switch checked={locked} onCheckedChange={setLocked} aria-label="锁定对象位置" />
          </Inspector.Row>
        </Inspector.Section>
        <Inspector.Section title="高级" defaultOpen={false}>
          <Inspector.Row label="缓存">
            <span className="browser-demo-feedback">只读快照</span>
          </Inspector.Row>
        </Inspector.Section>
      </FloatingInspector>
    </div>
  )
}

/* ---------- MagneticWorkspace ---------- */

function MagneticWorkspaceDemo({ variant }: { variant: string }) {
  const [selected, setSelected] = useState('标题图层')
  const layers = ['标题图层', '说明卡片', '背景网格']
  return (
    <MagneticWorkspace
      key={variant}
      className="browser-magnetic-demo"
      header={<div className="browser-mw-header"><strong>画布工作台</strong><Badge tone="primary">当前选中：{selected}</Badge></div>}
      panels={[
        {
          id: 'layers',
          title: '图层',
          defaultDock: variant === 'docked' ? 'left' : null,
          defaultRect: { x: 16, y: 16, width: 250, height: 190 },
          content: (
            <div className="browser-demo-stack">
              {layers.map(layer => (
                <Button
                  key={layer}
                  size="xs"
                  variant={selected === layer ? 'primary' : 'outline'}
                  onClick={() => setSelected(layer)}
                >
                  {layer}
                </Button>
              ))}
            </div>
          ),
        },
        {
          id: 'properties',
          title: '属性',
          defaultDock: variant === 'docked' ? 'right' : null,
          defaultRect: { x: 310, y: 32, width: 260, height: 190 },
          content: (
            <div className="browser-demo-stack">
              <span className="browser-demo-feedback">对象：{selected}</span>
              <Input aria-label="图层备注" defaultValue={`${selected}的备注`} />
              <span className="browser-demo-feedback">拖向边缘可磁吸停靠</span>
            </div>
          ),
        },
      ]}
    >
      <div className="browser-mw-canvas">
        <span className="browser-stage-object-chip">主画布</span>
        <strong>{selected}</strong>
        <p>拖动“图层”或“属性”标题栏靠近边缘，松手后停靠；停靠面板可随时恢复为浮动窗口。</p>
      </div>
    </MagneticWorkspace>
  )
}

/* ---------- AdaptiveActionBar ---------- */

function ActionBarDemo({ variant }: { variant: string }) {
  const [width, setWidth] = useState<'wide' | 'medium' | 'narrow'>('wide')
  const [last, setLast] = useState('等待操作')
  const icons = variant === 'icons'
  const actions: AdaptiveToolbarAction[] = [
    { id: 'save', label: '保存', icon: icons ? <Save size={14} aria-hidden="true" /> : undefined, priority: 'primary', onSelect: () => setLast('已保存') },
    { id: 'export', label: '导出', icon: icons ? <Download size={14} aria-hidden="true" /> : undefined, onSelect: () => setLast('已导出') },
    { id: 'share', label: '分享', icon: icons ? <Share2 size={14} aria-hidden="true" /> : undefined, onSelect: () => setLast('已分享') },
    { id: 'copy', label: '复制', icon: icons ? <Copy size={14} aria-hidden="true" /> : undefined, onSelect: () => setLast('已复制') },
    { id: 'delete', label: '删除', icon: icons ? <Trash2 size={14} aria-hidden="true" /> : undefined, danger: true, onSelect: () => setLast('已删除') },
  ]
  const widthValue = width === 'wide' ? '100%' : width === 'medium' ? '360px' : '220px'
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <div className="browser-demo-row" role="group" aria-label="模拟容器宽度">
        <Button size="xs" variant={width === 'wide' ? 'primary' : 'outline'} onClick={() => setWidth('wide')}>宽容器</Button>
        <Button size="xs" variant={width === 'medium' ? 'primary' : 'outline'} onClick={() => setWidth('medium')}>360px</Button>
        <Button size="xs" variant={width === 'narrow' ? 'primary' : 'outline'} onClick={() => setWidth('narrow')}>220px</Button>
      </div>
      <div className="browser-resize-frame" style={{ width: widthValue }}>
        <AdaptiveActionBar aria-label="文档操作栏" actions={actions} />
      </div>
      <span className="browser-demo-feedback" aria-live="polite">最近操作：{last}；容器宽度 {widthValue}</span>
    </div>
  )
}

/* ---------- TaskNotifications ---------- */

function TaskRecoverDemo() {
  const [attempts, setAttempts] = useState(0)
  return (
    <TaskNotifications.Provider
      storageKey="wii-browser-task-recover"
      successDuration={3200}
      onResume={async task => {
        await new Promise<void>(resolve => setTimeout(resolve, 900))
        setAttempts(value => value + 1)
        if (!task) return
      }}
    >
      <TaskRecoverButtons attempts={attempts} setAttempts={setAttempts} />
    </TaskNotifications.Provider>
  )
}

function TaskRecoverButtons({
  attempts,
  setAttempts,
}: {
  attempts: number
  setAttempts: (updater: (value: number) => number) => void
}) {
  const tasks = useTaskNotifications()
  const attemptRef = useRef(0)
  return (
    <div className="browser-demo-stack">
      <div className="browser-demo-row">
        <Button
          variant="primary"
          onClick={() => {
            attemptRef.current = 0
            const id = tasks.start({
              id: 'publish-config',
              title: '发布工作区配置',
              description: '首次失败可重试，刷新页面后可继续。',
              run: async ctx => {
                ctx.progress(15, '准备配置')
                await new Promise<void>(resolve => setTimeout(resolve, 350))
                ctx.progress(55, '上传产物')
                await new Promise<void>(resolve => setTimeout(resolve, 450))
                attemptRef.current += 1
                if (attemptRef.current === 1) {
                  throw new Error('远端返回 503，请稍后重试')
                }
                ctx.progress(100, '校验完成')
              },
            })
            void id
          }}
        >
          启动发布任务
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setAttempts(value => value + 1)
            tasks.start({
              id: 'long-sync',
              title: '同步大型索引',
              description: '离开页面后任务会标记为已中断。',
              run: async ctx => {
                const stages = ['读取索引', '生成分片', '写入节点', '校验摘要']
                for (let i = 0; i < stages.length; i += 1) {
                  ctx.progress(12 + i * 22, stages[i])
                  await new Promise<void>(resolve => setTimeout(resolve, 1700))
                }
              },
            })
          }}
        >
          启动长任务（可刷新）
        </Button>
      </div>
      <span className="browser-demo-feedback" aria-live="polite">
        已执行 {attempts} 次恢复操作；任务通知显示在视口右下角（移动端在顶部）。
      </span>
    </div>
  )
}

function TaskProgressDemo() {
  const [started, setStarted] = useState(0)
  return (
    <TaskNotifications.Provider storageKey="wii-browser-task-progress" successDuration={2400}>
      <TaskProgressButtons started={started} onStarted={() => setStarted(value => value + 1)} />
    </TaskNotifications.Provider>
  )
}

function TaskProgressButtons({ started, onStarted }: { started: number; onStarted: () => void }) {
  const tasks = useTaskNotifications()
  return (
    <div className="browser-demo-stack">
      <Button
        variant="primary"
        onClick={() => {
          onStarted()
          tasks.start({
            id: `upload-${started + 1}`,
            title: '上传设计资源',
            description: '分片上传并校验文件摘要。',
            run: async ctx => {
              for (let step = 1; step <= 5; step += 1) {
                ctx.progress(step * 20, `上传第 ${step} / 5 个分片`)
                await new Promise<void>(resolve => setTimeout(resolve, 520))
              }
            },
          })
        }}
      >
        启动进度任务
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          onStarted()
          tasks.start({
            id: `validate-${started + 1}`,
            title: '校验资源合集',
            description: '校验失败时会保留错误原因。',
            run: async ctx => {
              ctx.progress(30, '读取文件清单')
              await new Promise<void>(resolve => setTimeout(resolve, 600))
              throw new Error('2 个图片文件缺少替代文本')
            },
          })
        }}
      >
        启动失败任务
      </Button>
      <span className="browser-demo-feedback">已启动 {started} 个任务</span>
    </div>
  )
}

/* ---------- AdaptivePanel ---------- */

function AdaptivePanelDemo({ variant }: { variant: string }) {
  const boundsRef = useRef<HTMLDivElement | null>(null)
  const [compact, setCompact] = useState(false)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('首页推荐位')
  const [note, setNote] = useState('')
  return (
    <div
      ref={boundsRef}
      className="browser-adaptive-stage"
      data-wide={compact ? 'false' : 'true'}
      style={{ width: compact ? 'min(100%, 420px)' : '100%' }}
    >
      <div className="browser-adaptive-preview">
        <div className="browser-demo-row">
          <Button size="xs" variant={!compact ? 'primary' : 'outline'} onClick={() => setCompact(false)}>
            宽容器
          </Button>
          <Button size="xs" variant={compact ? 'primary' : 'outline'} onClick={() => setCompact(true)}>
            窄容器（自动转换）
          </Button>
        </div>
        <div className="browser-stage-object">
          <span className="browser-stage-object-chip" style={{ color: 'var(--wii-primary-hover)' }}>当前对象</span>
          <strong>{title || '未命名对象'}</strong>
          <span>{note || '尚未填写备注'}</span>
          <div>
            <Button variant="primary" onClick={() => setOpen(true)}>
              编辑属性
            </Button>
          </div>
        </div>
      </div>
      <AdaptivePanel
        title="对象属性面板"
        open={open}
        onOpenChange={setOpen}
        boundsRef={boundsRef}
        breakpoint={520}
        mobilePlacement={variant === 'side' ? 'side' : 'bottom'}
        width={320}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              应用
            </Button>
          </>
        }
      >
        <div className="browser-demo-form">
          <label className="browser-demo-field">
            <span>标题</span>
            <Input value={title} onChange={event => setTitle(event.target.value)} />
          </label>
          <label className="browser-demo-field">
            <span>备注</span>
            <Textarea
              rows={3}
              value={note}
              placeholder="切换容器宽度后，已输入的草稿仍会保留。"
              onChange={event => setNote(event.target.value)}
            />
          </label>
        </div>
      </AdaptivePanel>
    </div>
  )
}

export const featuredDemos: DemoRegistry = {
  AsyncButton: {
    summary: '异步动作按钮：加载、成功与失败重试共用一个稳定宽度的按钮形态。',
    variants: [
      { id: 'success', label: '成功形态' },
      { id: 'error', label: '失败重试' },
      { id: 'slow', label: '慢请求防重' },
    ],
    render: variant => <AsyncButtonDemo variant={variant} />,
    code: variant =>
      variant === 'error'
        ? `const [failed, setFailed] = useState(false)\n\n<AsyncButton\n  action={async () => {\n    if (!failed) {\n      setFailed(true)\n      throw new Error('网络错误')\n    }\n  }}\n  pendingLabel="保存中"\n  successLabel="已保存"\n  retryLabel="重试保存"\n>\n  保存修改\n</AsyncButton>`
        : `<AsyncButton\n  action={() => saveDocument()}\n  pendingLabel="保存中"\n  successLabel="已保存"\n  retryLabel="重试保存"\n>\n  保存修改\n</AsyncButton>`,
  },
  Toast: {
    summary: '短暂结果与可恢复任务反馈，支持合并、暂停、拖拽与堆叠补位。',
    variants: [
      { id: 'async', label: '异步与重试' },
      { id: 'stack', label: '堆叠补位' },
      { id: 'swipe', label: '拖动释放' },
      { id: 'controlled', label: '受控通知' },
    ],
    render: variant =>
      variant === 'controlled' ? (
        <ControlledToastDemo />
      ) : variant === 'stack' ? (
        <ToastStackProviderDemo />
      ) : variant === 'swipe' ? (
        <ToastSwipeDemo />
      ) : (
        <ToastAsyncDemo />
      ),
    code: variant =>
      variant === 'controlled'
        ? `<Toast.Viewport placement="bottom-end">\n  {visible && <Toast.Notification title="同步失败" variant="danger" dismissLabel="关闭同步失败通知" onDismiss={() => setVisible(false)}>\n    {expanded && '网络超时，请重新连接。'}\n  </Toast.Notification>}\n</Toast.Viewport>`
        : variant === 'stack'
        ? `<Toast.Provider stacked maxVisible={4}>\n  <App />\n</Toast.Provider>\n\nconst toast = useToast()\ntoast.show({ title: '索引已更新', persistent: true })`
        : variant === 'swipe'
          ? `const toast = useToast()\n\ntoast.show({\n  title: '拖动这条通知',\n  description: '向左或向右拖动即可移除',\n  persistent: true,\n})`
          : `const toast = useToast()\nconst id = toast.show({ taskId: 'sync', title: '正在同步…', variant: 'loading' })\n\ntoast.update(id, {\n  title: '同步失败',\n  variant: 'danger',\n  persistent: true,\n  action: { label: '重试', onClick: retrySync },\n})`,
  },
  Dialog: {
    summary: '短时模态编辑：脏草稿确认、失败保留输入，并在内容变化时平滑调整高度。',
    variants: [
      { id: 'dynamic', label: '动态高度' },
      { id: 'dirty', label: '脏草稿确认' },
      { id: 'explicit', label: '明确确认' },
    ],
    render: variant => variant === 'explicit' ? <ExplicitDialogDemo /> : <DialogDemo variant={variant} />,
    code: variant =>
      variant === 'explicit'
        ? `<Dialog.Root open={open} closeOnOutsideClick={false} onOpenChange={next => { if (!busy) setOpen(next) }}>\n  <Dialog.Content initialFocus="[data-default-deny]:not(:disabled)">\n    <Dialog.Title>确认请求</Dialog.Title>\n    <Dialog.Close><Button data-default-deny disabled={busy}>拒绝请求</Button></Dialog.Close>\n    <Button variant="primary">开始处理</Button>\n  </Dialog.Content>\n</Dialog.Root>`
        : variant === 'dirty'
        ? `<Dialog.Root open={open} onOpenChange={(next, { reason }) => {\n  if (!next && dirty && reason !== 'submit') return setConfirmOpen(true)\n  setOpen(next)\n}}>\n  <Dialog.Trigger><Button>编辑名称</Button></Dialog.Trigger>\n  <Dialog.Content>\n    <Dialog.Header><Dialog.Title>重命名配置</Dialog.Title></Dialog.Header>\n    <Dialog.Body><Input value={draft} onChange={onChange} /></Dialog.Body>\n    <Dialog.Footer><Button variant="primary">保存修改</Button></Dialog.Footer>\n  </Dialog.Content>\n</Dialog.Root>`
        : `<Dialog.Root open={open} onOpenChange={setOpen}>\n  <Dialog.Trigger><Button>编辑同步规则</Button></Dialog.Trigger>\n  <Dialog.Content animateSize>\n    <Dialog.Header><Dialog.Title>编辑同步规则</Dialog.Title></Dialog.Header>\n    <Dialog.Body>\n      <Input value={draft} onChange={onChange} />\n      {showAdvanced && <Textarea rows={3} placeholder="高级备注" />}\n    </Dialog.Body>\n    <Dialog.Footer>\n      <Button onClick={() => setShowAdvanced(v => !v)}>展开高级设置</Button>\n      <Button variant="primary">保存修改</Button>\n    </Dialog.Footer>\n  </Dialog.Content>\n</Dialog.Root>`,
  },
  DropdownMenu: {
    summary: '命令菜单，支持危险项分组、子菜单连续悬停与完整键盘导航。',
    variants: [
      { id: 'submenu', label: '子菜单悬停' },
      { id: 'actions', label: '操作与危险项' },
    ],
    render: variant => <MenuDemo variant={variant} />,
    code: variant =>
      variant === 'submenu'
        ? `<DropdownMenu.Root>\n  <DropdownMenu.Trigger><Button>导出为</Button></DropdownMenu.Trigger>\n  <DropdownMenu.Content>\n    <DropdownMenu.Item onSelect={copyLink}>复制分享链接</DropdownMenu.Item>\n    <DropdownMenu.Separator />\n    <DropdownMenu.Sub>\n      <DropdownMenu.SubTrigger>导出为</DropdownMenu.SubTrigger>\n      <DropdownMenu.SubContent>\n        <DropdownMenu.Item onSelect={exportCsv}>CSV 文件</DropdownMenu.Item>\n        <DropdownMenu.Item onSelect={exportJson}>JSON 文件</DropdownMenu.Item>\n      </DropdownMenu.SubContent>\n    </DropdownMenu.Sub>\n  </DropdownMenu.Content>\n</DropdownMenu.Root>`
        : `<DropdownMenu.Root>\n  <DropdownMenu.Trigger><Button>更多操作</Button></DropdownMenu.Trigger>\n  <DropdownMenu.Content>\n    <DropdownMenu.Item onSelect={rename}>重命名</DropdownMenu.Item>\n    <DropdownMenu.Item onSelect={copyPath}>复制路径</DropdownMenu.Item>\n    <DropdownMenu.Separator />\n    <DropdownMenu.Item danger onSelect={remove}>移入回收站</DropdownMenu.Item>\n  </DropdownMenu.Content>\n</DropdownMenu.Root>`,
  },
  Tabs: {
    summary: '标签页切换与随标签尺寸、文本、方向动态测量的指示器。',
    variants: [
      { id: 'horizontal', label: '水平动态' },
      { id: 'vertical', label: '垂直动态' },
      { id: 'preserve', label: '保留草稿' },
    ],
    render: variant => <TabsDemo variant={variant} />,
    code: variant => variant === 'preserve'
      ? `<Tabs.Root defaultValue="overview">\n  <Tabs.List><Tabs.Trigger value="overview">概览</Tabs.Trigger><Tabs.Trigger value="history">历史</Tabs.Trigger></Tabs.List>\n  <Tabs.Content value="overview" forceMount>\n    <Input defaultValue="本地草稿" />\n  </Tabs.Content>\n  <Tabs.Content value="history" forceMount>历史记录</Tabs.Content>\n</Tabs.Root>`
      : `<Tabs.Root defaultValue="overview"${variant === 'vertical' ? ' orientation="vertical"' : ''}>\n  <Tabs.List aria-label="工作区标签">\n    <Tabs.Trigger value="overview">概览</Tabs.Trigger>\n    <Tabs.Trigger value="history">变更历史</Tabs.Trigger>\n    <Tabs.Trigger value="access">访问权限</Tabs.Trigger>\n  </Tabs.List>\n  <Tabs.Content value="overview">概览面板</Tabs.Content>\n  <Tabs.Content value="history">变更历史</Tabs.Content>\n  <Tabs.Content value="access">访问权限</Tabs.Content>\n</Tabs.Root>`,
  },
  FloatingInspector: {
    summary: '可浮动、磁吸停靠并记忆位置的属性检查器。',
    variants: [
      { id: 'floating', label: '浮动与停靠' },
      { id: 'docked', label: '默认右侧停靠' },
    ],
    render: variant => <FloatingInspectorDemo variant={variant} />,
    code: variant => `const stageRef = useRef<HTMLDivElement>(null)\n\n<div ref={stageRef} style={{ position: 'relative', height: 320 }}>\n  <FloatingInspector\n    title="对象属性"\n    boundsRef={stageRef}${variant === 'docked' ? '\n    defaultDock="right"' : ''}\n    defaultRect={{ x: 18, y: 18, width: 272, height: 232 }}\n  >\n    <Inspector.Section title="基础设置">\n      <Inspector.Row label="名称">\n        <Input value={name} onChange={e => setName(e.target.value)} />\n      </Inspector.Row>\n      <Inspector.Row label="不透明度">\n        <Slider min={0} max={100} value={opacity} onValueChange={setOpacity} showValue />\n      </Inspector.Row>\n    </Inspector.Section>\n  </FloatingInspector>\n</div>`,
  },
  MagneticWorkspace: {
    summary: '支持浮动窗口磁吸停靠、栏内折叠与布局持久化的工作台。',
    variants: [
      { id: 'floating', label: '双浮动面板' },
      { id: 'docked', label: '预置停靠' },
    ],
    render: variant => <MagneticWorkspaceDemo variant={variant} />,
    code: variant => `<MagneticWorkspace\n  storageKey="workspace"\n  header={<Toolbar.Root aria-label="工作区操作">…</Toolbar.Root>}\n  panels={[\n    {\n      id: 'layers',\n      title: '图层',${variant === 'docked' ? "\n      defaultDock: 'left'," : ''}\n      defaultRect: { x: 16, y: 16, width: 250, height: 190 },\n      content: <LayerList />,\n    },\n    {\n      id: 'properties',\n      title: '属性',${variant === 'docked' ? "\n      defaultDock: 'right'," : ''}\n      defaultRect: { x: 86, y: 66, width: 250, height: 190 },\n      content: <PropertyForm />,\n    },\n  ]}\n>\n  <Canvas />\n</MagneticWorkspace>`,
  },
  AdaptiveActionBar: {
    summary: '按真实宽度保留主操作、收纳次要操作的自适应操作栏。',
    variants: [
      { id: 'standard', label: '标准操作' },
      { id: 'icons', label: '图标操作' },
    ],
    render: variant => <ActionBarDemo variant={variant} />,
    code: () => `<AdaptiveActionBar\n  aria-label="文档操作栏"\n  actions={[\n    { id: 'save', label: '保存', priority: 'primary', onSelect: save },\n    { id: 'export', label: '导出', onSelect: exportDoc },\n    { id: 'share', label: '分享', onSelect: share },\n    { id: 'delete', label: '删除', danger: true, onSelect: remove },\n  ]}\n/>`,
  },
  TaskNotifications: {
    summary: '带进度、取消、重试与页面刷新后恢复的异步任务通知。',
    variants: [
      { id: 'recover', label: '失败重试与恢复' },
      { id: 'progress', label: '多任务进度' },
    ],
    render: variant => (variant === 'progress' ? <TaskProgressDemo /> : <TaskRecoverDemo />),
    code: () => `<TaskNotifications.Provider\n  storageKey="async-tasks"\n  onResume={task => restartTask(task.id)}\n>\n  <App />\n</TaskNotifications.Provider>\n\nconst tasks = useTaskNotifications()\ntasks.start({\n  id: 'publish',\n  title: '发布工作区配置',\n  run: async ({ signal, progress }) => {\n    progress(40, '上传产物')\n    await publish({ signal })\n  },\n})`,
  },
  AdaptivePanel: {
    summary: '随容器宽度在内联面板与移动端模态面板之间自动转换，并保留草稿。',
    variants: [
      { id: 'bottom', label: '底部面板' },
      { id: 'side', label: '侧边抽屉' },
    ],
    render: variant => <AdaptivePanelDemo variant={variant} />,
    code: variant => `const boundsRef = useRef<HTMLDivElement>(null)\n\n<div ref={boundsRef}>\n  <Button onClick={() => setOpen(true)}>编辑属性</Button>\n  <AdaptivePanel\n    title="对象属性面板"\n    open={open}\n    onOpenChange={setOpen}\n    boundsRef={boundsRef}\n    breakpoint={520}\n    width={320}${variant === 'side' ? '\n    mobilePlacement="side"' : ''}\n    footer={<Button variant="primary" onClick={() => setOpen(false)}>应用</Button>}\n  >\n    <Input value={title} onChange={e => setTitle(e.target.value)} />\n    <Textarea value={note} onChange={e => setNote(e.target.value)} />\n  </AdaptivePanel>\n</div>`,
  },
}

export const featuredDemoComponents = Object.keys(featuredDemos)
