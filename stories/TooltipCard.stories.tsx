import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Card, IconButton, OverflowTooltip, Tooltip, UIProvider } from '@weimin96/wiui'

const meta = {
  title: 'P1/TooltipAndCard',
  component: Card.Root,
} satisfies Meta<typeof Card.Root>

export default meta
type Story = StoryObj<typeof meta>

export const TruncatedTitleCard: Story = {
  render: () => (
    <UIProvider theme="light">
      <div style={{ maxWidth: '280px' }}>
        <Card.Root interactive>
          <Card.Header>
            <Card.Title>
              <Card.PrimaryAction onClick={() => {}}>
                <OverflowTooltip text="agent-memory/prod/2026-q4/architecture-decision-record-v2.md" />
              </Card.PrimaryAction>
            </Card.Title>
            <Card.Actions>
              <Tooltip.Root>
                <Tooltip.Trigger>
                  <IconButton aria-label="更多操作">⋮</IconButton>
                </Tooltip.Trigger>
                <Tooltip.Content>更多操作</Tooltip.Content>
              </Tooltip.Root>
            </Card.Actions>
          </Card.Header>
          <Card.Content>无图片摘要卡片，窄容器下标题截断可通过键盘读取全文。</Card.Content>
          <Card.Footer>
            <span>已同步</span>
            <Button size="sm" variant="outline">
              重试
            </Button>
          </Card.Footer>
        </Card.Root>
      </div>
    </UIProvider>
  ),
}
