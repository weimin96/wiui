import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Avatar, CopyButton, KeyValue, UIProvider } from '@weimin96/wiui'

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
const originalExecCommand = Object.getOwnPropertyDescriptor(document, 'execCommand')

function clipboard(value: unknown) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value })
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

afterEach(() => {
  if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard)
  else Reflect.deleteProperty(navigator, 'clipboard')
  if (originalExecCommand) Object.defineProperty(document, 'execCommand', originalExecCommand)
  else Reflect.deleteProperty(document, 'execCommand')
  vi.restoreAllMocks()
})

describe('shared clipboard copy lifecycle', () => {
  it('loads a raw value only on explicit click, blocks duplicate work, and marks success only after the host writer receipt', async () => {
    const raw = deferred<string>()
    const receipt = deferred<void>()
    const generator = vi.fn(() => raw.promise)
    const writer = vi.fn(() => receipt.promise)
    const onCopy = vi.fn()
    const browserWriter = vi.fn()
    clipboard({ writeText: browserWriter })
    render(<UIProvider><CopyButton value={generator} writer={writer} onCopy={onCopy} label="复制组合信息" /></UIProvider>)
    const button = screen.getByRole('button', { name: '复制组合信息' })
    expect(generator).not.toHaveBeenCalled()
    fireEvent.click(button)
    fireEvent.click(button)
    expect(generator).toHaveBeenCalledOnce()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveAttribute('data-pending')
    expect(writer).not.toHaveBeenCalled()
    expect(screen.queryByText('raw-id/raw-code')).toBeNull()
    await act(async () => raw.resolve('raw-id/raw-code'))
    expect(writer).toHaveBeenCalledExactlyOnceWith('raw-id/raw-code', undefined)
    expect(browserWriter).not.toHaveBeenCalled()
    expect(onCopy).not.toHaveBeenCalled()
    expect(button).toHaveAttribute('data-state', 'idle')
    await act(async () => receipt.resolve())
    expect(button).toHaveAttribute('data-state', 'copied')
    expect(button).not.toHaveAttribute('data-pending')
    expect(button).not.toHaveAttribute('aria-busy', 'true')
    expect(onCopy).toHaveBeenCalledExactlyOnceWith('raw-id/raw-code')
    expect(screen.queryByText('raw-id/raw-code')).toBeNull()
  })

  it('does not write or emit a callback if the explicit async value owner unmounts before resolution', async () => {
    const raw = deferred<string>()
    const writer = vi.fn()
    const onCopy = vi.fn()
    const onError = vi.fn()
    const { unmount } = render(<CopyButton value={() => raw.promise} writer={writer} onCopy={onCopy} onError={onError} />)
    fireEvent.click(screen.getByRole('button', { name: '复制' }))
    unmount()
    await act(async () => raw.resolve('must-not-copy'))
    expect(writer).not.toHaveBeenCalled()
    expect(onCopy).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })

  it('a custom host writer rejection is a real failure and does not fall back to another clipboard', async () => {
    const browserWriter = vi.fn()
    clipboard({ writeText: browserWriter })
    const cause = new Error('host denied')
    const onError = vi.fn()
    const onCopy = vi.fn()
    render(<CopyButton value="raw" writer={async () => { throw cause }} onError={onError} onCopy={onCopy} />)
    fireEvent.click(screen.getByRole('button', { name: '复制' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '复制失败' })).toBeInTheDocument())
    expect(onError).toHaveBeenCalledExactlyOnceWith(cause)
    expect(onCopy).not.toHaveBeenCalled()
    expect(browserWriter).not.toHaveBeenCalled()
  })

  it('removes the temporary fallback field even if text selection throws', async () => {
    clipboard(undefined)
    vi.spyOn(HTMLTextAreaElement.prototype, 'select').mockImplementation(() => { throw new Error('selection denied') })
    const onError = vi.fn()
    render(<CopyButton value="copy-only-source" onError={onError} />)
    fireEvent.click(screen.getByRole('button', { name: '复制' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '复制失败' })).toBeInTheDocument())
    expect(onError).toHaveBeenCalledOnce()
    expect(document.querySelector('textarea')).toBeNull()
    expect(document.body.textContent).not.toContain('copy-only-source')
  })

  it('KeyValue gives the shared real copy-failure receipt when no clipboard is available', async () => {
    clipboard(undefined)
    Object.defineProperty(document, 'execCommand', { configurable: true, value: vi.fn(() => false) })
    render(<KeyValue items={[{ key: 'id', label: '标识', value: '123 456', copyText: '123456' }]} />)
    fireEvent.click(screen.getByRole('button', { name: '复制 id' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '复制失败' })).toBeInTheDocument())
    expect(screen.getByRole('status')).toHaveTextContent('复制失败')
    expect(screen.queryByText('✓')).toBeNull()
    expect(screen.queryByText('123456')).toBeNull()
  })

  it('KeyValue copies explicitly supplied raw text rather than display formatting', async () => {
    const writeText = vi.fn(async () => {})
    clipboard({ writeText })
    render(<KeyValue items={[{ key: 'id', label: '标识', value: '123 456', mono: true, copyText: '123456' }]} />)
    expect(writeText).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '复制 id' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument())
    expect(writeText).toHaveBeenCalledExactlyOnceWith('123456')
    expect(screen.getByRole('status')).toHaveTextContent('已复制到剪贴板')
    expect(screen.queryByText('123456')).toBeNull()
  })
})

it('Avatar icon fallback can be decorative beside an existing text label', () => {
  const glyph = <svg aria-hidden="true" data-testid="glyph"><circle cx="5" cy="5" r="4" /></svg>
  const { container } = render(<UIProvider>
    <Avatar alt="Workstation" fallback={glyph} decorative shape="rounded" />
    <span>Workstation</span>
    <Avatar alt="Backup" fallback={glyph} shape="rounded" />
  </UIProvider>)
  const decorative = container.querySelector('[data-wii-avatar][aria-hidden="true"]')
  expect(decorative).toHaveAttribute('data-shape', 'rounded')
  expect(decorative).not.toHaveAttribute('aria-label')
  expect(decorative).not.toHaveAttribute('role')
  expect(screen.queryByRole('img', { name: 'Workstation' })).toBeNull()
  expect(screen.getByRole('img', { name: 'Backup' })).toBeInTheDocument()
})
