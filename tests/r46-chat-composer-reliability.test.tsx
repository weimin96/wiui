import { StrictMode, type ReactElement, useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ChatComposer,
  ChatMessage,
  StreamingText,
  UIProvider,
  type ChatMessageStatus,
} from '../packages/ui/src/index.js'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function renderComposer(ui: ReactElement) {
  return render(<UIProvider>{ui}</UIProvider>)
}

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('R46 ChatComposer reliability (P1-04)', () => {
  it('restores draft on async reject, reports onSendError, shows alert, and retries with same submissionId without unhandled rejection', async () => {
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', onUnhandled)

    try {
      const networkError = new Error('网络连接失败')
      const first = deferred<void>()
      const onSend = vi
        .fn()
        .mockImplementationOnce(() => first.promise)
        .mockImplementationOnce(async () => undefined)
      const onSendError = vi.fn()

      renderComposer(<ChatComposer onSend={onSend} onSendError={onSendError} />)
      const user = userEvent.setup()
      const textarea = screen.getByRole('textbox', { name: '输入消息' })

      await user.type(textarea, '第一条异步消息')
      await user.click(screen.getByRole('button', { name: '发送' }))

      // Optimistically cleared while pending.
      expect(textarea).toHaveValue('')
      expect(onSend).toHaveBeenCalledTimes(1)

      await act(async () => {
        first.reject(networkError)
        await first.promise.catch(() => undefined)
      })

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('发送失败')
      expect(textarea).toHaveValue('第一条异步消息')
      expect(onSendError).toHaveBeenCalledTimes(1)
      expect(onSendError).toHaveBeenCalledWith(
        networkError,
        expect.objectContaining({ text: '第一条异步消息' }),
      )

      const firstPayload = onSend.mock.calls[0]![0] as { submissionId?: string }
      expect(firstPayload.submissionId).toEqual(expect.any(String))

      await user.click(screen.getByRole('button', { name: '重试' }))

      await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
      expect(onSend).toHaveBeenCalledTimes(2)
      const retryPayload = onSend.mock.calls[1]![0] as { submissionId?: string; text: string }
      expect(retryPayload.text).toBe('第一条异步消息')
      expect(retryPayload.submissionId).toBe(firstPayload.submissionId)
      expect(textarea).toHaveValue('')

      // Flush extra microtask/macrotask turns to prove no rejection escapes later.
      await new Promise(resolve => setTimeout(resolve, 20))
      expect(unhandled).toEqual([])
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  })

  it('restores attachments together with draft on failure and revokes their preview URL only after final success', async () => {
    let failSend = true
    const onSend = vi.fn(async () => {
      if (failSend) {
        failSend = false
        return false
      }
      return true
    })

    let blobSeq = 0
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    URL.createObjectURL = vi.fn(() => `blob:restore-${++blobSeq}`)
    URL.revokeObjectURL = vi.fn()
    try {
      renderComposer(<ChatComposer onSend={onSend} />)
      const user = userEvent.setup()
      const textarea = screen.getByRole('textbox', { name: '输入消息' })

      fireEvent.change(screen.getByLabelText('添加附件'), {
        target: { files: [new File(['img'], 'pic.png', { type: 'image/png' })] },
      })
      expect(await screen.findByText('就绪')).toBeInTheDocument()
      expect(document.querySelector('.wii-chat-attachment-thumb')).toHaveAttribute('src', 'blob:restore-1')

      await user.type(textarea, '带图消息')
      await user.click(screen.getByRole('button', { name: '发送' }))

      // resolve false is treated as failure; draft and attachment are restored, preview URL still valid.
      expect(await screen.findByRole('alert')).toHaveTextContent('发送失败')
      expect(textarea).toHaveValue('带图消息')
      expect(screen.getByText('pic.png')).toBeInTheDocument()
      expect(document.querySelector('.wii-chat-attachment-thumb')).toHaveAttribute('src', 'blob:restore-1')
      expect(URL.revokeObjectURL).not.toHaveBeenCalledWith('blob:restore-1')

      await user.click(screen.getByRole('button', { name: '重试' }))
      await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
      expect(textarea).toHaveValue('')
      expect(screen.queryByText('pic.png')).not.toBeInTheDocument()
      await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:restore-1'))
    } finally {
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
    }
  })

  it('does not overwrite a newer user draft when original submission rejects and offers retry and restore actions', async () => {
    const first = deferred<void>()
    const onSend = vi
      .fn()
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(async () => undefined)

    renderComposer(<ChatComposer onSend={onSend} />)
    const user = userEvent.setup()
    const textarea = screen.getByRole('textbox', { name: '输入消息' })

    await user.type(textarea, '第一条消息')
    await user.keyboard('{Enter}')
    expect(textarea).toHaveValue('')
    expect(onSend).toHaveBeenCalledTimes(1)

    // User types the next message while the first is still in flight.
    await user.type(textarea, '用户新草稿')
    await act(async () => {
      first.reject(new Error('服务端 500'))
      await first.promise.catch(() => undefined)
    })

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('发送失败')
    expect(textarea).toHaveValue('用户新草稿')
    expect(screen.getByRole('button', { name: '恢复草稿' })).toBeInTheDocument()

    // Retry resends the original snapshot while leaving the newer draft untouched.
    await user.click(screen.getByRole('button', { name: '重试' }))
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(2))
    const originalPayload = onSend.mock.calls[0]![0]
    const retriedPayload = onSend.mock.calls[1]![0]
    expect(retriedPayload.text).toBe('第一条消息')
    expect(retriedPayload.submissionId).toBe(originalPayload.submissionId)
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(textarea).toHaveValue('用户新草稿')
  })

  it('lets user explicitly restore failed draft snapshot into input via 恢复草稿', async () => {
    const onSend = vi.fn(async () => {
      throw new Error('离线')
    })
    renderComposer(<ChatComposer onSend={onSend} />)
    const user = userEvent.setup()
    const textarea = screen.getByRole('textbox', { name: '输入消息' })

    await user.type(textarea, '原始草稿')
    await user.keyboard('{Enter}')
    await screen.findByRole('alert')

    // Give input a newer draft right after the failure alert appeared (or simulate concurrent typing).
    await user.clear(textarea)
    await user.type(textarea, '另一条新输入')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '恢复草稿' })).toBeInTheDocument(),
    )
    await user.click(screen.getByRole('button', { name: '恢复草稿' }))
    expect(textarea).toHaveValue('原始草稿')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('treats resolve(false) as failure and resolve(true)/undefined as success', async () => {
    const onSend = vi
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
    renderComposer(<ChatComposer onSend={onSend} />)
    const user = userEvent.setup()
    const textarea = screen.getByRole('textbox', { name: '输入消息' })

    await user.type(textarea, 'false 测试')
    await user.click(screen.getByRole('button', { name: '发送' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('发送失败')
    expect(textarea).toHaveValue('false 测试')

    await user.click(screen.getByRole('button', { name: '重试' }))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(textarea).toHaveValue('')
  })

  it('deduplicates concurrent submission of identical payload while pending, even with controlled value retained', async () => {
    const gate = deferred<void>()
    const onSend = vi.fn(() => gate.promise)
    renderComposer(<ChatComposer value="受控文本" onChange={() => {}} onSend={onSend} />)
    const sendBtn = screen.getByRole('button', { name: '发送' })

    fireEvent.click(sendBtn)
    fireEvent.click(sendBtn)
    fireEvent.keyDown(screen.getByRole('textbox', { name: '输入消息' }), { key: 'Enter' })
    expect(onSend).toHaveBeenCalledTimes(1)

    await act(async () => {
      gate.resolve()
      await gate.promise
      // Drain remaining microtask turns like a real browser event loop before next task.
      await new Promise(resolve => setTimeout(resolve, 0))
    })
    expect(screen.getByRole('button', { name: '发送' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: '发送' }))
    expect(onSend).toHaveBeenCalledTimes(2)
  })

  it('allows typing and sending the next different message while an earlier send is still pending', async () => {
    const first = deferred<void>()
    const second = deferred<void>()
    const onSend = vi
      .fn()
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => second.promise)

    renderComposer(<ChatComposer onSend={onSend} />)
    const user = userEvent.setup()
    const textarea = screen.getByRole('textbox', { name: '输入消息' })

    await user.type(textarea, '第一条')
    await user.click(screen.getByRole('button', { name: '发送' }))
    expect(textarea).toHaveValue('')

    await user.type(textarea, '第二条')
    expect(screen.getByRole('button', { name: '发送' })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: '发送' }))
    expect(onSend).toHaveBeenCalledTimes(2)
    expect(onSend.mock.calls[0]![0].text).toBe('第一条')
    expect(onSend.mock.calls[1]![0].text).toBe('第二条')
    expect(onSend.mock.calls[1]![0].submissionId).not.toBe(onSend.mock.calls[0]![0].submissionId)

    await act(async () => {
      first.resolve()
      second.resolve()
      await Promise.all([first.promise, second.promise])
    })
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(textarea).toHaveValue('')
  })

  it('keeps uploading/failed attachment guards and streaming/disabled behavior', async () => {
    const onSend = vi.fn()
    const attachGate = deferred<{ status: 'ready' | 'failed'; error?: string }>()
    const onAttach = vi.fn(() => attachGate.promise)

    const { rerender } = renderComposer(
      <ChatComposer onSend={onSend} onAttach={onAttach} accept="image/*" />,
    )
    fireEvent.change(screen.getByLabelText('添加附件'), {
      target: { files: [new File(['x'], 'up.png', { type: 'image/png' })] },
    })
    expect(screen.getByRole('button', { name: '发送' })).toBeDisabled()

    await act(async () => {
      attachGate.resolve({ status: 'failed', error: '上传失败原因' })
      await attachGate.promise
    })
    expect(await screen.findByText(/失败：上传失败原因/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '发送' })).toBeDisabled()
    expect(onAttach).toHaveBeenCalledTimes(1)
    expect(onSend).not.toHaveBeenCalled()

    rerender(
      <UIProvider>
        <ChatComposer onSend={onSend} streaming />
      </UIProvider>,
    )
    expect(screen.getByRole('button', { name: '停止生成' })).toBeInTheDocument()
  })
})

