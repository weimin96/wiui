import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Accordion,
  Banner,
  DiffViewer,
  ExecutionPlan,
  Input,
  InputGroup,
  KeyValue,
  MessageBranch,
  PasswordInput,
  PropertyGrid,
  SearchInput,
  SegmentedControl,
  ShortcutRecorder,
  StreamingMarkdown,
  TagsInput,
  UIProvider,
} from '@weimin96/wiui'

const meta: Meta = {
  title: 'Flagship & Primitives/Overview',
  decorators: [
    Story => (
      <UIProvider theme="light" preset="clean" locale="zh-CN">
        <div style={{ maxWidth: 640, display: 'grid', gap: 16, padding: 16 }}>
          <Story />
        </div>
      </UIProvider>
    ),
  ],
}

export default meta
type Story = StoryObj

export const CorePrimitives: Story = {
  render: () => (
    <>
      <Banner tone="info" title="Wii UI 160 项组件就绪" dismissible>
        支持多语言、RTL、Touch 预设与按领域样式加载。
      </Banner>
      <SegmentedControl
        aria-label="模式"
        defaultValue="studio"
        options={[
          { value: 'clean', label: 'Clean' },
          { value: 'studio', label: 'Studio' },
          { value: 'touch', label: 'Touch' },
        ]}
      />
      <SearchInput placeholder="搜索组件或命令…" aria-label="搜索" />
      <PasswordInput defaultValue="secret-key" aria-label="密钥" />
      <InputGroup.Root>
        <InputGroup.Addon>https://</InputGroup.Addon>
        <InputGroup.Control>
          <Input defaultValue="wii-ui" aria-label="域名" />
        </InputGroup.Control>
        <InputGroup.Addon>.dev</InputGroup.Addon>
      </InputGroup.Root>
      <TagsInput defaultValue={['React 19', 'TypeScript']} aria-label="标签" />
      <Accordion.Root defaultValue="a" collapsible>
        <Accordion.Item value="a">
          <Accordion.Trigger>无障碍与对比度</Accordion.Trigger>
          <Accordion.Content>全部 22 组浅色/深色 Token 对比度通过 WCAG 2.2 AA 自动校验。</Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </>
  ),
}

export const WorkbenchAndAI: Story = {
  render: () => (
    <>
      <KeyValue
        bordered
        columns={2}
        items={[
          { key: 'catalog', label: '目录总量', value: '160 项' },
          { key: 'ssr', label: '纯 Node SSR', value: '已验证', mono: true },
        ]}
      />
      <DiffViewer
        fileName="theme.css"
        before="--wii-radius: 12px;"
        after="--wii-radius: 8px;"
      />
      <StreamingMarkdown
        streaming
        content={'## AI 诊断\n\n- 支持 **加粗** 与 `行内代码`\n\n```ts\nconst ok = true'}
      />
      <MessageBranch
        branches={[
          { id: '1', label: '简洁', content: '版本 1 内容' },
          { id: '2', label: '完整', content: '版本 2 内容' },
        ]}
      />
      <ExecutionPlan
        title="发布检查"
        steps={[
          { id: '1', title: '对比度校验', status: 'completed', durationMs: 32 },
          { id: '2', title: 'SSR 渲染验证', status: 'completed', durationMs: 18 },
        ]}
      />
      <PropertyGrid
        fields={[
          { id: 'grid', group: '画布', label: '吸附网格', type: 'number', value: 8, unit: 'px' },
          { id: 'snap', group: '画布', label: '磁力吸附', type: 'boolean', value: true },
        ]}
      />
      <ShortcutRecorder defaultValue="Meta+K" />
    </>
  ),
}
