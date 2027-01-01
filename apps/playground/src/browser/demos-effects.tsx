import { useState } from 'react'
import {
  AnimatedNumber,
  Button,
  CopyButton,
  GlassSurface,
  Input,
  Magnetic,
  TextEffect,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

/* ---------- GlassSurface ---------- */

function GlassSurfaceDemo({ variant }: { variant: string }) {
  const preset = variant === 'prominent' ? 'prominent' : variant === 'clear' ? 'clear' : 'regular'
  return (
    <div className="browser-glass-stage">
      <div className="browser-glass-scene" aria-hidden="true">
        <span className="browser-glass-orb browser-glass-orb-a" />
        <span className="browser-glass-orb browser-glass-orb-b" />
        <span className="browser-glass-grid" />
        <span className="browser-glass-caption">背景纹理会通过玻璃边缘发生折射</span>
      </div>
      <GlassSurface variant={preset} radius={26} padding="18px 22px" className="browser-glass-sample">
        <div className="browser-glass-content">
          <strong>同步工作区</strong>
          <span>最近同步：2 分钟前</span>
          <div className="browser-demo-row">
            <Button variant="primary" size="sm">
              立即同步
            </Button>
            <Button variant="outline" size="sm">
              查看日志
            </Button>
          </div>
        </div>
      </GlassSurface>
    </div>
  )
}

/* ---------- Magnetic ---------- */

function MagneticDemo({ variant }: { variant: string }) {
  const [clicks, setClicks] = useState(0)
  const isCard = variant === 'card'
  return (
    <div className="browser-magnetic-stage">
      <Magnetic strength={isCard ? 0.16 : 0.42} maxDistance={isCard ? 18 : 28} scaleOnHover={isCard ? 1.015 : 1.05}>
        {isCard ? (
          <div className="browser-magnetic-card">
            <span className="browser-stage-object-chip">磁吸卡片</span>
            <strong>移动指针查看跟随效果</strong>
            <span>离开后用弹簧曲线回到原位。</span>
            <Button size="xs" variant="outline" onClick={() => setClicks(value => value + 1)}>
              已触发 {clicks} 次
            </Button>
          </div>
        ) : (
          <Button variant="primary" onClick={() => setClicks(value => value + 1)}>
            磁吸按钮 · {clicks}
          </Button>
        )}
      </Magnetic>
      <span className="browser-demo-feedback">触屏与减少动效下自动停用位移</span>
    </div>
  )
}

/* ---------- CopyButton ---------- */

function CopyButtonDemo({ variant }: { variant: string }) {
  const [copied, setCopied] = useState('')
  const [reads, setReads] = useState(0)
  if (variant === 'async') {
    return <div className="browser-demo-stack">
      <CopyButton
        label="复制完整编号"
        value={async () => {
          setReads(count => count + 1)
          await new Promise(resolve => setTimeout(resolve, 450))
          return 'DEMO-123456'
        }}
        writer={async raw => { await navigator.clipboard.writeText(raw) }}
        onCopy={() => setCopied('已复制完整编号')}
        onError={() => setCopied('复制失败')}
      />
      <span>读取次数：{reads}</span>
      <span role="status">{copied}</span>
    </div>
  }
  const iconOnly = variant === 'icon'
  const value =
    variant === 'icon'
      ? "import { GlassSurface } from '@weimin96/wiui'"
      : variant === 'link'
        ? 'https://wii-ui.local/components/glass-surface'
        : 'pnpm wii add file-manager'
  return (
    <div className="browser-demo-stack">
      <div className="browser-demo-row">
        <CopyButton
          key={variant}
          value={value}
          label={variant === 'link' ? '复制链接' : variant === 'icon' ? '复制导入语句' : '复制命令'}
          copiedLabel="已复制"
          variant={variant === 'icon' ? 'outline' : 'primary'}
          showLabel={!iconOnly}
          onCopy={() => setCopied(value)}
          onError={() => setCopied('复制失败')}
        />
        {variant === 'link' && (
          <Input aria-label="分享链接" value={value} readOnly style={{ width: 280, maxWidth: '100%' }} />
        )}
      </div>
      <span className="browser-demo-feedback" aria-live="polite">
        {copied ? `剪贴板：${copied}` : '点击按钮后由 Clipboard API 写入，随后自动复位'}
      </span>
    </div>
  )
}

/* ---------- AnimatedNumber ---------- */

function AnimatedNumberDemo({ variant }: { variant: string }) {
  const [value, setValue] = useState(variant === 'currency' ? 12840 : variant === 'percent' ? 0.42 : 1280)
  const [replay, setReplay] = useState(0)
  const step = variant === 'currency' ? 1280 : variant === 'percent' ? 0.07 : 100
  const adjust = (delta: number) => setValue(current => Number((current + delta).toFixed(2)))
  return (
    <div className="browser-demo-stack browser-number-demo">
      <div className="browser-number-display">
        {variant === 'currency' ? (
          <AnimatedNumber
            key={`${replay}-currency`}
            value={value}
            durationMs={620}
            locale="zh-CN"
            options={{ style: 'currency', currency: 'CNY', maximumFractionDigits: 2 }}
          />
        ) : variant === 'percent' ? (
          <AnimatedNumber
            key={`${replay}-percent`}
            value={value}
            durationMs={620}
            locale="zh-CN"
            options={{ style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: 2 }}
          />
        ) : (
          <AnimatedNumber
            key={`${replay}-number`}
            value={value}
            durationMs={620}
            locale="zh-CN"
            prefix="合计 "
            suffix=" 条"
          />
        )}
      </div>
      <div className="browser-demo-row">
        <Button size="sm" variant="outline" onClick={() => adjust(-step)}>
          -{variant === 'percent' ? '7%' : variant === 'currency' ? '¥1,280' : '100'}
        </Button>
        <Button size="sm" variant="primary" onClick={() => adjust(step)}>
          +{variant === 'percent' ? '7%' : variant === 'currency' ? '¥1,280' : '100'}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setReplay(value => value + 1)}>
          重播
        </Button>
      </div>
      <span className="browser-demo-feedback">
        只滚动发生变化的数位，方向随增减切换；格式化使用 Intl.NumberFormat。
      </span>
    </div>
  )
}

