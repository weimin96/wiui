import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import {
  Badge,
  Button,
  Combobox,
  Inspector,
  Slider,
  StatusBar,
  Toolbar,
  UIProvider,
  Workspace,
} from '../packages/ui/src/index.js'

const meta: Meta = {
  title: 'Workbench/R5 High-Density Workbench',
  decorators: [
    Story => (
      <UIProvider theme="light" density="compact">
        <Story />
      </UIProvider>
    ),
  ],
}

export default meta

function WorkbenchDemo() {
  const [narrow, setNarrow] = useState(false)
  const [model, setModel] = useState('claude-4')
  const [temperature, setTemperature] = useState(70)
  const [lastAction, setLastAction] = useState('等待操作')

  return (
    <div style={{ display: 'grid', gap: '12px' }}>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <Button size="sm" variant="outline" onClick={() => setNarrow(v => !v)}>
          {narrow ? '恢复宽工具栏' : '模拟窄工具栏 (240px)'}
        </Button>
        <Badge tone="primary">{lastAction}</Badge>
      </div>
      <Workspace
        header={
          <div style={{ width: narrow ? '240px' : '100%' }}>
            <Toolbar.Adaptive
              aria-label="工作台操作栏"
              actions={[
                { id: 'save', label: '保存', priority: 'primary', onSelect: () => setLastAction('已保存') },
                { id: 'export', label: '导出', onSelect: () => setLastAction('已导出') },
                { id: 'share', label: '分享', onSelect: () => setLastAction('已分享') },
                { id: 'duplicate', label: '复制', onSelect: () => setLastAction('已复制') },
                { id: 'delete', label: '删除', danger: true, onSelect: () => setLastAction('已删除') },
              ]}
            />
          </div>
        }
        inspector={
          <Inspector.Root title="节点检查器">
            <Inspector.Section title="模型与采样">
              <Inspector.Row label="模型">
                <Combobox
                  aria-label="选择模型"
                  options={[
                    { value: 'claude-4', label: 'Claude 4 Sonnet' },
                    { value: 'gemini-3', label: 'Gemini 3 Pro' },
                    { value: 'gpt-5', label: 'GPT-5 Mini' },
                  ]}
                  value={model}
                  onValueChange={setModel}
                />
              </Inspector.Row>
              <Inspector.Row label="温度">
                <Slider
                  aria-label="采样温度"
                  min={0}
                  max={100}
                  value={temperature}
                  onValueChange={setTemperature}
                  showValue
                />
              </Inspector.Row>
            </Inspector.Section>
          </Inspector.Root>
        }
        statusBar={
          <StatusBar.Root>
            <StatusBar.Section>
              <StatusBar.Item>模型: {model}</StatusBar.Item>
              <StatusBar.Item>温度: {(temperature / 100).toFixed(2)}</StatusBar.Item>
            </StatusBar.Section>
            <StatusBar.Section align="end">
              <StatusBar.Item>{lastAction}</StatusBar.Item>
            </StatusBar.Section>
          </StatusBar.Root>
        }
      >
        <div style={{ padding: '16px', minHeight: '180px' }}>
          <strong>主画布预览</strong>
          <p>切换上方工具栏宽度以观察主操作保留与次要操作收纳。</p>
        </div>
      </Workspace>
    </div>
  )
}

export const HighDensityWorkspace: StoryObj = {
  render: () => <WorkbenchDemo />,
}
