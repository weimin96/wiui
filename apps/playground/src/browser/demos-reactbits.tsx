import { useState } from 'react'
import {
  Bell,
  Folder,
  Layers,
  MessageSquare,
  Search,
  Settings,
} from 'lucide-react'
import {
  Button,
  ClickSpark,
  GlareHover,
  HoldButton,
  LogoLoop,
  MagnifyDock,
  ScrollReveal,
  Stepper,
  TiltCard,
  type MagnifyDockItem,
  type StepperStep,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

/* ---------- ClickSpark ---------- */

function ClickSparkDemo({ variant }: { variant: string }) {
  const [sparks, setSparks] = useState(0)
  return (
    <div className="browser-rb-stage">
      <ClickSpark sparkCount={variant === 'card' ? 12 : 8} radius={variant === 'card' ? 30 : 22} className="browser-rb-spark-wrap">
        {variant === 'card' ? (
          <div className="browser-rb-spark-card">
            <span className="browser-stage-object-chip">点击任意位置</span>
            <strong>工作区快捷卡片</strong>
            <span>每次点击都会从落点释放一圈短促火花。</span>
          </div>
        ) : (
          <Button variant="primary" onClick={() => setSparks(value => value + 1)}>
            发布更新 · {sparks}
          </Button>
        )}
      </ClickSpark>
      <span className="browser-demo-feedback">已触发 {sparks} 次动效</span>
    </div>
  )
}

/* ---------- GlareHover ---------- */

function GlareHoverDemo({ variant }: { variant: string }) {
  const [clicks, setClicks] = useState(0)
  if (variant === 'button') {
    return (
      <div className="browser-rb-stage">
        <GlareHover glareOpacity={42} glareSize={65} className="browser-rb-glare-button-wrap">
          <Button variant="primary" size="lg" onClick={() => setClicks(value => value + 1)}>
            创建发布任务 · {clicks}
          </Button>
        </GlareHover>
        <span className="browser-demo-feedback">移动指针查看柔和高光</span>
      </div>
    )
  }
  return (
    <div className="browser-rb-stage">
      <GlareHover glareOpacity={38} glareSize={58} className="browser-rb-glare-card">
        <span className="browser-rb-glare-chip">最新发布</span>
        <strong>v2.4 预览环境</strong>
        <p>移动指针改变高光中心，不改变按钮和文字的可点击区域。</p>
        <button type="button" className="browser-rb-glare-action" onClick={() => setClicks(value => value + 1)}>
          查看发布说明 · {clicks}
        </button>
      </GlareHover>
      <span className="browser-demo-feedback">Hover 时高光跟随指针，离开恢复</span>
    </div>
  )
}

/* ---------- TiltCard ---------- */

function TiltCardDemo({ variant }: { variant: string }) {
  const compact = variant === 'compact'
  return (
    <div className="browser-rb-stage">
      <TiltCard
        maxTilt={compact ? 14 : 9}
        scaleOnHover={compact ? 1.05 : 1.025}
        className="browser-rb-tilt"
      >
        <div className="browser-rb-tilt-inner">
          <span className="browser-rb-tilt-kicker">{compact ? '焦点卡片' : '项目预览'}</span>
          <strong>{compact ? '版本 2.4' : '工作区发布看板'}</strong>
          <span>{compact ? '3 项待确认 · 12 分钟前' : '把指针移到卡片边缘观察透视倾斜与高光。'}</span>
          <div className="browser-rb-tilt-footer">
            <span className="browser-rb-tilt-avatar" aria-hidden="true">W</span>
            <span>Wii UI · 刚刚更新</span>
          </div>
        </div>
      </TiltCard>
      <span className="browser-demo-feedback">指针离开后回正；触屏与减少动效不启用倾斜</span>
    </div>
  )
}

/* ---------- ScrollReveal ---------- */

const REVEAL_CARDS = [
  { id: 'a', title: '拆解任务', desc: '把发布流程拆成可回滚的步骤' },
  { id: 'b', title: '校验产物', desc: '对照灰度环境检查依赖与配置' },
  { id: 'c', title: '切换流量', desc: '确认指标后逐步放量并保留回退' },
]

function ScrollRevealDemo({ variant }: { variant: string }) {
  const [replay, setReplay] = useState(0)
  const blur = variant === 'blur'
  return (
    <div className="browser-rb-stage browser-rb-reveal-stage">
      <div className="browser-rb-reveal-grid" key={replay}>
        {REVEAL_CARDS.map((card, index) => (
          <ScrollReveal
            key={card.id}
            direction={blur ? (index % 2 === 0 ? 'left' : 'right') : 'up'}
            distance={blur ? 24 : 18}
            blur={blur}
            delayMs={index * 90}
          >
            <div className="browser-rb-reveal-card">
              <span className="browser-rb-reveal-index">0{index + 1}</span>
              <strong>{card.title}</strong>
              <span>{card.desc}</span>
            </div>
          </ScrollReveal>
        ))}
      </div>
      <Button size="sm" variant="outline" onClick={() => setReplay(value => value + 1)}>
        重播揭示
      </Button>
      <span className="browser-demo-feedback">进入视口时揭示；减少动效下直接显示终态</span>
    </div>
  )
}

/* ---------- LogoLoop ---------- */

const LOGO_ITEMS = ['Nimbus', 'Atlas', 'Quill', 'Orbit', 'Mosaic', 'Pulse'].map(name => (
  <span key={name} className="browser-rb-logo-word">
    <span className="browser-rb-logo-dot" aria-hidden="true" />
    {name}
  </span>
))

const ANNOUNCEMENT_ITEMS = [
  '索引服务运行正常',
  'Webhook 处理延迟 84 ms',
  '本周新增 3 个可用数据源',
  '发布审批策略已更新',
].map(text => (
  <span key={text} className="browser-rb-logo-announcement">
    <span className="browser-rb-logo-dot" aria-hidden="true" />
    {text}
  </span>
))

function LogoLoopDemo({ variant }: { variant: string }) {
  const announcement = variant === 'announcements'
  return (
    <div className="browser-rb-stage browser-rb-loop-stage">
      <LogoLoop
        items={announcement ? ANNOUNCEMENT_ITEMS : LOGO_ITEMS}
        label={announcement ? '工作区状态公告' : '合作方列表'}
        loopDuration={announcement ? 22 : 26}
        gap={announcement ? 28 : 44}
        reverse={announcement}
        className="browser-rb-loop"
      />
      <span className="browser-demo-feedback">悬停或聚焦暂停；减少动效下停止滚动并可横向读取</span>
    </div>
  )
}

/* ---------- Stepper ---------- */

const STEP_ITEMS: StepperStep[] = [
  { id: 'config', title: '确认配置', description: '选择目标环境与发布分支' },
  { id: 'build', title: '构建产物', description: '生成可复现的发布包' },
  { id: 'verify', title: '灰度校验', description: '运行自动化冒烟与指标检查' },
  { id: 'release', title: '切换流量', description: '逐步放量并保留回滚版本', optional: true },
]

function StepperDemo({ variant }: { variant: string }) {
  const [current, setCurrent] = useState('verify')
  const isStates = variant === 'states'
  const steps: StepperStep[] = isStates
    ? [
        { ...STEP_ITEMS[0]!, status: 'complete' },
        { ...STEP_ITEMS[1]!, status: 'complete' },
        { ...STEP_ITEMS[2]!, status: 'error', description: '2 项冒烟检查未通过，请重试' },
        { ...STEP_ITEMS[3]!, status: 'upcoming' },
      ]
    : STEP_ITEMS
  const currentIndex = Math.max(
    0,
    STEP_ITEMS.findIndex(step => step.id === current),
  )
  const step = STEP_ITEMS[currentIndex]!
  return (
    <div className="browser-rb-stage browser-rb-stepper-stage">
      <div className="browser-rb-stepper-box">
        <Stepper
          key={variant}
          steps={steps}
          currentStepId={isStates ? undefined : current}
          orientation={variant === 'vertical' ? 'vertical' : 'horizontal'}
          onStepClick={isStates ? undefined : id => {
            if (STEP_ITEMS.some(item => item.id === id)) setCurrent(id)
          }}
          aria-label="发布流程"
        />
        {!isStates && (
          <div className="browser-rb-stepper-panel">
            <div>
              <strong>{step.title}</strong>
              <p>{step.description}</p>
            </div>
            <div className="browser-demo-row">
              <Button
                size="sm"
                variant="outline"
                disabled={currentIndex === 0}
                onClick={() => setCurrent(STEP_ITEMS[currentIndex - 1]!.id)}
              >
                上一步
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={currentIndex === STEP_ITEMS.length - 1}
                onClick={() => setCurrent(STEP_ITEMS[currentIndex + 1]!.id)}
              >
                下一步
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- MagnifyDock ---------- */

const DOCK_ITEMS: MagnifyDockItem[] = [
  { id: 'search', label: '搜索', icon: <Search /> },
  { id: 'workspace', label: '工作区', icon: <Layers />, active: true },
  { id: 'files', label: '文件', icon: <Folder /> },
  { id: 'messages', label: '消息', icon: <MessageSquare />, badge: 3 },
  { id: 'alerts', label: '通知', icon: <Bell />, badge: 12 },
  { id: 'settings', label: '设置', icon: <Settings /> },
]

function MagnifyDockDemo({ variant }: { variant: string }) {
  const [activeId, setActiveId] = useState('workspace')
  const large = variant === 'large'
  const items = DOCK_ITEMS.map(item => ({
    ...item,
    active: item.id === activeId,
    onSelect: () => setActiveId(item.id),
  }))
  const active = DOCK_ITEMS.find(item => item.id === activeId)
  return (
    <div className="browser-rb-stage browser-rb-dock-stage">
      <MagnifyDock
        key={variant}
        items={items}
        label="工作台快捷工具"
        baseSize={large ? 54 : 46}
        maxScale={large ? 1.45 : 1.65}
        range={large ? 140 : 110}
      />
      <span className="browser-demo-feedback" aria-live="polite">
        当前工具：{active?.label}；指针靠近图标时按距离放大，方向键可移动焦点
      </span>
    </div>
  )
}

/* ---------- HoldButton ---------- */

function HoldButtonDemo({ variant }: { variant: string }) {
  const [count, setCount] = useState(0)
  const danger = variant !== 'publish'
  return (
    <div className="browser-rb-stage">
      <HoldButton
        key={variant}
        variant={danger ? 'danger' : 'primary'}
        holdDurationMs={danger ? 1000 : 1200}
        onConfirm={() => setCount(value => value + 1)}
      >
        {danger ? '按住删除工作区' : '按住发布到生产'}
      </HoldButton>
      <span className="browser-demo-feedback" aria-live="polite">
        {count > 0 ? `已确认 ${count} 次` : '按住直到进度填满；提前松开或移出即取消'}
      </span>
    </div>
  )
}

export const reactbitsDemos: DemoRegistry = {
  ClickSpark: {
    summary: '在指针落点释放一圈短促火花，为点击提供轻量反馈且不拦截子元素事件。',
    variants: [
      { id: 'button', label: '按钮点击' },
      { id: 'card', label: '卡片区域' },
    ],
    render: variant => <ClickSparkDemo variant={variant} />,
    code: variant =>
      variant === 'card'
        ? `<ClickSpark sparkCount={12} radius={30}>\n  <div className="action-card">点击任意位置</div>\n</ClickSpark>`
        : `<ClickSpark sparkCount={8} radius={22}>\n  <Button variant="primary">发布更新</Button>\n</ClickSpark>`,
  },
  GlareHover: {
    summary: '指针驱动的柔和反光层，可包覆卡片或按钮而不影响命中区域。',
    variants: [
      { id: 'card', label: '卡片高光' },
      { id: 'button', label: '主按钮高光' },
    ],
    render: variant => <GlareHoverDemo variant={variant} />,
    code: variant =>
      variant === 'button'
        ? `<GlareHover glareOpacity={42} glareSize={65}>\n  <Button variant="primary" size="lg">创建发布任务</Button>\n</GlareHover>`
        : `<GlareHover glareOpacity={38} glareSize={58}>\n  <article className="release-card">…</article>\n</GlareHover>`,
  },
  TiltCard: {
    summary: '指针偏移驱动 3D 透视倾斜与镜面高光，离开后带弹簧感回正。',
    variants: [
      { id: 'card', label: '项目卡片' },
      { id: 'compact', label: '紧凑焦点卡' },
    ],
    render: variant => <TiltCardDemo variant={variant} />,
    code: variant =>
      variant === 'compact'
        ? `<TiltCard maxTilt={14} scaleOnHover={1.05}>\n  <article className="focus-card">版本 2.4</article>\n</TiltCard>`
        : `<TiltCard maxTilt={9} scaleOnHover={1.025}>\n  <article className="project-card">工作区发布看板</article>\n</TiltCard>`,
  },
  ScrollReveal: {
    summary: '进入视口时按方向、距离和延迟揭示内容；支持模糊与减少动效直达终态。',
    variants: [
      { id: 'up', label: '向上揭示' },
      { id: 'blur', label: '方向与模糊' },
    ],
    render: variant => <ScrollRevealDemo variant={variant} />,
    code: () => `<ScrollReveal direction="up" distance={18} delayMs={90} blur>\n  <article className="release-card">拆解任务</article>\n</ScrollReveal>`,
  },
  LogoLoop: {
    summary: '无缝重复的水平循环轨道，悬停/聚焦暂停，减少动效下退化为可滚动列表。',
    variants: [
      { id: 'logos', label: '品牌标识循环' },
      { id: 'announcements', label: '状态公告条' },
    ],
    render: variant => <LogoLoopDemo variant={variant} />,
    code: () => `<LogoLoop\n  items={brands.map(brand => <BrandMark key={brand.id} {...brand} />)}\n  label="合作方列表"\n  loopDuration={26}\n  gap={44}\n/>`,
  },
  Stepper: {
    summary: '横向或纵向的多步骤流程，支持完成、当前、错误、可选与点击跳转。',
    variants: [
      { id: 'horizontal', label: '横向流程' },
      { id: 'vertical', label: '纵向流程' },
      { id: 'states', label: '错误与可选' },
    ],
    render: variant => <StepperDemo variant={variant} />,
    code: () => `<Stepper\n  steps={steps}\n  currentStepId={current}\n  onStepClick={setCurrent}\n  aria-label="发布流程"\n/>`,
  },
  MagnifyDock: {
    summary: '根据指针距离缩放图标的快捷底座，支持角标、选中态与方向键导航。',
    variants: [
      { id: 'standard', label: '工作台工具' },
      { id: 'large', label: '大尺寸工具栏' },
    ],
    render: variant => <MagnifyDockDemo variant={variant} />,
    code: () => `<MagnifyDock\n  label="工作台快捷工具"\n  items={[\n    { id: 'search', label: '搜索', icon: <Search />, onSelect: openSearch },\n    { id: 'files', label: '文件', icon: <Folder />, onSelect: openFiles },\n  ]}\n/>`,
  },
  HoldButton: {
    summary: '按住一段时间才能确认的按钮，提前松开或移出即取消，支持键盘长按。',
    variants: [
      { id: 'delete', label: '危险操作' },
      { id: 'publish', label: '按住发布' },
    ],
    render: variant => <HoldButtonDemo variant={variant} />,
    code: variant =>
      variant === 'publish'
        ? `<HoldButton variant="primary" holdDurationMs={1200} onConfirm={publish}>\n  按住发布到生产\n</HoldButton>`
        : `<HoldButton variant="danger" holdDurationMs={1000} onConfirm={removeWorkspace}>\n  按住删除工作区\n</HoldButton>`,
  },
}
