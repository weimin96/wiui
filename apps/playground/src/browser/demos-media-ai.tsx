import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Boxes,
  Home,
  Image as ImageIcon,
  Layers,
  Library,
  MessageSquare,
  Mic,
  Music,
  Plus,
  Search,
  Settings,
  Sparkles,
  Volume2,
  Wand2,
  Wrench,
} from 'lucide-react'
import {
  AudioPlayer,
  Button,
  ChatTurn,
  IconButton,
  ImageGallery,
  PromptComposer,
  SidebarNav,
  StreamingText,
  type ChatTurnStatus,
  type ImageGalleryItem,
  type PromptAttachment,
  type PromptModel,
  type PromptTool,
  type SidebarNavGroup,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

/* ---------- Generated artwork (inline SVG data URIs, no external assets) ---------- */

type ArtSpec = { width: number; height: number; scene: 'forest' | 'wave' | 'city' | 'orbit' | 'dunes' | 'botanic' }

function makeArt(spec: ArtSpec): string {
  const { width, height, scene } = spec
  const grad = (name: string, from: string, to: string) =>
    `<linearGradient id="${name}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`
  let defs: string
  let body: string
  if (scene === 'forest') {
    defs = grad('g', '#0d322d', '#6ab596') + grad('h', '#1f6f58', '#0b342a')
    body = `<rect width="${width}" height="${height}" fill="url(#g)"/><circle cx="352" cy="170" r="62" fill="#ffe6ad" opacity=".9"/><path d="M0 390 Q130 310 250 378 T480 360 V${height} H0Z" fill="#2e8b71" opacity=".72"/><path d="M0 448 Q140 392 270 440 T480 420 V${height} H0Z" fill="url(#h)"/><path d="M0 520 Q170 470 290 520 T480 500 V${height} H0Z" fill="#08251f"/><g fill="#eaf7ef" opacity=".45"><circle cx="120" cy="330" r="3"/><circle cx="165" cy="300" r="2"/><circle cx="310" cy="318" r="2.5"/><circle cx="380" cy="286" r="2"/></g>`
  } else if (scene === 'wave') {
    defs = grad('g', '#d8ebf0', '#66a1be')
    body = `<rect width="${width}" height="${height}" fill="url(#g)"/><circle cx="330" cy="105" r="48" fill="#fff2cc"/><path d="M0 230 Q95 190 190 230 T380 226 T560 224 V${height} H0Z" fill="#3e82a1"/><path d="M0 276 Q120 242 235 282 T480 264 V${height} H0Z" fill="#26637e"/><path d="M0 328 Q120 300 240 334 T480 314 V${height} H0Z" fill="#173f55"/><g stroke="#ffffff" stroke-width="2" opacity=".35" fill="none"><path d="M40 248h90M250 288h80M110 306h70"/></g>`
  } else if (scene === 'city') {
    defs = grad('g', '#f4e8d8', '#d9b58e')
    body = `<rect width="${width}" height="${height}" fill="url(#g)"/><circle cx="360" cy="112" r="54" fill="#fff4d6"/><rect x="46" y="218" width="108" height="240" rx="10" fill="#9b654c"/><rect x="174" y="152" width="126" height="306" rx="10" fill="#c78963"/><rect x="318" y="266" width="114" height="192" rx="10" fill="#5b4137"/><g fill="#fff3dd" opacity=".72"><rect x="68" y="250" width="22" height="28" rx="4"/><rect x="106" y="250" width="22" height="28" rx="4"/><rect x="68" y="302" width="22" height="28" rx="4"/><rect x="106" y="302" width="22" height="28" rx="4"/><rect x="198" y="188" width="24" height="30" rx="4"/><rect x="238" y="188" width="24" height="30" rx="4"/><rect x="198" y="244" width="24" height="30" rx="4"/><rect x="238" y="244" width="24" height="30" rx="4"/><rect x="342" y="298" width="22" height="28" rx="4"/><rect x="384" y="298" width="22" height="28" rx="4"/></g>`
  } else if (scene === 'orbit') {
    defs = grad('g', '#181936', '#523d80') + grad('p', '#ffd08a', '#ff7b6b')
    const stars = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 97) % 470 + 5}" cy="${(i * 173) % 550 + 12}" r="${i % 4 === 0 ? 2.1 : 1.2}" fill="#fff" opacity="${0.35 + (i % 5) * 0.1}"/>`).join('')
    body = `<rect width="${width}" height="${height}" fill="url(#g)"/>${stars}<g fill="none" stroke="#c7b5f1" opacity=".42"><ellipse cx="240" cy="300" rx="188" ry="62" transform="rotate(-24 240 300)" stroke-width="2"/><ellipse cx="240" cy="300" rx="132" ry="42" transform="rotate(34 240 300)" stroke-width="2"/></g><circle cx="244" cy="288" r="74" fill="url(#p)"/><circle cx="243" cy="280" r="74" fill="#141530" opacity=".14"/><circle cx="96" cy="410" r="20" fill="#8ee6cf" opacity=".85"/>`
  } else if (scene === 'dunes') {
    defs = grad('g', '#f8ddb0', '#e4a473')
    body = `<rect width="${width}" height="${height}" fill="url(#g)"/><circle cx="336" cy="128" r="64" fill="#fff1ce" opacity=".9"/><path d="M0 270 Q124 202 250 268 T480 232 V${height} H0Z" fill="#c9815a"/><path d="M0 300 Q140 250 270 310 T480 276 V${height} H0Z" fill="#a85f43"/><path d="M0 330 Q150 322 286 366 T480 328 V${height} H0Z" fill="#7c4431"/>`
  } else {
    defs = grad('g', '#edf0dc', '#a8c9a1')
    body = `<rect width="${width}" height="${height}" fill="url(#g)"/><path d="M240 40c108 82 166 170 0 402C72 310 130 122 240 40Z" fill="#3f8a6d" opacity=".84"/><path d="M240 90c66 68 96 142 0 306-96-164-66-238 0-306Z" fill="#23604a" opacity=".8"/><g fill="none" stroke="#dff0d8" stroke-width="2" opacity=".55"><path d="M240 110v286M240 188l-56-46M240 244l72-62M240 292l-64-48"/></g><circle cx="356" cy="116" r="24" fill="#f5d9a3" opacity=".8"/><circle cx="118" cy="436" r="34" fill="#82ae86" opacity=".65"/>`
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img"><defs>${defs}</defs>${body}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const ART = {
  forest: makeArt({ width: 480, height: 620, scene: 'forest' }),
  wave: makeArt({ width: 480, height: 340, scene: 'wave' }),
  city: makeArt({ width: 480, height: 480, scene: 'city' }),
  orbit: makeArt({ width: 480, height: 600, scene: 'orbit' }),
  dunes: makeArt({ width: 480, height: 360, scene: 'dunes' }),
  botanic: makeArt({ width: 480, height: 440, scene: 'botanic' }),
}

