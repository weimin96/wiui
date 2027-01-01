import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  Button,
  DynamicIsland,
  InlineEdit,
  OTPInput,
  ProgressRing,
  SetupChecklist,
  UIProvider,
  WorkspaceTabs,
  type WorkspaceTab,
} from '../packages/ui/src/index.js'

describe('R25 Collect UI inspired components', () => {
  it('WorkspaceTabs supports roving keyboard navigation, dirty labels, close and all-tabs menu', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onAdd = vi.fn()
    function Demo() {
      const [tabs] = useState<WorkspaceTab[]>([
        { id: 'overview', label: '概览', closable: true },
        { id: 'rules', label: '规则', dirty: true, closable: true },
        { id: 'history', label: '历史', closable: true },
        { id: 'access', label: '权限', closable: true },
      ])
      const [active, setActive] = useState('overview')
      return (
        <UIProvider>
          <WorkspaceTabs
            tabs={tabs}
            activeId={active}
            onActiveChange={setActive}
            onClose={onClose}
            onAdd={onAdd}
            label="文档标签"
          />
        </UIProvider>
      )
    }
    render(<Demo />)
    expect(screen.getByRole('tablist', { name: '文档标签' })).toBeInTheDocument()
    const overview = screen.getByRole('tab', { name: '概览' })
    const rules = screen.getByRole('tab', { name: '规则，未保存' })
    expect(overview).toHaveAttribute('aria-selected', 'true')
    expect(rules).toHaveAccessibleName('规则，未保存')
    overview.focus()
    fireEvent.keyDown(overview, { key: 'ArrowRight' })
    expect(rules).toHaveAttribute('aria-selected', 'true')
    await waitFor(() => expect(rules).toHaveFocus())

    const closeAffordance = rules.querySelector<HTMLElement>('[data-wii-workspace-tab-close]')!
    expect(closeAffordance).not.toBeNull()
    await user.click(closeAffordance)
    expect(onClose).toHaveBeenCalledWith('rules')

    rules.focus()
    fireEvent.keyDown(rules, { key: 'Delete' })
    expect(onClose).toHaveBeenCalledWith('rules')

    await user.click(screen.getByRole('button', { name: '全部标签' }))
    await user.click(screen.getByRole('menuitem', { name: '历史' }))
    expect(screen.getByRole('tab', { name: '历史' })).toHaveAttribute('aria-selected', 'true')

    await user.click(screen.getByRole('button', { name: '新建标签页' }))
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  it('DynamicIsland morphs open on click, traps nothing, closes on Escape/outside and returns focus', async () => {
    const user = userEvent.setup()
    render(
      <UIProvider>
        <DynamicIsland
          status="running"
          progress={64}
          label="同步索引"
          meta="后台任务"
          actions={<Button size="xs">查看详情</Button>}
        >
          <p>正在写入索引分片</p>
        </DynamicIsland>
      </UIProvider>,
    )
    const pill = screen.getByRole('button', { name: /同步索引/ })
    expect(pill).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('正在写入索引分片').closest('.wii-dynamic-island-expand')).toHaveAttribute('inert')
    await user.click(pill)
    expect(pill).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('progressbar', { name: '同步索引进度' })).toHaveAttribute('aria-valuenow', '64')
    await user.keyboard('{Escape}')
    expect(pill).toHaveAttribute('aria-expanded', 'false')
    expect(pill).toHaveFocus()

    await user.click(pill)
    fireEvent.pointerDown(document.body)
    expect(pill).toHaveAttribute('aria-expanded', 'false')
  })

  it('OTPInput advances, pastes, handles backspace, and reports complete once', async () => {
    const onValueChange = vi.fn()
    const onComplete = vi.fn()
    const { rerender } = render(
      <UIProvider>
        <OTPInput length={4} label="验证码" onValueChange={onValueChange} onComplete={onComplete} />
      </UIProvider>,
    )
    const first = screen.getByRole('textbox', { name: '验证码第 1 位' })
    fireEvent.change(first, { target: { value: '1' } })
    const second = screen.getByRole('textbox', { name: '验证码第 2 位' })
    fireEvent.change(second, { target: { value: '2' } })
    const third = screen.getByRole('textbox', { name: '验证码第 3 位' })
    fireEvent.change(third, { target: { value: '3' } })
    const fourth = screen.getByRole('textbox', { name: '验证码第 4 位' })
    fireEvent.change(fourth, { target: { value: '4' } })
    expect(onValueChange).toHaveBeenLastCalledWith('1234')
    expect(onComplete).toHaveBeenCalledWith('1234')
    expect(onComplete).toHaveBeenCalledTimes(1)

    rerender(
      <UIProvider>
        <OTPInput key="paste" length={4} label="粘贴验证码" onComplete={onComplete} />
      </UIProvider>,
    )
    const pasteInput = screen.getByRole('textbox', { name: '粘贴验证码第 1 位' })
    fireEvent.paste(pasteInput, { clipboardData: { getData: () => '56-78' } })
    expect(screen.getByRole('textbox', { name: '粘贴验证码第 4 位' })).toHaveValue('8')
    expect(onComplete).toHaveBeenLastCalledWith('5678')

    rerender(
      <UIProvider>
        <OTPInput key="backspace" length={4} label="退格验证码" defaultValue="12" onValueChange={onValueChange} invalid />
      </UIProvider>,
    )
    const secondInput = screen.getByRole('textbox', { name: '退格验证码第 2 位' })
    fireEvent.keyDown(secondInput, { key: 'Backspace' })
    expect(screen.getByRole('textbox', { name: '退格验证码第 2 位' })).toHaveValue('')
    expect(screen.getByRole('group', { name: '退格验证码' })).toHaveAttribute('aria-invalid', 'true')
  })

  it('InlineEdit validates, preserves draft on save failure, retries, and cancels with Escape', async () => {
    const user = userEvent.setup()
    let attempts = 0
    function Demo() {
      const [value, setValue] = useState('发布工作区')
      return (
        <UIProvider>
          <InlineEdit
            value={value}
            label="工作区名称"
            validate={next => (next.trim() ? undefined : '名称不能为空。')}
            onSave={async next => {
              attempts += 1
              if (attempts === 1) throw new Error('保存失败，修改已保留。请重试。')
              setValue(next)
            }}
          />
        </UIProvider>
      )
    }
    render(<Demo />)
    await user.click(screen.getByRole('button', { name: /编辑工作区名称/ }))
    const input = screen.getByRole('textbox', { name: '工作区名称' })
    await user.clear(input)
    await user.click(screen.getByRole('button', { name: '保存工作区名称' }))
    expect(screen.getByRole('alert')).toHaveTextContent('名称不能为空。')
    expect(attempts).toBe(0)

    await user.type(input, '设计工作区')
    await user.click(screen.getByRole('button', { name: '保存工作区名称' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('保存失败，修改已保留。请重试。')
    expect(screen.getByRole('textbox', { name: '工作区名称' })).toHaveValue('设计工作区')

    await user.click(screen.getByRole('button', { name: '保存工作区名称' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /编辑工作区名称，当前值 设计工作区/ })).toBeInTheDocument(),
    )
    expect(screen.getByRole('status')).toHaveTextContent('已保存')

    await user.click(screen.getByRole('button', { name: /编辑工作区名称/ }))
    const editInput = screen.getByRole('textbox', { name: '工作区名称' })
    fireEvent.change(editInput, { target: { value: '临时草稿' } })
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: /当前值 设计工作区/ })).toBeInTheDocument()
  })

  it('SetupChecklist shows progress, active step, collapse state and completion tone', async () => {
    const user = userEvent.setup()
    function Demo() {
      const [items, setItems] = useState([
        { id: 'a', title: '完善资料', done: true },
        { id: 'b', title: '邀请成员', done: false },
        { id: 'c', title: '连接数据源', done: false },
      ])
      return (
        <UIProvider>
          <SetupChecklist
            title="设置向导"
            items={items.map(item => ({
              ...item,
              action: (
                <Button
                  size="xs"
                  onClick={() =>
                    setItems(prev =>
                      prev.map(entry => (entry.id === item.id ? { ...entry, done: !entry.done } : entry)),
                    )
                  }
                >
                  {item.done ? '撤销' : '完成'}
                </Button>
              ),
            }))}
            onDismiss={vi.fn()}
          />
        </UIProvider>
      )
    }
    render(<Demo />)
    expect(screen.getByText('1 / 3 已完成')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: '设置向导进度' })).toHaveAttribute('aria-valuenow', '1')
    const activeRow = document.querySelector('[data-state="active"]')
    expect(activeRow).toHaveTextContent('当前步骤：邀请成员')

    const collapse = screen.getByRole('button', { name: '收起设置向导' })
    await user.click(collapse)
    expect(document.querySelector('.wii-checklist-collapse')).toHaveAttribute('inert')
    await user.click(screen.getByRole('button', { name: '展开设置向导' }))

    await user.click(screen.getAllByRole('button', { name: '完成' })[0]!)
    expect(screen.getByText('2 / 3 已完成')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: '完成' })[0]!)
    expect(screen.getByText('3 / 3 已完成')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: '设置向导进度' })).toHaveAttribute('data-tone', 'success')
  })

  it('ProgressRing exposes progress semantics and indeterminate/custom content states', () => {
    const { rerender } = render(
      <UIProvider>
        <ProgressRing value={64} max={100} size={72} thickness={7} label="同步进度" tone="warning" />
      </UIProvider>,
    )
    const ring = screen.getByRole('progressbar', { name: '同步进度' })
    expect(ring).toHaveAttribute('aria-valuenow', '64')
    expect(ring).toHaveAttribute('data-tone', 'warning')
    expect(ring).toHaveTextContent('64%')

    rerender(
      <UIProvider>
        <ProgressRing indeterminate label="分析中" size={48}>
          AI
        </ProgressRing>
      </UIProvider>,
    )
    const busy = screen.getByRole('progressbar', { name: '分析中' })
    expect(busy).not.toHaveAttribute('aria-valuenow')
    expect(busy).toHaveAttribute('aria-valuetext', '进行中')
    expect(busy).toHaveTextContent('AI')
  })
})

