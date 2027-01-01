import { useEffect, useRef, useState } from 'react'
import {
  Button,
  DiffViewer,
  ExecutionPlan,
  PropertyGrid,
  ShortcutRecorder,
  StatusBar,
  WorkspaceTabs,
  type ExecutionPlanStep,
  type PropertyGridField,
  type WorkspaceTab,
} from '@weimin96/wiui'

export type WorkbenchIDEProps = {
  workspaceName?: string
  /** Container width threshold (px) below which the inspector collapses out of the main split. Default 640. */
  compactBreakpoint?: number
}

const INITIAL_TABS: WorkspaceTab[] = [
  { id: 'diff', label: 'overlay-stack.ts', dirty: true, closable: false },
  { id: 'plan', label: 'agent-plan.json' },
]

const INITIAL_STEPS: ExecutionPlanStep[] = [
  { id: '1', title: '静态类型与导出合同检查', status: 'completed', durationMs: 92 },
  { id: '2', title: 'WCAG 2.2 AA 对比度校验', status: 'completed', durationMs: 41 },
  { id: '3', title: 'Chromium 交互与 ARIA 回归', status: 'pending', detail: '待运行（覆盖 205 项组件与模板）' },
]

export function WorkbenchIDE({
  workspaceName = 'Wii Studio Workbench',
  compactBreakpoint = 640,
}: WorkbenchIDEProps) {
  const rootRef = useRef<HTMLElement | null>(null)
  const [compact, setCompact] = useState(false)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [tabs, setTabs] = useState<WorkspaceTab[]>(INITIAL_TABS)
  const [activeTab, setActiveTab] = useState('diff')
  const [steps, setSteps] = useState<ExecutionPlanStep[]>(INITIAL_STEPS)
  const [shortcut, setShortcut] = useState('Meta+K')

  const activeStep = steps[steps.length - 1]
  const runNextStep = () => {
    setSteps(prev =>
      prev.map(step =>
        step.id === '3'
          ? {
              ...step,
              status: step.status === 'running' ? 'completed' : 'running',
              durationMs: step.status === 'running' ? 128 : undefined,
              detail:
                step.status === 'running'
                  ? '已通过（205 项组件与模板）'
                  : '执行中：验证 205 项组件与模板',
            }
          : step,
      ),
    )
  }
  const failActiveStep = () => {
    setSteps(prev =>
      prev.map(step =>
        step.id === '3'
          ? { ...step, status: 'failed', durationMs: undefined, detail: '检测到 1 项回归失败，可重试恢复' }
          : step,
      ),
    )
  }
  const cancelActiveStep = () => {
    setSteps(prev =>
      prev.map(step =>
        step.id === '3'
          ? { ...step, status: 'skipped', durationMs: undefined, detail: '用户已取消当前回归任务' }
          : step,
      ),
    )
  }
  const resetSteps = () => {
    setSteps(INITIAL_STEPS)
  }
  const [fields, setFields] = useState<PropertyGridField[]>([
    {
      id: 'preset',
      group: '工作区',
      label: '视觉预设',
      type: 'select',
      value: 'studio',
      defaultValue: 'studio',
      options: [
        { value: 'clean', label: 'Clean' },
        { value: 'studio', label: 'Studio' },
        { value: 'expressive', label: 'Expressive' },
        { value: 'touch', label: 'Touch' },
      ],
    },
    { id: 'gridSize', group: '画布', label: '吸附网格', type: 'number', value: 8, defaultValue: 8, min: 2, max: 32, unit: 'px' },
    { id: 'snap', group: '画布', label: '启用磁力吸附', type: 'boolean', value: true, defaultValue: true },
  ])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const update = (width: number) => {
      if (width > 0) setCompact(width < compactBreakpoint)
    }
    update(el.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(entries => {
      const entry = entries[0]
      if (entry) update(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [compactBreakpoint])

  const inspectorPanel = (
    <aside
      aria-label="工作区属性面板"
      data-workbench-inspector=""
      style={{
        display: 'grid',
        gap: 10,
        alignContent: 'start',
        padding: compact ? '12px' : '12px 12px 12px 14px',
        borderTop: compact ? '1px solid var(--wii-border)' : undefined,
        borderLeft: compact ? undefined : '1px solid var(--wii-border)',
        background: 'var(--wii-surface-subtle, var(--wii-surface))',
      }}
    >
      <PropertyGrid
        fields={fields}
        onFieldChange={(id, val) => setFields(prev => prev.map(f => (f.id === id ? { ...f, value: val } : f)))}
        onFieldReset={id =>
          setFields(prev =>
            prev.map(f => (f.id === id && f.defaultValue !== undefined ? { ...f, value: f.defaultValue } : f)),
          )
        }
      />
      <div style={{ display: 'grid', gap: 4 }}>
        <span style={{ fontSize: 12, color: 'var(--wii-muted)' }}>命令面板快捷键</span>
        <ShortcutRecorder value={shortcut} onValueChange={setShortcut} />
      </div>
    </aside>
  )

  return (
    <section
      ref={rootRef}
      aria-label={workspaceName}
      data-workbench-layout={compact ? 'compact' : 'split'}
      style={{
        display: 'grid',
        border: '1px solid var(--wii-border)',
        borderRadius: 'var(--wii-radius-container, 12px)',
        background: 'var(--wii-surface)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '6px 10px',
          borderBottom: '1px solid var(--wii-border)',
          background: 'var(--wii-surface-subtle, var(--wii-surface))',
          minWidth: 0,
        }}
      >
        <div style={{ minWidth: 0, flex: '1 1 auto' }}>
          <WorkspaceTabs
            tabs={tabs}
            activeId={activeTab}
            onActiveChange={setActiveTab}
            onClose={id => setTabs(prev => prev.filter(t => t.id !== id))}
          />
        </div>
        {compact && (
          <Button
            type="button"
            variant={inspectorOpen ? 'secondary' : 'ghost'}
            size="xs"
            aria-expanded={inspectorOpen}
            onClick={() => setInspectorOpen(prev => !prev)}
          >
            {inspectorOpen ? '返回编辑区' : '属性面板'}
          </Button>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: compact ? 'minmax(0, 1fr)' : 'minmax(0, 1.55fr) minmax(240px, 300px)',
          minWidth: 0,
        }}
      >
        {(!compact || !inspectorOpen) && (
          <div data-workbench-primary="" style={{ minWidth: 0, padding: 12 }}>
            {activeTab === 'plan' ? (
              <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <Button type="button" size="xs" variant="primary" onClick={runNextStep}>
                    {activeStep?.status === 'running' ? '标记完成' : '开始执行'}
                  </Button>
                  <Button type="button" size="xs" variant="outline" onClick={failActiveStep}>
                    模拟失败
                  </Button>
                  <Button type="button" size="xs" variant="ghost" onClick={cancelActiveStep}>
                    取消任务
                  </Button>
                  <Button type="button" size="xs" variant="ghost" onClick={resetSteps}>
                    重试重置
                  </Button>
                </div>
                <ExecutionPlan title="工作台自动化任务" steps={steps} />
              </div>
            ) : (
              <DiffViewer
                fileName="packages/ui/src/components/overlay-stack.ts"
                before={'const overlayStack: string[] = []\nexport function pushOverlay(id: string) {\n  overlayStack.push(id)\n}'}
                after={'export function createOverlayManager() {\n  const overlayStack: string[] = []\n  return { pushOverlay: (id: string) => overlayStack.push(id) }\n}'}
              />
            )}
          </div>
        )}
        {(!compact || inspectorOpen) && inspectorPanel}
      </div>

      <StatusBar.Root>
        <StatusBar.Section>
          <StatusBar.Item>{workspaceName}</StatusBar.Item>
          <StatusBar.Item>快捷键: {shortcut || '未绑定'}</StatusBar.Item>
        </StatusBar.Section>
        <StatusBar.Section align="end">
          <StatusBar.Item>{compact ? '紧凑布局' : '就绪'}</StatusBar.Item>
        </StatusBar.Section>
      </StatusBar.Root>
    </section>
  )
}
