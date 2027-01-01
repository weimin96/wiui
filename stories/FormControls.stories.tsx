import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Checkbox, Form, Radio, Select, Switch, Textarea, UIProvider } from '@weimin96/wiui'

const meta = {
  title: 'Foundation/FormControls',
  component: Select,
} satisfies Meta<typeof Select>

export default meta
type Story = StoryObj<typeof meta>

export const SettingsFormControls: Story = {
  args: { options: [] },
  render: () => {
    function Demo() {
      const [freq, setFreq] = useState('5m')
      const [density, setDensity] = useState('default')
      const [autoSync, setAutoSync] = useState(true)
      const [notes, setNotes] = useState('')
      return (
        <UIProvider theme="light">
          <div style={{ maxWidth: '420px' }}>
            <Form.Root>
              <Form.Field label="同步频率">
                {p => (
                  <Select
                    {...p}
                    value={freq}
                    onValueChange={setFreq}
                    options={[
                      { value: '1m', label: '每 1 分钟' },
                      { value: '5m', label: '每 5 分钟' },
                      { value: '1h', label: '每小时' },
                    ]}
                  />
                )}
              </Form.Field>
              <Radio.Group aria-label="默认密度" value={density} onValueChange={setDensity} orientation="horizontal">
                <Radio.Item value="compact" label="紧凑" />
                <Radio.Item value="default" label="标准" />
                <Radio.Item value="comfortable" label="宽松" />
              </Radio.Group>
              <Switch label="后台自动同步" checked={autoSync} onCheckedChange={setAutoSync} />
              <Checkbox label="同步完成后发送通知" defaultChecked />
              <Form.Field label="备注">
                {p => <Textarea {...p} value={notes} onChange={e => setNotes(e.target.value)} placeholder="支持 Ctrl/Cmd+Enter 快速提交" />}
              </Form.Field>
            </Form.Root>
          </div>
        </UIProvider>
      )
    }
    return <Demo />
  },
}

export const RadioCards: Story = {
  args: { options: [] },
  render: () => (
    <UIProvider>
      <Radio.Group variant="card" orientation="horizontal" defaultValue="team" aria-label="共享范围">
        <Radio.Item value="private" label="仅自己" />
        <Radio.Item value="team" label="当前团队" />
        <Radio.Item value="public" label="公开" disabled />
      </Radio.Group>
    </UIProvider>
  ),
}
