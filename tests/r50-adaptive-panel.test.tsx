import { useLayoutEffect, useRef, useState } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdaptivePanel, UIProvider } from '../packages/ui/src/index.js'

function installResizeObserverMock(defaultWidth = 800) {
  const originalRO = globalThis.ResizeObserver
  const originalRect = Element.prototype.getBoundingClientRect
  const widths = new Map<Element, number>()
  const instances = new Set<{
    cb: ResizeObserverCallback
    targets: Set<Element>
  }>()

  class MockRO {
    private record: { cb: ResizeObserverCallback; targets: Set<Element> }

    constructor(cb: ResizeObserverCallback) {
      this.record = { cb, targets: new Set() }
      instances.add(this.record)
    }
    observe(el: Element) {
      this.record.targets.add(el)
      queueMicrotask(() => {
        if (this.record.targets.has(el)) {
          this.record.cb([{ target: el } as ResizeObserverEntry], this as unknown as ResizeObserver)
        }
      })
    }
    unobserve(el: Element) {
      this.record.targets.delete(el)
    }
    disconnect() {
      this.record.targets.clear()
      instances.delete(this.record)
    }
  }

  globalThis.ResizeObserver = MockRO as unknown as typeof ResizeObserver
  Element.prototype.getBoundingClientRect = function () {
    const width = widths.get(this) ?? defaultWidth
    return { width, height: 120, top: 0, left: 0, right: width, bottom: 120, x: 0, y: 0, toJSON() {} }
  }

  const flushObservers = (el?: Element) => {
    for (const record of [...instances]) {
      if (el && !record.targets.has(el)) continue
      record.cb(
        [...record.targets].filter(target => !el || target === el).map(target => ({ target }) as ResizeObserverEntry),
        {} as ResizeObserver,
      )
    }
  }

  return {
    setWidth(el: Element, width: number) {
      widths.set(el, width)
    },
    notify(el?: Element) {
      act(() => {
        flushObservers(el)
      })
    },
    observedTargets() {
      return [...instances].flatMap(record => [...record.targets])
    },
    restore() {
      for (const record of instances) record.targets.clear()
      instances.clear()
      globalThis.ResizeObserver = originalRO
      Element.prototype.getBoundingClientRect = originalRect
    },
  }
}

