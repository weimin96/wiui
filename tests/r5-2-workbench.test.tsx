import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Combobox,
  Inspector,
  Slider,
  StatusBar,
  Toolbar,
  UIProvider,
  Workspace,
} from '../packages/ui/src/index.js'

describe('R5.2 Inspector, StatusBar, Workspace & Toolbar.Adaptive', () => {
  it('renders Inspector with collapsible sections and inline row errors', async () => {
    const user = userEvent.setup()
    render(
      <UIProvider>
        <Inspector.Root title="节点属性">
          <Inspector.Section title="基础配置" defaultOpen>
            <Inspector.Row label="并发数" error="不能超过 16">
              <Slider aria-label="并发数" min={1} max={16} defaultValue={4} />
            </Inspector.Row>
          </Inspector.Section>
          <Inspector.Section title="高级参数" defaultOpen={false}>
            <Inspector.Row label="超时">
              <span>30s</span>
            </Inspector.Row>
          </Inspector.Section>
        </Inspector.Root>
      </UIProvider>,
    )

    expect(screen.getByRole('complementary', { name: '节点属性' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('不能超过 16')
    expect(screen.queryByText('30s')).not.toBeInTheDocument()

    // Collapse first section, expand second section
    await user.click(screen.getByRole('button', { name: /基础配置/ }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /高级参数/ }))
    expect(screen.getByText('30s')).toBeInTheDocument()
  })

  it('composes Workspace with header, sidebar, main, inspector, and StatusBar', () => {
    render(
      <UIProvider>
        <Workspace
          header={<div>顶部工具栏</div>}
          sidebar={<nav>侧栏目录</nav>}
          inspector={
            <Inspector.Root title="属性检查器">
              <Inspector.Section title="模型">
                <Inspector.Row label="版本">
                  <Combobox
                    aria-label="模型版本"
                    options={[{ value: 'v2', label: 'Model v2' }]}
                    defaultValue="v2"
                  />
                </Inspector.Row>
              </Inspector.Section>
            </Inspector.Root>
          }
          statusBar={
            <StatusBar.Root>
              <StatusBar.Section>
                <StatusBar.Item>已就绪</StatusBar.Item>
              </StatusBar.Section>
              <StatusBar.Section align="end">
                <StatusBar.Item>UTF-8</StatusBar.Item>
              </StatusBar.Section>
            </StatusBar.Root>
          }
        >
          <div>主画布区域</div>
        </Workspace>
      </UIProvider>,
    )

    expect(screen.getByText('顶部工具栏')).toBeInTheDocument()
    expect(screen.getByText('侧栏目录')).toBeInTheDocument()
    expect(screen.getByText('主画布区域')).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: '属性检查器' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('已就绪')
    expect(screen.getByRole('status')).toHaveTextContent('UTF-8')
  })

  it('Toolbar.Adaptive preserves primary actions and overflows secondary actions into 更多 menu when narrow', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    const onExport = vi.fn()
    const onShare = vi.fn()
    const onDelete = vi.fn()

    // Mock ResizeObserver & container width = 220px (fits 2 slots: 1 primary + 1 overflow trigger)
    const origRO = globalThis.ResizeObserver
    const origRect = Element.prototype.getBoundingClientRect
    class MockRO {
      private cb: ResizeObserverCallback
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb
      }
      observe() {
        this.cb([], this as unknown as ResizeObserver)
      }
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = MockRO as unknown as typeof ResizeObserver
    Element.prototype.getBoundingClientRect = function () {
      if (this.classList?.contains('wii-adaptive-toolbar-wrap')) {
        return { width: 220, height: 40, top: 0, left: 0, right: 220, bottom: 40, x: 0, y: 0, toJSON() {} }
      }
      return origRect.call(this)
    }

    try {
      render(
        <UIProvider>
          <Toolbar.Adaptive
            aria-label="文档操作栏"
            actions={[
              { id: 'save', label: '保存', priority: 'primary', onSelect: onSave },
              { id: 'export', label: '导出', onSelect: onExport },
              { id: 'share', label: '分享', onSelect: onShare },
              { id: 'delete', label: '删除', danger: true, onSelect: onDelete },
            ]}
          />
        </UIProvider>,
      )

      // Primary action stays visible
      const saveBtn = screen.getByRole('button', { name: '保存' })
      expect(saveBtn).toBeInTheDocument()
      await user.click(saveBtn)
      expect(onSave).toHaveBeenCalledTimes(1)

      // Secondary actions overflow into 更多 menu
      expect(screen.queryByRole('button', { name: '删除' })).not.toBeInTheDocument()
      const moreBtn = screen.getByRole('button', { name: '更多' })
      await user.click(moreBtn)

      const deleteItem = screen.getByRole('menuitem', { name: '删除' })
      await user.click(deleteItem)
      expect(onDelete).toHaveBeenCalledTimes(1)
    } finally {
      globalThis.ResizeObserver = origRO
      Element.prototype.getBoundingClientRect = origRect
    }
  })
})
