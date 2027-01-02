import { useRef, useState, type CSSProperties } from 'react'
import { LayoutDashboard, Files, Users, Settings, Layers, UserRound, Clock, Link2 } from 'lucide-react'
import {
  Button,
  Dock,
  DockLayout,
  FloatingWindow,
  Input,
  IconButton,
  Sidebar,
  SplitPanel,
  StatusBar,
  Toolbar,
  type AdaptiveToolbarAction,
  type DockNode,
  type DockPanelDef,
  type FloatingDockSide,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

const panelStyle: CSSProperties = { width: '100%', border: '1px solid var(--wii-border)', borderRadius: 12, overflow: 'hidden', background: 'var(--wii-surface)' }
const stageStyle: CSSProperties = {
  position: 'relative', flex: '1 1 320px', width: '100%', maxWidth: 760, height: 360, overflow: 'hidden',
  border: '1px solid var(--wii-border)', borderRadius: 12, background: 'var(--wii-surface-sunken)',
  backgroundImage: 'radial-gradient(circle, var(--wii-border) 1px, transparent 1px)', backgroundSize: '18px 18px',
}
const canvasStyle: CSSProperties = {
  flex: '1 1 240px', minHeight: 230, display: 'grid', placeItems: 'center', padding: 20,
  border: '1px solid var(--wii-border)', borderRadius: 12, background: 'var(--wii-surface-sunken)',
}

function SplitDemo({ vertical = false }: { vertical?: boolean }) {
  const [ratio, setRatio] = useState(vertical ? 'preview 62% · output 38%' : 'files 34% · editor 66%')
  const commit = (next: Record<string, number>) => setRatio(Object.entries(next).map(([id, size]) => `${id} ${size}%`).join(' · '))
  return (
    <div className="browser-demo-stack browser-demo-wide">
      {vertical ? (
        <SplitPanel.Group orientation="vertical" style={{ height: 300, width: '100%' }} onLayoutCommit={commit}>
          <SplitPanel.Pane id="preview" label="预览" defaultSize={62} minSize={100}>
            <div className="browser-demo-row"><SplitPanel.CollapseButton paneId="output" collapseLabel="收起输出" expandLabel="展开输出" /><SplitPanel.ResetButton /></div>
            <p>渲染预览</p>
          </SplitPanel.Pane>
          <SplitPanel.Handle before="preview" after="output" aria-label="调整预览与输出高度" />
          <SplitPanel.Pane id="output" label="输出" defaultSize={38} minSize={80} collapsible><code>构建完成，用时 1.8s</code></SplitPanel.Pane>
        </SplitPanel.Group>
      ) : (
        <SplitPanel.Group orientation="horizontal" style={{ height: 300, width: '100%' }} onLayoutCommit={commit}>
          <SplitPanel.Pane id="files" label="文件" defaultSize={34} minSize={170} collapsible>
            <div className="browser-demo-stack"><span>设计规范.md</span><span>接口说明.md</span><span>发布清单.md</span></div>
          </SplitPanel.Pane>
          <SplitPanel.Handle before="files" after="editor" aria-label="调整文件列表与文档宽度" />
          <SplitPanel.Pane id="editor" label="文档" defaultSize={66} minSize={220}>
            <div className="browser-demo-row"><SplitPanel.CollapseButton paneId="files" collapseLabel="收起文件" expandLabel="展开文件" /><SplitPanel.ResetButton /></div>
            <strong>接口说明</strong><p>拖动分隔条，或聚焦后使用方向键。Home / End 定位边界，Enter 复位。</p>
          </SplitPanel.Pane>
        </SplitPanel.Group>
      )}
      <span className="browser-demo-feedback" aria-live="polite">{ratio}</span>
    </div>
  )
}

const dockLabel: Record<FloatingDockSide, string> = { left: '左侧', right: '右侧', bottom: '底部' }

function FloatingDemo({ dockable = false }: { dockable?: boolean }) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(true)
  const [dock, setDock] = useState<FloatingDockSide | null>(null)
  const [layers] = useState(['背景网格', '侧栏容器', '标题文字'])
  const [layer, setLayer] = useState('侧栏容器')
  const [grid, setGrid] = useState(true)
  const propertyFields = (
    <div className="browser-demo-form">
      <label className="browser-demo-field"><span>对象名称</span><Input value={layer} onChange={event => setLayer(event.target.value)} /></label>
      <label className="browser-demo-row"><input type="checkbox" checked={grid} onChange={event => setGrid(event.target.checked)} /><span>显示网格</span></label>
    </div>
  )

  if (dockable) {
    return (
      <div className="browser-demo-stack browser-demo-wide">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start', width: '100%' }}>
          <div ref={stageRef} style={stageStyle}>
            {dock ? (
              <div style={{ display: 'grid', placeItems: 'center', height: '100%', padding: 24, textAlign: 'center' }}>
                <div className="browser-demo-stack" style={{ justifyItems: 'center' }}>
                  <strong>已停靠至{dockLabel[dock]}</strong>
                  <span className="browser-demo-feedback">可在右侧面板还原为浮窗。</span>
                </div>
              </div>
            ) : (
              <FloatingWindow id="dockable-properties" title="属性" boundsRef={stageRef} onDock={setDock}
                defaultRect={{ x: 36, y: 32, width: 286, height: 224 }} minWidth={240} minHeight={180}>
                {propertyFields}
              </FloatingWindow>
            )}
          </div>
          {dock && (
            <Dock key={dock} title="属性" side={dock} defaultSize={dock === 'bottom' ? 180 : 240} style={dock === 'bottom' ? { width: 300 } : undefined}>
              <div className="browser-demo-stack">{propertyFields}<Button size="sm" variant="outline" onClick={() => setDock(null)}>还原浮窗</Button></div>
            </Dock>
          )}
        </div>
        <span className="browser-demo-feedback" aria-live="polite">{dock ? `当前停靠：${dockLabel[dock]}` : '当前状态：浮动；拖向边缘或点击“停靠”'}</span>
      </div>
    )
  }

  return (
    <div className="browser-demo-stack browser-demo-wide">
      <div className="browser-demo-row"><strong>画布</strong>{!open && <Button size="sm" variant="outline" onClick={() => setOpen(true)}>打开预览</Button>}</div>
      <div ref={stageRef} style={stageStyle}>
        <FloatingWindow id="floating-layers" title="图层" boundsRef={stageRef} minWidth={220} minHeight={170}
          defaultRect={{ x: 20, y: 22, width: 260, height: 220 }}>
          <div className="browser-demo-stack">
            {layers.map(name => (
              <Button key={name} size="sm" variant={layer === name ? 'primary' : 'outline'} onClick={() => setLayer(name)}>{name}</Button>
            ))}
          </div>
        </FloatingWindow>
        {open && (
          <FloatingWindow id="floating-preview" title="预览" boundsRef={stageRef} minWidth={210} minHeight={160}
            defaultRect={{ x: 320, y: 88, width: 250, height: 200 }} onOpenChange={setOpen}>
            <div className="browser-demo-stack">
              <strong>{layer}</strong>
              <Button size="sm" onClick={() => setGrid(value => !value)} aria-pressed={grid}>{grid ? '隐藏网格' : '显示网格'}</Button>
              <span className="browser-demo-feedback">{grid ? '网格已显示' : '网格已隐藏'}</span>
            </div>
          </FloatingWindow>
        )}
      </div>
      <span className="browser-demo-feedback">拖动标题栏移动，拖右下角缩放；方向键微移，Esc 取消手势。</span>
    </div>
  )
}

