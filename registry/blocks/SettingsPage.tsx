import { useState } from 'react'
import { Card, Form, Input, Tabs } from '@wii/ui'

export type SettingsPageProps = {
  initialWorkspaceName?: string
  onSave?: (name: string) => void
}

export function SettingsPage({ initialWorkspaceName = '默认工作区', onSave }: SettingsPageProps) {
  const [name, setName] = useState(initialWorkspaceName)
  const [error, setError] = useState('')

  return (
    <Tabs.Root defaultValue="general">
      <Tabs.List aria-label="设置分组">
        <Tabs.Trigger value="general">通用</Tabs.Trigger>
        <Tabs.Trigger value="security">安全</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="general">
        <Card.Root>
          <Card.Header>
            <Card.Title>工作区设置</Card.Title>
          </Card.Header>
          <Card.Content>
            <Form.Root
              onSubmit={() => {
                if (!name.trim()) {
                  setError('工作区名称不能为空')
                  return
                }
                setError('')
                onSave?.(name.trim())
              }}
            >
              <Form.Field label="工作区名称" error={error} required>
                {p => <Input {...p} value={name} onChange={e => setName(e.target.value)} />}
              </Form.Field>
              <Form.Submit>保存设置</Form.Submit>
            </Form.Root>
          </Card.Content>
        </Card.Root>
      </Tabs.Content>
      <Tabs.Content value="security">
        <Card.Root>
          <Card.Header>
            <Card.Title>访问与权限</Card.Title>
          </Card.Header>
          <Card.Content>权限策略由宿主身份系统托管。</Card.Content>
        </Card.Root>
      </Tabs.Content>
    </Tabs.Root>
  )
}
