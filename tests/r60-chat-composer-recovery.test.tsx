import { type ReactElement } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChatComposer, UIProvider, type ChatSendPayload } from '@weimin96/wiui'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function renderComposer(ui: ReactElement) {
  return render(<UIProvider>{ui}</UIProvider>)
}

function deferred() {
  let resolve!: () => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const readyUpload = async () => ({ status: 'ready' as const })

describe('R60 ChatComposer per-submission draft ownership', () => {
  it('does not merge failed attachments into a newer attachment-only draft or exceed maxFiles', async () => {
    const first = deferred()
    const onSend = vi.fn().mockImplementationOnce(() => first.promise).mockResolvedValue(undefined)
    const { container } = renderComposer(
      <ChatComposer onSend={onSend} onAttach={readyUpload} accept="image/*" maxFiles={1} />,
    )
    const user = userEvent.setup()
    const textarea = screen.getByRole('textbox', { name: '输入消息' })
    const fileInput = screen.getByLabelText('添加附件')

    fireEvent.change(fileInput, {
      target: { files: [new File(['a'], 'A.png', { type: 'image/png' })] },
    })
    await waitFor(() => expect(screen.getByText('就绪')).toBeInTheDocument())
    await user.type(textarea, 'A')
    await user.click(screen.getByRole('button', { name: '发送' }))
    expect(onSend).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('A.png')).not.toBeInTheDocument()

    // The next message draft starts with an attachment but no text yet.
    fireEvent.change(fileInput, {
      target: { files: [new File(['b'], 'B.png', { type: 'image/png' })] },
    })
    await waitFor(() => expect(screen.getByText('B.png')).toBeInTheDocument())
    expect(screen.getByText('就绪')).toBeInTheDocument()

    await act(async () => {
      first.reject(new Error('网络失败'))
      await first.promise.catch(() => undefined)
    })

    await screen.findByRole('alert')
    // A failed draft must not auto-restore over B, nor append A.png next to B.png.
    expect(textarea).toHaveValue('')
    expect(screen.getByText('B.png')).toBeInTheDocument()
    expect(screen.queryByText('A.png')).not.toBeInTheDocument()
    expect(container.querySelectorAll('.wii-chat-attachment')).toHaveLength(1)
    expect(screen.getByRole('button', { name: '恢复草稿' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '发送' }))
    expect(onSend).toHaveBeenCalledTimes(2)
    const secondPayload = onSend.mock.calls[1]![0] as ChatSendPayload
    expect(secondPayload.text).toBe('')
    expect(secondPayload.attachments.map(item => item.file.name)).toEqual(['B.png'])
  })

  it('explicit restore replaces current attachments atomically and never exceeds maxFiles', async () => {
    const first = deferred()
    const onSend = vi.fn().mockImplementationOnce(() => first.promise).mockResolvedValue(undefined)
    const { container } = renderComposer(
      <ChatComposer onSend={onSend} onAttach={readyUpload} accept="image/*" maxFiles={1} />,
    )
    const user = userEvent.setup()
    const textarea = screen.getByRole('textbox', { name: '输入消息' })
    const fileInput = screen.getByLabelText('添加附件')

    fireEvent.change(fileInput, {
      target: { files: [new File(['a'], 'A.png', { type: 'image/png' })] },
    })
    await waitFor(() => expect(screen.getByText('A.png')).toBeInTheDocument())
    await user.type(textarea, 'A')
    await user.click(screen.getByRole('button', { name: '发送' }))

    fireEvent.change(fileInput, {
      target: { files: [new File(['b'], 'B.png', { type: 'image/png' })] },
    })
    await waitFor(() => expect(screen.getByText('B.png')).toBeInTheDocument())

    await act(async () => {
      first.reject(new Error('网络失败'))
      await first.promise.catch(() => undefined)
    })
    await screen.findByRole('alert')
    expect(screen.getByText('B.png')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '恢复草稿' }))
    expect(textarea).toHaveValue('A')
    expect(screen.getByText('A.png')).toBeInTheDocument()
    expect(screen.queryByText('B.png')).not.toBeInTheDocument()
    expect(container.querySelectorAll('.wii-chat-attachment')).toHaveLength(1)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '发送' }))
    expect(onSend).toHaveBeenCalledTimes(2)
    const retryPayload = onSend.mock.calls[1]![0] as ChatSendPayload
    expect(retryPayload.text).toBe('A')
    expect(retryPayload.attachments.map(item => item.file.name)).toEqual(['A.png'])
  })

  it('keeps concurrent failures as independent queue entries and never clears a newer draft on retry success', async () => {
    const first = deferred()
    const second = deferred()
    let call = 0
    const onSend = vi.fn((payload: ChatSendPayload) => {
      void payload
      call += 1
      if (call === 1) return first.promise
      if (call === 2) return second.promise
      return Promise.resolve()
    })
    renderComposer(<ChatComposer onSend={onSend} />)
    const user = userEvent.setup()
    const textarea = screen.getByRole('textbox', { name: '输入消息' })

    await user.type(textarea, 'A')
    await user.click(screen.getByRole('button', { name: '发送' }))
    await user.type(textarea, 'B')
    await user.click(screen.getByRole('button', { name: '发送' }))
    // New draft happens to equal A's text; ownership must be tracked by identity, not text equality.
    await user.type(textarea, 'A')
    expect(textarea).toHaveValue('A')

    await act(async () => {
      first.reject(new Error('A 失败'))
      await first.promise.catch(() => undefined)
    })
    await act(async () => {
      second.reject(new Error('B 失败'))
      await second.promise.catch(() => undefined)
    })

    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2))
    expect(textarea).toHaveValue('A')
    const alerts = screen.getAllByRole('alert')
    expect(alerts[0]).toHaveTextContent('· A')
    expect(alerts[1]).toHaveTextContent('· B')
    for (const alert of alerts) {
      expect(within(alert).getByRole('button', { name: '重试' })).toBeInTheDocument()
      expect(within(alert).getByRole('button', { name: '恢复草稿' })).toBeInTheDocument()
    }

    const firstSubmissionId = (onSend.mock.calls[0]![0] as ChatSendPayload).submissionId
    const secondSubmissionId = (onSend.mock.calls[1]![0] as ChatSendPayload).submissionId
    await user.click(within(alerts[0]!).getByRole('button', { name: '重试' }))
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(3))
    expect(onSend.mock.calls[2]![0]).toMatchObject({ text: 'A', submissionId: firstSubmissionId })
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(1))
    // Retry success for the failed A must not clear the new draft that happens to say "A".
    expect(textarea).toHaveValue('A')

    await user.click(within(screen.getByRole('alert')).getByRole('button', { name: '重试' }))
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(4))
    expect(onSend.mock.calls[3]![0]).toMatchObject({ text: 'B', submissionId: secondSubmissionId })
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(textarea).toHaveValue('A')
  })

  it('auto-restores an attachment-only failed draft and clears it only when its own retry succeeds', async () => {
    const first = deferred()
    const onSend = vi.fn().mockImplementationOnce(() => first.promise).mockResolvedValue(undefined)
    const { container } = renderComposer(
      <ChatComposer onSend={onSend} onAttach={readyUpload} accept="image/*" maxFiles={1} />,
    )
    const user = userEvent.setup()
    const fileInput = screen.getByLabelText('添加附件')

    fireEvent.change(fileInput, {
      target: { files: [new File(['a'], 'A.png', { type: 'image/png' })] },
    })
    await waitFor(() => expect(screen.getByText('就绪')).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: '发送' }))

    await act(async () => {
      first.reject(new Error('网络失败'))
      await first.promise.catch(() => undefined)
    })
    await screen.findByRole('alert')
    expect(screen.getByText('A.png')).toBeInTheDocument()
    expect(container.querySelectorAll('.wii-chat-attachment')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: '恢复草稿' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '重试' }))
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.queryByText('A.png')).not.toBeInTheDocument())
    expect(container.querySelectorAll('.wii-chat-attachment')).toHaveLength(0)
  })
})
