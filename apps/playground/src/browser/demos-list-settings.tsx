import { useState } from 'react'
import { Badge, Button, IconButton, Input, List, NativeSelect, SettingsGroup, SettingsRow, Switch } from '@weimin96/wiui'
import { FileText, Info, Server, Terminal } from 'lucide-react'
import type { DemoRegistry } from './types.js'

function ListDemo() {
  const [selected, setSelected] = useState('a')
  const [copies, setCopies] = useState(0)
  return (
    <div className="browser-demo-stack" style={{ width: '100%', maxWidth: 520 }}>
      <List.Root density="compact" dividers aria-label="工作记录">
        <List.Item selected={selected === 'a'} onClick={() => setSelected('a')}>
          <List.Leading><Terminal size={18} aria-hidden="true" /></List.Leading>
          <List.Content><List.Title>构建项目</List.Title><List.Meta>本地工作区 · 10:42</List.Meta></List.Content>
          <List.Trailing><Badge tone="success" variant="plain">已完成</Badge></List.Trailing>
        </List.Item>
        <List.Item selected={selected === 'b'} onClick={() => setSelected('b')}
          actions={<List.Actions><Button size="xs" variant="outline" onClick={() => setCopies(n => n + 1)}>复制</Button></List.Actions>}>
          <List.Leading><FileText size={18} aria-hidden="true" /></List.Leading>
          <List.Content><List.Title>分析接口文档及历史记录</List.Title><List.Meta>接口说明 · 等待检查</List.Meta></List.Content>
          <List.Trailing><Badge tone="warning" variant="plain">待处理</Badge></List.Trailing>
        </List.Item>
        <List.Item disabled onClick={() => setSelected('c')}>
          <List.Leading><Server size={18} aria-hidden="true" /></List.Leading>
          <List.Content><List.Title>同步归档</List.Title><List.Meta>暂不可用</List.Meta></List.Content>
        </List.Item>
        <List.Item>
          <List.Content><List.Title>仅展示</List.Title><List.Meta>不产生额外焦点</List.Meta></List.Content>
        </List.Item>
      </List.Root>
      <span className="browser-demo-feedback" aria-live="polite">选中：{selected} · 复制：{copies}</span>
    </div>
  )
}

function SettingsDemo({ standalone = false }: { standalone?: boolean }) {
  const [mode, setMode] = useState('auto')
  const [automatic, setAutomatic] = useState(false)
  const [address, setAddress] = useState('')
  const [help, setHelp] = useState(false)
  const modeRow = <SettingsRow label="连接模式" htmlFor="example-mode" description="选择默认连接行为" controlWidth={220}
    labelAdornment={<IconButton size="xs" variant="ghost" aria-label="连接模式帮助" onClick={() => setHelp(v => !v)}><Info size={15} /></IconButton>}>
      <NativeSelect id="example-mode" value={mode} onChange={e => setMode(e.target.value)}>
        <option value="auto">自动</option><option value="manual">手动</option>
      </NativeSelect>
    </SettingsRow>
  return <div className="browser-demo-stack" style={{ width: '100%', maxWidth: 630 }}>
    {standalone ? modeRow : <SettingsGroup title="连接" density="compact" description="配置本地连接偏好">
      {modeRow}
      <SettingsRow label="启动时连接" htmlFor="example-automatic" description="仅在本机启动时生效">
        <Switch id="example-automatic" checked={automatic} onCheckedChange={setAutomatic} />
      </SettingsRow>
      <SettingsRow label="服务地址" htmlFor="example-address" controlWidth={220}
        error={!address ? '请输入服务地址' : undefined} errorId="example-address-error">
        <Input id="example-address" value={address} invalid={!address} aria-describedby={!address ? 'example-address-error' : undefined} onChange={e => setAddress(e.target.value)} />
      </SettingsRow>
      <SettingsRow label="已锁定的策略" htmlFor="example-locked" disabled>
        <NativeSelect id="example-locked"><option>组织默认策略</option></NativeSelect>
      </SettingsRow>
    </SettingsGroup>}
    {help && <span className="browser-demo-feedback">自动模式由宿主配置决定。</span>}
  </div>
}

export const listSettingsDemos: DemoRegistry = {
  List: {
    summary: '轻量的多行列表，原生主按钮与行尾独立操作完全分离，支持选中、禁用和静态行。',
    variants: [{ id: 'interactive', label: '可选择列表' }],
    render: () => <ListDemo />,
    code: () => `<List.Root density="compact" dividers>
  <List.Item selected onClick={openRecord}>
    <List.Leading><FileIcon /></List.Leading>
    <List.Content><List.Title>构建项目</List.Title><List.Meta>本地工作区</List.Meta></List.Content>
    <List.Trailing><Badge tone="success" variant="plain">已完成</Badge></List.Trailing>
  </List.Item>
  <List.Item onClick={openDocument} actions={<List.Actions><Button size="xs" onClick={copyDocument}>复制</Button></List.Actions>}>
    <List.Content><List.Title>接口文档</List.Title><List.Meta>等待检查</List.Meta></List.Content>
  </List.Item>
</List.Root>`,
  },
  SettingsGroup: {
    summary: '设置分组按实际容器宽度切换左右列或纵向布局。',
    variants: [{ id: 'default', label: '紧凑设置' }],
    render: () => <SettingsDemo />,
    code: () => `<SettingsGroup title="连接" density="compact">
  <SettingsRow htmlFor="mode" label="连接模式" controlWidth={220}>
    <NativeSelect id="mode"><option>自动</option><option>手动</option></NativeSelect>
  </SettingsRow>
  <SettingsRow htmlFor="automatic" label="启动时连接">
    <Switch id="automatic" defaultChecked />
  </SettingsRow>
</SettingsGroup>`,
  },
  SettingsRow: {
    summary: '可访问的原生设置行，label 与控件关联，帮助操作独立。',
    variants: [{ id: 'default', label: '标签与控件' }],
    render: () => <SettingsDemo standalone />,
    code: () => `<SettingsRow label="连接模式" htmlFor="mode" description="选择默认连接行为" controlWidth={220}>
  <NativeSelect id="mode"><option>自动</option><option>手动</option></NativeSelect>
</SettingsRow>`,
  },
}