/* ---------- TextEffect ---------- */

function TextEffectDemo({ variant }: { variant: string }) {
  const [replay, setReplay] = useState(0)
  return (
    <div className="browser-demo-stack browser-text-demo">
      <div className="browser-text-display" key={`${variant}-${replay}`}>
        {variant === 'split' ? (
          <TextEffect variant="split">为每个字符编排进入节奏</TextEffect>
        ) : variant === 'rotating' ? (
          <span className="browser-text-rotating-line">
            更
            <TextEffect variant="rotating" words={['快', '稳', '清晰', '从容']} intervalMs={1600} />
            的界面反馈
          </span>
        ) : variant === 'gradient' ? (
          <TextEffect variant="gradient">流向下一状态的渐变标题</TextEffect>
        ) : variant === 'blur' ? (
          <TextEffect variant="blur">清晰来自被留意的细节</TextEffect>
        ) : variant === 'scramble' ? (
          <TextEffect variant="scramble" durationMs={620}>
            发布流程已就绪
          </TextEffect>
        ) : (
          <TextEffect variant="shimmer">正在同步工作区索引</TextEffect>
        )}
      </div>
      <div className="browser-demo-row">
        <Button size="sm" variant="outline" onClick={() => setReplay(value => value + 1)}>
          重播动画
        </Button>
      </div>
      <span className="browser-demo-feedback">
        {variant === 'rotating'
          ? '所有词条共享同一网格宽度，切换时不会推动相邻文本。'
          : '系统减少动效开启时直接显示静态终态。'}
      </span>
    </div>
  )
}

