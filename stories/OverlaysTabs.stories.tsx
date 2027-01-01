import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Drawer, DropdownMenu, Popover, Tabs, UIProvider } from '@weimin96/wiui'

const meta = {
  title: 'P1/OverlaysAndTabs',
  component: Tabs.Root,
} satisfies Meta<typeof Tabs.Root>

export default meta
type Story = StoryObj<typeof meta>

export const InteractiveSuite: Story = {
  args: { children: null },
  render: () => (
    <UIProvider theme="light">
      <div style={{ display: 'grid', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Drawer.Root side="right">
            <Drawer.Trigger>
              <Button variant="outline">打开右侧抽屉</Button>
            </Drawer.Trigger>
            <Drawer.Content>
              <Drawer.Header>
                <Drawer.Title>属性抽屉</Drawer.Title>
              </Drawer.Header>
              <Drawer.Body>抽屉正文区域，支持独立滚动。</Drawer.Body>
              <Drawer.Footer>
                <Drawer.Close>
                  <Button>关闭</Button>
                </Drawer.Close>
              </Drawer.Footer>
            </Drawer.Content>
          </Drawer.Root>

          <Popover.Root>
            <Popover.Trigger>
              <Button variant="outline">打开 Popover</Button>
            </Popover.Trigger>
            <Popover.Content>
              <p style={{ margin: '0 0 8px' }}>可交互气泡面板</p>
              <Popover.Close>
                <Button size="sm" variant="primary">
                  确认
                </Button>
              </Popover.Close>
            </Popover.Content>
          </Popover.Root>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <Button variant="outline">打开菜单</Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content>
              <DropdownMenu.Item>重命名</DropdownMenu.Item>
              <DropdownMenu.Item>复制标识</DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item danger>删除</DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>

        <Tabs.Root defaultValue="a">
          <Tabs.List aria-label="示例标签">
            <Tabs.Trigger value="a">概览</Tabs.Trigger>
            <Tabs.Trigger value="b">日志</Tabs.Trigger>
            <Tabs.Trigger value="c">权限</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="a">概览内容</Tabs.Content>
          <Tabs.Content value="b">日志内容</Tabs.Content>
          <Tabs.Content value="c">权限内容</Tabs.Content>
        </Tabs.Root>
      </div>
    </UIProvider>
  ),
}