function DockDemo({ bottom = false }: { bottom?: boolean }) {
  const [selected, setSelected] = useState('侧栏容器')
  const [lines, setLines] = useState(['12:04 构建开始', '12:04 已完成 18 个模块'])
  const layers = ['背景网格', '侧栏容器', '标题文字']

  if (bottom) {
    return (
      <div style={{ display: 'grid', gap: 12, width: '100%', maxWidth: 820 }}>
        <div style={{ ...canvasStyle, minHeight: 140 }}><code>{lines[lines.length - 1] ?? ''}</code></div>
        <Dock title="输出" side="bottom" defaultSize={150} minSize={110} maxSize={220} style={{ width: '100%' }}>
          <div className="browser-demo-stack">
            <div style={{ display: 'grid', gap: 4 }} aria-live="polite">
              {lines.map((line, index) => <code key={`${line}-${index}`}>{line}</code>)}
            </div>
            <Button size="sm" variant="outline" style={{ justifySelf: 'start' }}
              onClick={() => setLines(prev => [...prev, `${new Date().toLocaleTimeString('zh-CN', { hour12: false })} 已校验第 ${prev.length} 批产物`])}>
              追加日志
            </Button>
          </div>
        </Dock>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'stretch', width: '100%', maxWidth: 820 }}>
      <div style={canvasStyle}>
        <div className="browser-demo-stack" style={{ justifyItems: 'center' }}>
          <span className="browser-demo-feedback">当前图层</span><strong>{selected}</strong><span className="browser-demo-feedback">共 {layers.length} 个图层</span>
        </div>
      </div>
      <Dock title="检查器" side="right" defaultSize={220} minSize={190} maxSize={300}>
        <div className="browser-demo-stack">
          {layers.map(name => (
            <Button key={name} size="sm" variant={selected === name ? 'primary' : 'outline'} onClick={() => setSelected(name)}>{name}</Button>
          ))}
        </div>
      </Dock>
    </div>
  )
}

