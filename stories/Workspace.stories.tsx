import type { Meta, StoryObj } from '@storybook/react-vite'
import { useRef } from 'react'
import { Dock, FloatingWindow, Sidebar, Toolbar, UIProvider } from '@weimin96/wiui'

const meta = {
  title: 'P2/Workspace',
  component: FloatingWindow,
} satisfies Meta<typeof FloatingWindow>

export default meta
type Story = StoryObj<typeof meta>

export const ModraAndDevBridgeWorkspace: Story = {
  args: { id: 'modra', title: 'Modra 属性面板', children: null },
  render: () => {
    function Demo() {
      const stageRef = useRef<HTMLDivElement | null>(null)
      return (
        <UIProvider theme="light">
          <div style={{ display: 'grid', gap: '12px' }}>
            <Toolbar.Root aria-label="工作台工具栏">
              <Toolbar.Button variant="primary">运行任务</Toolbar.Button>
              <Toolbar.Button>对齐网格</Toolbar.Button>
              <Toolbar.Separator />
              <Toolbar.Button>导出布局</Toolbar.Button>
            </Toolbar.Root>
            <div style={{ display: 'grid', gap: '12px', gridTemplateColumns: '200px 1fr 240px' }}>
              <Sidebar.Root>
                <Sidebar.Header>
                  <strong>模块</strong>
                  <Sidebar.Toggle />
                </Sidebar.Header>
                <Sidebar.Nav>
                  <Sidebar.Item active>画布</Sidebar.Item>
                  <Sidebar.Item>任务</Sidebar.Item>
                </Sidebar.Nav>
              </Sidebar.Root>
              <div
                ref={stageRef}
                style={{
                  position: 'relative',
                  minHeight: '260px',
                  border: '1px dashed var(--wii-border)',
                  borderRadius: '8px',
                }}
              >
                <FloatingWindow
                  id="modra-inspector"
                  title="Modra 属性面板"
                  boundsRef={stageRef}
                  defaultRect={{ x: 16, y: 16, width: 240, height: 160 }}
                >
                  X / Y / 吸附边界实时约束
                </FloatingWindow>
              </div>
              <Dock title="DevBridge 任务详情">
                任务 #42 · 运行中
              </Dock>
            </div>
          </div>
        </UIProvider>
      )
    }
    return <Demo />
  },
}
