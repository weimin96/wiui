import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import {
  FloatingWindow,
  Toast,
  TreeSelect,
  UIProvider,
  createAIStore,
  reduceAIEvent,
  useToast,
  type AIEvent,
} from '../packages/ui/src/index.js'

describe('R17 third-review regression locks', () => {
  it('R17.1: AIStoreState.seenEvents is a true native Set compatible with values() and structuredClone()', () => {
    const ev: AIEvent = {
      type: 'message.delta',
      sessionId: 's',
      eventId: '1',
      messageId: 'm1',
      seq: 1,
      chunk: 'x',
    }
    const s1 = reduceAIEvent(createAIStore('s'), ev)
    expect(s1.seenEvents.size).toBe(1)
    expect([...s1.seenEvents.values()]).toEqual(['s:1'])

    const cloned = structuredClone(s1)
    expect(cloned.seenEvents.size).toBe(1)

    // Replaying the same event on cloned state must NOT duplicate content
    const replayed = reduceAIEvent(cloned, ev)
    expect(replayed.sessions.s!.messages[0]!.content).toBe('x')
  })

  it('R17.3: TreeSelect ignores Enter during IME composition (isComposing / keyCode 229)', () => {
    const onSelect = vi.fn()
    render(
      <UIProvider>
        <TreeSelect
          aria-label="目录"
          nodes={[
            { id: 'n1', label: '节点1' },
            { id: 'n2', label: '节点2' },
          ]}
          onValueChange={onSelect}
        />
      </UIProvider>,
    )

    const trigger = screen.getByRole('combobox', { name: '目录' })
    fireEvent.click(trigger)
    const search = screen.getByRole('searchbox', { name: '筛选 目录' })

    fireEvent.compositionStart(search)
    fireEvent.keyDown(search, { key: 'Enter', keyCode: 229 })
    expect(onSelect).not.toHaveBeenCalled()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    fireEvent.compositionEnd(search)
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith('n1')
  })

  it('R17.5: Toast queued off-screen beyond maxVisible does not expire before becoming visible', () => {
    vi.useFakeTimers()
    try {
      let ctrl!: ReturnType<typeof useToast>
      function Harness() {
        ctrl = useToast()
        return null
      }
      render(
        <UIProvider>
          <Toast.Provider maxVisible={2}>
            <Harness />
          </Toast.Provider>
        </UIProvider>,
      )

      act(() => {
        ctrl.show({ id: 'important', title: '重要通知', duration: 600 })
        ctrl.show({ id: 'p1', title: '持久 1', persistent: true })
        ctrl.show({ id: 'p2', title: '持久 2', persistent: true })
      })

      // 'important' is pushed off-screen by p1 & p2 (maxVisible = 2)
      expect(screen.queryByText('重要通知')).not.toBeInTheDocument()

      // Advance well past 600ms while 'important' is off-screen
      act(() => {
        vi.advanceTimersByTime(1500)
      })

      // Dismiss p2 -> 'important' enters visible window and MUST still be alive!
      act(() => {
        ctrl.dismiss('p2')
      })
      expect(screen.getByText('重要通知')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('R17.7: FloatingWindow ignores right-click (button === 2) drag on header', () => {
    const onCommit = vi.fn()
    render(
      <UIProvider>
        <FloatingWindow
          id="right-click-win"
          title="右键测试浮窗"
          defaultRect={{ x: 50, y: 50, width: 240, height: 160 }}
          onLayoutCommit={onCommit}
        >
          内容
        </FloatingWindow>
      </UIProvider>,
    )

    const header = screen.getByRole('region', { name: '右键测试浮窗 标题栏（方向键移动）' })
    fireEvent.pointerDown(header, { pointerId: 1, pointerType: 'mouse', button: 2, isPrimary: true, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(header, { pointerId: 1, pointerType: 'mouse', clientX: 160, clientY: 160 })
    fireEvent.pointerUp(header, { pointerId: 1, pointerType: 'mouse', clientX: 160, clientY: 160 })

    expect(onCommit).not.toHaveBeenCalled()
    const win = screen.getByRole('region', { name: '右键测试浮窗' })
    expect(win.style.left).toBe('50px')
    expect(win.style.top).toBe('50px')
  })
})
