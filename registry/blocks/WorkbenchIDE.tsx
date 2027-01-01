import { useState } from 'react'
import {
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
}

const INITIAL_TABS: WorkspaceTab[] = [
  { id: 'diff', label: 'overlay-stack.ts', dirty: true, closable: false },
  { id: 'plan', label: 'agent-plan.json' },
]

const INITIAL_STEPS: ExecutionPlanStep[] = [
  { id: '1', title: '静态类型与导出合同检查', status: 'completed', durationMs: 92 },
  { id: '2', title: 'WCAG 2.2 AA 对比度校验', status: 'completed', durationMs: 41 },
  { id: '3', title: 'Chromium 交互与 ARIA 回归', status: 'running', detail: '验证 160 项组件与模板' },
]

export function WorkbenchIDE({ workspaceName = 'Wii Studio Workbench' }: WorkbenchIDEProps) {
  const [tabs, setTabs] = useState<WorkspaceTab[]>(INITIAL_TABS)
  const [activeTab, setActiveTab] = useState('diff')
  const [shortcut, setShortcut] = useState('Meta+K')
  const [fields, setFields] = useState<PropertyGridField[]>([
    { id: 'preset', group: '工作区', label: '视觉预设', type: 'select', value: 'studio', defaultValue: 'studio', options: [{ value: 'clean', label: 'Clean' }, { value: 'studio', label: 'Studio' }, { value: 'touch', label: 'Touch' }] },
    { id: 'gridSize', group: '画布', label: '吸附网格', type: 'number', value: 8, defaultValue: 8, min: 2, max: 32, unit: 'px' },
    { id: 'snap', group: '画布', label: '启用磁力吸附', type: 'boolean', value: true, defaultValue: true },
  ])

  return (
    <section
      aria-label={workspaceName}
      style={{
        display: 'grid',
        gap: 10,
        border: '1px solid var(--wii-border)',
        borderRadius: 'var(--wii-radius-container, 16px)',
        background: 'var(--wii-surface)',
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: '8px 12px 0' }}>
        <WorkspaceTabs
          tabs={tabs}
          activeId={activeTab}
          onActiveChange={setActiveTab}
          onClose={id => setTabs(prev => prev.filter(t => t.id !== id))}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(240px, 1fr)', gap: 12, padding: '0 12px' }}>
        <div>
          {activeTab === 'plan' ? (
            <ExecutionPlan title="工作台自动化任务" steps={INITIAL_STEPS} />
          ) : (
            <DiffViewer
              fileName="packages/ui/src/components/overlay-stack.ts"
              before={'const overlayStack: string[] = []\nexport function pushOverlay(id: string) {\n  overlayStack.push(id)\n}'}
              after={'export function createOverlayManager() {\n  const overlayStack: string[] = []\n  return { pushOverlay: (id: string) => overlayStack.push(id) }\n}'}
            />
          )}
        </div>
        <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          <PropertyGrid
            fields={fields}
            onFieldChange={(id, val) => setFields(prev => prev.map(f => (f.id === id ? { ...f, value: val } : f)))}
            onFieldReset={id => setFields(prev => prev.map(f => (f.id === id && f.defaultValue !== undefined ? { ...f, value: f.defaultValue } : f)))}
          />
          <div style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, color: 'var(--wii-muted)' }}>命令面板快捷键</span>
            <ShortcutRecorder value={shortcut} onValueChange={setShortcut} />
          </div>
        </div>
      </div>

      <StatusBar.Root>
        <StatusBar.Section>
          <StatusBar.Item>{workspaceName}</StatusBar.Item>
          <StatusBar.Item>快捷键: {shortcut || '未绑定'}</StatusBar.Item>
        </StatusBar.Section>
        <StatusBar.Section align="end">
          <StatusBar.Item>就绪</StatusBar.Item>
        </StatusBar.Section>
      </StatusBar.Root>
    </section>
  )
}
