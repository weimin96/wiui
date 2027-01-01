import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button, IconButton, Input, UIProvider } from '@weimin96/wiui'

const meta = {
  title: 'P1/Controls',
  component: Button,
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const ButtonVariants: Story = {
  render: () => (
    <UIProvider theme="light">
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <Button variant="primary">保存修改</Button>
        <Button variant="secondary">取消</Button>
        <Button variant="outline">导出</Button>
        <Button variant="ghost">更多</Button>
        <Button variant="danger">删除文件</Button>
        <IconButton aria-label="刷新">↻</IconButton>
      </div>
    </UIProvider>
  ),
}

export const AsyncSaveAndIME: Story = {
  render: () => {
    function Demo() {
      const [value, setValue] = useState('工作区配置')
      const [loading, setLoading] = useState(false)
      const [count, setCount] = useState(0)

      const submit = () => {
        if (loading) return
        setLoading(true)
        setCount(c => c + 1)
        setTimeout(() => setLoading(false), 500)
      }

      return (
        <UIProvider theme="light">
          <div style={{ display: 'grid', gap: '12px', maxWidth: '320px' }}>
            <Input
              aria-label="名称"
              value={value}
              onChange={e => setValue(e.target.value)}
              onEnter={submit}
            />
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <Button variant="primary" loading={loading} onClick={submit}>
                保存修改
              </Button>
              <span>已提交 {count} 次</span>
            </div>
          </div>
        </UIProvider>
      )
    }
    return <Demo />
  },
}
