import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  CopyButton,
  Empty,
  Pagination,
  Progress,
  Skeleton,
  Spinner,
  Tag,
  UIProvider,
} from '@weimin96/wiui'

const meta = {
  title: 'Foundation/FeedbackAndDisplay',
  component: Alert,
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Showcase: Story = {
  render: () => {
    function Demo() {
      const [page, setPage] = useState(2)
      return (
        <UIProvider theme="light">
          <div style={{ display: 'grid', gap: '12px', maxWidth: '480px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <Badge tone="primary">Preview</Badge>
              <Badge tone="success">已同步</Badge>
              <Tag removable>只读数据源</Tag>
              <Avatar alt="Wii Admin" sizePx={34} />
              <Spinner />
            </div>
            <Alert variant="warning" title="待确认变更">
              有 2 条本地配置尚未发布。
            </Alert>
            <Card.Root variant="plain" padding="none" gap="sm">
              <Checkbox block size="sm" label="归档记录" />
              <Progress value={72} showValue thickness={4} radius={2} />
              <CopyButton value="72" label="复制进度" />
            </Card.Root>
            <Skeleton height={20} width="60%" />
            <Empty
              icon={<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"><circle cx="8" cy="8" r="5"/><path d="m12 12 5 5"/></svg>}
              variant="filtered"
              title="没有符合条件的条目"
              description="尝试清除筛选条件或调整关键字。"
              action={<Button size="sm" variant="outline">清除筛选</Button>}
            />
            <Pagination page={page} totalPages={6} onPageChange={setPage} />
          </div>
        </UIProvider>
      )
    }
    return <Demo />
  },
}