function ToolbarDemo({ adaptive = false }: { adaptive?: boolean }) {
  const [bold, setBold] = useState(false)
  const [italic, setItalic] = useState(false)
  const [narrow, setNarrow] = useState(false)
  const [message, setMessage] = useState('等待操作')
  const actions: AdaptiveToolbarAction[] = [
    { id: 'save', label: '保存', priority: 'primary', onSelect: () => setMessage('已保存') },
    { id: 'export', label: '导出', onSelect: () => setMessage('已导出') },
    { id: 'share', label: '分享', onSelect: () => setMessage('已生成分享链接') },
    { id: 'copy', label: '复制', onSelect: () => setMessage('已复制') },
    { id: 'delete', label: '删除', danger: true, onSelect: () => setMessage('已删除') },
  ]

  if (adaptive) {
    return (
      <div className="browser-demo-stack browser-demo-wide">
        <div className="browser-demo-row" role="group" aria-label="容器宽度">
          <Button size="xs" variant={!narrow ? 'primary' : 'outline'} onClick={() => setNarrow(false)}>宽容器</Button>
          <Button size="xs" variant={narrow ? 'primary' : 'outline'} onClick={() => setNarrow(true)}>230px</Button>
        </div>
        <div style={{ width: narrow ? 230 : '100%', maxWidth: 820, transition: 'width 180ms ease' }}>
          <Toolbar.Adaptive aria-label="文档操作" actions={actions} />
        </div>
        <span className="browser-demo-feedback" aria-live="polite">最近操作：{message}；容器宽度 {narrow ? '230px' : '自适应'}</span>
      </div>
    )
  }

  return (
    <div className="browser-demo-stack browser-demo-wide">
      <Toolbar.Root aria-label="文本格式" size="md" variant="plain" style={{ width: '100%' }}>
        <Toolbar.Group aria-label="文本样式">
          <Toolbar.Button variant={bold ? 'primary' : 'outline'} aria-pressed={bold}
            onClick={() => { setBold(value => !value); setMessage(bold ? '已关闭粗体' : '已开启粗体') }}>
            粗体
          </Toolbar.Button>
          <Toolbar.Button variant={italic ? 'primary' : 'outline'} aria-pressed={italic}
            onClick={() => { setItalic(value => !value); setMessage(italic ? '已关闭斜体' : '已开启斜体') }}>
            斜体
          </Toolbar.Button>
          <Toolbar.Separator />
          <Toolbar.IconButton aria-label="插入链接" tooltip="插入链接" onClick={() => setMessage('已插入链接')}>
            <Link2 />
          </Toolbar.IconButton>
        </Toolbar.Group>
        <Toolbar.Spacer />
        <Toolbar.Group navigation="native" align="end" aria-label="筛选">
          <Input size="md" aria-label="查找文本" placeholder="查找文本" style={{ width: 120 }} />
        </Toolbar.Group>
        <Toolbar.Group align="end">
          <Toolbar.Button variant="outline" onClick={() => setMessage('已打开预览')}>预览</Toolbar.Button>
        </Toolbar.Group>
      </Toolbar.Root>
      <div style={{ width: '100%', minHeight: 72, padding: '12px 14px', border: '1px solid var(--wii-border)', borderRadius: 10 }}>
        <span style={{ fontWeight: bold ? 700 : 400, fontStyle: italic ? 'italic' : 'normal' }}>季度复盘草稿</span>
      </div>
      <span className="browser-demo-feedback" aria-live="polite">{message}；方向键在按钮间移动</span>
    </div>
  )
}

