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
  it('plain Badge keeps status text accessible with only an explicitly requested decorative dot', () => {
    render(<UIProvider>
      <Badge variant="plain" tone="success" dot>协作中</Badge>
      <Badge variant="plain" tone="primary">已配置</Badge>
      <Badge tone="warning">默认样式</Badge>
      <Badge tone="danger" variant="solid">原实心样式</Badge>
      <Badge tone="neutral" variant="outline">原轮廓样式</Badge>
    </UIProvider>)
    const status = screen.getByText('协作中')
    expect(status).toHaveAttribute('data-variant', 'plain')
    expect(status).toHaveAttribute('data-tone', 'success')
    const dots = status.querySelectorAll('.wii-badge-dot')
    expect(dots).toHaveLength(1)
    expect(dots[0]).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('已配置').querySelector('.wii-badge-dot')).toBeNull()
    expect(screen.getByText('默认样式')).toHaveAttribute('data-variant', 'subtle')
    expect(screen.getByText('原实心样式')).toHaveAttribute('data-variant', 'solid')
    expect(screen.getByText('原轮廓样式')).toHaveAttribute('data-variant', 'outline')
  })

  it('only explicit pulsing indicators animate and a custom decorative indicator replaces the dot', () => {
    render(<UIProvider>
      <Badge variant="plain" tone="success" dot pulse>协作中</Badge>
      <Badge variant="plain" tone="success" dot pulse pulsePattern="stagger" indicator={<svg data-testid="wifi" />}>在线</Badge>
      <Badge tone="success" indicator={<span>图标</span>}>静态图标</Badge>
      <Badge tone="success" pulse>仍然静态</Badge>
      <Badge variant="plain" tone="neutral" dot>离线</Badge>
    </UIProvider>)
    expect(screen.getByText('协作中')).toHaveAttribute('data-pulse', '')
    const icon = screen.getByText('在线')
    expect(icon).toHaveAttribute('data-pulse', '')
    expect(icon).toHaveAttribute('data-custom-indicator', '')
    expect(icon).toHaveAttribute('data-pulse-pattern', 'stagger')
    expect(icon.querySelector('.wii-badge-dot')).toBeNull()
    expect(screen.getByTestId('wifi').parentElement).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('静态图标')).not.toHaveAttribute('data-pulse')
    expect(screen.getByText('仍然静态')).not.toHaveAttribute('data-pulse')
    expect(screen.getByText('离线')).not.toHaveAttribute('data-pulse')
  })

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