export const effectsDemos: DemoRegistry = {
  GlassSurface: {
    summary: '带边缘折射、镜面高光与指针弹性响应的玻璃材质表面。',
    variants: [
      { id: 'regular', label: '标准折射' },
      { id: 'prominent', label: '强折光' },
      { id: 'clear', label: '通透' },
    ],
    render: variant => <GlassSurfaceDemo variant={variant} />,
    code: variant => `const preset = '${variant}'\n\n<GlassSurface variant="${variant}" radius={26} padding="18px 22px">\n  <strong>同步工作区</strong>\n  <span>最近同步：2 分钟前</span>\n  <Button variant="primary" size="sm">立即同步</Button>\n</GlassSurface>`,
  },
  Magnetic: {
    summary: '根据指针偏移产生磁吸位移，离开后用弹簧曲线回正的包装层。',
    variants: [
      { id: 'button', label: '磁吸按钮' },
      { id: 'card', label: '磁吸卡片' },
    ],
    render: variant => <MagneticDemo variant={variant} />,
    code: variant =>
      variant === 'card'
        ? `<Magnetic strength={0.16} maxDistance={18} scaleOnHover={1.015}>\n  <div className="feature-card">\n    <strong>磁吸卡片</strong>\n    <Button size="xs">查看详情</Button>\n  </div>\n</Magnetic>`
        : `<Magnetic strength={0.42} maxDistance={28} scaleOnHover={1.05}>\n  <Button variant="primary">磁吸按钮</Button>\n</Magnetic>`,
  },
  CopyButton: {
    summary: '复制文本的三态按钮：复制、已复制与失败回退，宽度不随状态跳动。',
    variants: [
      { id: 'command', label: '复制命令' },
      { id: 'link', label: '复制链接' },
      { id: 'icon', label: '仅图标' },
      { id: 'async', label: '按需异步复制' },
    ],
    render: variant => <CopyButtonDemo variant={variant} />,
    code: variant =>
      variant === 'async'
        ? `<CopyButton\n  label="复制完整编号"\n  value={async () => {\n    await new Promise(resolve => setTimeout(resolve, 450))\n    return 'DEMO-123456'\n  }}\n  writer={async raw => { await navigator.clipboard.writeText(raw) }}\n/>`
        : variant === 'icon'
        ? `<CopyButton\n  value="import { GlassSurface } from '@weimin96/wiui'"\n  label="复制导入语句"\n  showLabel={false}\n/>`
        : `<CopyButton\n  value="${variant === 'link' ? 'https://wii-ui.local/components/glass-surface' : 'pnpm wii add file-manager'}"\n  label="${variant === 'link' ? '复制链接' : '复制命令'}"\n  copiedLabel="已复制"\n/>`,
  },
  AnimatedNumber: {
    summary: '逐位滚动的数字组件，支持 Intl 货币、百分比、前后缀与增减方向。',
    variants: [
      { id: 'number', label: '数字滚动' },
      { id: 'currency', label: '货币格式' },
      { id: 'percent', label: '百分比' },
    ],
    render: variant => <AnimatedNumberDemo variant={variant} />,
    code: variant =>
      variant === 'currency'
        ? `<AnimatedNumber\n  value={12840}\n  locale="zh-CN"\n  options={{ style: 'currency', currency: 'CNY' }}\n/>`
        : variant === 'percent'
          ? `<AnimatedNumber\n  value={0.42}\n  locale="zh-CN"\n  options={{ style: 'percent', maximumFractionDigits: 2 }}\n/>`
          : `<AnimatedNumber value={1280} prefix="合计 " suffix=" 条" durationMs={620} />`,
  },
  TextEffect: {
    summary: '文字入场与强调动效：逐字揭示、词组轮播、渐变、流光、模糊与解码。',
    variants: [
      { id: 'split', label: '逐字揭示' },
      { id: 'rotating', label: '轮换词组' },
      { id: 'gradient', label: '渐变标题' },
      { id: 'shimmer', label: '流光扫描' },
      { id: 'blur', label: '模糊揭示' },
      { id: 'scramble', label: '逐字解码' },
    ],
    render: variant => <TextEffectDemo variant={variant} />,
    code: variant =>
      variant === 'split'
        ? `<TextEffect variant="split">为每个字符编排进入节奏</TextEffect>`
        : variant === 'rotating'
          ? `<TextEffect\n  variant="rotating"\n  words={['更快', '更稳', '更清晰']}\n  intervalMs={1600}\n/>`
          : variant === 'gradient'
            ? `<TextEffect variant="gradient">流向下一状态的渐变标题</TextEffect>`
            : variant === 'blur'
              ? `<TextEffect variant="blur">清晰来自被留意的细节</TextEffect>`
              : variant === 'scramble'
                ? `<TextEffect variant="scramble" durationMs={620}>发布流程已就绪</TextEffect>`
                : `<TextEffect variant="shimmer">正在同步工作区索引</TextEffect>`,
  },
}