const navItems = [
  { id: 'overview', label: '概览', detail: '项目动态与近期变更' },
  { id: 'documents', label: '文档', detail: '设计规范、接口说明与发布记录' },
  { id: 'members', label: '成员', detail: '成员角色与待处理邀请' },
  { id: 'settings', label: '设置', detail: '默认语言、导出格式与通知方式' },
] as const
type SectionId = (typeof navItems)[number]['id']

const railIcons = { overview: LayoutDashboard, documents: Files, members: Users, settings: Settings }

function SidebarDemo({ collapsed = false, rail = false, plain = false }: { collapsed?: boolean; rail?: boolean; plain?: boolean }) {
  const [active, setActive] = useState<SectionId>('overview')
  const current = navItems.find(item => item.id === active) ?? navItems[0]
  return (
    <div className="browser-demo-stack browser-demo-wide">
      <div style={{ display: 'flex', alignItems: 'stretch', width: '100%', minHeight: plain ? 570 : rail ? 360 : 230, ...panelStyle }}>
        <Sidebar.Root defaultCollapsed={collapsed} variant={rail ? 'rail' : 'list'} railAppearance={plain ? 'plain' : undefined} railAlign={plain ? 'center' : undefined} aria-label="项目导航"
          style={rail ? undefined : { borderRight: '1px solid var(--wii-border-subtle)', background: 'var(--wii-surface-sunken)' }}>
          <Sidebar.Header>{rail ? <span aria-label="项目" role="img" style={{ display: 'grid', placeItems: 'center', width: 30, height: 30, borderRadius: 8, background: 'var(--wii-primary)', color: 'var(--wii-on-primary)' }}><Layers size={19} aria-hidden="true" /></span> : <><strong>项目</strong><Sidebar.Toggle /></>}</Sidebar.Header>
          <Sidebar.Nav aria-label="项目页面">
            {navItems.map(item => {
              const Icon = railIcons[item.id]
              return <Sidebar.Item key={item.id} icon={rail ? <Icon strokeWidth={1.7} /> : undefined} active={active === item.id} onClick={() => setActive(item.id)}>{item.label}</Sidebar.Item>
            })}
            {rail && <Sidebar.Item icon={<Clock strokeWidth={1.7} />} disabled>历史</Sidebar.Item>}
          </Sidebar.Nav>
          {rail && <Sidebar.Footer><IconButton variant="ghost" aria-label="个人资料" size="sm"><UserRound size={18} /></IconButton></Sidebar.Footer>}
        </Sidebar.Root>
        <div style={{ flex: '1 1 0%', minWidth: 0, padding: 16 }}>
          <strong>{current.label}</strong>
          <p style={{ margin: '6px 0 0', color: 'var(--wii-muted)', fontSize: '0.8125rem' }}>{current.detail}</p>
        </div>
      </div>
      <span className="browser-demo-feedback" aria-live="polite">当前页面：{current.label}</span>
    </div>
  )
}

const records = [
  { id: 'brief', name: '需求简报.md', size: 18 },
  { id: 'spec', name: '接口规范.md', size: 32 },
  { id: 'notes', name: '会议记录.md', size: 12 },
] as const
type RecordId = (typeof records)[number]['id']

