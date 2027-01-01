import type { Meta, StoryObj } from '@storybook/react-vite'
import { SplitPanel, UIProvider } from '@weimin96/wiui'

const meta = {
  title: 'P1/SplitPanel',
  component: SplitPanel.Group,
} satisfies Meta<typeof SplitPanel.Group>

export default meta
type Story = StoryObj<typeof meta>

export const ResizableWorkspace: Story = {
  args: { children: null },
  render: () => (
    <UIProvider theme="light">
      <SplitPanel.Group storageKey="storybook-split-demo">
        <SplitPanel.Pane id="nav" label="对象列表" defaultSize={35} minSize={160}>
          <strong>对象列表</strong>
          <p>支持键盘方向键调整宽度、双击分隔条复位。</p>
        </SplitPanel.Pane>
        <SplitPanel.Handle before="nav" after="detail" />
        <SplitPanel.Pane id="detail" label="详情面板" defaultSize={65} minSize={220}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>详情面板</strong>
            <SplitPanel.ResetButton />
          </div>
          <p>容器宽度小于断点时自动切换为窄屏标签视图。</p>
        </SplitPanel.Pane>
      </SplitPanel.Group>
    </UIProvider>
  ),
}