/* ---------- Synthesized demo audio ---------- */

let cachedTone: { src: string; peaks: number[] } | null = null

function getToneAudio() {
  if (cachedTone) return cachedTone
  const sampleRate = 8000
  const seconds = 5.5
  const total = Math.floor(sampleRate * seconds)
  const samples = new Float32Array(total)
  const notes = [392, 440, 523.25, 659.25, 587.33, 493.88, 440, 392]
  const noteLength = 0.68
  for (let i = 0; i < total; i += 1) {
    const t = i / sampleRate
    const noteIndex = Math.floor(t / noteLength) % notes.length
    const local = t % noteLength
    const freq = notes[noteIndex] ?? 392
    const envelope = Math.min(1, local * 14) * Math.exp(-local * 2.1) * Math.min(1, (seconds - t) * 4)
    samples[i] =
      (Math.sin(2 * Math.PI * freq * t) * 0.58 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.14 +
        Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.2) *
      envelope *
      0.34
  }
  const buffer = new ArrayBuffer(44 + total * 2)
  const view = new DataView(buffer)
  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i))
  }
  writeString(0, 'RIFF')
  view.setUint32(4, 36 + total * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, total * 2, true)
  for (let i = 0; i < total; i += 1) {
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i]!)) * 32767, true)
  }
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  const bucketCount = 56
  const bucketSize = Math.floor(total / bucketCount)
  const rawPeaks = Array.from({ length: bucketCount }, (_, index) => {
    let peak = 0
    for (let i = index * bucketSize; i < (index + 1) * bucketSize; i += 1) {
      peak = Math.max(peak, Math.abs(samples[i] ?? 0))
    }
    return peak
  })
  const maxPeak = Math.max(...rawPeaks, 0.0001)
  cachedTone = {
    src: `data:audio/wav;base64,${btoa(binary)}`,
    peaks: rawPeaks.map(peak => Math.max(0.12, peak / maxPeak)),
  }
  return cachedTone
}

