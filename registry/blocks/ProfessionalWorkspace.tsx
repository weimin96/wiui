import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  CommandCenter,
  createCommandRegistry,
  createTransactionBus,
  DockLayout,
  PropertyGrid,
  serializeDockLayoutVersioned,
  StatusBar,
  useCommandRegistry,
  type DockLayoutHandle,
  type DockPanelDef,
  type DockPanelLifecycleEvent,
  type PropertyGridField,
} from '@weimin96/wiui'

export type ProfessionalWorkspaceProps = {
  workspaceName?: string
}

const INITIAL_FIELDS: PropertyGridField[] = [
  {
    id: 'preset',
    group: '工作区',
    label: '预设模式',
    type: 'select',
    value: 'studio',
    defaultValue: 'studio',
    options: [
      { value: 'clean', label: 'Clean' },
      { value: 'studio', label: 'Studio' },
      { value: 'expressive', label: 'Expressive' },
    ],
  },
  { id: 'grid', group: '画布', label: '对齐网格', type: 'number', value: 8, defaultValue: 8, min: 2, max: 32, unit: 'px' },
  { id: 'snap', group: '画布', label: '磁力吸附', type: 'boolean', value: true, defaultValue: true },
]

export function ProfessionalWorkspace({ workspaceName = 'WiUI Professional Workspace' }: ProfessionalWorkspaceProps) {
  const dockRef = useRef<DockLayoutHandle | null>(null)
  const [bus] = useState(() => createTransactionBus())
  const [, setTxTick] = useState(0)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [fields, setFields] = useState<PropertyGridField[]>(INITIAL_FIELDS)
  const [lifecycleLog, setLifecycleLog] = useState<string[]>([])
  const [savedLayoutJson, setSavedLayoutJson] = useState<string | null>(null)

  const [registry] = useState(() => createCommandRegistry())
  const { activeScopes, pushScope, toCommandCenterItems } = useCommandRegistry(registry, undefined, {
    bindShortcuts: false,
  })

  const handleSaveLayout = () => {
    const tree = dockRef.current?.getTree() ?? null
    if (!tree) return
    setSavedLayoutJson(JSON.stringify(serializeDockLayoutVersioned(tree)))
  }

  const handlePanelLifecycle = (event: DockPanelLifecycleEvent) => {
    setLifecycleLog(prev => [...prev.slice(-4), `${event.panelId}:${event.phase}`])
  }

  const applyFieldMutation = (
    id: string,
    nextVal: string | number | boolean,
    source: 'user' | 'ai',
    label: string,
  ) => {
    const prevField = fields.find(f => f.id === id)
    if (!prevField || prevField.value === nextVal) return
    const prevVal = prevField.value
    bus.execute({
      label,
      source,
      domain: 'inspector',
      apply: () => setFields(prev => prev.map(f => (f.id === id ? { ...f, value: nextVal } : f))),
      revert: () => setFields(prev => prev.map(f => (f.id === id ? { ...f, value: prevVal } : f))),
    })
    setTxTick(n => n + 1)
  }

  const applyAiSuggestion = () => {
    applyFieldMutation('grid', 16, 'ai', 'AI 建议：将对齐网格调整为 16px')
  }

  const handleUndo = () => {
    if (bus.undo()) setTxTick(n => n + 1)
  }

  const handleRedo = () => {
    if (bus.redo()) setTxTick(n => n + 1)
  }

  const actionsRef = useRef({ applyAiSuggestion, handleUndo, handleSaveLayout })
  useEffect(() => {
    actionsRef.current = { applyAiSuggestion, handleUndo, handleSaveLayout }
  })

  useEffect(() => {
    const popScope = pushScope('workspace')
    const unregs = [
      registry.register({
        id: 'workspace.applyAi',
        title: '应用 AI 网格建议 (16px)',
        group: 'AI',
        shortcut: 'Mod+Shift+A',
        scope: 'workspace',
        run: () => actionsRef.current.applyAiSuggestion(),
      }),
      registry.register({
        id: 'workspace.undo',
        title: '撤销上一次工作区事务',
        group: '编辑',
        shortcut: 'Mod+Z',
        scope: 'workspace',
        when: () => bus.canUndo(),
        run: () => actionsRef.current.handleUndo(),
      }),
      registry.register({
        id: 'workspace.saveLayout',
        title: '保存版本化布局快照',
        group: '布局',
        scope: 'workspace',
        run: () => actionsRef.current.handleSaveLayout(),
      }),
    ]
    return () => {
      unregs.forEach(fn => fn())
      popScope()
    }
  }, [registry, bus, pushScope])

  const panels: DockPanelDef[] = useMemo(
    () => [
      {
        id: 'canvas',
        title: '主画布',
        content: (
          <div style={{ padding: 12, display: 'grid', gap: 8 }}>
            <strong style={{ fontSize: 13 }}>{workspaceName}</strong>
            <span style={{ fontSize: 12, color: 'var(--wii-muted)' }}>
              网格间距: {String(fields.find(f => f.id === 'grid')?.value ?? 8)}px · 历史步数: {bus.getCursor() + 1}
            </span>
          </div>
        ),
      },
      {
        id: 'inspector',
        title: '属性面板',
        content: (
          <div style={{ padding: 8 }}>
            <PropertyGrid
              fields={fields}
              searchable={false}
              onFieldChange={(id, val) => applyFieldMutation(id, val, 'user', `修改属性 ${id}`)}
            />
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workspaceName, fields, bus],
  )

  return (
    <section
      aria-label={workspaceName}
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
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
          padding: '8px 12px',
          borderBottom: '1px solid var(--wii-border)',
          background: 'var(--wii-layer-panel, var(--wii-surface-subtle))',
        }}
      >
        <Button type="button" size="xs" variant="outline" disabled={!bus.canUndo()} onClick={handleUndo}>
          撤销事务
        </Button>
        <Button type="button" size="xs" variant="outline" disabled={!bus.canRedo()} onClick={handleRedo}>
          重做事务
        </Button>
        <Button type="button" size="xs" variant="secondary" onClick={applyAiSuggestion}>
          应用 AI 建议
        </Button>
        <Button type="button" size="xs" variant="outline" onClick={handleSaveLayout}>
          保存布局快照
        </Button>
        <Button type="button" size="xs" variant="ghost" onClick={() => setCmdOpen(true)}>
          命令面板
        </Button>
      </div>

      <DockLayout ref={dockRef} panels={panels} onPanelLifecycle={handlePanelLifecycle} height={320} />

      <CommandCenter open={cmdOpen} onOpenChange={setCmdOpen} items={toCommandCenterItems()} />

      <StatusBar.Root>
        <StatusBar.Section>
          <StatusBar.Item>{workspaceName}</StatusBar.Item>
          <StatusBar.Item>作用域: {activeScopes.join(' > ') || 'global'}</StatusBar.Item>
          <StatusBar.Item>事务历史: {bus.getEntries().length}</StatusBar.Item>
        </StatusBar.Section>
        <StatusBar.Section align="end">
          {savedLayoutJson && <StatusBar.Item>已保存布局快照 (v1)</StatusBar.Item>}
          <StatusBar.Item>
            {lifecycleLog.length > 0 ? `面板事件: ${lifecycleLog[lifecycleLog.length - 1]}` : '统一撤销总线就绪'}
          </StatusBar.Item>
        </StatusBar.Section>
      </StatusBar.Root>
    </section>
  )
}
