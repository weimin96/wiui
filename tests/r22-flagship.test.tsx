import { useRef, useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  AdaptiveActionBar,
  AdaptivePanel,
  Button,
  DropdownMenu,
  FloatingInspector,
  Inspector,
  MagneticWorkspace,
  Tabs,
  TaskNotifications,
  Toast,
  UIProvider,
  useToast,
  useTaskNotifications,
} from '../packages/ui/src/index.js'

function installResizeObserverMock(widths: (el: Element) => number | undefined) {
  const originalRO = globalThis.ResizeObserver
  const originalRect = Element.prototype.getBoundingClientRect
  const callbacks = new Set<ResizeObserverCallback>()
  class MockRO {
    private cb: ResizeObserverCallback
    constructor(cb: ResizeObserverCallback) {
      this.cb = cb
    }
    observe(el: Element) {
      callbacks.add(this.cb)
      this.cb([{ target: el } as ResizeObserverEntry], this as unknown as ResizeObserver)
    }
    unobserve() {}
    disconnect() {
      callbacks.delete(this.cb)
    }
  }
  globalThis.ResizeObserver = MockRO as unknown as typeof ResizeObserver
  Element.prototype.getBoundingClientRect = function () {
    const width = widths(this)
    if (typeof width === 'number') {
      return { width, height: 40, top: 0, left: 0, right: width, bottom: 40, x: 0, y: 0, toJSON() {} }
    }
    return originalRect.call(this)
  }
  return {
    notify() {
      for (const cb of callbacks) cb([], {} as ResizeObserver)
    },
    restore() {
      globalThis.ResizeObserver = originalRO
      Element.prototype.getBoundingClientRect = originalRect
    },
  }
}