/* ---------- PromptComposer ---------- */

const PROMPT_MODELS: PromptModel[] = [
  { id: 'flash', label: 'Wii Flash 2', description: '快速回答与工具调用', icon: <Sparkles /> },
  { id: 'pro', label: 'Wii Pro', description: '深度推理与长文档' },
  { id: 'local', label: '本地模型', description: '离线与隐私优先' },
]

const PROMPT_TOOLS: PromptTool[] = [
  { id: 'search', label: '联网搜索', icon: <Search /> },
  { id: 'tools', label: '工具调用', icon: <Wrench /> },
  { id: 'skills', label: '技能', icon: <Wand2 /> },
]

function PromptComposerDemo({ variant }: { variant: string }) {
  const voiceDefault = variant === 'voice'
  const [value, setValue] = useState('')
  const [activeTools, setActiveTools] = useState(() => new Set(voiceDefault ? ['search'] : ['search', 'tools']))
  const [modelId, setModelId] = useState('flash')
  const [attachments, setAttachments] = useState<PromptAttachment[]>(() => [
    { id: 'brief', name: '发布清单.md', kind: 'file' },
  ])
  const [voiceActive, setVoiceActive] = useState(voiceDefault)
  const [streaming, setStreaming] = useState(false)
  const [status, setStatus] = useState('输入任务后按 Enter 发送，Shift+Enter 换行。')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const tools = PROMPT_TOOLS.map(tool => ({ ...tool, active: activeTools.has(tool.id) }))
  const activeModel = PROMPT_MODELS.find(model => model.id === modelId) ?? PROMPT_MODELS[0]!

  const startGeneration = (text: string) => {
    if (!text.trim() || streaming) return
    setStreaming(true)
    setStatus(`已提交给 ${activeModel.label}：${text.trim().slice(0, 34)}${text.trim().length > 34 ? '…' : ''}`)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setStreaming(false)
      setStatus('本次生成已完成。')
    }, 1800)
  }

  return (
    <div className="browser-media-stage">
      <div className="browser-prompt-demo">
        <PromptComposer
          key={variant}
          value={value}
          onChange={setValue}
          onSubmit={startGeneration}
          streaming={streaming}
          onStop={() => {
            if (timerRef.current) clearTimeout(timerRef.current)
            setStreaming(false)
            setStatus('已停止生成，草稿仍然保留。')
          }}
          tools={tools}
          onToolToggle={id => {
            setActiveTools(prev => {
              const next = new Set(prev)
              if (next.has(id)) next.delete(id)
              else next.add(id)
              return next
            })
          }}
          models={PROMPT_MODELS}
          modelId={modelId}
          onModelChange={id => {
            setModelId(id)
            setStatus(`已切换模型：${PROMPT_MODELS.find(model => model.id === id)?.label ?? id}`)
          }}
          attachments={attachments}
          onAttach={() => {
            const id = `shot-${attachments.length + 1}`
            setAttachments(prev => [
              ...prev,
              { id, name: '品牌主视觉.png', kind: 'image', thumbnail: ART.city, onRemove: () => setAttachments(list => list.filter(item => item.id !== id)) },
            ])
            setStatus('已添加附件：品牌主视觉.png')
          }}
          voiceActive={voiceActive}
          onVoiceToggle={() => {
            setVoiceActive(active => {
              setStatus(active ? '已停止语音输入。' : '正在听写…')
              return !active
            })
          }}
          footer={<span aria-live="polite">{status}</span>}
        />
      </div>
      <span className="browser-demo-feedback">
        当前模型：{activeModel.label} · 已启用工具：{tools.filter(tool => tool.active).map(tool => tool.label).join('、') || '无'}
      </span>
    </div>
  )
}

/* ---------- ChatTurn ---------- */

const CHAT_TURN_STREAM_TEXT =
  '可以把发布拆成三个可回滚的检查点：\n1. 先在预发布环境运行 pnpm check，确认构建与测试通过。\n2. 灰度阶段只导入 5% 流量，重点关注错误率与首屏耗时。\n3. 保留上一版本镜像与配置快照，回退操作控制在 1 分钟内。'

