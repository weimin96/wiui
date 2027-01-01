import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Toast, UIProvider, useToast } from '@weimin96/wiui'

const meta = {
  title: 'P1/Toast',
  component: Toast.Provider,
} satisfies Meta<typeof Toast.Provider>

export default meta
type Story = StoryObj<typeof meta>

function ToastButtons() {
  const toast = useToast()
  return (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
      <Button
        variant="primary"
        onClick={() => {
          const id = toast.show({ taskId: 'job-1', title: '正在发布…', variant: 'loading' })
          setTimeout(() => {
            toast.update(id, {
              title: '发布失败',
              description: '网络超时，修改已保留。',
              variant: 'danger',
              persistent: true,
              action: {
                label: '重试',
                onClick: () => toast.update(id, { title: '重新发布成功', variant: 'success', persistent: false }),
              },
            })
          }, 400)
        }}
      >
        异步任务失败并重试
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          for (let i = 0; i < 5; i += 1) {
            toast.show({ dedupeKey: 'rate-limit', title: '请求过于频繁', variant: 'warning' })
          }
        }}
      >
        重复 5 次合并计数
      </Button>
    </div>
  )
}

export const AsyncAndDedupe: Story = {
  args: { children: null },
  render: () => (
    <UIProvider theme="light">
      <Toast.Provider>
        <ToastButtons />
      </Toast.Provider>
    </UIProvider>
  ),
}
