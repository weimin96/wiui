import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SplitPanel, UIProvider } from '@weimin96/wiui'

describe('SplitPanel (experimental)', () => {
  it('resizes via keyboard, persists across remount, and resets via double click or ResetButton', () => {
    const key = 'wii-test-split-key'
    window.localStorage.removeItem(key)
    const onCommit = vi.fn()

    const { unmount } = render(
      <UIProvider>
        <SplitPanel.Group storageKey={key} onLayoutCommit={onCommit}>
          <SplitPanel.Pane id="left" label="列表" defaultSize={35} minSize={120}>
            左侧
          </SplitPanel.Pane>
          <SplitPanel.Handle before="left" after="right" />
          <SplitPanel.Pane id="right" label="详情" defaultSize={65} minSize={160}>
            右侧
            <SplitPanel.ResetButton />
          </SplitPanel.Pane>
        </SplitPanel.Group>
      </UIProvider>,
    )

    const handle = screen.getByRole('separator', { name: '调整分栏尺寸' })
    const initialVal = Number(handle.getAttribute('aria-valuenow'))
    expect(initialVal).toBe(35)

    handle.focus()
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    fireEvent.keyDown(handle, { key: 'ArrowRight' })

    const resizedVal = Number(handle.getAttribute('aria-valuenow'))
    expect(resizedVal).toBeGreaterThan(initialVal)
    expect(onCommit).toHaveBeenCalledTimes(2)

    // Remount recovers persisted size
    unmount()
    render(
      <UIProvider>
        <SplitPanel.Group storageKey={key}>
          <SplitPanel.Pane id="left" label="列表" defaultSize={35} minSize={120}>
            左侧
          </SplitPanel.Pane>
          <SplitPanel.Handle before="left" after="right" />
          <SplitPanel.Pane id="right" label="详情" defaultSize={65} minSize={160}>
            右侧
            <SplitPanel.ResetButton />
          </SplitPanel.Pane>
        </SplitPanel.Group>
      </UIProvider>,
    )

    const recoveredHandle = screen.getByRole('separator', { name: '调整分栏尺寸' })
    expect(Number(recoveredHandle.getAttribute('aria-valuenow'))).toBe(resizedVal)

    // Reset button restores default
    fireEvent.click(screen.getByRole('button', { name: '复位分栏' }))
    expect(Number(recoveredHandle.getAttribute('aria-valuenow'))).toBe(35)
    window.localStorage.removeItem(key)
  })

  it('emits onLayoutCommit only once after 100 drag frames and cancels cleanly on Escape', () => {
    const onCommit = vi.fn()
    render(
      <UIProvider>
        <SplitPanel.Group onLayoutCommit={onCommit}>
          <SplitPanel.Pane id="left" defaultSize={40} minSize={100}>
            左
          </SplitPanel.Pane>
          <SplitPanel.Handle before="left" after="right" />
          <SplitPanel.Pane id="right" defaultSize={60} minSize={100}>
            右
          </SplitPanel.Pane>
        </SplitPanel.Group>
      </UIProvider>,
    )

    const handle = screen.getByRole('separator', { name: '调整分栏尺寸' })

    // Drag 100 frames then release -> exactly 1 commit
    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 200 })
    for (let i = 1; i <= 100; i += 1) {
      fireEvent.pointerMove(handle, { pointerId: 1, clientX: 200 + i })
    }
    expect(onCommit).toHaveBeenCalledTimes(0)
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 300 })
    expect(onCommit).toHaveBeenCalledTimes(1)

    const committedValue = Number(handle.getAttribute('aria-valuenow'))

    // Drag then press Escape -> restores previous value with 0 extra commits
    fireEvent.pointerDown(handle, { pointerId: 2, clientX: 300 })
    fireEvent.pointerMove(handle, { pointerId: 2, clientX: 380 })
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.pointerUp(handle, { pointerId: 2, clientX: 380 })

    expect(Number(handle.getAttribute('aria-valuenow'))).toBe(committedValue)
    expect(onCommit).toHaveBeenCalledTimes(1)
  })

  it('collapses and expands pane remembering previous size and recovers from invalid storage', () => {
    const key = 'wii-test-split-collapse'
    window.localStorage.setItem(key, JSON.stringify({ schemaVersion: 99, layout: { left: 'bad' } }))

    render(
      <UIProvider>
        <SplitPanel.Group storageKey={key}>
          <SplitPanel.Pane id="left" label="列表" defaultSize={30} minSize={120} collapsible>
            左侧
          </SplitPanel.Pane>
          <SplitPanel.Handle before="left" after="right" />
          <SplitPanel.Pane id="right" label="详情" defaultSize={70} minSize={160}>
            <SplitPanel.CollapseButton paneId="left" />
            右侧
          </SplitPanel.Pane>
        </SplitPanel.Group>
      </UIProvider>,
    )

    const handle = screen.getByRole('separator', { name: '调整分栏尺寸' })
    expect(Number(handle.getAttribute('aria-valuenow'))).toBe(30)

    handle.focus()
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    const adjusted = Number(handle.getAttribute('aria-valuenow'))
    expect(adjusted).toBeGreaterThan(30)

    const toggleBtn = screen.getByRole('button', { name: '折叠侧栏' })
    fireEvent.click(toggleBtn)
    expect(document.getElementById('wii-pane-left')).toHaveAttribute('hidden')

    fireEvent.click(screen.getByRole('button', { name: '展开侧栏' }))
    expect(document.getElementById('wii-pane-left')).not.toHaveAttribute('hidden')
    expect(Number(handle.getAttribute('aria-valuenow'))).toBe(adjusted)
    window.localStorage.removeItem(key)
  })
})
