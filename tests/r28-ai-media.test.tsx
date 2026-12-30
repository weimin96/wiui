import { useState } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AudioPlayer,
  ChatTurn,
  ImageGallery,
  PromptComposer,
  SidebarNav,
  UIProvider,
  type ImageGalleryItem,
  type PromptAttachment,
  type PromptModel,
  type PromptTool,
  type SidebarNavGroup,
} from '../packages/ui/src/index.js'

afterEach(() => {
  vi.restoreAllMocks()
})

const MODELS: PromptModel[] = [
  { id: 'flash', label: 'Wii Flash', description: '快速回答' },
  { id: 'pro', label: 'Wii Pro', description: '深度推理' },
]

const TOOLS: PromptTool[] = [
  { id: 'search', label: '联网搜索' },
  { id: 'tools', label: '工具调用' },
]

describe('R28 AI input, conversation, sidebar and media components', () => {
  it('PromptComposer submits with Enter, toggles tools, switches models, manages attachments and voice', async () => {
    const user = userEvent.setup()
    const submitted: string[] = []
    const toggled = vi.fn()
    const removed = vi.fn()
    const attached = vi.fn()

    function Demo() {
      const [value, setValue] = useState('')
      const [activeTools, setActiveTools] = useState<string[]>(['search'])
      const [modelId, setModelId] = useState('flash')
      const [voice, setVoice] = useState(false)
      const [attachments] = useState<PromptAttachment[]>([
        { id: 'brief', name: '发布清单.md', kind: 'file', onRemove: removed },
      ])
      return (
        <UIProvider>
          <PromptComposer
            value={value}
            onChange={setValue}
            onSubmit={next => submitted.push(next)}
            tools={TOOLS.map(tool => ({ ...tool, active: activeTools.includes(tool.id) }))}
            onToolToggle={id => {
              toggled(id)
              setActiveTools(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]))
            }}
            models={MODELS}
            modelId={modelId}
            onModelChange={setModelId}
            attachments={attachments}
            onAttach={attached}
            voiceActive={voice}
            onVoiceToggle={() => setVoice(current => !current)}
          />
        </UIProvider>
      )
    }

    render(<Demo />)
    const textarea = screen.getByRole('textbox', { name: '输入提示词' })
    const send = screen.getByRole('button', { name: '发送' })
    expect(send).toBeDisabled()

    await user.type(textarea, '整理发布计划')
    expect(send).toBeEnabled()
    fireEvent.keyDown(textarea, { key: 'Enter', keyCode: 229 })
    expect(submitted).toEqual([])
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true })
    expect(submitted).toEqual([])
    fireEvent.keyDown(textarea, { key: 'Enter' })
    expect(submitted).toEqual(['整理发布计划'])

    const searchChip = screen.getByRole('button', { name: '联网搜索' })
    expect(searchChip).toHaveAttribute('aria-pressed', 'true')
    await user.click(searchChip)
    expect(toggled).toHaveBeenCalledWith('search')
    expect(searchChip).toHaveAttribute('aria-pressed', 'false')

    await user.click(screen.getByRole('button', { name: '选择模型：Wii Flash' }))
    await user.click(await screen.findByRole('menuitem', { name: /Wii Pro/ }))
    expect(screen.getByRole('button', { name: '选择模型：Wii Pro' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '添加附件' }))
    expect(attached).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: '移除附件 发布清单.md' }))
    expect(removed).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: '开始语音输入' }))
    expect(screen.getByRole('button', { name: '停止语音输入' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('正在听写')
  })

  it('PromptComposer swaps send for stop while streaming and preserves the draft', async () => {
    const user = userEvent.setup()
    const onStop = vi.fn()
    render(
      <UIProvider>
        <PromptComposer defaultValue="继续生成" streaming onStop={onStop} onSubmit={vi.fn()} />
      </UIProvider>,
    )
    expect(screen.queryByRole('button', { name: '发送' })).toBeNull()
    await user.click(screen.getByRole('button', { name: '停止生成' }))
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('textbox', { name: '输入提示词' })).toHaveValue('继续生成')
  })

  it('ChatTurn exposes assistant actions, user attachments and recoverable errors', async () => {
    const user = userEvent.setup()
    const onCopy = vi.fn()
    const onRetry = vi.fn()
    const onFeedback = vi.fn()
    const onSpeak = vi.fn()
    const { unmount } = render(
      <UIProvider>
        <ChatTurn
          role="assistant"
          name="Wii 助手"
          meta="刚刚"
          onCopy={onCopy}
          onRetry={onRetry}
          onFeedback={onFeedback}
          onSpeak={onSpeak}
        >
          <p>把发布拆成三个可回滚的检查点。</p>
        </ChatTurn>
      </UIProvider>,
    )
    expect(screen.getByRole('article', { name: 'Wii 助手的回复' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '复制回答' }))
    expect(onCopy).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重新生成' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: '回答有帮助' }))
    expect(onFeedback).toHaveBeenCalledWith('up')
    expect(screen.getByRole('button', { name: '回答有帮助' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: '回答没有帮助' }))
    expect(onFeedback).toHaveBeenLastCalledWith('down')
    await user.click(screen.getByRole('button', { name: '朗读回答' }))
    expect(onSpeak).toHaveBeenCalledTimes(1)
    unmount()

    render(
      <UIProvider>
        <ChatTurn role="user" meta="10:24" attachments={[{ id: 'img', name: '参考图', kind: 'image', src: 'data:image/svg+xml,x' }]}>
          把色调改得更温暖
        </ChatTurn>
        <ChatTurn role="assistant" status="error" errorMessage="模型暂时不可用" onRetry={onRetry}>
          <p>失败的正文</p>
        </ChatTurn>
        <ChatTurn role="system">会话已恢复</ChatTurn>
      </UIProvider>,
    )
    expect(screen.getByText('把色调改得更温暖')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '参考图' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('模型暂时不可用')
    expect(screen.queryByText('失败的正文')).toBeNull()
    expect(screen.getByText('会话已恢复')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重试' }))
    expect(onRetry).toHaveBeenCalledTimes(2)
  })

  it('SidebarNav handles active items, collapse state, actions, links and disabled entries', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    const onDocs = vi.fn()
    const groups: SidebarNavGroup[] = [
      {
        id: 'main',
        label: '工作区',
        items: [
          { id: 'home', label: '开始', href: '#start', active: true, onSelect: vi.fn() },
          { id: 'docs', label: '文档', href: '#docs', onSelect: onDocs },
          { id: 'disabled', label: '禁用项', disabled: true, onSelect: vi.fn() },
        ],
      },
      {
        id: 'recent',
        label: '最近',
        items: [{ id: 'chat', label: '发布复盘', badge: 2, onSelect: vi.fn() }],
      },
    ]
    render(
      <UIProvider>
        <SidebarNav title="Wii Studio" aria-label="侧边栏" action={{ label: '新建对话', onClick: onAction }} groups={groups} footer={<span>林溪</span>} />
      </UIProvider>,
    )
    const aside = screen.getByRole('complementary', { name: '侧边栏' })
    expect(aside).toHaveAttribute('data-wii-sidebar-nav', '')
    expect(screen.getByRole('button', { name: '新建对话' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '新建对话' }))
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('link', { name: '开始' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: '文档' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: '文档' }))
    expect(onDocs).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: '禁用项' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '发布复盘' })).toHaveTextContent('2')
    expect(aside).not.toHaveAttribute('data-collapsed')

    const collapse = screen.getByRole('button', { name: '收起侧边栏' })
    expect(collapse).toHaveAttribute('aria-expanded', 'true')
    await user.click(collapse)
    expect(aside).toHaveAttribute('data-collapsed', '')
    const expand = screen.getByRole('button', { name: '展开侧边栏' })
    expect(expand).toHaveAttribute('aria-expanded', 'false')
    await user.click(expand)
    expect(aside).not.toHaveAttribute('data-collapsed')
  })

  it('ImageGallery renders stream placeholders, navigates the lightbox with keyboard and returns focus', async () => {
    const user = userEvent.setup()
    const items: ImageGalleryItem[] = [
      { id: 'a', src: 'data:image/svg+xml,a', alt: '晨雾山谷', caption: '山谷', width: 400, height: 500 },
      { id: 'b', src: 'data:image/svg+xml,b', alt: '海面反光', caption: '海面', width: 400, height: 300 },
      { id: 'c', src: 'data:image/svg+xml,c', alt: '几何建筑', caption: '建筑', width: 400, height: 400 },
      { id: 'pending', alt: '概念草图', pending: true, width: 400, height: 500 },
      { id: 'broken', alt: '失败草稿', error: true, width: 400, height: 300 },
    ]
    render(
      <UIProvider>
        <ImageGallery items={items} columns={3} aria-label="图片流" />
      </UIProvider>,
    )
    expect(screen.getByRole('group', { name: '图片流' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '概念草图，生成中' })).toHaveAttribute('data-kind', 'pending')
    expect(screen.getByRole('img', { name: '失败草稿，加载失败' })).toHaveAttribute('data-kind', 'error')
    const first = screen.getByRole('button', { name: '查看大图：山谷' })
    await user.click(first)
    const dialog = await screen.findByRole('dialog', { name: '晨雾山谷' })
    expect(dialog).toBeInTheDocument()
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '关闭图片预览' })).toBeInTheDocument()

    fireEvent.keyDown(dialog, { key: 'ArrowRight' })
    expect(await screen.findByText('2 / 3')).toBeInTheDocument()
    expect(within(dialog).getByRole('img', { name: '海面反光' })).toBeInTheDocument()
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' })
    expect(await screen.findByText('1 / 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '下一张' }))
    expect(await screen.findByText('2 / 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '上一张' }))
    expect(await screen.findByText('1 / 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '关闭图片预览' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(first).toHaveFocus())
  })

  it('AudioPlayer plays, pauses, seeks, changes rate and recovers from load errors', async () => {
    const user = userEvent.setup()
    let paused = true
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
      paused = false
      this.dispatchEvent(new Event('play'))
      return Promise.resolve()
    })
    const pauseSpy = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
      paused = true
      this.dispatchEvent(new Event('pause'))
    })
    const loadSpy = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
    const onError = vi.fn()
    const onPlay = vi.fn()

    const { container } = render(
      <UIProvider>
        <AudioPlayer src="data:audio/wav;base64,AAAA" title="语音摘要" subtitle="林溪" peaks={[0.3, 0.8, 0.5, 1]} onError={onError} onPlay={onPlay} />
      </UIProvider>,
    )
    const audio = container.querySelector('audio')!
    Object.defineProperty(audio, 'paused', { configurable: true, get: () => paused })
    Object.defineProperty(audio, 'duration', { configurable: true, value: 120 })
    fireEvent.loadedMetadata(audio)
    expect(screen.getByText('0:00 / 2:00')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '播放' }))
    expect(playSpy).toHaveBeenCalledTimes(1)
    expect(onPlay).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: '暂停' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: '暂停' }))
    expect(pauseSpy).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: '播放' })).toBeInTheDocument()

    const slider = screen.getByRole('slider', { name: '播放进度' })
    fireEvent.change(slider, { target: { value: '30' } })
    expect(audio.currentTime).toBe(30)
    expect(screen.getByText('0:30 / 2:00')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '播放速度 1 倍，点击切换' }))
    expect(audio.playbackRate).toBe(1.25)
    expect(screen.getByRole('button', { name: '播放速度 1.25 倍，点击切换' })).toBeInTheDocument()

    fireEvent.error(audio)
    expect(onError).toHaveBeenCalledWith('音频加载失败，请检查文件或网络。')
    expect(screen.getByRole('alert')).toHaveTextContent('音频加载失败')
    expect(screen.getByRole('button', { name: '播放' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: '重新加载' }))
    expect(loadSpy).toHaveBeenCalled()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('button', { name: '播放' })).toBeEnabled()
  })
})
