import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button, CommandCenter, ContextMenu, Sortable, UIProvider } from '@weimin96/wiui'

const meta = {
  title: 'P2/CommandsAndSortable',
  component: CommandCenter,
} satisfies Meta<typeof CommandCenter>

export default meta
type Story = StoryObj<typeof meta>

export const InteractiveSuite: Story = {
  args: { items: [] },
  render: () => {
    function Demo() {
      const [open, setOpen] = useState(false)
      const [items, setItems] = useState([
        { id: '1', name: '步骤一：加载索引' },
        { id: '2', name: '步骤二：执行检索' },
        { id: '3', name: '步骤三：生成摘要' },
      ])

      return (
        <UIProvider theme="light">
          <div style={{ display: 'grid', gap: '16px', maxWidth: '420px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button variant="primary" onClick={() => setOpen(true)}>
                打开命令中心 (⌘K)
              </Button>
            </div>

            <CommandCenter
              open={open}
              onOpenChange={setOpen}
              items={[
                { id: 'new', label: '新建工作区', shortcut: '⌘N', onSelect: () => {} },
                { id: 'reset', label: '复位布局', onSelect: () => {} },
              ]}
            />

            <Sortable
              items={items}
              onReorder={setItems}
              getLabel={i => i.name}
              renderItem={i => <span>{i.name}</span>}
            />

            <ContextMenu.Root>
              <ContextMenu.Trigger>
                <div
                  tabIndex={0}
                  style={{
                    padding: '16px',
                    border: '1px dashed var(--wii-border)',
                    borderRadius: '8px',
                  }}
                >
                  右键或按 Shift+F10 打开上下文菜单
                </div>
              </ContextMenu.Trigger>
              <ContextMenu.Content>
                <ContextMenu.Item>复制配置</ContextMenu.Item>
                <ContextMenu.Item>设为默认</ContextMenu.Item>
                <ContextMenu.Separator />
                <ContextMenu.Item danger>删除</ContextMenu.Item>
              </ContextMenu.Content>
            </ContextMenu.Root>
          </div>
        </UIProvider>
      )
    }
    return <Demo />
  },
}
