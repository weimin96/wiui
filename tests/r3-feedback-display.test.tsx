import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Empty,
  Pagination,
  Progress,
  Skeleton,
  Spinner,
  Tag,
  UIProvider,
} from '@weimin96/wiui'

describe('R3 Feedback & Display Controls', () => {
  it('renders Badge, removable Tag, and Avatar fallback when image fails', () => {
    const onRemove = vi.fn()
    render(
      <UIProvider>
        <Badge tone="success">已上线</Badge>
        <Tag removable removeLabel="移除只读" onRemove={onRemove}>
          只读
        </Tag>
        <Avatar src="/broken.png" alt="Alice Chen" />
      </UIProvider>,
    )

    expect(screen.getByText('已上线')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '移除只读' }))
    expect(onRemove).toHaveBeenCalledTimes(1)

    const img = document.querySelector('img')!
    fireEvent.error(img)
    expect(screen.getByRole('img', { name: 'Alice Chen' })).toHaveTextContent('AC')
  })

  it('renders Alert, Progress, Spinner, Skeleton, Empty, and Pagination', () => {
    const onPage = vi.fn()
    render(
      <UIProvider>
        <Alert variant="danger" title="连接断开">
          请检查网络后重试。
        </Alert>
        <Progress value={60} showValue label="同步进度" />
        <Spinner label="加载列表中" />
        <Skeleton width={120} height={16} />
        <Empty
          variant="filtered"
          title="无匹配项"
          action={<Button size="xs">清除筛选</Button>}
        />
        <Pagination page={2} totalPages={5} onPageChange={onPage} />
      </UIProvider>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('连接断开')
    expect(screen.getByRole('progressbar', { name: '同步进度' })).toHaveAttribute('aria-valuenow', '60')
    expect(screen.getByText('60%')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: '加载列表中' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    expect(onPage).toHaveBeenCalledWith(3)
  })
})