describe('R46 ChatComposer accept and file rejection (P1-05)', () => {
  type EntryKind = 'select' | 'drop' | 'paste'

  function sendFilesThroughEntry(kind: EntryKind, files: File[]) {
    if (kind === 'select') {
      fireEvent.change(screen.getByLabelText('添加附件'), { target: { files } })
      return
    }
    if (kind === 'drop') {
      const target = document.querySelector('[data-wii-chat-composer]')!
      fireEvent.drop(target, { dataTransfer: { files } })
      return
    }
    const textarea = screen.getByRole('textbox', { name: '输入消息' })
    fireEvent.paste(textarea, { clipboardData: { files } })
  }

  it.each(['select', 'drop', 'paste'] as const)(
    'consistently blocks readme.txt and accepts a.png through %s with accept="image/*"',
    async entry => {
      const onAttach = vi.fn<(file: File) => Promise<{ status: 'ready' }>>(async () => ({ status: 'ready' }))
      const onFilesRejected = vi.fn()
      renderComposer(
        <ChatComposer
          onSend={vi.fn()}
          onAttach={onAttach}
          onFilesRejected={onFilesRejected}
          accept="image/*"
        />,
      )

      const readme = new File(['plain'], 'readme.txt', { type: 'text/plain' })
      sendFilesThroughEntry(entry, [readme])

      expect(onAttach).not.toHaveBeenCalled()
      expect(onFilesRejected).toHaveBeenCalledTimes(1)
      expect(onFilesRejected).toHaveBeenCalledWith([
        { file: readme, reason: '文件类型不支持' },
      ])
      expect(screen.getByText('文件类型不支持')).toBeInTheDocument()
      expect(screen.queryByText('readme.txt')).not.toBeInTheDocument()

      const png = new File(['png'], 'a.png', { type: 'image/png' })
      sendFilesThroughEntry(entry, [png])
      await screen.findByText('就绪')
      expect(onAttach).toHaveBeenCalledTimes(1)
      expect(onAttach).toHaveBeenCalledWith(png)
      expect(screen.getByText('a.png')).toBeInTheDocument()
      // A clean subsequent addition clears previous rejection feedback.
      expect(screen.queryByText('文件类型不支持')).not.toBeInTheDocument()
      expect(onFilesRejected).toHaveBeenCalledTimes(1)
    },
  )

  it('supports comma-separated MIME, wildcard MIME, and case-insensitive extensions', async () => {
    const onAttach = vi.fn<(file: File) => Promise<{ status: 'ready' }>>(async () => ({ status: 'ready' }))
    renderComposer(
      <ChatComposer onSend={vi.fn()} onAttach={onAttach} accept="image/png, .TXT, text/HTML" />,
    )

    const png = new File(['a'], 'photo.png', { type: 'image/png' })
    const txtUpperExt = new File(['b'], 'README.TXT', { type: 'text/plain' })
    const htmlLowerExt = new File(['c'], 'page.html', { type: 'text/html' })
    const gifRejected = new File(['d'], 'anim.gif', { type: 'image/gif' })

    fireEvent.change(screen.getByLabelText('添加附件'), {
      target: { files: [png, txtUpperExt, htmlLowerExt, gifRejected] },
    })

    expect(await screen.findAllByText('就绪')).toHaveLength(3)
    expect(onAttach).toHaveBeenCalledTimes(3)
    const attachedFiles = onAttach.mock.calls.map(call => call[0])
    expect(attachedFiles).toContain(png)
    expect(attachedFiles).toContain(txtUpperExt)
    expect(attachedFiles).toContain(htmlLowerExt)
    expect(attachedFiles).not.toContain(gifRejected)
    expect(screen.getByText('文件类型不支持')).toBeInTheDocument()
  })

  it('enforces maxFiles and maxSize before reaching onAttach and reports concise reasons', async () => {
    const onAttach = vi.fn<(file: File) => Promise<{ status: 'ready' }>>(async () => ({ status: 'ready' }))
    const onFilesRejected = vi.fn()
    renderComposer(
      <ChatComposer
        onSend={vi.fn()}
        onAttach={onAttach}
        onFilesRejected={onFilesRejected}
        accept="image/*"
        maxFiles={1}
        maxSize={1024}
      />,
    )

    const oversized = new File([new Uint8Array(2048)], 'big.png', { type: 'image/png' })
    sendFilesThroughEntry('paste', [oversized])
    expect(onAttach).not.toHaveBeenCalled()
    expect(screen.getByText(/超出大小限制/)).toBeInTheDocument()

    const okFile = new File(['ok'], 'one.png', { type: 'image/png' })
    sendFilesThroughEntry('drop', [okFile])
    expect(await screen.findByText('就绪')).toBeInTheDocument()
    expect(screen.queryByText(/超出大小限制/)).not.toBeInTheDocument()

    const extra = new File(['x'], 'two.png', { type: 'image/png' })
    sendFilesThroughEntry('select', [extra])
    expect(onAttach).toHaveBeenCalledTimes(1)
    expect(onAttach.mock.calls.map(call => call[0])).not.toContain(extra)
    expect(onAttach.mock.calls[0]![0].name).toBe('one.png')
    expect(screen.getByText(/超出数量限制/)).toBeInTheDocument()
    expect(screen.queryByText('two.png')).not.toBeInTheDocument()

    expect(onFilesRejected).toHaveBeenCalledTimes(2)
    expect(onFilesRejected.mock.calls[0]![0][0].file).toBe(oversized)
    expect(onFilesRejected.mock.calls[1]![0][0].file).toBe(extra)
  })

  it('renders no rejection feedback when nothing is rejected', async () => {
    const onFilesRejected = vi.fn()
    renderComposer(<ChatComposer onSend={vi.fn()} accept="image/*" onFilesRejected={onFilesRejected} />)
    sendFilesThroughEntry('select', [new File(['a'], 'ok.png', { type: 'image/png' })])
    expect(onFilesRejected).not.toHaveBeenCalled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('R46 attachment preview URL lifecycle (P1-05)', () => {
  function mockObjectUrls(prefix = 'blob:mock') {
    let counter = 0
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    URL.createObjectURL = vi.fn(() => `${prefix}-${++counter}`)
    URL.revokeObjectURL = vi.fn()
    return () => {
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
    }
  }

  it('revokes internal preview URL on remove, never before, and never touches external URLs', async () => {
    const restore = mockObjectUrls()
    try {
      renderComposer(<ChatComposer onSend={vi.fn()} />)
      fireEvent.change(screen.getByLabelText('添加附件'), {
        target: { files: [new File(['a'], 'pic.png', { type: 'image/png' })] },
      })
      expect(await screen.findByText('就绪')).toBeInTheDocument()
      expect(document.querySelector('.wii-chat-attachment-thumb')).toHaveAttribute('src', 'blob:mock-1')
      expect(URL.revokeObjectURL).not.toHaveBeenCalled()

      fireEvent.click(screen.getByRole('button', { name: '移除 pic.png' }))
      expect(document.querySelector('.wii-chat-attachment-thumb')).not.toBeInTheDocument()
      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-1')

      // Unmount after removal must not double-revoke or revoke external URLs.
      cleanup()
      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)
      const revoked = (URL.revokeObjectURL as ReturnType<typeof vi.fn>).mock.calls.flat()
      expect(revoked.every(u => typeof u === 'string' && u.startsWith('blob:'))).toBe(true)
    } finally {
      restore()
    }
  })

  it('keeps preview URL alive across upload completion and revokes on send success or unmount', async () => {
    const restore = mockObjectUrls()
    try {
      const onSend = vi.fn(async () => undefined)
      const { unmount } = renderComposer(<ChatComposer onSend={onSend} />)
      fireEvent.change(screen.getByLabelText('添加附件'), {
        target: { files: [new File(['b'], 'b.png', { type: 'image/png' })] },
      })
      expect(await screen.findByText('就绪')).toBeInTheDocument()
      expect(URL.revokeObjectURL).not.toHaveBeenCalled()

      fireEvent.change(screen.getByRole('textbox', { name: '输入消息' }), {
        target: { value: '发送带图' },
      })
      fireEvent.click(screen.getByRole('button', { name: '发送' }))
      await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-1'))

      // Add another attachment and unmount while still present -> revoked on unmount.
      fireEvent.change(screen.getByLabelText('添加附件'), {
        target: { files: [new File(['c'], 'c.png', { type: 'image/png' })] },
      })
      expect(document.querySelector('.wii-chat-attachment-thumb')).toHaveAttribute('src', 'blob:mock-2')
      unmount()
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-2')
    } finally {
      restore()
    }
  })

  it('does not leak or prematurely revoke URLs under StrictMode and removes safely mid-upload', async () => {
    const restore = mockObjectUrls('blob:strict')
    try {
      const uploadGate = deferred<{ status: 'ready' | 'failed' }>()
      const onAttach = vi.fn(() => uploadGate.promise)
      const { unmount } = render(
        <StrictMode>
          <UIProvider>
            <ChatComposer onSend={vi.fn()} onAttach={onAttach} />
          </UIProvider>
        </StrictMode>,
      )

      fireEvent.change(screen.getByLabelText('添加附件'), {
        target: { files: [new File(['s'], 'strict.png', { type: 'image/png' })] },
      })
      expect(document.querySelector('.wii-chat-attachment-thumb')).toHaveAttribute('src', 'blob:strict-1')
      expect(URL.revokeObjectURL).not.toHaveBeenCalled()

      // Remove while upload is still pending -> preview URL revoked immediately and only once.
      fireEvent.click(screen.getByRole('button', { name: '移除 strict.png' }))
      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:strict-1')

      await act(async () => {
        uploadGate.resolve({ status: 'ready' })
        await uploadGate.promise
      })
      expect(screen.queryByText('strict.png')).not.toBeInTheDocument()
      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)

      unmount()
      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)
    } finally {
      restore()
    }
  })
})

describe('R46 ChatMessage and StreamingText mutual status priority (P1-06)', () => {
  const allStatuses: ChatMessageStatus[] = [
    'pending',
    'streaming',
    'completed',
    'stopped',
    'failed',
  ]

  it('prioritizes legacy stopped=true over streaming=true for ChatMessage and StreamingText', () => {
    const { container, rerender } = render(
      <UIProvider>
        <ChatMessage role="assistant" content="部分内容" streaming stopped />
        <StreamingText text="流式文本" streaming stopped />
      </UIProvider>,
    )

    expect(screen.queryByText('生成中…')).not.toBeInTheDocument()
    expect(screen.getAllByText('（已停止）')).toHaveLength(2)

    const article = screen.getByRole('article', { name: '助手消息' })
    expect(article).not.toHaveAttribute('data-streaming')
    expect(article).toHaveAttribute('data-stopped')
    const streamingText = container.querySelector('[data-wii-streaming-text]')!
    expect(streamingText).not.toHaveAttribute('data-streaming')
    expect(streamingText).toHaveAttribute('data-stopped')
    expect(container.querySelector('.wii-streaming-cursor')).toBeNull()
    expect(container.querySelector('.wii-chat-streaming-dot')).toBeNull()

    // Legacy streaming-only still works when status is omitted.
    rerender(
      <UIProvider>
        <ChatMessage role="assistant" content="部分内容" streaming />
        <StreamingText text="流式文本" streaming />
      </UIProvider>,
    )
    expect(screen.getByText('生成中…')).toBeInTheDocument()
    expect(screen.getByRole('article', { name: '助手消息' })).toHaveAttribute('data-streaming')
    expect(screen.queryByText('（已停止）')).not.toBeInTheDocument()
  })

  it('lets explicit status override legacy boolean props for both components', () => {
    const { container, rerender } = render(
      <UIProvider>
        <ChatMessage role="assistant" content="回答" status="streaming" stopped />
        <StreamingText text="回答" status="streaming" stopped />
      </UIProvider>,
    )
    expect(screen.getByText('生成中…')).toBeInTheDocument()
    expect(screen.queryByText('（已停止）')).not.toBeInTheDocument()
    expect(container.querySelectorAll('.wii-streaming-cursor')).toHaveLength(2)
    expect(screen.getByRole('article', { name: '助手消息' })).toHaveAttribute(
      'data-status',
      'streaming',
    )

    rerender(
      <UIProvider>
        <ChatMessage role="assistant" content="回答" status="stopped" streaming />
        <StreamingText text="回答" status="stopped" streaming />
      </UIProvider>,
    )
    expect(screen.getAllByText('（已停止）')).toHaveLength(2)
    expect(screen.queryByText('生成中…')).not.toBeInTheDocument()
    expect(screen.getByRole('article', { name: '助手消息' })).not.toHaveAttribute('data-streaming')
    expect(container.querySelector('.wii-streaming-cursor')).toBeNull()
  })

  it('handles pending, completed, and failed statuses without fabricating error details', () => {
    const { container } = render(
      <UIProvider>
        {allStatuses.map(status => (
          <ChatMessage key={status} role="assistant" content={`状态 ${status}`} status={status} />
        ))}
      </UIProvider>,
    )

    const articles = screen.getAllByRole('article')
    expect(articles).toHaveLength(5)
    const byStatus = (s: string) => container.querySelector(`article[data-status="${s}"]`)!

    expect(byStatus('pending')).not.toHaveAttribute('data-streaming')
    expect(byStatus('pending')).not.toHaveAttribute('data-stopped')
    expect(byStatus('completed')).not.toHaveAttribute('data-streaming')
    expect(byStatus('completed')).not.toHaveAttribute('data-stopped')
    expect(byStatus('failed')).not.toHaveAttribute('data-streaming')
    expect(byStatus('failed')).not.toHaveAttribute('data-stopped')
    expect(byStatus('failed')).not.toHaveTextContent('生成中')
    expect(byStatus('failed')).not.toHaveTextContent('已停止')
  })

  it('keeps wrapper props priority predictable when toggling status on and off', () => {
    function Wrapper({ status }: { status?: ChatMessageStatus }) {
      const [text] = useState('包装器内容')
      return (
        <ChatMessage role="assistant" content={text} status={status} streaming stopped />
      )
    }
    const { rerender } = render(
      <UIProvider>
        <Wrapper status="streaming" />
      </UIProvider>,
    )
    expect(screen.getByText('生成中…')).toBeInTheDocument()

    rerender(
      <UIProvider>
        <Wrapper status={undefined} />
      </UIProvider>,
    )
    expect(screen.queryByText('生成中…')).not.toBeInTheDocument()
    expect(screen.getByText('（已停止）')).toBeInTheDocument()
  })
})
