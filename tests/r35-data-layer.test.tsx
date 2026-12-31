import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  Avatar,
  AvatarGroup,
  Badge,
  DataTable,
  Tag,
  UIProvider,
  VirtualList,
} from '../packages/ui/src/index.js'

type Row = { id: string; name: string; role: string; bio: string }

const ROWS: Row[] = [
  { id: '1', name: '林溪', role: '设计', bio: '负责设计系统' },
  { id: '2', name: '周岚', role: '前端', bio: '负责组件架构' },
]

describe('R35 P0 Data layer upgrades: DataTable, VirtualList, Badge, Tag, Avatar & AvatarGroup', () => {
  it('DataTable supports column visibility toggle, expandable rows, pinned columns, keyboard resize, and loading/error retry states', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onWidths = vi.fn()

    const { rerender } = render(
      <UIProvider>
        <DataTable
          rows={ROWS}
          getRowKey={r => r.id}
          showColumnToggle
          onColumnWidthsChange={onWidths}
          renderExpandedRow={r => <div data-testid={`detail-${r.id}`}>{r.bio}</div>}
          columns={[
            { id: 'name', header: '姓名', pinned: 'left', width: 120, cell: r => r.name },
            { id: 'role', header: '角色', width: 120, cell: r => r.role },
          ]}
        />
      </UIProvider>,
    )

    // Pinned column attribute
    expect(screen.getByText('姓名').closest('th')).toHaveAttribute('data-pinned', 'left')

    // Expand row 1
    await user.click(screen.getByRole('button', { name: '展开行 1' }))
    expect(screen.getByTestId('detail-1')).toHaveTextContent('负责设计系统')

    // Hide column 'role' via column toggle menu
    await user.click(screen.getByRole('button', { name: /列显示/ }))
    await user.click(screen.getByRole('checkbox', { name: '角色' }))
    expect(screen.queryByRole('columnheader', { name: /角色/ })).toBeNull()

    // Keyboard resize column
    const resizeBtn = screen.getByRole('button', { name: '加宽 姓名 列' })
    resizeBtn.focus()
    await user.keyboard('{ArrowRight}')
    expect(onWidths).toHaveBeenCalledWith({ name: 136 })

    // Loading state
    rerender(
      <UIProvider>
        <DataTable<Row>
          rows={[]}
          getRowKey={r => r.id}
          loading
          columns={[{ id: 'name', header: '姓名', cell: r => r.name }]}
        />
      </UIProvider>,
    )
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')

    // Error state with retry
    rerender(
      <UIProvider>
        <DataTable<Row>
          rows={[]}
          getRowKey={r => r.id}
          error="数据加载失败"
          onRetry={onRetry}
          columns={[{ id: 'name', header: '姓名', cell: r => r.name }]}
        />
      </UIProvider>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('数据加载失败')
    await user.click(screen.getByRole('button', { name: '重试加载' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('VirtualList supports variable estimated item heights with accurate keyboard navigation', async () => {
    const user = userEvent.setup()
    const items = Array.from({ length: 100 }, (_, i) => ({
      id: `item-${i}`,
      tall: i % 3 === 0,
      label: `条目 ${i}`,
    }))
    const onSelect = vi.fn()

    render(
      <UIProvider>
        <VirtualList
          items={items}
          getItemKey={item => item.id}
          itemHeight={36}
          estimateItemHeight={item => (item.tall ? 72 : 36)}
          height={240}
          onSelect={onSelect}
          renderItem={item => <span>{item.label}</span>}
        />
      </UIProvider>,
    )

    const list = screen.getByRole('listbox')
    list.focus()
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onSelect).toHaveBeenCalledWith(items[1], 1)
  })

  it('Badge, Tag, Avatar and AvatarGroup support variants, selectable tags, status dots and overflow counter', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()

    render(
      <UIProvider>
        <Badge tone="success" variant="solid" dot>运行中</Badge>
        <Tag tone="primary" selected={false} onSelect={onSelect}>过滤标签</Tag>
        <AvatarGroup max={2}>
          <Avatar alt="Alice" status="online" />
          <Avatar alt="Bob" status="busy" />
          <Avatar alt="Charlie" />
          <Avatar alt="Dana" />
        </AvatarGroup>
      </UIProvider>,
    )

    expect(screen.getByText('运行中').closest('[data-wii-badge]')).toHaveAttribute('data-variant', 'solid')
    await user.click(screen.getByRole('button', { name: '过滤标签' }))
    expect(onSelect).toHaveBeenCalledWith(true)
    expect(screen.getByLabelText('另有 2 人')).toHaveTextContent('+2')
  })
})
