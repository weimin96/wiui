import { useLayoutEffect, useRef, useState } from 'react'
import {
  Button,
  RevealValue,
  ScrollMinimap,
  ShortcutHints,
  type ScrollMinimapSection,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

/* ---------- RevealValue ---------- */

function RevealValueDemo({ variant }: { variant: string }) {
  const metrics =
    variant === 'time'
      ? [
          {
            label: '最近同步',
            value: '2 分钟前',
            detail: '2026-12-30 22:48:12 +08:00',
            aria: '最近同步时间',
          },
          {
            label: '同步延迟',
            value: '42 ms',
            detail: '12 次采样 · P95 48 ms · 中位数 39 ms',
            aria: '同步延迟',
          },
        ]
      : [
          {
            label: '本月支出',
            value: '¥1,284.50',
            detail: '原始数值 1284.50 CNY · 汇率 7.12 · 含 4 笔订阅',
            aria: '本月支出',
          },
          {
            label: '剩余额度',
            value: '72%',
            detail: '7200 / 10000 点 · 每日 00:00 重置',
            aria: '剩余额度',
          },
        ]

  return (
    <div className="browser-detail-stack">
      <div className="browser-detail-metrics">
        {metrics.map(metric => (
          <div key={metric.label} className="browser-detail-metric">
            <span className="browser-detail-metric-label">{metric.label}</span>
            <RevealValue
              className="browser-detail-metric-value"
              label={metric.aria}
              value={metric.value}
              detail={metric.detail}
            />
          </div>
        ))}
      </div>
      <span className="browser-demo-feedback">
        按住 Option / Alt 查看底层数值，松开还原；点击可固定，再次点击取消。
      </span>
    </div>
  )
}

/* ---------- ShortcutHints ---------- */

type ShortcutAction = { keys: string; label: string; result: string; ariaShortcuts: string }

const SHORTCUT_ITEMS: ShortcutAction[] = [
  { keys: '⌘S', label: '保存', result: '已保存', ariaShortcuts: 'Meta+S Control+S' },
  { keys: '⌘E', label: '导出', result: '已导出', ariaShortcuts: 'Meta+E Control+E' },
  { keys: '⌘D', label: '创建副本', result: '已创建副本', ariaShortcuts: 'Meta+D Control+D' },
  { keys: 'F2', label: '重命名', result: '已发起重命名', ariaShortcuts: 'F2' },
]

function ShortcutHintsDemo({ variant }: { variant: string }) {
  const [last, setLast] = useState('等待操作')
  const items = variant === 'menu' ? [...SHORTCUT_ITEMS].reverse() : SHORTCUT_ITEMS

  // Layout effect keeps the shortcut listener ready by the time the rendered toolbar is visible.
  useLayoutEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (event.isComposing || event.keyCode === 229) return
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()
      if (mod && key === 's') {
        event.preventDefault()
        setLast('已保存')
      } else if (mod && key === 'e') {
        event.preventDefault()
        setLast('已导出')
      } else if (mod && key === 'd') {
        event.preventDefault()
        setLast('已创建副本')
      } else if (event.key === 'F2') {
        event.preventDefault()
        setLast('已发起重命名')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <ShortcutHints.Provider>
      <div className="browser-detail-stack">
        {variant === 'menu' ? (
          <div className="wii-menu browser-detail-menu" role="menu" aria-label="文档操作菜单">
            {items.map(item => (
              <button
                key={item.keys}
                type="button"
                role="menuitem"
                className="wii-menu-item"
                aria-keyshortcuts={item.ariaShortcuts}
                onClick={() => setLast(item.result)}
              >
                <span>{item.label}</span>
                <ShortcutHints.Hint variant="inline" keys={item.keys} />
              </button>
            ))}
          </div>
        ) : (
          <div className="browser-detail-toolbar" role="toolbar" aria-label="文档操作">
            {items.slice(0, 3).map((item, index) => (
              <Button
                key={item.keys}
                variant={index === 0 ? 'primary' : 'outline'}
                aria-keyshortcuts={item.ariaShortcuts}
                onClick={() => setLast(item.result)}
              >
                {item.label}
                <ShortcutHints.Hint keys={item.keys} />
              </Button>
            ))}
          </div>
        )}
        <span className="browser-demo-feedback" aria-live="polite">
          {last}；按住 ⌘ / Ctrl 显示快捷键，松开隐藏。
        </span>
      </div>
    </ShortcutHints.Provider>
  )
}

/* ---------- ScrollMinimap ---------- */

const CHAT_SECTIONS: ScrollMinimapSection[] = [
  { id: 'q1', label: '需求概述' },
  { id: 'a1', label: '拆解方案' },
  { id: 'q2', label: '约束补充' },
  { id: 'a2', label: '组件设计' },
  { id: 'a3', label: '状态与恢复' },
  { id: 'q3', label: '验收问题' },
  { id: 'a4', label: '测试计划' },
  { id: 'a5', label: '发布步骤' },
]

const CHAT_BLOCKS = [
  {
    id: 'q1',
    role: 'user',
    text: '我们需要一个能在长会话里快速定位历史片段的小地图，不希望遮挡正文，也不要打断当前滚动位置。',
  },
  {
    id: 'a1',
    role: 'assistant',
    text: '可以把每一轮关键结论标记为可寻址分段：小地图只承担定位与当前上下文提示，不复制完整内容。',
  },
  {
    id: 'q2',
    role: 'user',
    text: '移动端也要可用，并且键盘能够跳转到各个分段；如果用户减少动效，跳转时不要平滑滚动。',
  },
  {
    id: 'a2',
    role: 'assistant',
    text: '刻度用比例位置表示各段落在滚动内容中的位置。悬停或聚焦时再显示分段名称，避免默认堆满标签。',
  },
  {
    id: 'a3',
    role: 'assistant',
    text: '跳转后给目标一个短暂的对焦反馈，告诉用户确实到了正确位置；同时保留原有滚动容器焦点。',
  },
  {
    id: 'q3',
    role: 'user',
    text: '内容流式追加时，小地图的位置需要更新吗？如果历史消息很长，重新测量会不会造成抖动？',
  },
  {
    id: 'a4',
    role: 'assistant',
    text: '监听容器与内容尺寸变化，只在分段位置或活动项改变时更新状态；刻度过渡保持克制，不抢正文注意力。',
  },
  {
    id: 'a5',
    role: 'assistant',
    text: '最后补一条发布检查：在桌面和窄屏各走一遍跳转、悬停标签、键盘操作与减少动效路径。',
  },
]

const DOC_SECTIONS: ScrollMinimapSection[] = [
  { id: 'summary', label: '摘要' },
  { id: 'context', label: '背景与问题' },
  { id: 'options', label: '可选方案' },
  { id: 'decision', label: '取舍与决定' },
  { id: 'rollout', label: '上线步骤' },
  { id: 'rollback', label: '回退预案' },
]

const DOC_BLOCKS = [
  {
    id: 'summary',
    title: '摘要',
    body: '为长文档与对话记录增加轻量定位轨道，让读者在保留正文阅读节奏的同时随时知道当前位置。',
  },
  {
    id: 'context',
    title: '背景与问题',
    body: '当单页内容超过多个视口后，滚动条只能表达比例，无法说明当前段落主题。传统目录占据整列空间，在嵌入式面板中成本过高。',
  },
  {
    id: 'options',
    title: '可选方案',
    body: '方案包括固定目录、悬浮按钮与刻度式小地图。前两者容易遮挡内容或在窄容器内失效，刻度式小地图更适合侧边复用。',
  },
  {
    id: 'decision',
    title: '取舍与决定',
    body: '采用独立刻度导航组件，由宿主提供可滚动容器与分段列表。组件不接管容器滚动，只在用户点击刻度时发起跳转。',
  },
  {
    id: 'rollout',
    title: '上线步骤',
    body: '先接入长会话回放，再接入文档预览与设置说明。每次接入都验证分段位置、活动态切换和键盘可达性。',
  },
  {
    id: 'rollback',
    title: '回退预案',
    body: '如出现测量抖动或遮挡，将组件从布局中移除即可回到原生滚动，不改变容器内容与已有链接锚点。',
  },
]

function ScrollMinimapDemo({ variant }: { variant: string }) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const isChat = variant === 'chat'
  const sections = isChat ? CHAT_SECTIONS : DOC_SECTIONS

  return (
    <div className="browser-detail-stack browser-detail-minimap-demo">
      <div className="browser-minimap-layout">
        <div
          ref={scrollRef}
          className="browser-minimap-scroll"
          role="region"
          tabIndex={0}
          aria-label={isChat ? '对话内容' : '文档内容'}
        >
          {isChat
            ? CHAT_BLOCKS.map(block => (
                <article
                  key={block.id}
                  data-minimap-section={block.id}
                  className="browser-minimap-chat-block"
                  data-role={block.role}
                >
                  <span className="browser-minimap-chat-role">{block.role === 'user' ? '你' : '助手'}</span>
                  <p>{block.text}</p>
                </article>
              ))
            : DOC_BLOCKS.map(block => (
                <section key={block.id} data-minimap-section={block.id} className="browser-minimap-doc-block">
                  <h3>{block.title}</h3>
                  <p>{block.body}</p>
                </section>
              ))}
        </div>
        <ScrollMinimap
          containerRef={scrollRef}
          sections={sections}
          label={isChat ? '对话片段导航' : '文档目录导航'}
          height={280}
        />
      </div>
      <span className="browser-demo-feedback">
        滚动时高亮当前分段；悬停或聚焦刻度显示名称，点击跳转并短暂标记目标区域。
      </span>
    </div>
  )
}