it('can navigate pages without imposing tabpanel semantics or activating on arrow focus', async () => {
  const user = userEvent.setup()
  const change = vi.fn()
  render(<UIProvider><WorkspaceTabs mode="navigation" label="Pages" tabs={[
    { id: 'a', label: 'Overview' }, { id: 'b', label: 'Files' }, { id: 'c', label: 'Tasks' }, { id: 'd', label: 'Network' },
  ]} activeId="a" onActiveChange={change} trailing={<button>Tools</button>} /></UIProvider>)
  const nav = screen.getByRole('navigation', { name: 'Pages' })
  const overview = screen.getByRole('button', { name: 'Overview' })
  const files = screen.getByRole('button', { name: 'Files' })
  expect(overview).toHaveAttribute('aria-current', 'page')
  expect(files.tabIndex).toBe(0)
  expect(nav).not.toContainElement(screen.getByRole('button', { name: 'Tools' }))
  expect(screen.queryByRole('tablist')).toBeNull()
  expect(screen.queryByRole('button', { name: '全部标签' })).toBeNull()
  overview.focus()
  await user.keyboard('{ArrowRight}')
  expect(files).toHaveFocus()
  expect(change).not.toHaveBeenCalled()
  await user.keyboard('{Enter}')
  expect(change).toHaveBeenCalledWith('b')
})
