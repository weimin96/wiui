import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Breadcrumb,
  ColorPicker,
  DatePicker,
  Description,
  Draggable,
  HoverCard,
  Menu,
  Resizable,
  Result,
  Statistic,
  TimePicker,
  TreeSelect,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('R8 spatial primitives, display/navigation, and pickers (12 components)', () => {
  it('supports keyboard movement on Draggable and keyboard resizing on Resizable', async () => {
    const user = userEvent.setup()
    const onDragCommit = vi.fn()
    const onSizeCommit = vi.fn()

    render(
      <UIProvider>
        <Draggable aria-label="可拖动节点" defaultPosition={{ x: 0, y: 0 }} onDragCommit={onDragCommit}>
          节点内容
        </Draggable>
        <Resizable defaultSize={{ width: 200, height: 120 }} onSizeCommit={onSizeCommit}>
          可调容器
        </Resizable>
      </UIProvider>,
    )

    const dragEl = screen.getByRole('region', { name: '可拖动节点' })
    dragEl.focus()
    await user.keyboard('{ArrowRight}')
    expect(onDragCommit).toHaveBeenCalledWith({ x: 16, y: 0 })

    const resizer = screen.getByRole('separator', { name: '调整尺寸 (se)' })
    resizer.focus()
    await user.keyboard('{ArrowRight}')
    expect(onSizeCommit).toHaveBeenCalledWith({ width: 216, height: 120 })
  })

  it('renders Statistic, Description, Result, Breadcrumb, Menu, and HoverCard cleanly', async () => {
    const user = userEvent.setup()
    const onCrumb = vi.fn()
    const onMenu = vi.fn()

    render(
      <UIProvider>
        <Statistic label="日活任务" value="1,284" delta="+12%" deltaTone="positive" />
        <Description
          items={[
            { key: 'env', label: '环境', value: '生产' },
            { key: 'ver', label: '版本', value: 'v2.1' },
          ]}
        />
        <Result status="success" title="同步完成" description="全部 12 项均已就绪" />
        <Breadcrumb
          items={[
            { id: 'home', label: '首页', onClick: onCrumb },
            { id: 'cur', label: '详情' },
          ]}
        />
        <Menu
          aria-label="快捷菜单"
          items={[{ id: 'run', label: '立即执行', shortcut: '⌘R', onSelect: onMenu }]}
        />
        <HoverCard trigger={<button type="button">查看摘要</button>} content={<div>悬浮卡片内容</div>} openDelay={0} />
      </UIProvider>,
    )

    expect(screen.getByText('1,284')).toBeInTheDocument()
    expect(screen.getByText('生产')).toBeInTheDocument()
    expect(screen.getByText('同步完成')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '首页' }))
    expect(onCrumb).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('menuitem', { name: /立即执行/ }))
    expect(onMenu).toHaveBeenCalledTimes(1)

    fireEvent.focus(screen.getByRole('button', { name: '查看摘要' }))
    expect(await screen.findByText('悬浮卡片内容')).toBeInTheDocument()
  })

  it('handles DatePicker, TimePicker, ColorPicker, and TreeSelect interactions', async () => {
    const user = userEvent.setup()
    const onDate = vi.fn()
    const onTime = vi.fn()
    const onColor = vi.fn()
    const onTree = vi.fn()

    render(
      <UIProvider>
        <DatePicker label="发布日期" onValueChange={onDate} />
        <TimePicker label="发布时间" onValueChange={onTime} />
        <ColorPicker aria-label="主题色" defaultValue="#1d4ed8" onValueChange={onColor} />
        <TreeSelect
          aria-label="目录树"
          nodes={[
            {
              id: 'root',
              label: '知识库',
              children: [{ id: 'child-1', label: '安全规范' }],
            },
          ]}
          onValueChange={onTree}
        />
      </UIProvider>,
    )

    fireEvent.change(screen.getByLabelText('发布日期'), { target: { value: '2026-12-30' } })
    expect(onDate).toHaveBeenCalledWith('2026-12-30')

    fireEvent.change(screen.getByLabelText('发布时间'), { target: { value: '14:30' } })
    expect(onTime).toHaveBeenCalledWith('14:30')

    await user.click(screen.getByRole('button', { name: '选择颜色 #15803d' }))
    expect(onColor).toHaveBeenCalledWith('#15803d')

    await user.click(screen.getByRole('combobox', { name: '目录树' }))
    await user.click(screen.getByRole('option', { name: '安全规范' }))
    expect(onTree).toHaveBeenCalledWith('child-1')
  })
})