function StatusBarDemo({ selection = false }: { selection?: boolean }) {
  const [draft, setDraft] = useState('接线稿')
  const [saved, setSaved] = useState('接线稿')
  const [savedAt, setSavedAt] = useState('')
  const [selected, setSelected] = useState<RecordId[]>(['brief'])
  const dirty = draft !== saved

  if (selection) {
    const total = records.reduce((sum, item) => (selected.includes(item.id) ? sum + item.size : sum), 0)
    return (
      <div style={{ ...panelStyle, maxWidth: 820 }}>
        <div className="browser-demo-stack" style={{ padding: 14 }}>
          {records.map(item => {
            const on = selected.includes(item.id)
            return (
              <div key={item.id} className="browser-demo-row">
                <Button size="sm" variant={on ? 'primary' : 'outline'} aria-pressed={on}
                  onClick={() => setSelected(prev => (on ? prev.filter(id => id !== item.id) : [...prev, item.id]))}>
                  {item.name}
                </Button>
                <span className="browser-demo-feedback">{item.size} KB</span>
              </div>
            )
          })}
          <Button size="xs" variant="ghost" disabled={selected.length === 0} onClick={() => setSelected([])}>清空选择</Button>
        </div>
        <StatusBar.Root>
          <StatusBar.Section><StatusBar.Item>已选 {selected.length} 项</StatusBar.Item><StatusBar.Item>{total} KB</StatusBar.Item></StatusBar.Section>
          <StatusBar.Section align="end"><StatusBar.Item>{selected.length > 0 ? '可导出' : '未选择文件'}</StatusBar.Item></StatusBar.Section>
        </StatusBar.Root>
      </div>
    )
  }

  return (
    <div style={{ ...panelStyle, maxWidth: 820 }}>
      <div style={{ padding: 14 }}>
        <label className="browser-demo-field"><span>文档标题</span><Input value={draft} onChange={event => setDraft(event.target.value)} /></label>
        <div className="browser-demo-row" style={{ marginTop: 10 }}>
          <Button size="sm" variant="primary" disabled={!dirty}
            onClick={() => { setSaved(draft); setSavedAt(new Date().toLocaleTimeString('zh-CN', { hour12: false })) }}>
            保存
          </Button>
          <span className="browser-demo-feedback">{dirty ? '有未保存修改' : savedAt ? `已保存 ${savedAt}` : '当前内容已保存'}</span>
        </div>
      </div>
      <StatusBar.Root>
        <StatusBar.Section><StatusBar.Item>{draft.length} 字符</StatusBar.Item><StatusBar.Item>{dirty ? '未保存' : '已保存'}</StatusBar.Item></StatusBar.Section>
        <StatusBar.Section align="end"><StatusBar.Item>UTF-8</StatusBar.Item><StatusBar.Item>第 1 行</StatusBar.Item></StatusBar.Section>
      </StatusBar.Root>
    </div>
  )
}