function ChatTurnDemo({ variant }: { variant: string }) {
  const [lastAction, setLastAction] = useState('')
  const [status, setStatus] = useState<ChatTurnStatus>(
    variant === 'streaming' ? 'streaming' : variant === 'error' ? 'error' : 'done',
  )
  const [streamLen, setStreamLen] = useState(variant === 'streaming' ? 16 : CHAT_TURN_STREAM_TEXT.length)

  useEffect(() => {
    if (status !== 'streaming') return
    const timer = window.setInterval(() => {
      setStreamLen(prev => {
        if (prev >= CHAT_TURN_STREAM_TEXT.length) {
          setStatus('done')
          return CHAT_TURN_STREAM_TEXT.length
        }
        return prev + 2
      })
    }, 55)
    return () => window.clearInterval(timer)
  }, [status])

  if (variant === 'user') {
    return (
      <div className="browser-chat-turn-demo">
        <ChatTurn
          role="user"
          meta="10:24"
          attachments={[
            { id: 'ref-1', name: '城市参考图', kind: 'image', thumbnail: ART.city },
            { id: 'ref-2', name: '色调参考图', kind: 'image', thumbnail: ART.dunes },
          ]}
        >
          把这张图的色调改成更温暖的晨光风格，保留建筑线条，并把天空换成浅金色。
        </ChatTurn>
      </div>
    )
  }

  if (variant === 'error' && status === 'error') {
    return (
      <div className="browser-chat-turn-demo">
        <ChatTurn
          role="assistant"
          name="Wii 助手"
          meta="10:26 · Wii Pro"
          status="error"
          errorMessage="生成中断：模型服务暂时不可用，已保留本次上下文。"
          onRetry={() => {
            setStatus('done')
            setLastAction('已重新生成回答')
          }}
        >
          <p>正在整理发布步骤…</p>
        </ChatTurn>
        <span className="browser-demo-feedback" aria-live="polite">连接中断后可直接在原消息重试，不必重复输入。</span>
      </div>
    )
  }

  return (
    <div className="browser-chat-turn-demo">
      <ChatTurn
        role="assistant"
        name="Wii 助手"
        meta={status === 'streaming' ? 'Wii Pro' : '刚刚 · Wii Pro'}
        status={status}
        onCopy={() => setLastAction('已复制回答')}
        onRetry={() => {
          setStreamLen(0)
          setStatus('streaming')
          setLastAction('已重新生成')
        }}
        onFeedback={value => setLastAction(value === 'up' ? '感谢正面反馈' : '已记录改进意见')}
        onSpeak={() => setLastAction('开始朗读（演示）')}
      >
        {variant === 'streaming' || status === 'streaming' ? (
          <StreamingText
            text={CHAT_TURN_STREAM_TEXT.slice(0, streamLen)}
            streaming={status === 'streaming'}
          />
        ) : (
          <>
            <p>
              可以把发布拆成三个可回滚的检查点：先验证配置，再放量到灰度环境，最后切换主流量。
            </p>
            <ul>
              <li>先在预发布环境运行 <code>pnpm check</code>，确认构建与测试通过。</li>
              <li>灰度阶段只导入 5% 流量，重点关注错误率与首屏耗时。</li>
              <li>保留上一版本镜像与配置快照，回退操作控制在 1 分钟内。</li>
            </ul>
            <pre><code>{'pnpm build && pnpm check\npnpm --filter @weimin96/wiui-playground preview'}</code></pre>
          </>
        )}
      </ChatTurn>
      {variant === 'streaming' && (
        <div className="browser-demo-row">
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              if (status === 'streaming') {
                setStatus('done')
              } else {
                setStreamLen(0)
                setStatus('streaming')
              }
            }}
          >
            {status === 'streaming' ? '停止流式' : '重新流式输出'}
          </Button>
        </div>
      )}
      <span className="browser-demo-feedback" aria-live="polite">
        {lastAction || (variant === 'streaming' ? '生成过程中保持操作区稳定，内容流式追加。' : '复制、重新生成与反馈都在原消息下就地完成。')}
      </span>
    </div>
  )
}

/* ---------- SidebarNav ---------- */

