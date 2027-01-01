import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Dock, FloatingWindow, Sidebar, Toolbar, UIProvider } from '@weimin96/wiui'

describe('P2.3 Workspace components', () => {
  it('moves FloatingWindow with keyboard, persists rect across remount, and resets', () => {
    const key = 'wii-test-fw'
    window.localStorage.removeItem(key)
    const onCommit = vi.fn()

    const { unmount } = render(
      <UIProvider>
        <FloatingWindow
          id="inspector"
          title="Modra 属性面板"
          storageKey={key}
          defaultRect={{ x: 20, y: 20, width: 280, height: 180 }}
          onLayoutCommit={onCommit}
        >
          属性内容
        </FloatingWindow>
      </UIProvider>,
    )

    const header = screen.getByRole('region', { name: 'Modra 属性面板 标题栏（方向键移动）' })
    header.focus()
    fireEvent.keyDown(header, { key: 'ArrowRight' })
    fireEvent.keyDown(header, { key: 'ArrowDown' })

    expect(onCommit).toHaveBeenCalledTimes(2)
    const win = screen.getByRole('region', { name: 'Modra 属性面板' })
    expect(win.style.left).toBe('36px')
    expect(win.style.top).toBe('36px')

    // Remount restores persisted rect
    unmount()
    render(
      <UIProvider>
        <FloatingWindow
          id="inspector"
          title="Modra 属性面板"
          storageKey={key}
          defaultRect={{ x: 20, y: 20, width: 280, height: 180 }}
        >
          属性内容
        </FloatingWindow>
      </UIProvider>,
    )
    const restored = screen.getByRole('region', { name: 'Modra 属性面板' })
    expect(restored.style.left).toBe('36px')
    expect(restored.style.top).toBe('36px')

    // Reset button restores default
    fireEvent.click(screen.getByRole('button', { name: '复位' }))
    expect(restored.style.left).toBe('20px')
    window.localStorage.removeItem(key)
  })

  it('supports Toolbar arrow navigation, Dock collapse persistence, and Sidebar toggle', () => {
    const dockKey = 'wii-test-dock'
    window.localStorage.removeItem(dockKey)

    render(
      <UIProvider>
        <Toolbar.Root aria-label="画布工具条">
          <Toolbar.Button>选择</Toolbar.Button>
          <Toolbar.Button>对齐</Toolbar.Button>
          <Toolbar.Separator />
          <Toolbar.Button>导出</Toolbar.Button>
        </Toolbar.Root>

        <Dock title="DevBridge 任务详情" storageKey={dockKey}>
          任务日志
        </Dock>

        <Sidebar.Root>
          <Sidebar.Header>
            <strong>项目</strong>
            <Sidebar.Toggle />
          </Sidebar.Header>
          <Sidebar.Nav>
            <Sidebar.Item active>总览</Sidebar.Item>
            <Sidebar.Item>构建</Sidebar.Item>
          </Sidebar.Nav>
        </Sidebar.Root>
      </UIProvider>,
    )

    const selectBtn = screen.getByRole('button', { name: '选择' })
    const alignBtn = screen.getByRole('button', { name: '对齐' })
    selectBtn.focus()
    fireEvent.keyDown(selectBtn, { key: 'ArrowRight' })
    expect(alignBtn).toHaveFocus()

    // Dock collapse hides body
    expect(screen.getByText('任务日志')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '收起' }))
    expect(screen.queryByText('任务日志')).toBeNull()

    // Sidebar toggle
    fireEvent.click(screen.getByRole('button', { name: '收起导航' }))
    expect(screen.getByRole('button', { name: '展开导航' })).toBeInTheDocument()
    window.localStorage.removeItem(dockKey)
  })
  it('opts into a fixed rail with decorative icon slots, a footer and native selection semantics', () => {
    const choose = vi.fn()
    render(
      <UIProvider>
        <Sidebar.Root variant="rail" aria-label="Compact navigation">
          <Sidebar.Header>Brand</Sidebar.Header>
          <Sidebar.Nav aria-label="Sections">
            <Sidebar.Item active icon={<svg><title>Decorative dashboard</title></svg>}>Overview</Sidebar.Item>
            <Sidebar.Item icon={<svg />} onClick={choose}>Documents</Sidebar.Item>
            <Sidebar.Item disabled icon={<svg />} onClick={choose}>History</Sidebar.Item>
          </Sidebar.Nav>
          <Sidebar.Footer><button>Profile</button></Sidebar.Footer>
        </Sidebar.Root>
        <Sidebar.Root railAppearance="plain" railAlign="center" aria-label="Normal navigation"><Sidebar.Nav>Standard list</Sidebar.Nav></Sidebar.Root>
        <Sidebar.Root variant="rail" railAppearance="plain" railAlign="center" aria-label="Plain rail"><Sidebar.Nav>Plain</Sidebar.Nav></Sidebar.Root>
      </UIProvider>,
    )
    expect(screen.getByRole('complementary', { name: 'Compact navigation' })).toHaveAttribute('data-sidebar-variant', 'rail')
    expect(screen.getByRole('complementary', { name: 'Normal navigation' })).not.toHaveAttribute('data-sidebar-variant')
    expect(screen.getByRole('complementary', { name: 'Normal navigation' })).not.toHaveAttribute('data-rail-appearance')
    expect(screen.getByRole('complementary', { name: 'Plain rail' })).toHaveAttribute('data-rail-appearance', 'plain')
    expect(screen.getByRole('complementary', { name: 'Plain rail' })).toHaveAttribute('data-rail-align', 'center')
    const overview = screen.getByRole('button', { name: 'Overview' })
    expect(overview).toHaveAttribute('aria-current', 'page')
    expect(overview.querySelector('.wii-sidebar-panel-icon')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('button', { name: 'Profile' }).parentElement).toHaveAttribute('data-wii-sidebar-footer')
    const documents = screen.getByRole('button', { name: 'Documents' })
    documents.focus()
    expect(documents).toHaveFocus()
    fireEvent.click(documents)
    expect(choose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    expect(choose).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /收起导航|展开导航/ })).not.toBeInTheDocument()
  })

})
