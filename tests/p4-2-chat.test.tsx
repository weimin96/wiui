import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChatComposer, ChatMessage, ChatTranscript, UIProvider } from '@wii/ui'

describe('ChatComposer, ChatMessage & ChatTranscript (P4.2)', () => {
  it('blocks Enter during IME composition and recovers failed attachment without losing prompt text', async () => {
    const onSend = vi.fn()
    let failOnce = true
    const onAttach = vi.fn(async () => {
      if (failOnce) {
        failOnce = false
        return { status: 'failed' as const, error: '网络波动' }
      }
      return { status: 'ready' as const }
    })

    render(
      <UIProvider>
        <ChatComposer onSend={onSend} onAttach={onAttach} />
      </UIProvider>,
    )

    const textarea = screen.getByRole('textbox', { name: '输入消息' })
    fireEvent.change(textarea, { target: { value: '请总结这份报告' } })

    // IME composition Enter must NOT send
    fireEvent.compositionStart(textarea)
    fireEvent.keyDown(textarea, { key: 'Enter' })
    fireEvent.compositionEnd(textarea)
    expect(onSend).not.toHaveBeenCalled()

    // Attach failing file -> prompt preserved, send disabled until retried
    const fileInput = screen.getByLabelText('添加附件')
    fireEvent.change(fileInput, { target: { files: [new File(['hello'], 'report.pdf')] } })
    expect(await screen.findByText('失败：网络波动')).toBeInTheDocument()
    expect(textarea).toHaveValue('请总结这份报告')
    expect(screen.getByRole('button', { name: '发送' })).toBeDisabled()

    // Retry attachment -> succeeds -> send enabled
    fireEvent.click(screen.getByRole('button', { name: '重试附件' }))
    expect(await screen.findByText('就绪')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '发送' }))
    expect(onSend).toHaveBeenCalledTimes(1)
  })

  it('freezes auto-follow when user scrolls up and resumes when jumping back to bottom', () => {
    const { rerender } = render(
      <UIProvider>
        <ChatTranscript dependency={1} height={160}>
          <ChatMessage role="assistant" content="第一段内容" streaming />
        </ChatTranscript>
      </UIProvider>,
    )

    const log = screen.getByRole('log')
    Object.defineProperty(log, 'scrollHeight', { value: 600, configurable: true })
    Object.defineProperty(log, 'clientHeight', { value: 160, configurable: true })
    log.scrollTop = 100
    fireEvent.scroll(log)

    expect(log).not.toHaveAttribute('data-following')
    expect(screen.getByRole('button', { name: '回到底部' })).toBeInTheDocument()

    // New chunk arrives while reading up -> scrollTop stays frozen at 100
    rerender(
      <UIProvider>
        <ChatTranscript dependency={2} height={160}>
          <ChatMessage role="assistant" content="第一段内容 + 新增流式片段" streaming />
        </ChatTranscript>
      </UIProvider>,
    )
    expect(log.scrollTop).toBe(100)

    // Click jump-to-bottom -> resumes following
    fireEvent.click(screen.getByRole('button', { name: '回到底部' }))
    expect(log).toHaveAttribute('data-following', '')
    expect(log.scrollTop).toBe(600)
  })
})