const SIDEBAR_ITEMS = [
  { id: 'home', label: '开始', icon: <Home /> },
  { id: 'models', label: '模型中心', icon: <Boxes /> },
  { id: 'library', label: '知识库', icon: <Library /> },
  { id: 'media', label: '媒体生成', icon: <ImageIcon />, badge: 'Beta' },
  { id: 'audio', label: '语音工坊', icon: <Mic /> },
]
const SIDEBAR_RECENTS = [
  { id: 'chat-1', label: '重构发布流程', icon: <MessageSquare /> },
  { id: 'chat-2', label: '整理接口文档', icon: <MessageSquare /> },
  { id: 'chat-3', label: '分析训练日志', icon: <MessageSquare />, badge: 2 },
]

function SidebarNavDemo({ variant }: { variant: string }) {
  const [active, setActive] = useState('home')
  const [actionCount, setActionCount] = useState(0)
  const groups: SidebarNavGroup[] = [
    {
      id: 'workspace',
      label: '工作区',
      items: SIDEBAR_ITEMS.map(item => ({ ...item, active: item.id === active, onSelect: () => setActive(item.id) })),
    },
    {
      id: 'recents',
      label: '最近会话',
      items: SIDEBAR_RECENTS.map(item => ({ ...item, active: item.id === active, onSelect: () => setActive(item.id) })),
    },
  ]
  const activeLabel = [...SIDEBAR_ITEMS, ...SIDEBAR_RECENTS].find(item => item.id === active)?.label
  const status = actionCount > 0 && active === 'new' ? `已新建 ${actionCount} 个对话草稿` : active === 'new' ? '已新建对话草稿' : (activeLabel ?? '开始')

  return (
    <div className="browser-media-stage browser-sidebar-demo-stage">
      <SidebarNav
        key={variant}
        title="Wii Studio"
        brandIcon={<Layers />}
        defaultCollapsed={variant === 'collapsed'}
        aria-label="Wii Studio 导航"
        action={{
          label: '新建对话',
          icon: <Plus />,
          onClick: () => {
            setActionCount(count => count + 1)
            setActive('new')
          },
        }}
        groups={groups}
        footer={
          <div className="browser-sidebar-user">
            <span className="browser-sidebar-user-avatar" aria-hidden="true">林</span>
            <div className="browser-sidebar-user-meta">
              <strong>林溪</strong>
              <span>个人工作区</span>
            </div>
            <IconButton size="xs" variant="ghost" className="browser-sidebar-user-settings" aria-label="打开设置" onClick={() => setActive('settings')}>
              <Settings />
            </IconButton>
          </div>
        }
      />
      <span className="browser-demo-feedback" aria-live="polite">当前：{status}；折叠后仍保留完整图标与可访问名称。</span>
    </div>
  )
}

/* ---------- ImageGallery ---------- */

const GALLERY_ITEMS: ImageGalleryItem[] = [
  { id: 'forest', src: ART.forest, width: 480, height: 620, alt: '晨雾中的山谷与层叠树林', caption: '晨雾山谷' },
  { id: 'wave', src: ART.wave, width: 480, height: 340, alt: '蓝色海面上的日光与波纹', caption: '海面反光' },
  { id: 'city', src: ART.city, width: 480, height: 480, alt: '暖色几何建筑与窗格', caption: '几何建筑' },
  { id: 'orbit', src: ART.orbit, width: 480, height: 600, alt: '深紫星空中环绕的行星', caption: '轨道星图' },
  { id: 'dunes', src: ART.dunes, width: 480, height: 360, alt: '金色阳光下的层叠沙丘', caption: '沙丘曲线' },
  { id: 'botanic', src: ART.botanic, width: 480, height: 440, alt: '浅绿背景上的植物叶片标本', caption: '植物标本' },
]

const GENERATION_ITEMS: ImageGalleryItem[] = [
  GALLERY_ITEMS[0]!,
  GALLERY_ITEMS[3]!,
  { id: 'pending-1', alt: '温暖色调的方案草图', width: 480, height: 520, pending: true },
  GALLERY_ITEMS[5]!,
  { id: 'failed-1', alt: '超宽幅海报草稿', width: 480, height: 360, error: true },
  GALLERY_ITEMS[4]!,
]

function ImageGalleryDemo({ variant }: { variant: string }) {
  const items = variant === 'generation' ? GENERATION_ITEMS : GALLERY_ITEMS
  return (
    <div className="browser-media-stage">
      <div className="browser-gallery-demo">
        <ImageGallery items={items} columns={3} aria-label={variant === 'generation' ? '生成中的图片流' : '图片流'} />
      </div>
      <span className="browser-demo-feedback">
        点击任意图片查看大图，支持左右方向键切换；生成中的占位与失败状态保持固定比例。
      </span>
    </div>
  )
}

