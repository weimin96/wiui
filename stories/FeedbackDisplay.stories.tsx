import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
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
              <Avatar alt="Wii Admin" />
              <Spinner />
            </div>
            <Alert variant="warning" title="待确认变更">
              有 2 条本地配置尚未发布。
            </Alert>
            <Progress value={72} showValue />
            <Skeleton height={20} width="60%" />
            <Empty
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