describe('R50 AdaptivePanel measurement and controlled state', () => {
  let mock: ReturnType<typeof installResizeObserverMock> | null = null

  afterEach(() => {
    mock?.restore()
    mock = null
  })

  it('observes the ancestor boundsRef attached after child layout effects, not the narrow host', async () => {
    mock = installResizeObserverMock(800)
    let boundsEl: HTMLDivElement | null = null

    function Harness() {
      const boundsRef = useRef<HTMLDivElement | null>(null)
      return (
        <div>
          <div
            ref={el => {
              boundsRef.current = el
              boundsEl = el
            }}
            data-testid="bounds"
            style={{ width: 800 }}
          >
            <AdaptivePanel title="属性面板" defaultOpen breakpoint={600} boundsRef={boundsRef}>
              <div>内容</div>
            </AdaptivePanel>
          </div>
        </div>
      )
    }

    render(
      <UIProvider>
        <Harness />
      </UIProvider>,
    )

    const host = document.querySelector('.wii-adaptive-panel-host') as HTMLElement
    const hostEl = host
    // Simulate the narrow host column being smaller than the breakpoint while bounds is wide.
    mock.setWidth(boundsEl!, 820)
    mock.setWidth(hostEl, 280)
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })

    await waitFor(() => {
      expect(host).toHaveAttribute('data-mode', 'inline')
      expect(screen.getByRole('complementary', { name: '属性面板' })).toBeInTheDocument()
    })
    await act(async () => {})
    expect(mock.observedTargets()).toContain(boundsEl)
    expect(mock.observedTargets()).not.toContain(hostEl)

    // Only notify the bounds element (as happens when a sibling panel collapses without window resize).
    act(() => {
      mock!.setWidth(boundsEl!, 460)
      mock!.notify(boundsEl!)
    })
    await waitFor(() => {
      expect(host).toHaveAttribute('data-mode', 'overlay')
      expect(screen.getByRole('dialog', { name: '属性面板' })).toBeInTheDocument()
    })

    act(() => {
      mock!.setWidth(boundsEl!, 900)
      mock!.notify(boundsEl!)
    })
    await waitFor(() => {
      expect(host).toHaveAttribute('data-mode', 'inline')
      expect(screen.getByRole('complementary', { name: '属性面板' })).toBeInTheDocument()
    })
  })

  it('updates mode via window resize and rebinds when a conditional boundsRef target changes', async () => {
    mock = installResizeObserverMock(800)
    let firstEl: HTMLDivElement | null = null
    let secondEl: HTMLDivElement | null = null

    function Harness() {
      const boundsRef = useRef<HTMLDivElement | null>(null)
      const [second, setSecond] = useState(false)
      useLayoutEffect(() => {
        // Sync ref to whichever conditional bounds element is currently mounted.
        boundsRef.current = (second ? secondEl : firstEl)
      })
      return (
        <div>
          <button type="button" onClick={() => setSecond(v => !v)}>切换边界元素</button>
          {second ? (
            <div key="b" ref={el => { secondEl = el; boundsRef.current = el }} data-testid="bounds-b" />
          ) : (
            <div key="a" ref={el => { firstEl = el; boundsRef.current = el }} data-testid="bounds-a" />
          )}
          <AdaptivePanel title="属性面板" open breakpoint={600} boundsRef={boundsRef}>
            <div>内容</div>
          </AdaptivePanel>
        </div>
      )
    }

    render(
      <UIProvider>
        <Harness />
      </UIProvider>,
    )

    const host = document.querySelector('.wii-adaptive-panel-host') as HTMLElement
    const a = screen.getByTestId('bounds-a')
    mock.setWidth(a, 760)
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    await waitFor(() => expect(host).toHaveAttribute('data-mode', 'inline'))

    // Window resize alone (even without RO delivery) must re-measure and flip mode.
    mock.setWidth(a, 500)
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    await waitFor(() => expect(host).toHaveAttribute('data-mode', 'overlay'))

    // Mounting a new bounds element in place of the old one rebinds observer to the new node.
    await userEvent.setup().click(screen.getByRole('button', { name: '切换边界元素' }))
    const b = screen.getByTestId('bounds-b')
    mock.setWidth(b, 840)
    await waitFor(() => {
      expect(mock!.observedTargets()).toContain(b)
      expect(mock!.observedTargets()).not.toContain(a)
    })
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    await waitFor(() => expect(host).toHaveAttribute('data-mode', 'inline'))

    act(() => {
      mock!.setWidth(b, 410)
      mock!.notify(b)
    })
    await waitFor(() => expect(host).toHaveAttribute('data-mode', 'overlay'))
  })

  it('preserves DOM input draft and focus across inline/overlay switches and handles open/close', async () => {
    mock = installResizeObserverMock(800)

    function Harness() {
      const boundsRef = useRef<HTMLDivElement | null>(null)
      const [open, setOpen] = useState(false)
      return (
        <div>
          <div ref={boundsRef} data-testid="bounds" />
          <button type="button" onClick={() => setOpen(true)}>打开面板</button>
          <AdaptivePanel
            title="属性面板"
            open={open}
            onOpenChange={next => setOpen(next)}
            boundsRef={boundsRef}
            breakpoint={600}
            footer={<button type="button">应用</button>}
          >
            <input aria-label="备注" defaultValue="" />
          </AdaptivePanel>
        </div>
      )
    }

    const user = userEvent.setup()
    render(
      <UIProvider>
        <Harness />
      </UIProvider>,
    )

    const trigger = screen.getByRole('button', { name: '打开面板' })
    const bounds = screen.getByTestId('bounds')
    mock.setWidth(bounds, 800)
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })

    await user.click(trigger)
    const input = await screen.findByRole('textbox', { name: '备注' })
    await user.type(input, '保留草稿')
    expect(input).toHaveValue('保留草稿')

    // inline -> overlay while open: same DOM node and draft preserved.
    act(() => {
      mock!.setWidth(bounds, 420)
      mock!.notify(bounds)
    })
    const dialog = await screen.findByRole('dialog', { name: '属性面板' })
    expect(screen.getByRole('textbox', { name: '备注' })).toBe(input)
    expect(input).toHaveValue('保留草稿')

    // overlay -> inline while open: same DOM node and focus preserved.
    input.focus()
    act(() => {
      mock!.setWidth(bounds, 760)
      mock!.notify(bounds)
    })
    await waitFor(() => {
      expect(screen.getByRole('complementary', { name: '属性面板' })).toBe(dialog)
    })
    expect(input).toHaveValue('保留草稿')
    expect(input).toHaveFocus()

    // Back to overlay and Escape closes uncontrolled-via-callback state, returning focus to trigger.
    act(() => {
      mock!.setWidth(bounds, 420)
      mock!.notify(bounds)
    })
    await screen.findByRole('dialog', { name: '属性面板' })
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: '属性面板' })).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('does not override controlled open when Escape or close is requested until prop changes', async () => {
    mock = installResizeObserverMock(420)
    const onOpenChange = vi.fn()
    const bounds = document.createElement('div')

    function Harness({ open }: { open: boolean }) {
      const boundsRef = useRef<HTMLElement | null>(null)
      useLayoutEffect(() => {
        boundsRef.current = bounds
        mock!.setWidth(bounds, 420)
        window.dispatchEvent(new Event('resize'))
      }, [])
      return (
        <AdaptivePanel title="受控面板" open={open} onOpenChange={onOpenChange} boundsRef={boundsRef} breakpoint={600}>
          <div>内容</div>
        </AdaptivePanel>
      )
    }

    const view = render(
      <UIProvider>
        <Harness open={true} />
      </UIProvider>,
    )
    act(() => {
      mock!.notify()
    })

    await screen.findByRole('dialog', { name: '受控面板' })
    await userEvent.setup().keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'escape' }))
    expect(screen.getByRole('dialog', { name: '受控面板' })).toBeInTheDocument()
    expect(document.querySelector('.wii-adaptive-panel-host')).toHaveAttribute('data-open', 'true')

    await userEvent.setup().click(screen.getByRole('button', { name: '关闭面板' }))
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'close' }))
    expect(screen.getByRole('dialog', { name: '受控面板' })).toBeInTheDocument()

    view.rerender(
      <UIProvider>
        <Harness open={false} />
      </UIProvider>,
    )
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: '受控面板' })).toBeNull()
    })
  })
})