export const workspaceADemos: DemoRegistry = {
  SplitPanel: {
    summary: '可拖动、可键盘调节并支持折叠与窄容器切换的分栏布局。',
    variants: [{ id: 'horizontal', label: '横向分栏' }, { id: 'vertical', label: '纵向分栏' }],
    render: variant => <SplitDemo key={variant} vertical={variant === 'vertical'} />,
    code: variant => variant === 'vertical'
      ? `<SplitPanel.Group orientation="vertical" style={{ height: 300 }} onLayoutCommit={log}>\n  <SplitPanel.Pane id="preview" label="预览" defaultSize={62} minSize={100}>\n    <SplitPanel.CollapseButton paneId="output" collapseLabel="收起输出" expandLabel="展开输出" />\n    <SplitPanel.ResetButton />\n    <Preview />\n  </SplitPanel.Pane>\n  <SplitPanel.Handle before="preview" after="output" />\n  <SplitPanel.Pane id="output" label="输出" defaultSize={38} minSize={80} collapsible>\n    <BuildLog />\n  </SplitPanel.Pane>\n</SplitPanel.Group>`
      : `<SplitPanel.Group orientation="horizontal" style={{ height: 300 }} onLayoutCommit={log}>\n  <SplitPanel.Pane id="files" label="文件" defaultSize={34} minSize={170} collapsible>\n    <FileList rows={[{ key: "readme", name: "README.md", kind: "file" }]} />\n  </SplitPanel.Pane>\n  <SplitPanel.Handle before="files" after="editor" />\n  <SplitPanel.Pane id="editor" label="文档" defaultSize={66} minSize={220}>\n    <SplitPanel.CollapseButton paneId="files" collapseLabel="收起文件" expandLabel="展开文件" />\n    <SplitPanel.ResetButton />\n    <Document />\n  </SplitPanel.Pane>\n</SplitPanel.Group>`,
  },
  FloatingWindow: {
    summary: '边界内浮窗支持拖动、八向缩放、键盘移动与边缘停靠。',
    variants: [{ id: 'overlap', label: '双窗吸附' }, { id: 'dock', label: '停靠切换' }],
    render: variant => <FloatingDemo key={variant} dockable={variant === 'dock'} />,
    code: variant => variant === 'dock'
      ? `const stageRef = useRef<HTMLDivElement>(null)\nconst [dock, setDock] = useState<FloatingDockSide | null>(null)\n\n<div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>\n  <div ref={stageRef} style={{ position: 'relative', flex: '1 1 320px', height: 360 }}>\n    {!dock && (\n      <FloatingWindow\n        id="properties"\n        title="属性"\n        boundsRef={stageRef}\n        onDock={setDock}\n        defaultRect={{ x: 36, y: 32, width: 286, height: 230 }}\n      >\n        <PropertyForm />\n      </FloatingWindow>\n    )}\n  </div>\n  {dock && (\n    <Dock title="属性" side={dock} defaultSize={dock === 'bottom' ? 180 : 240}>\n      <PropertyForm />\n      <Button size="sm" onClick={() => setDock(null)}>还原浮窗</Button>\n    </Dock>\n  )}\n</div>`
      : `const stageRef = useRef<HTMLDivElement>(null)\n\n<div ref={stageRef} style={{ position: 'relative', height: 360, overflow: 'hidden' }}>\n  <FloatingWindow\n    id="layers"\n    title="图层"\n    boundsRef={stageRef}\n    defaultRect={{ x: 20, y: 22, width: 260, height: 220 }}\n  >\n    <LayerList />\n  </FloatingWindow>\n  <FloatingWindow\n    id="preview"\n    title="预览"\n    boundsRef={stageRef}\n    defaultRect={{ x: 320, y: 88, width: 250, height: 200 }}\n    onOpenChange={setOpen}\n  >\n    <Preview />\n  </FloatingWindow>\n</div>`,
  },
  DockLayout: {
    summary: '通过拖拽或下拉操作在标签组、四边分栏与浮动窗口之间编排面板，并持久化布局。',
    variants: [{ id: 'split', label: '左右分栏' }],
    render: () => <DockLayoutSplitDemo />,
    code: () => DOCK_LAYOUT_SPLIT_CODE,
  },
  Dock: {
    summary: '可折叠的侧边或底部停靠区，适合检查器、日志等辅助内容。',
    variants: [{ id: 'right', label: '右侧检查器' }, { id: 'bottom', label: '底部输出' }],
    render: variant => <DockDemo key={variant} bottom={variant === 'bottom'} />,
    code: variant => variant === 'bottom'
      ? `<div style={{ display: 'grid', gap: 12 }}>\n  <Canvas />\n  <Dock\n    title="输出"\n    side="bottom"\n    defaultSize={150}\n    minSize={110}\n    maxSize={220}\n    style={{ width: '100%' }}\n  >\n    {lines.map(line => <code key={line}>{line}</code>)}\n    <Button size="sm" onClick={appendLog}>追加日志</Button>\n  </Dock>\n</div>`
      : `<div style={{ display: 'flex', gap: 12 }}>\n  <Canvas />\n  <Dock title="检查器" side="right" defaultSize={220} minSize={190} maxSize={300}>\n    {layers.map(layer => (\n      <Button key={layer} onClick={() => setSelected(layer)}>{layer}</Button>\n    ))}\n  </Dock>\n</div>`,
  },
  Toolbar: {
    summary: '工具组支持方向键移动焦点，自适应形态会按容器宽度收纳次要操作。',
    variants: [{ id: 'format', label: '格式工具组' }, { id: 'adaptive', label: '自适应收纳' }],
    render: variant => <ToolbarDemo key={variant} adaptive={variant === 'adaptive'} />,
    code: variant => variant === 'adaptive'
      ? `const actions: AdaptiveToolbarAction[] = [\n  { id: 'save', label: '保存', priority: 'primary', onSelect: save },\n  { id: 'export', label: '导出', onSelect: exportDoc },\n  { id: 'share', label: '分享', onSelect: share },\n  { id: 'delete', label: '删除', danger: true, onSelect: remove },\n]\n\n<div style={{ width: narrow ? 230 : '100%' }}>\n  <Toolbar.Adaptive aria-label="文档操作" actions={actions} />\n</div>`
      : `<Toolbar.Root aria-label="文本格式" size="md" variant="plain">\n  <Toolbar.Group aria-label="编辑操作">\n    <Toolbar.Button variant={bold ? 'primary' : 'outline'} aria-pressed={bold} onClick={() => setBold(value => !value)}>粗体</Toolbar.Button>\n    <Toolbar.Separator />\n    <Toolbar.IconButton aria-label="插入链接" tooltip="插入链接" onClick={insertLink}><Link2 /></Toolbar.IconButton>\n  </Toolbar.Group>\n  <Toolbar.Spacer />\n  <Toolbar.Group align="end" navigation="native">\n    <Input size="md" aria-label="查找文本" />\n  </Toolbar.Group>\n</Toolbar.Root>`,
  },
  Sidebar: {
    summary: '项目侧栏提供带选中态的页面入口，可切换折叠状态，也可选择固定窄栏图标导航。',
    variants: [{ id: 'expanded', label: '展开导航' }, { id: 'collapsed', label: '折叠态' }, { id: 'rail', label: '紧凑固定侧栏' }, { id: 'rail-plain', label: '极简居中侧栏' }],
    render: variant => <SidebarDemo key={variant} collapsed={variant === 'collapsed'} rail={variant === 'rail' || variant === 'rail-plain'} plain={variant === 'rail-plain'} />,
    code: variant => variant === 'rail' || variant === 'rail-plain'
      ? `import { useState } from 'react'
import { Sidebar, IconButton } from '@weimin96/wiui'
import { LayoutDashboard, Files, Settings, Layers, UserRound } from 'lucide-react'

export function CompactRail() {
  const [active, setActive] = useState('overview')
  return (
    <Sidebar.Root variant="rail"${variant === 'rail-plain' ? ' railAppearance="plain" railAlign="center"' : ''} aria-label="项目导航">
      <Sidebar.Header><Layers size={20} /></Sidebar.Header>
      <Sidebar.Nav aria-label="项目页面">
        <Sidebar.Item icon={<LayoutDashboard />} active={active === 'overview'} onClick={() => setActive('overview')}>概览</Sidebar.Item>
        <Sidebar.Item icon={<Files />} active={active === 'documents'} onClick={() => setActive('documents')}>文档</Sidebar.Item>
        <Sidebar.Item icon={<Settings />} active={active === 'settings'} onClick={() => setActive('settings')}>设置</Sidebar.Item>
      </Sidebar.Nav>
      <Sidebar.Footer><IconButton aria-label="个人资料"><UserRound /></IconButton></Sidebar.Footer>
    </Sidebar.Root>
  )
}`
      : variant === 'collapsed'
      ? `<Sidebar.Root defaultCollapsed aria-label="项目导航">\n  <Sidebar.Header>\n    <strong>项目</strong>\n    <Sidebar.Toggle />\n  </Sidebar.Header>\n  <Sidebar.Nav>\n    {items.map(item => (\n      <Sidebar.Item key={item.id} active={active === item.id} onClick={() => setActive(item.id)}>\n        {item.label}\n      </Sidebar.Item>\n    ))}\n  </Sidebar.Nav>\n</Sidebar.Root>`
      : `<Sidebar.Root aria-label="项目导航">\n  <Sidebar.Header>\n    <strong>项目</strong>\n    <Sidebar.Toggle />\n  </Sidebar.Header>\n  <Sidebar.Nav>\n    {items.map(item => (\n      <Sidebar.Item key={item.id} active={active === item.id} onClick={() => setActive(item.id)}>\n        {item.label}\n      </Sidebar.Item>\n    ))}\n  </Sidebar.Nav>\n</Sidebar.Root>`,
  },
  StatusBar: {
    summary: '复合状态栏分区展示左、右对齐的实时计数与结果。',
    variants: [{ id: 'editor', label: '编辑状态' }, { id: 'selection', label: '多选摘要' }],
    render: variant => <StatusBarDemo key={variant} selection={variant === 'selection'} />,
    code: variant => variant === 'selection'
      ? `<StatusBar.Root>\n  <StatusBar.Section>\n    <StatusBar.Item>已选 {selected.length} 项</StatusBar.Item>\n    <StatusBar.Item>{total} KB</StatusBar.Item>\n  </StatusBar.Section>\n  <StatusBar.Section align="end">\n    <StatusBar.Item>{selected.length ? '可导出' : '未选择文件'}</StatusBar.Item>\n  </StatusBar.Section>\n</StatusBar.Root>`
      : `<div>\n  <Input value={draft} onChange={event => setDraft(event.target.value)} />\n  <Button disabled={saved === draft} onClick={save}>保存</Button>\n  <StatusBar.Root>\n    <StatusBar.Section>\n      <StatusBar.Item>{draft.length} 字符</StatusBar.Item>\n      <StatusBar.Item>{saved === draft ? '已保存' : '未保存'}</StatusBar.Item>\n    </StatusBar.Section>\n    <StatusBar.Section align="end">\n      <StatusBar.Item>UTF-8</StatusBar.Item>\n      <StatusBar.Item>第 1 行</StatusBar.Item>\n    </StatusBar.Section>\n  </StatusBar.Root>\n</div>`,
  },
}

