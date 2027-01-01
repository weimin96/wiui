import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { CommandCenter, ContextMenu, Input, Sortable, UIProvider } from '@weimin96/wiui'

describe('Sortable', () => {
  it('reorders via keyboard Space + ArrowDown + Enter and supports Undo and Escape cancel', () => {
    function Demo() {
      const [items, setItems] = useState([
        { id: 'a', name: '步骤 A' },
        { id: 'b', name: '步骤 B' },
        { id: 'c', name: '步骤 C' },
      ])
      return (
        <UIProvider>
          <Sortable
            items={items}
            onReorder={setItems}
            getLabel={i => i.name}
            renderItem={i => <span>{i.name}</span>}
          />
        </UIProvider>
      )
    }

    render(<Demo />)
    const getOrder = () =>
      Array.from(document.querySelectorAll('[data-wii-sortable-item]')).map(el =>
        el.getAttribute('data-item-id'),
      )

    expect(getOrder()).toEqual(['a', 'b', 'c'])

    const handleA = screen.getByRole('button', { name: '排序 步骤 A' })
    handleA.focus()
    fireEvent.keyDown(handleA, { key: ' ' })
    fireEvent.keyDown(handleA, { key: 'ArrowDown' })
    fireEvent.keyDown(handleA, { key: 'Enter' })
    expect(getOrder()).toEqual(['b', 'a', 'c'])

    // Undo restores original order
    fireEvent.click(screen.getByRole('button', { name: '撤销排序' }))
    expect(getOrder()).toEqual(['a', 'b', 'c'])

    // Grab, move, then Escape cancels
    fireEvent.keyDown(handleA, { key: ' ' })
    fireEvent.keyDown(handleA, { key: 'ArrowDown' })
    expect(getOrder()).toEqual(['b', 'a', 'c'])
    fireEvent.keyDown(handleA, { key: 'Escape' })
    expect(getOrder()).toEqual(['a', 'b', 'c'])
  })
})

describe('CommandCenter', () => {
  it('opens on Ctrl+K outside IME, ignores Ctrl+K during IME composition, and runs selected command', () => {
    const onRun = vi.fn()
    render(
      <UIProvider>
        <Input aria-label="中文输入测试" />
        <CommandCenter
          items={[
            { id: 'save', label: '保存工作区', shortcut: '⌘S', onSelect: onRun },
            { id: 'reset', label: '复位分栏', onSelect: vi.fn() },
          ]}
        />
      </UIProvider>,
    )

    const input = screen.getByRole('textbox', { name: '中文输入测试' })
    // During IME composition, Ctrl+K must NOT hijack shortcut
    fireEvent.compositionStart(input)
    fireEvent.keyDown(input, { key: 'k', ctrlKey: true })
    expect(screen.queryByRole('dialog', { name: '命令中心' })).toBeNull()
    fireEvent.compositionEnd(input)

    // Outside IME, Ctrl+K opens CommandCenter
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    expect(screen.getByRole('dialog', { name: '命令中心' })).toBeInTheDocument()

    const search = screen.getByRole('combobox', { name: '搜索命令' })
    fireEvent.change(search, { target: { value: '保存' } })
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onRun).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog', { name: '命令中心' })).toBeNull()
  })
})

describe('ContextMenu', () => {
  it('opens on right click and supports arrow navigation and selection', () => {
    const onDuplicate = vi.fn()
    render(
      <UIProvider>
        <ContextMenu.Root>
          <ContextMenu.Trigger>
            <div tabIndex={0}>目标画布</div>
          </ContextMenu.Trigger>
          <ContextMenu.Content>
            <ContextMenu.Item onSelect={vi.fn()}>复制</ContextMenu.Item>
            <ContextMenu.Item onSelect={onDuplicate}>创建副本</ContextMenu.Item>
          </ContextMenu.Content>
        </ContextMenu.Root>
      </UIProvider>,
    )

    fireEvent.contextMenu(screen.getByText('目标画布'), { clientX: 120, clientY: 80 })
    expect(screen.getByRole('menu')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'ArrowDown' })
    const dup = screen.getByRole('menuitem', { name: '创建副本' })
    expect(dup).toHaveFocus()
    fireEvent.click(dup)
    expect(onDuplicate).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
