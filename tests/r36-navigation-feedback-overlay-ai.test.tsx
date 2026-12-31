import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  Alert,
  ApprovalCard,
  Breadcrumb,
  CodeBlock,
  DropdownMenu,
  Pagination,
  Progress,
  Skeleton,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('R36 P1+P2 upgrades: Pagination, Breadcrumb, Alert, Progress, Skeleton, DropdownMenu, CodeBlock & ApprovalCard', () => {
  it('Pagination supports ellipsis, total, pageSize selector, quick jumper and compact mode', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    const onPageSizeChange = vi.fn()

    const { rerender } = render(
      <UIProvider>
        <Pagination
          page={10}
          totalPages={20}
          total={400}
          pageSize={20}
          pageSizeOptions={[10, 20, 50]}
          showQuickJumper
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </UIProvider>,
    )

    expect(screen.getByText('共 400 条')).toBeInTheDocument()
    expect(screen.getAllByText('…').length).toBe(2)

    await user.selectOptions(screen.getByLabelText('每页条数'), '50')
    expect(onPageSizeChange).toHaveBeenCalledWith(50)

    const jumper = screen.getByLabelText('跳转页码')
    await user.type(jumper, '15{Enter}')
    expect(onPageChange).toHaveBeenCalledWith(15)

    rerender(
      <UIProvider>
        <Pagination page={3} totalPages={8} compact onPageChange={onPageChange} />
      </UIProvider>,
    )
    expect(screen.getByText('3 / 8')).toBeInTheDocument()
  })

  it('Breadcrumb collapses long paths with maxItems and expands on click', async () => {
    const user = userEvent.setup()
    render(
      <UIProvider>
        <Breadcrumb
          maxItems={3}
          items={[
            { id: '1', label: '首页' },
            { id: '2', label: '项目' },
            { id: '3', label: '模块' },
            { id: '4', label: '详情' },
            { id: '5', label: '版本' },
          ]}
        />
      </UIProvider>,
    )

    expect(screen.queryByText('项目')).toBeNull()
    await user.click(screen.getByRole('button', { name: '展开折叠的 2 级路径' }))
    expect(screen.getByText('项目')).toBeInTheDocument()
    expect(screen.getByText('模块')).toBeInTheDocument()
  })

  it('Alert dismissible, Progress segments/tones, and Skeleton lines/loading gate work cleanly', async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()

    const { rerender } = render(
      <UIProvider>
        <Alert variant="warning" title="配额提醒" dismissible onDismiss={onDismiss}>
          即将达到上限
        </Alert>
        <Progress
          label="存储分布"
          showValue
          segments={[
            { value: 30, tone: 'primary', label: '文档' },
            { value: 25, tone: 'warning', label: '媒体' },
          ]}
        />
        <Skeleton loading lines={3}>
          <span>真实内容</span>
        </Skeleton>
      </UIProvider>,
    )

    expect(screen.getByRole('progressbar', { name: '存储分布' })).toHaveAttribute('aria-valuenow', '55')
    expect(screen.queryByText('真实内容')).toBeNull()

    await user.click(screen.getByRole('button', { name: '关闭提示' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('配额提醒')).toBeNull()

    rerender(
      <UIProvider>
        <Skeleton loading={false} lines={3}>
          <span>真实内容</span>
        </Skeleton>
      </UIProvider>,
    )
    expect(screen.getByText('真实内容')).toBeInTheDocument()
  })

  it('DropdownMenu supports CheckboxItem and RadioGroup/RadioItem with proper ARIA roles', async () => {
    const user = userEvent.setup()

    function MenuDemo() {
      const [showGrid, setShowGrid] = useState(true)
      const [density, setDensity] = useState('compact')
      return (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <button type="button">视图选项</button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.CheckboxItem checked={showGrid} onCheckedChange={setShowGrid}>
              显示网格
            </DropdownMenu.CheckboxItem>
            <DropdownMenu.Separator />
            <DropdownMenu.RadioGroup value={density} onValueChange={setDensity}>
              <DropdownMenu.RadioItem value="compact">紧凑</DropdownMenu.RadioItem>
              <DropdownMenu.RadioItem value="comfortable">舒适</DropdownMenu.RadioItem>
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      )
    }

    render(<UIProvider><MenuDemo /></UIProvider>)
    await user.click(screen.getByRole('button', { name: '视图选项' }))
    const checkItem = await screen.findByRole('menuitemcheckbox', { name: /显示网格/ })
    expect(checkItem).toHaveAttribute('aria-checked', 'true')
    await user.click(checkItem)
    // keepOpen defaults to true for CheckboxItem
    expect(checkItem).toHaveAttribute('aria-checked', 'false')

    const radioComfortable = screen.getByRole('menuitemradio', { name: /舒适/ })
    expect(radioComfortable).toHaveAttribute('aria-checked', 'false')
    await user.click(radioComfortable)
    // RadioItem closes menu after selection
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('CodeBlock supports highlightLines & collapsible (keeping copy accessible); ApprovalCard renders structured diff', async () => {
    const user = userEvent.setup()
    const onApprove = vi.fn()
    const onDeny = vi.fn()

    render(
      <UIProvider>
        <CodeBlock
          filename="config.ts"
          language="ts"
          code={'const a = 1\nconst b = 2\nconst c = 3'}
          highlightLines={[2]}
          collapsible
          defaultCollapsed
        />
        <ApprovalCard
          approval={{ id: 'ap-1', target: 'config.ts', impact: '修改超时阈值', status: 'pending' }}
          diff={[
            { type: 'remove', line: 'timeout: 1000' },
            { type: 'add', line: 'timeout: 5000' },
          ]}
          onApprove={onApprove}
          onDeny={onDeny}
        />
      </UIProvider>,
    )

    // CodeBlock collapsed still exposes copy button
    expect(screen.getByRole('button', { name: '复制代码' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '展开 (3 行)' }))
    expect(screen.getByText('const b = 2').closest('.wii-code-line')).toHaveAttribute('data-highlighted', '')

    // ApprovalCard shows diff lines and approve button
    expect(screen.getByLabelText('变更预览')).toHaveTextContent('timeout: 5000')
    await user.click(screen.getByRole('button', { name: '批准执行' }))
    expect(onApprove).toHaveBeenCalledWith('ap-1')
  })
})
