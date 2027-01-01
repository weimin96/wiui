import { useState } from 'react'
import {
  Alert,
  Badge,
  Card,
  Checkbox,
  Form,
  Input,
  Radio,
  Select,
  Separator,
  SplitButton,
  Stack,
  Switch,
  Tabs,
  Textarea,
} from '@weimin96/wiui'

export type SettingsPageProps = {
  initialWorkspaceName?: string
  onSave?: (payload: {
    name: string
    syncInterval: string
    density: string
    autoSync: boolean
    notify: boolean
    notes: string
  }) => void
}

export function SettingsPage({ initialWorkspaceName = '默认工作区', onSave }: SettingsPageProps) {
  const [name, setName] = useState(initialWorkspaceName)
  const [syncInterval, setSyncInterval] = useState('5m')
  const [density, setDensity] = useState('default')
  const [autoSync, setAutoSync] = useState(true)
  const [notify, setNotify] = useState(true)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [savedMsg, setSavedMsg] = useState('')

  const submitSave = () => {
    if (!name.trim()) {
      setError('工作区名称不能为空')
      setSavedMsg('')
      return
    }
    setError('')
    setSavedMsg(`已保存「${name.trim()}」（${syncInterval}）`)
    onSave?.({ name: name.trim(), syncInterval, density, autoSync, notify, notes })
  }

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
            <Badge tone={autoSync ? 'success' : 'neutral'}>{autoSync ? '自动同步开启' : '手动同步'}</Badge>
          </Card.Header>
          <Card.Content>
            <Form.Root onSubmit={submitSave}>
              <Stack gap="md">
                <Form.Field label="工作区名称" error={error} required>
                  {p => <Input {...p} value={name} onChange={e => setName(e.target.value)} />}
                </Form.Field>
                <Form.Field label="同步频率">
                  {p => (
                    <Select
                      {...p}
                      aria-label="同步频率"
                      value={syncInterval}
                      onValueChange={setSyncInterval}
                      options={[
                        { value: '1m', label: '每 1 分钟' },
                        { value: '5m', label: '每 5 分钟' },
                        { value: '1h', label: '每小时' },
                      ]}
                    />
                  )}
                </Form.Field>
                <Radio.Group
                  aria-label="默认密度"
                  value={density}
                  onValueChange={setDensity}
                  orientation="horizontal"
                >
                  <Radio.Item value="compact" label="紧凑" />
                  <Radio.Item value="default" label="标准" />
                  <Radio.Item value="comfortable" label="宽松" />
                </Radio.Group>
                <Separator />
                <Switch label="后台自动同步" checked={autoSync} onCheckedChange={setAutoSync} />
                <Checkbox
                  label="同步完成后通知"
                  checked={notify}
                  onChange={e => setNotify(e.target.checked)}
                />
                <Form.Field label="变更备注">
                  {p => (
                    <Textarea
                      {...p}
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="可选：说明本次配置调整"
                    />
                  )}
                </Form.Field>
                {savedMsg && <Alert variant="success">{savedMsg}</Alert>}
                <SplitButton
                  label="保存设置"
                  onPrimaryClick={submitSave}
                  items={[
                    {
                      id: 'reset',
                      label: '恢复默认值',
                      onSelect: () => {
                        setName(initialWorkspaceName)
                        setSyncInterval('5m')
                        setDensity('default')
                        setAutoSync(true)
                        setSavedMsg('已恢复默认设置')
                      },
                    },
                  ]}
                />
              </Stack>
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