describe('R22 flagship components', () => {
  it('Toast supports left/right swipe with velocity threshold and exit dismissal', () => {
    vi.useFakeTimers()
    try {
      function Harness() {
        const toast = useToast()
        return (
          <button
            type="button"
            onClick={() => toast.show({ title: '可拖动通知', persistent: true })}
          >
            显示
          </button>
        )
      }
      render(
        <UIProvider>
          <Toast.Provider>
            <Harness />
          </Toast.Provider>
        </UIProvider>,
      )
      fireEvent.click(screen.getByRole('button', { name: '显示' }))
      const card = screen.getByRole('status')
      fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 240, clientY: 20 })
      fireEvent.pointerMove(card, { pointerId: 1, clientX: 200, clientY: 20 })
      act(() => {
        vi.advanceTimersByTime(200)
      })
      fireEvent.pointerUp(card, { pointerId: 1, clientX: 200, clientY: 20 })
      // Below threshold: snaps back, remains visible.
      expect(screen.getByRole('status')).toHaveStyle({ transform: 'none' })
      fireEvent.pointerDown(card, { pointerId: 2, button: 0, clientX: 240, clientY: 20 })
      fireEvent.pointerMove(card, { pointerId: 2, clientX: 130, clientY: 20 })
      fireEvent.pointerUp(card, { pointerId: 2, clientX: 130, clientY: 20 })
      act(() => {
        vi.advanceTimersByTime(220)
      })
      expect(screen.queryByRole('status')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('Tabs dynamically measures the active tab geometry for the indicator', async () => {
    const originalRect = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = function () {
      const tabValue = this.getAttribute('data-tab-value')
      const rectByValue: Record<string, [number, number]> = {
        overview: [100, 70],
        events: [180, 84],
        settings: [272, 96],
      }
      if (this.hasAttribute('data-wii-tabs-list')) {
        return { left: 100, top: 50, width: 320, height: 40, right: 420, bottom: 90, x: 100, y: 50, toJSON() {} }
      }
      if (tabValue && rectByValue[tabValue]) {
        const [left, width] = rectByValue[tabValue]!
        return { left, top: 50, width, height: 40, right: left + width, bottom: 90, x: left, y: 50, toJSON() {} }
      }
      return originalRect.call(this)
    }
    try {
      render(
        <UIProvider>
          <Tabs.Root defaultValue="overview">
            <Tabs.List aria-label="动态标签">
              <Tabs.Trigger value="overview">概览</Tabs.Trigger>
              <Tabs.Trigger value="events">事件</Tabs.Trigger>
              <Tabs.Trigger value="settings">设置</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="overview">概览</Tabs.Content>
            <Tabs.Content value="events">事件</Tabs.Content>
            <Tabs.Content value="settings">设置</Tabs.Content>
          </Tabs.Root>
        </UIProvider>,
      )
      const indicator = document.querySelector('[data-wii-tabs-indicator]') as HTMLElement
      await waitFor(() => expect(indicator.style.width).toBe('70px'))
      fireEvent.click(screen.getByRole('tab', { name: '设置' }))
      await waitFor(() => {
        expect(indicator.style.transform).toBe('translate3d(172px, 0px, 0px)')
        expect(indicator.style.width).toBe('96px')
      })
    } finally {
      Element.prototype.getBoundingClientRect = originalRect
    }
  })

  it('DropdownMenu switches between sibling hover submenus without closing the root menu', async () => {
    render(
      <UIProvider>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <Button>更多</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Sub>
              <DropdownMenu.SubTrigger>导出</DropdownMenu.SubTrigger>
              <DropdownMenu.SubContent>
                <DropdownMenu.Item>CSV 文件</DropdownMenu.Item>
              </DropdownMenu.SubContent>
            </DropdownMenu.Sub>
            <DropdownMenu.Sub>
              <DropdownMenu.SubTrigger>发送</DropdownMenu.SubTrigger>
              <DropdownMenu.SubContent>
                <DropdownMenu.Item>工作区</DropdownMenu.Item>
              </DropdownMenu.SubContent>
            </DropdownMenu.Sub>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </UIProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: '更多' }))
    const exportTrigger = screen.getByRole('menuitem', { name: '导出' })
    const sendTrigger = screen.getByRole('menuitem', { name: '发送' })
    fireEvent.pointerEnter(exportTrigger)
    expect(await screen.findByRole('menuitem', { name: 'CSV 文件' })).toBeInTheDocument()
    fireEvent.pointerEnter(sendTrigger)
    expect(await screen.findByRole('menuitem', { name: '工作区' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'CSV 文件' })).toBeNull())
    expect(screen.getAllByRole('menu').length).toBeGreaterThanOrEqual(1)
  })

  it('DropdownMenu opens submenu from keyboard, keeps parent on first Escape, restores focus', async () => {
    const user = userEvent.setup()
    const onExport = vi.fn()
    render(
      <UIProvider>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <Button>导出</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item>复制链接</DropdownMenu.Item>
            <DropdownMenu.Sub>
              <DropdownMenu.SubTrigger>导出为</DropdownMenu.SubTrigger>
              <DropdownMenu.SubContent>
                <DropdownMenu.Item onSelect={onExport}>CSV 文件</DropdownMenu.Item>
                <DropdownMenu.Item>JSON 文件</DropdownMenu.Item>
              </DropdownMenu.SubContent>
            </DropdownMenu.Sub>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </UIProvider>,
    )
    const trigger = screen.getByRole('button', { name: '导出' })
    await user.click(trigger)
    const subTrigger = screen.getByRole('menuitem', { name: '导出为' })
    subTrigger.focus()
    fireEvent.keyDown(subTrigger, { key: 'ArrowRight' })
    await screen.findByRole('menuitem', { name: 'CSV 文件' })
    expect(screen.getByRole('menu', { name: '导出为' })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'CSV 文件' })).toBeNull())
    expect(screen.getByRole('menuitem', { name: '导出为' })).toBeInTheDocument()
    expect(subTrigger).toHaveFocus()

    fireEvent.keyDown(subTrigger, { key: 'ArrowRight' })
    const csvAgain = await screen.findByRole('menuitem', { name: 'CSV 文件' })
    await user.click(csvAgain)
    expect(onExport).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('FloatingInspector docks, persists the side, and floats again', async () => {
    localStorage.clear()
    const user = userEvent.setup()
    const { unmount } = render(
      <UIProvider>
        <div style={{ position: 'relative', width: 800, height: 500 }}>
          <FloatingInspector title="节点属性" boundsRef={{ current: null }} storageKey="test-fi">
            <Inspector.Section title="基础">
              <Inspector.Row label="名称">
                <span>节点 A</span>
              </Inspector.Row>
            </Inspector.Section>
          </FloatingInspector>
        </div>
      </UIProvider>,
    )
    expect(screen.getByRole('region', { name: '节点属性' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '停靠' }))
    expect(screen.getByRole('complementary', { name: '节点属性' })).toHaveAttribute('data-docked', 'right')
    await user.click(screen.getByRole('button', { name: '浮动' }))
    expect(screen.getByRole('region', { name: '节点属性' })).toBeInTheDocument()
    unmount()
  })

  it('MagneticWorkspace docks a floating panel and restores it to floating', async () => {
    localStorage.clear()
    const user = userEvent.setup()
    render(
      <UIProvider>
        <MagneticWorkspace
          storageKey="test-mw"
          header={<div>操作栏</div>}
          panels={[
            {
              id: 'layers',
              title: '图层面板',
              content: <div>图层内容</div>,
              defaultRect: { x: 10, y: 10, width: 240, height: 160 },
            },
          ]}
        >
          <div>主画布</div>
        </MagneticWorkspace>
      </UIProvider>,
    )
    expect(screen.getByRole('region', { name: '图层面板' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '停靠' }))
    const docked = screen.getByRole('complementary', { name: '图层面板' })
    expect(docked).toHaveAttribute('data-side', 'right')
    expect(screen.queryByRole('region', { name: '图层面板' })).toBeNull()
    await user.click(screen.getByRole('button', { name: '浮动' }))
    expect(screen.getByRole('region', { name: '图层面板' })).toBeInTheDocument()
  })

  it('AdaptiveActionBar preserves primary actions and moves secondary actions into overflow menu', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    const onDelete = vi.fn()
    const mock = installResizeObserverMock(el =>
      el.classList.contains('wii-adaptive-toolbar-wrap') ? 220 : undefined,
    )
    try {
      render(
        <UIProvider>
          <AdaptiveActionBar
            aria-label="文档操作栏"
            actions={[
              { id: 'save', label: '保存', priority: 'primary', onSelect: onSave },
              { id: 'export', label: '导出', onSelect: () => undefined },
              { id: 'share', label: '分享', onSelect: () => undefined },
              { id: 'delete', label: '删除', danger: true, onSelect: onDelete },
            ]}
          />
        </UIProvider>,
      )
      const toolbar = screen.getByRole('toolbar', { name: '文档操作栏' })
      await user.click(screen.getByRole('button', { name: '保存' }))
      expect(onSave).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('button', { name: '删除' })).toBeNull()
      await user.click(toolbar.querySelector('[aria-label="更多"]') as HTMLElement)
      await user.click(screen.getByRole('menuitem', { name: '删除' }))
      expect(onDelete).toHaveBeenCalledTimes(1)
    } finally {
      mock.restore()
    }
  })

  it('TaskNotifications retries failures and restores interrupted tasks after remount', async () => {
    localStorage.clear()
    const user = userEvent.setup()
    let resolvePending: () => void = () => undefined
    const pending = new Promise<void>(resolve => {
      resolvePending = () => resolve()
    })
    function Harness({ mode }: { mode: 'start' | 'idle' }) {
      const api = useTaskNotifications()
      return (
        <Button
          onClick={() => {
            if (mode !== 'start') return
            api.start({
              id: 'publish-1',
              title: '发布配置',
              run: async ctx => {
                ctx.progress(40, '上传配置')
                await pending
              },
            })
          }}
        >
          启动发布
        </Button>
      )
    }
    const { unmount } = render(
      <UIProvider>
        <TaskNotifications.Provider storageKey="test-tasks" successDuration={0}>
          <Harness mode="start" />
        </TaskNotifications.Provider>
      </UIProvider>,
    )
    await user.click(screen.getByRole('button', { name: '启动发布' }))
    expect(await screen.findByRole('status', { name: '发布配置' })).toHaveTextContent('40%')
    expect(typeof resolvePending).toBe('function')
    unmount()

    const onResume = vi.fn(() => Promise.resolve())
    render(
      <UIProvider>
        <TaskNotifications.Provider storageKey="test-tasks" successDuration={0} onResume={onResume}>
          <Harness mode="idle" />
        </TaskNotifications.Provider>
      </UIProvider>,
    )
    const restored = screen.getByRole('alert', { name: '发布配置' })
    expect(restored).toHaveTextContent('已中断')
    await user.click(screen.getByRole('button', { name: '继续' }))
    await waitFor(() => expect(onResume).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('status', { name: '发布配置' })).toHaveTextContent('已完成')
    expect(localStorage.getItem('test-tasks')).toContain('"tasks":[]')
  })

  it('TaskNotifications lets a failed task retry into success', async () => {
    const user = userEvent.setup()
    let attempts = 0
    function Harness() {
      const api = useTaskNotifications()
      return (
        <Button
          onClick={() =>
            api.start({
              id: 'sync-1',
              title: '同步索引',
              run: async () => {
                attempts += 1
                if (attempts === 1) throw new Error('远端超时')
              },
            })
          }
        >
          同步
        </Button>
      )
    }
    render(
      <UIProvider>
        <TaskNotifications.Provider successDuration={0}>
          <Harness />
        </TaskNotifications.Provider>
      </UIProvider>,
    )
    await user.click(screen.getByRole('button', { name: '同步' }))
    expect(await screen.findByRole('alert', { name: '同步索引' })).toHaveTextContent('远端超时')
    await user.click(screen.getByRole('button', { name: '重试' }))
    expect(await screen.findByRole('status', { name: '同步索引' })).toBeInTheDocument()
  })

  it('AdaptivePanel converts inline panel into modal sheet and preserves input state', async () => {
    let panelWidth = 820
    const mock = installResizeObserverMock(el =>
      el.classList.contains('wii-adaptive-bounds') ? panelWidth : undefined,
    )
    function Harness() {
      const boundsRef = useRef<HTMLDivElement | null>(null)
      const [open, setOpen] = useState(false)
      return (
        <div>
          <div ref={boundsRef} className="wii-adaptive-bounds" style={{ width: panelWidth }} />
          <button type="button" onClick={() => setOpen(true)}>
            打开属性
          </button>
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
    try {
      const user = userEvent.setup()
      render(
        <UIProvider>
          <Harness />
        </UIProvider>,
      )
      const trigger = screen.getByRole('button', { name: '打开属性' })
      await user.click(trigger)
      const panel = await screen.findByRole('complementary', { name: '属性面板' })
      expect(panel).toHaveAttribute('data-mode', 'inline')
      const input = screen.getByRole('textbox', { name: '备注' })
      await user.type(input, '保留草稿')
      act(() => {
        panelWidth = 420
        mock.notify()
      })
      const dialog = await screen.findByRole('dialog', { name: '属性面板' })
      expect(dialog).toHaveAttribute('data-mode', 'overlay')
      expect(dialog).toHaveAttribute('data-placement', 'bottom')
      expect(screen.getByRole('textbox', { name: '备注' })).toHaveValue('保留草稿')
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('dialog', { name: '属性面板' })).toBeNull()
      expect(trigger).toHaveFocus()
    } finally {
      mock.restore()
    }
  })
})
