import { useRef, useState } from 'react'
import {
  ArrowUpRight,
  Bot,
  Code,
  Database,
  Globe,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import {
  AnimatedBeam,
  AuroraBackground,
  BentoGrid,
  BorderBeam,
  Button,
  FlipCard,
  LampEffect,
  OrbitingCircles,
  TextureCard,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

/* ---------- BentoGrid ---------- */

function BentoGridDemo({ variant }: { variant: string }) {
  const landing = variant === 'landing'
  return (
    <div className="browser-showcase-stage browser-bento-stage">
      <BentoGrid.Root columns={4} gap={12} rowHeight={124} aria-label={landing ? '产品能力便当盒网格' : '工作区概览便当盒网格'}>
        <BentoGrid.Item span={2} rowSpan={2} featured className="browser-bento-card browser-bento-feature">
          <span className="browser-bento-chip">
            <Sparkles size={13} />
            {landing ? '多模态 AI' : '实时工作区'}
          </span>
          <div>
            <h3>{landing ? '一个入口，处理文字、图片与声音' : '把任务、模型与知识集中在一个工作台'}</h3>
            <p>{landing ? '统一输入、流式回答、图片生成与音频摘要，让内容在同一条工作流里流转。' : '模型中心、知识库与媒体工具共享上下文，状态和历史始终一致。'}</p>
          </div>
          <div className="browser-bento-feature-visual" aria-hidden="true">
            {landing ? (
              <>
                <span className="browser-bento-orb browser-bento-orb-a"><Bot size={18} /></span>
                <span className="browser-bento-orb browser-bento-orb-b"><Zap size={16} /></span>
                <span className="browser-bento-orb browser-bento-orb-c"><Globe size={16} /></span>
              </>
            ) : (
              <div className="browser-bento-bars">
                {[42, 68, 54, 86, 62, 94, 72, 88, 58, 79, 96, 70].map((height, index) => (
                  <span key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
            )}
          </div>
        </BentoGrid.Item>
        <BentoGrid.Item span={2} className="browser-bento-card">
          <span className="browser-bento-icon"><Zap size={17} /></span>
          <div>
            <strong>{landing ? '流式响应' : '后台任务'}</strong>
            <p>{landing ? '首字延迟更低，生成过程随时可停。' : '索引同步在后台完成，进度实时可见。'}</p>
          </div>
          <span className="browser-bento-metric-row"><span>2 项运行中</span><span>98% 完成</span></span>
        </BentoGrid.Item>
        <BentoGrid.Item span={1} className="browser-bento-card browser-bento-compact">
          <strong>42 ms</strong>
          <span>平均首字延迟</span>
        </BentoGrid.Item>
        <BentoGrid.Item span={1} className="browser-bento-card browser-bento-compact">
          <strong>99.98%</strong>
          <span>过去 30 天可用性</span>
        </BentoGrid.Item>
        <BentoGrid.Item span={2} className="browser-bento-card">
          <span className="browser-bento-icon browser-bento-icon-info"><Database size={17} /></span>
          <div>
            <strong>{landing ? '本地知识库' : '统一知识检索'}</strong>
            <p>{landing ? '文档留在本地，引用来源清晰可查。' : '跨文件与对话检索，回答附带引用。'}</p>
          </div>
        </BentoGrid.Item>
        <BentoGrid.Item span={2} className="browser-bento-card">
          <span className="browser-bento-icon browser-bento-icon-warm"><ShieldCheck size={17} /></span>
          <div>
            <strong>{landing ? '权限与沙箱' : '权限与审计'}</strong>
            <p>{landing ? '每次工具调用都有边界与记录。' : '审批、沙箱与审计日志保持完整闭环。'}</p>
          </div>
        </BentoGrid.Item>
      </BentoGrid.Root>
    </div>
  )
}

/* ---------- BorderBeam ---------- */

function BorderBeamDemo({ variant }: { variant: string }) {
  const [paused, setPaused] = useState(false)
  const [runs, setRuns] = useState(0)
  const duotone = variant === 'duotone'
  return (
    <div className="browser-showcase-stage">
      <BorderBeam
        key={variant}
        size={duotone ? 0.32 : 0.24}
        durationMs={duotone ? 4800 : 5600}
        delayMs={700}
        reverse={duotone}
        paused={paused}
        colorFrom={duotone ? '#f3b965' : undefined}
        colorTo={duotone ? 'var(--wii-primary)' : undefined}
        className="browser-beam-card"
      >
        <div className="browser-beam-card-head">
          <span className="browser-beam-icon"><Sparkles size={18} /></span>
          <span className="browser-stage-object-chip">运行检查</span>
        </div>
        <strong>工作区健康检查</strong>
        <p>沿卡片边缘游走的流光提示进行中的后台任务，不遮挡内容与操作。</p>
        <div className="browser-beam-actions">
          <Button size="sm" variant="primary" onClick={() => setRuns(value => value + 1)}>
            运行检查{runs > 0 ? ` · ${runs}` : ''}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setPaused(value => !value)}>
            {paused ? '继续流光' : '暂停流光'}
          </Button>
        </div>
      </BorderBeam>
      <span className="browser-demo-feedback" aria-live="polite">
        {runs > 0 ? `已完成 ${runs} 次检查` : paused ? '流光已暂停' : '流光仅作状态提示，不拦截卡片内交互'}
      </span>
    </div>
  )
}

/* ---------- OrbitingCircles ---------- */

const ORBIT_ITEMS = [
  { id: 'search', label: '联网搜索', icon: <Search />, angle: 0 },
  { id: 'database', label: '知识库', icon: <Database />, angle: 90 },
  { id: 'code', label: '代码执行', icon: <Code />, angle: 180 },
  { id: 'bot', label: '模型调用', icon: <Bot />, angle: 270 },
]

function OrbitingCirclesDemo({ variant }: { variant: string }) {
  const reverse = variant === 'reverse'
  return (
    <div className="browser-showcase-stage browser-orbit-stage">
      <OrbitingCircles.Root radius={92} aria-label="Wii 路由与工具生态环绕图">
        <div className="browser-orbit-hub">
          <Layers size={22} aria-hidden="true" />
          <span>Wii 路由</span>
        </div>
        {ORBIT_ITEMS.map((item, index) => (
          <OrbitingCircles.Item
            key={item.id}
            durationMs={reverse ? 16000 : 20000}
            delayMs={index * 900}
            reverse={reverse && index % 2 === 1}
            startAngle={item.angle + (reverse ? 32 : 0)}
          >
            <span role="img" aria-label={item.label}>{item.icon}</span>
          </OrbitingCircles.Item>
        ))}
      </OrbitingCircles.Root>
      <span className="browser-demo-feedback">外围工具围绕统一路由运行；减少动效时停在固定轨道位置。</span>
    </div>
  )
}

/* ---------- AnimatedBeam ---------- */

function AnimatedBeamDemo({ variant }: { variant: string }) {
  const curved = variant === 'curved'
  const containerRef = useRef<HTMLDivElement | null>(null)
  const promptRef = useRef<HTMLDivElement | null>(null)
  const routerRef = useRef<HTMLDivElement | null>(null)
  const searchRef = useRef<HTMLDivElement | null>(null)
  const modelRef = useRef<HTMLDivElement | null>(null)
  return (
    <div className="browser-showcase-stage">
      <div className="browser-beam-diagram" ref={containerRef} role="group" aria-label="请求从提示词经过路由流向搜索与模型">
        <AnimatedBeam key={`${variant}-a`} containerRef={containerRef} fromRef={promptRef} toRef={routerRef} curvature={curved ? -0.22 : 0} durationMs={3200} />
        <AnimatedBeam key={`${variant}-b`} containerRef={containerRef} fromRef={routerRef} toRef={searchRef} curvature={curved ? -0.3 : 0} durationMs={3600} delayMs={500} gradientTo="#f3b965" />
        <AnimatedBeam key={`${variant}-c`} containerRef={containerRef} fromRef={routerRef} toRef={modelRef} curvature={curved ? 0.3 : 0} durationMs={4000} delayMs={1100} gradientTo="var(--wii-info)" reverse={curved} />
        <div className="browser-beam-node browser-beam-node-prompt" ref={promptRef}>
          <Sparkles size={16} aria-hidden="true" />
          <span>提示词</span>
        </div>
        <div className="browser-beam-node browser-beam-node-router" ref={routerRef}>
          <Layers size={18} aria-hidden="true" />
          <span>Wii 路由</span>
        </div>
        <div className="browser-beam-targets">
          <div className="browser-beam-node" ref={searchRef}>
            <Search size={16} aria-hidden="true" />
            <span>搜索</span>
          </div>
          <div className="browser-beam-node" ref={modelRef}>
            <Bot size={16} aria-hidden="true" />
            <span>模型</span>
          </div>
        </div>
      </div>
      <span className="browser-demo-feedback">连线通过 ResizeObserver 跟随节点布局；减少动效时显示静态渐变连接。</span>
    </div>
  )
}

/* ---------- AuroraBackground ---------- */

function AuroraBackgroundDemo({ variant }: { variant: string }) {
  return (
    <div className="browser-showcase-stage browser-aurora-stage">
      <AuroraBackground intensity={variant === 'vivid' ? 'vivid' : 'soft'} className="browser-aurora-panel">
        <span className="browser-stage-object-chip">Wii Studio</span>
        <h3>为本地模型打造的轻盈工作台</h3>
        <p>极光只作为氛围层存在，标题、正文与操作保持清晰可读。</p>
        <div className="browser-demo-row">
          <Button size="sm" variant="primary">开始体验</Button>
          <Button size="sm" variant="secondary">查看功能</Button>
        </div>
      </AuroraBackground>
    </div>
  )
}

/* ---------- LampEffect ---------- */

function LampEffectDemo({ variant }: { variant: string }) {
  const [replay, setReplay] = useState(0)
  return (
    <div className="browser-showcase-stage browser-lamp-stage">
      <LampEffect
        key={`${variant}-${replay}`}
        tone={variant === 'warm' ? 'warm' : 'primary'}
        durationMs={1100}
        active
        className="browser-lamp-panel"
      >
        <span className="browser-stage-object-chip">全新发布</span>
        <h3>把想法变成可发布的产品</h3>
        <p>灯光从顶部展开，照亮标题与主操作，让首屏的视线落在最重要的地方。</p>
        <div className="browser-demo-row">
          <Button size="md" variant="primary">开始体验</Button>
          <Button size="md" variant="ghost">查看文档 <ArrowUpRight size={14} aria-hidden="true" /></Button>
        </div>
      </LampEffect>
      <Button size="sm" variant="ghost" onClick={() => setReplay(value => value + 1)}>
        重播聚光
      </Button>
    </div>
  )
}

/* ---------- TextureCard ---------- */

function TextureCardDemo({ variant }: { variant: string }) {
  return (
    <div className="browser-showcase-stage">
      <TextureCard interactive={variant === 'interactive'} grain={0.55} className="browser-texture-card">
        <div className="browser-texture-head">
          <span className="browser-texture-icon"><Sparkles size={17} /></span>
          <span className="browser-stage-object-chip">设计评审</span>
        </div>
        <h3>发布体验摘要</h3>
        <p>细微噪点与双层描边让卡片像一张有质感的纸，同时保持干净、克制的内容层级。</p>
        <div className="browser-texture-metrics">
          <div>
            <strong>12</strong>
            <span>项检查通过</span>
          </div>
          <div>
            <strong>2</strong>
            <span>项待确认</span>
          </div>
          <div>
            <strong>96</strong>
            <span>体验评分</span>
          </div>
        </div>
        <div className="browser-texture-foot">
          <span>Wii Studio · 刚刚更新</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </div>
      </TextureCard>
    </div>
  )
}

/* ---------- FlipCard ---------- */

function FlipCardDemo({ variant }: { variant: string }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <div className="browser-showcase-stage browser-flip-stage">
      <FlipCard
        key={variant}
        trigger={variant === 'hover' ? 'hover' : 'click'}
        label="产品知识卡，点击翻转"
        height={228}
        onFlippedChange={setFlipped}
        front={
          <span className="browser-flip-face">
            <span className="browser-flip-eyebrow">知识点</span>
            <strong>什么让界面显得高级？</strong>
            <span>{variant === 'hover' ? '移动指针悬停查看答案，键盘仍可切换' : '点击卡片或按 Enter 查看答案'}</span>
          </span>
        }
        back={
          <span className="browser-flip-face">
            <span className="browser-flip-eyebrow">答案</span>
            <strong>一致、克制、可预测的细节</strong>
            <span>统一的间距、圆角与层级，加上恰到好处的反馈。</span>
          </span>
        }
      />
      <span className="browser-demo-feedback" aria-live="polite">
        {flipped ? '已翻到背面' : '显示正面'}；键盘聚焦后 Enter / 空格同样可以翻转
      </span>
    </div>
  )
}

export const showcaseDemos: DemoRegistry = {
  BentoGrid: {
    summary: '响应式便当盒网格，支持跨列、跨行、重点卡片与紧凑移动端重排。',
    variants: [
      { id: 'overview', label: '工作区概览' },
      { id: 'landing', label: '产品展示' },
    ],
    render: variant => <BentoGridDemo variant={variant} />,
    code: () => `<BentoGrid.Root columns={4} gap={12} rowHeight={124}>
  <BentoGrid.Item span={2} rowSpan={2} featured>
    <h3>一个入口，处理多模态内容</h3>
  </BentoGrid.Item>
  <BentoGrid.Item span={2}>流式响应</BentoGrid.Item>
  <BentoGrid.Item span={1}>42 ms</BentoGrid.Item>
  <BentoGrid.Item span={1}>99.98%</BentoGrid.Item>
</BentoGrid.Root>`,
  },
  BorderBeam: {
    summary: '沿任意圆角容器边缘游走的流光边框，可调长度、时长、方向、配色与暂停。',
    variants: [
      { id: 'primary', label: '薄荷流光' },
      { id: 'duotone', label: '双色流光' },
    ],
    render: variant => <BorderBeamDemo variant={variant} />,
    code: () => `<BorderBeam size={0.24} durationMs={5600} delayMs={700}>
  <article className="health-card">…</article>
</BorderBeam>`,
  },
  OrbitingCircles: {
    summary: '围绕中心枢纽运行的图标轨道，支持半径、起始角度、时长、延迟与反向。',
    variants: [
      { id: 'standard', label: '工具生态' },
      { id: 'reverse', label: '双向轨道' },
    ],
    render: variant => <OrbitingCirclesDemo variant={variant} />,
    code: () => `<OrbitingCircles.Root radius={92}>
  <RouterHub />
  <OrbitingCircles.Item startAngle={0}><Search /></OrbitingCircles.Item>
  <OrbitingCircles.Item startAngle={90} delayMs={900}><Database /></OrbitingCircles.Item>
</OrbitingCircles.Root>`,
  },
  AnimatedBeam: {
    summary: '在任意两个引用节点之间绘制 SVG 渐变轨迹，让流动高光沿路径移动。',
    variants: [
      { id: 'straight', label: '直线数据流' },
      { id: 'curved', label: '弧形双通道' },
    ],
    render: variant => <AnimatedBeamDemo variant={variant} />,
    code: () => `<AnimatedBeam
  containerRef={containerRef}
  fromRef={promptRef}
  toRef={routerRef}
  curvature={0.2}
  durationMs={3600}
/>`,
  },
  AuroraBackground: {
    summary: '多层柔和极光背景，可调强度并支持减少动效，适合首屏与重点展示区域。',
    variants: [
      { id: 'soft', label: '柔和极光' },
      { id: 'vivid', label: '强极光' },
    ],
    render: variant => <AuroraBackgroundDemo variant={variant} />,
    code: () => `<AuroraBackground intensity="soft" className="hero-surface">
  <h1>为本地模型打造的轻盈工作台</h1>
  <p>极光作为氛围层存在，内容保持清晰。</p>
</AuroraBackground>`,
  },
  LampEffect: {
    summary: '顶部灯带展开并向标题投射锥形光束，支持主色/暖色与减少动效。',
    variants: [
      { id: 'primary', label: '薄荷聚光' },
      { id: 'warm', label: '暖色聚光' },
    ],
    render: variant => <LampEffectDemo variant={variant} />,
    code: () => `<LampEffect tone="primary" durationMs={1100}>
  <h1>把想法变成可发布的产品</h1>
  <Button>开始体验</Button>
</LampEffect>`,
  },
  TextureCard: {
    summary: '带细噪点、双层描边与柔和层级的质感卡片，可开启悬停反馈。',
    variants: [
      { id: 'basic', label: '纸张纹理' },
      { id: 'interactive', label: '悬停反馈' },
    ],
    render: variant => <TextureCardDemo variant={variant} />,
    code: () => `<TextureCard interactive grain={0.55}>
  <h3>发布体验摘要</h3>
  <p>细微噪点与双层描边让卡片像一张有质感的纸。</p>
</TextureCard>`,
  },
  FlipCard: {
    summary: '带 3D 翻转的正面/背面卡片，支持点击、悬停、受控状态与减少动效。',
    variants: [
      { id: 'click', label: '点击翻转' },
      { id: 'hover', label: '悬停翻转' },
    ],
    render: variant => <FlipCardDemo key={variant} variant={variant} />,
    code: () => `<FlipCard
  height={228}
  label="产品知识卡，点击翻转"
  front={<span>什么让界面显得高级？</span>}
  back={<span>一致的间距、圆角与层级。</span>}
/>`,
  },
}