const dockDemoSurfaceStyle: CSSProperties = {
  height: '100%',
  padding: 12,
  fontSize: 13,
  lineHeight: 1.6,
}

const DOCK_DEMO_PANELS: DockPanelDef[] = [
  {
    id: 'navigator',
    title: '资源导航',
    content: (
      <div style={dockDemoSurfaceStyle}>
        <div>src/components</div>
        <div>├── Button.tsx</div>
        <div>├── DataGrid.tsx</div>
        <div>└── DockLayout.tsx</div>
      </div>
    ),
  },
  {
    id: 'outline',
    title: '大纲',
    content: (
      <div style={dockDemoSurfaceStyle}>
        <div>▸ 工作台框架</div>
        <div>▸ 停靠容器</div>
        <div>▾ 标签面板（3）</div>
      </div>
    ),
  },
  {
    id: 'editor',
    title: '主编辑器',
    content: (
      <div style={{ ...dockDemoSurfaceStyle, fontFamily: 'ui-monospace, monospace' }}>
        <div>export function Workspace() {'{'}</div>
        <div>&nbsp;&nbsp;return &lt;DockLayout /&gt;</div>
        <div>{'}'}</div>
      </div>
    ),
  },
  {
    id: 'terminal',
    title: '终端',
    content: (
      <div style={{ ...dockDemoSurfaceStyle, fontFamily: 'ui-monospace, monospace' }}>
        <div>$ pnpm test:e2e</div>
        <div>✓ 全部浏览器契约通过</div>
      </div>
    ),
  },
]

