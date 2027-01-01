import { createRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button, Drawer, DropdownMenu, Popover, Tabs, UIProvider } from '@weimin96/wiui'

describe('Drawer', () => {
  it('opens, does not dismiss bottom drawer when body is scrolled down, and closes on Escape', () => {
    render(
      <UIProvider>
        <Drawer.Root side="bottom">
          <Drawer.Trigger>
            <Button>打开抽屉</Button>
          </Drawer.Trigger>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>详情抽屉</Drawer.Title>
            </Drawer.Header>
            <Drawer.Body data-testid="drawer-body">长内容区域</Drawer.Body>
          </Drawer.Content>
        </Drawer.Root>
      </UIProvider>,
    )

    const trigger = screen.getByRole('button', { name: '打开抽屉' })
    fireEvent.click(trigger)
    expect(screen.getByRole('dialog', { name: '详情抽屉' })).toBeInTheDocument()

    // When body is scrolled down, downward pointer drag must not dismiss drawer
    const body = screen.getByTestId('drawer-body')
    Object.defineProperty(body, 'scrollTop', { value: 40, configurable: true })
    fireEvent.pointerDown(body, { pointerId: 1, clientY: 100 })
    fireEvent.pointerMove(body, { pointerId: 1, clientY: 260 })
    fireEvent.pointerUp(body, { pointerId: 1, clientY: 260 })
    expect(screen.getByRole('dialog', { name: '详情抽屉' })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: '详情抽屉' })).toBeNull()
    expect(trigger).toHaveFocus()
  })
})

describe('Popover', () => {
  it('opens interactive popover and closes on Escape restoring trigger focus', () => {
    render(
      <UIProvider>
        <Popover.Root>
          <Popover.Trigger>
            <Button>快速筛选</Button>
          </Popover.Trigger>
          <Popover.Content>
            <Button>应用</Button>
          </Popover.Content>
        </Popover.Root>
      </UIProvider>,
    )

    const trigger = screen.getByRole('button', { name: '快速筛选' })
    fireEvent.click(trigger)
    expect(screen.getByRole('button', { name: '应用' })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('button', { name: '应用' })).toBeNull()
    expect(trigger).toHaveFocus()
  })
})

describe('DropdownMenu', () => {
  it('navigates items with Arrow keys and restores focus to trigger on selection or Escape', () => {
    const onRename = vi.fn()
    const onDelete = vi.fn()

    render(
      <UIProvider>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <Button>操作菜单</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={onRename}>重命名</DropdownMenu.Item>
            <DropdownMenu.Item disabled>已禁用项</DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item danger onSelect={onDelete}>
              删除
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </UIProvider>,
    )

    const trigger = screen.getByRole('button', { name: '操作菜单' })
    fireEvent.click(trigger)

    const renameItem = screen.getByRole('menuitem', { name: '重命名' })
    const deleteItem = screen.getByRole('menuitem', { name: '删除' })

    renameItem.focus()
    fireEvent.keyDown(document, { key: 'ArrowDown' })
    expect(deleteItem).toHaveFocus()

    fireEvent.click(deleteItem)
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})

describe('Tabs', () => {
  it('supports single Tab stop and ArrowLeft/ArrowRight/Home/End navigation', () => {
    render(
      <UIProvider>
        <Tabs.Root defaultValue="overview">
          <Tabs.List aria-label="视图">
            <Tabs.Trigger value="overview">概览</Tabs.Trigger>
            <Tabs.Trigger value="events">事件</Tabs.Trigger>
            <Tabs.Trigger value="settings">设置</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="overview">概览面板</Tabs.Content>
          <Tabs.Content value="events">事件面板</Tabs.Content>
          <Tabs.Content value="settings">设置面板</Tabs.Content>
        </Tabs.Root>
      </UIProvider>,
    )

    const overview = screen.getByRole('tab', { name: '概览' })
    const events = screen.getByRole('tab', { name: '事件' })
    const settings = screen.getByRole('tab', { name: '设置' })

    expect(overview).toHaveAttribute('tabindex', '0')
    expect(events).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('概览面板')

    overview.focus()
    fireEvent.keyDown(overview, { key: 'ArrowRight' })
    expect(events).toHaveFocus()
    expect(events).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('事件面板')

    fireEvent.keyDown(events, { key: 'End' })
    expect(settings).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveTextContent('设置面板')

    fireEvent.keyDown(settings, { key: 'Home' })
    expect(overview).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveTextContent('概览面板')
  })
})

it('can align to a separately measured toolbar and dismiss on focus outside without stealing focus', () => {
  const toolbar = createRef<HTMLDivElement>()
  render(<UIProvider><div ref={toolbar}><Popover.Root>
    <Popover.Trigger><button>Inspect</button></Popover.Trigger>
    <Popover.Content verticalAnchorRef={toolbar} align="end" side="bottom" collisionPadding={16} sideOffset={10} closeOnFocusOutside>
      <button>Details</button>
    </Popover.Content>
  </Popover.Root></div><button>Next</button></UIProvider>)
  const trigger = screen.getByRole('button', { name: 'Inspect' })
  vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(380, 50, 40, 30))
  vi.spyOn(toolbar.current!, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 30, 640, 82))
  trigger.focus()
  fireEvent.click(trigger)
  const panel = screen.getByRole('dialog')
  expect(panel).toHaveStyle({ left: '180px', top: '122px' })
  fireEvent.keyDown(trigger, { key: 'Tab' })
  expect(screen.getByRole('button', { name: 'Details' })).toHaveFocus()
  fireEvent.focusIn(screen.getByRole('button', { name: 'Next' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
