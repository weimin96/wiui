import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  AsyncButton,
  FloatingWindow,
  Toast,
  UIProvider,
  useToast,
} from '../packages/ui/src/index.js'

describe('R5.3 AsyncButton, Toast stacking & FloatingWindow multi-window / docking', () => {
  it('AsyncButton prevents double execution, shows brief success, and supports retry after error', async () => {
    const user = userEvent.setup()
    let resolveRun!: () => void
    const run = vi.fn(
      () =>
        new Promise<void>(res => {
          resolveRun = res
        }),
    )

    render(
      <UIProvider>
        <AsyncButton
          action={run}
          pendingLabel="保存中"
          successLabel="已保存"
          retryLabel="重试保存"
          successDuration={200}
        >
          保存文档
        </AsyncButton>
      </UIProvider>,
    )

    const btn = screen.getByRole('button', { name: '保存文档' })
    // Rapid double click triggers action only once
    await user.click(btn)
    await user.click(btn)
    expect(run).toHaveBeenCalledTimes(1)
    expect(btn).toHaveAttribute('data-async-state', 'pending')
    expect(btn).toHaveTextContent('保存中')

    await act(async () => {
      resolveRun()
    })
    expect(btn).toHaveAttribute('data-async-state', 'success')
    expect(btn).toHaveTextContent('已保存')

    // Error -> retry path
    const failing = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(undefined)

    render(
      <UIProvider>
        <AsyncButton action={failing} retryLabel="点击重试" successLabel="重试成功">
          提交任务
        </AsyncButton>
      </UIProvider>,
    )

    const failBtn = screen.getByRole('button', { name: '提交任务' })
    await user.click(failBtn)
    expect(failBtn).toHaveAttribute('data-async-state', 'error')
    expect(failBtn).toHaveTextContent('点击重试')

    await user.click(failBtn)
    expect(failing).toHaveBeenCalledTimes(2)
    expect(failBtn).toHaveAttribute('data-async-state', 'success')
    expect(failBtn).toHaveTextContent('重试成功')
  })

  it('Toast.Provider supports stacked mode that expands on hover/focus', async () => {
    const user = userEvent.setup()

    function Trigger() {
      const toast = useToast()
      return (
        <button
          type="button"
          onClick={() => {
            toast.show({ title: '任务 1 完成', persistent: true })
            toast.show({ title: '任务 2 完成', persistent: true })
          }}
        >
          批量触发
        </button>
      )
    }

    render(
      <UIProvider>
        <Toast.Provider stacked>
          <Trigger />
        </Toast.Provider>
      </UIProvider>,
    )

    await user.click(screen.getByRole('button', { name: '批量触发' }))
    const viewport = document.querySelector('[data-wii-toast-viewport]') as HTMLElement
    expect(viewport).toHaveAttribute('data-stacked', '')
    expect(viewport).toHaveAttribute('data-expanded', 'false')

    fireEvent.pointerEnter(viewport)
    expect(viewport).toHaveAttribute('data-expanded', 'true')

    fireEvent.pointerLeave(viewport)
    expect(viewport).toHaveAttribute('data-expanded', 'false')
  })

  it('FloatingWindow manages multi-window z-order activation and provides click-equivalent docking', async () => {
    const user = userEvent.setup()
    const onDock = vi.fn()

    render(
      <UIProvider>
        <FloatingWindow id="win-a" title="窗口 A" defaultRect={{ x: 10, y: 10, width: 240, height: 160 }} onDock={onDock}>
          <div>内容 A</div>
        </FloatingWindow>
        <FloatingWindow id="win-b" title="窗口 B" defaultRect={{ x: 40, y: 40, width: 240, height: 160 }}>
          <div>内容 B</div>
        </FloatingWindow>
      </UIProvider>,
    )

    const winA = screen.getByRole('region', { name: '窗口 A' })
    const winB = screen.getByRole('region', { name: '窗口 B' })

    // win-b mounted second -> initially on top
    expect(winB).toHaveAttribute('data-active', 'true')
    expect(winA).toHaveAttribute('data-active', 'false')

    // Clicking win-a brings it to front
    fireEvent.pointerDown(winA)
    expect(winA).toHaveAttribute('data-active', 'true')
    expect(winB).toHaveAttribute('data-active', 'false')
    expect(Number(winA.style.zIndex)).toBeGreaterThan(Number(winB.style.zIndex))

    // Keyboard/click equivalent dock action
    await user.click(screen.getByRole('button', { name: '停靠' }))
    expect(onDock).toHaveBeenCalledWith('right')
  })
})