const DOCK_DEMO_DEFAULT_LAYOUT: DockNode = {
  type: 'split',
  id: 'demo-split-main',
  direction: 'row',
  sizes: [0.32, 0.68],
  children: [
    { type: 'group', id: 'demo-group-left', panelIds: ['navigator', 'outline'], activePanelId: 'navigator' },
    { type: 'group', id: 'demo-group-main', panelIds: ['editor', 'terminal'], activePanelId: 'editor' },
  ],
}

function DockLayoutSplitDemo() {
  return (
    <DockLayout
      panels={DOCK_DEMO_PANELS}
      defaultLayout={DOCK_DEMO_DEFAULT_LAYOUT}
      height={360}
    />
  )
}

const DOCK_LAYOUT_SPLIT_CODE = `import { DockLayout, type DockNode, type DockPanelDef } from '@weimin96/wiui'

const panels: DockPanelDef[] = [
  { id: 'navigator', title: '资源导航', content: <div>src/components</div> },
  { id: 'outline', title: '大纲', content: <div>工作台框架 / 停靠容器</div> },
  { id: 'editor', title: '主编辑器', content: <pre>export default function App() {}</pre> },
  { id: 'terminal', title: '终端', content: <div>pnpm dev — ready</div> },
]

const defaultLayout: DockNode = {
  type: 'split',
  id: 'main-split',
  direction: 'row',
  sizes: [0.32, 0.68],
  children: [
    { type: 'group', id: 'group-left', panelIds: ['navigator', 'outline'], activePanelId: 'navigator' },
    { type: 'group', id: 'group-main', panelIds: ['editor', 'terminal'], activePanelId: 'editor' },
  ],
}

export default function Example() {
  return <DockLayout panels={panels} defaultLayout={defaultLayout} height={360} />
}
`
