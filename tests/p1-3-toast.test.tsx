import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button, Toast, UIProvider, useToast } from '@weimin96/wiui'

function ToastHarness({ onReady }: { onReady: (api: ReturnType<typeof useToast>) => void }) {
  const toast = useToast()
  return (
    <Button onClick={() => onReady(toast)}>
      触发
    </Button>
  )
}

describe('Toast', () => {
  it('merges 10 duplicate errors within 2 seconds into a single toast with count x10', () => {
    vi.useFakeTimers()
    try {
      let api!: ReturnType<typeof useToast>
      render(
        <UIProvider>
          <Toast.Provider>
            <ToastHarness onReady={t => { api = t }} />
          </Toast.Provider>
        </UIProvider>,
      )

      fireEvent.click(screen.getByRole('button', { name: '触发' }))
      act(() => {
        for (let i = 0; i < 10; i += 1) {
          api.show({
            dedupeKey: 'doc-1:409',
            title: '保存冲突',
            variant: 'danger',
          })
        }
      })

      expect(screen.getAllByRole('alert')).toHaveLength(1)
      expect(screen.getByTestId('toast-count')).toHaveTextContent('×10')
    } finally {
      vi.useRealTimers()
    }
  })

  it('pauses countdown when document becomes hidden and resumes remaining time on return', () => {
    vi.useFakeTimers()
    const originalDescriptor = Object.getOwnPropertyDescriptor(document, 'visibilityState')
    let visibility: DocumentVisibilityState = 'visible'
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visibility,
    })

    try {
      let api!: ReturnType<typeof useToast>
      render(
        <UIProvider>
          <Toast.Provider>
            <ToastHarness onReady={t => { api = t }} />
          </Toast.Provider>
        </UIProvider>,
      )

      fireEvent.click(screen.getByRole('button', { name: '触发' }))
      act(() => {
        api.show({ title: '已同步', duration: 5000 })
      })
      expect(screen.getByRole('status')).toHaveTextContent('已同步')

      act(() => {
        vi.advanceTimersByTime(2000)
      })
      expect(screen.getByRole('status')).toBeInTheDocument()

      // Switch tab to hidden for 10 seconds
      act(() => {
        visibility = 'hidden'
        document.dispatchEvent(new Event('visibilitychange'))
      })
      act(() => {
        vi.advanceTimersByTime(10000)
      })
      expect(screen.getByRole('status')).toBeInTheDocument()

      // Return to tab: 3 seconds should remain
      act(() => {
        visibility = 'visible'
        document.dispatchEvent(new Event('visibilitychange'))
      })
      act(() => {
        vi.advanceTimersByTime(2900)
      })
      expect(screen.getByRole('status')).toBeInTheDocument()

      act(() => {
        vi.advanceTimersByTime(150)
      })
      expect(screen.queryByRole('status')).toBeNull()
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(document, 'visibilityState', originalDescriptor)
      }
      vi.useRealTimers()
    }
  })

  it('updates async task by id, supports retry action, and ignores late updates after dismiss', () => {
    const onRetry = vi.fn()
    let api!: ReturnType<typeof useToast>
    render(
      <UIProvider>
        <Toast.Provider>
          <ToastHarness onReady={t => { api = t }} />
        </Toast.Provider>
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: '触发' }))
    act(() => {
      api.show({ taskId: 'sync-1', title: '正在同步…', variant: 'loading' })
    })
    expect(screen.getByRole('status')).toHaveTextContent('正在同步…')

    act(() => {
      api.update('sync-1', {
        title: '同步失败',
        variant: 'danger',
        persistent: true,
        action: { label: '重试', onClick: onRetry },
      })
    })
    expect(screen.getByRole('alert')).toHaveTextContent('同步失败')
    fireEvent.click(screen.getByRole('button', { name: '重试' }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: '关闭通知' }))
    expect(screen.queryByRole('alert')).toBeNull()

    // Late update must not resurrect dismissed task
    let resurrected = true
    act(() => {
      resurrected = api.update('sync-1', { title: '迟到成功', variant: 'success' })
    })
    expect(resurrected).toBe(false)
    expect(screen.queryByText('迟到成功')).toBeNull()
  })
})