export const detailDemos: DemoRegistry = {
  RevealValue: {
    summary: '按住 Option / Alt 显示格式化值背后的原始数据，触摸或键盘点击可固定显示。',
    variants: [
      { id: 'cost', label: '金额与配额' },
      { id: 'time', label: '相对时间与采样' },
    ],
    render: variant => <RevealValueDemo variant={variant} />,
    code: variant =>
      variant === 'time'
        ? `<RevealValue\n  label="最近同步时间"\n  value="2 分钟前"\n  detail="2026-12-30 22:48:12 +08:00"\n/>`
        : `<RevealValue\n  label="本月支出"\n  value="¥1,284.50"\n  detail="原始数值 1284.50 CNY · 汇率 7.12"\n/>`,
  },
  ShortcutHints: {
    summary: '按住 ⌘ / Ctrl 时在操作旁浮现快捷键提示，松开即隐藏，避免常驻徽标噪音。',
    variants: [
      { id: 'toolbar', label: '工具栏快捷键' },
      { id: 'menu', label: '菜单行内快捷键' },
    ],
    render: variant => <ShortcutHintsDemo variant={variant} />,
    code: variant =>
      variant === 'menu'
        ? `<ShortcutHints.Provider>\n  <div role="menu" className="wii-menu">\n    <button role="menuitem" className="wii-menu-item">\n      重命名\n      <ShortcutHints.Hint variant="inline" keys="F2" />\n    </button>\n  </div>\n</ShortcutHints.Provider>`
        : `<ShortcutHints.Provider>\n  <Button aria-keyshortcuts="Meta+S Control+S">\n    保存\n    <ShortcutHints.Hint keys="⌘S" />\n  </Button>\n</ShortcutHints.Provider>`,
  },
  ScrollMinimap: {
    summary: '为长对话或长文档提供刻度式定位轨道，悬停显示分段名称，点击跳转并标记目标。',
    variants: [
      { id: 'chat', label: '长对话定位' },
      { id: 'document', label: '长文档目录' },
    ],
    render: variant => <ScrollMinimapDemo variant={variant} />,
    code: variant =>
      variant === 'chat'
        ? `const scrollRef = useRef<HTMLDivElement>(null)\n\n<div className="transcript-layout">\n  <div ref={scrollRef} className="transcript-scroll">\n    {blocks.map(block => (\n      <article key={block.id} data-minimap-section={block.id}>\n        {block.text}\n      </article>\n    ))}\n  </div>\n  <ScrollMinimap\n    containerRef={scrollRef}\n    sections={sections}\n    label="对话片段导航"\n    height={280}\n  />\n</div>`
        : `<ScrollMinimap\n  containerRef={scrollRef}\n  sections={sections}\n  label="文档目录导航"\n  height={280}\n/>`,
  },
}