/* ---------- AudioPlayer ---------- */

function AudioPlayerDemo({ variant }: { variant: string }) {
  const tone = useMemo(() => getToneAudio(), [])
  const voice = variant !== 'music'
  return (
    <div className="browser-media-stage">
      <AudioPlayer
        key={variant}
        src={tone.src}
        peaks={tone.peaks}
        duration={5.5}
        title={voice ? '发布说明语音摘要' : '晨间轻音乐'}
        subtitle={voice ? '林溪 · 今天 10:24 · 00:06' : '本地合成示例 · 5.5 秒 · 可切换倍速'}
        artwork={voice ? <Volume2 size={18} /> : <Music size={18} />}
      />
      <span className="browser-demo-feedback">音频由浏览器本地合成，用于演示播放、拖动进度与倍速切换。</span>
    </div>
  )
}

export const mediaAiDemos: DemoRegistry = {
  PromptComposer: {
    summary: '面向 AI 任务的输入框：自动增高文本、附件、工具开关、模型选择、语音与流式停止。',
    variants: [
      { id: 'standard', label: '完整输入' },
      { id: 'voice', label: '语音听写' },
    ],
    render: variant => <PromptComposerDemo key={variant} variant={variant} />,
    code: () => `<PromptComposer
  value={prompt}
  onChange={setPrompt}
  onSubmit={startGeneration}
  streaming={streaming}
  onStop={stopGeneration}
  tools={tools}
  onToolToggle={toggleTool}
  models={models}
  modelId={modelId}
  onModelChange={setModelId}
  attachments={attachments}
  onAttach={pickAttachment}
  voiceActive={listening}
  onVoiceToggle={() => setListening(value => !value)}
/>`,
  },
  ChatTurn: {
    summary: 'AI 对话轮次展示：助手富内容、用户气泡、附件、复制、重试、反馈与失败恢复。',
    variants: [
      { id: 'assistant', label: '助手回答' },
      { id: 'user', label: '用户消息' },
      { id: 'streaming', label: '流式生成' },
      { id: 'error', label: '失败重试' },
    ],
    render: variant => <ChatTurnDemo key={variant} variant={variant} />,
    code: () => `<ChatTurn
  role="assistant"
  name="Wii 助手"
  meta="刚刚 · Wii Pro"
  onCopy={copyAnswer}
  onRetry={regenerate}
  onFeedback={rateAnswer}
  onSpeak={speakAnswer}
>
  <p>可以把发布拆成三个可回滚的检查点。</p>
</ChatTurn>`,
  },
  SidebarNav: {
    summary: '应用级侧边栏：品牌区、主操作、分组导航、角标、最近会话与折叠图标栏。',
    variants: [
      { id: 'expanded', label: '展开导航' },
      { id: 'collapsed', label: '折叠图标栏' },
    ],
    render: variant => <SidebarNavDemo variant={variant} />,
    code: () => `<SidebarNav
  title="Wii Studio"
  brandIcon={<Layers />}
  action={{ label: '新建对话', icon: <Plus />, onClick: newChat }}
  groups={groups}
  footer={<UserCard />}
/>`,
  },
  ImageGallery: {
    summary: '响应式图片流：瀑布流排列、懒加载、悬停标题、生成占位与失败状态、键盘可操作的大图预览。',
    variants: [
      { id: 'feed', label: '图片流' },
      { id: 'generation', label: '生成与失败' },
    ],
    render: variant => <ImageGalleryDemo variant={variant} />,
    code: () => `<ImageGallery
  items={images}
  columns={3}
  aria-label="图片流"
/>`,
  },
  AudioPlayer: {
    summary: '音频播放卡片：波形进度、播放/暂停、拖动定位、倍速切换与加载失败恢复。',
    variants: [
      { id: 'voice', label: '语音消息' },
      { id: 'music', label: '音乐卡片' },
    ],
    render: variant => <AudioPlayerDemo variant={variant} />,
    code: () => `<AudioPlayer
  src={audioUrl}
  peaks={waveformPeaks}
  title="发布说明语音摘要"
  subtitle="林溪 · 今天 10:24"
  artwork={<Volume2 />}
/>`,
  },
}
