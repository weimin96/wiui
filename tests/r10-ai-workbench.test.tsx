import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  ArtifactPanel,
  CodeBlock,
  ConversationList,
  FileAttachment,
  ReasoningPanel,
  SourcePreview,
  TaskProgress,
  TokenUsage,
  ToolResult,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('R10 AI workbench & code/artifact components (9 components)', () => {
  it('keeps ReasoningPanel collapsed by default and toggles disclosure cleanly', async () => {
    const user = userEvent.setup()
    render(
      <UIProvider>
        <ReasoningPanel content="先检索文档再校验类型" durationMs={1200} />
        <ToolResult name="search_kb" status="completed" output='{"hits":3}' durationMs={42} />
        <TaskProgress title="索引构建" completed={3} total={4} status="running" />
      </UIProvider>,
    )

    expect(screen.queryByText('先检索文档再校验类型')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /思考过程/ }))
    expect(screen.getByText('先检索文档再校验类型')).toBeInTheDocument()
    expect(screen.getByText('{"hits":3}')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: '索引构建' })).toHaveAttribute('aria-valuenow', '75')
  })

  it('handles SourcePreview, FileAttachment, TokenUsage, CodeBlock, ArtifactPanel, and ConversationList', async () => {
    const user = userEvent.setup()
    const onOpenSource = vi.fn()
    const onRemoveAttach = vi.fn()
    const onCopy = vi.fn()
    const onSelectConv = vi.fn()

    render(
      <UIProvider>
        <SourcePreview
          citation={{ id: 'c1', title: '设计规范', source: 'DESIGN.md', excerpt: '高密度工作台优先' }}
          onOpen={onOpenSource}
        />
        <FileAttachment name="spec.pdf" sizeLabel="1.2 MB" onRemove={onRemoveAttach} />
        <TokenUsage promptTokens={1200} completionTokens={800} limit={4000} />
        <CodeBlock filename="app.ts" language="ts" code={'const x = 1\nexport default x'} onCopy={onCopy} />
        <ArtifactPanel title="生成报表" typeLabel="Markdown" version="v2">
          <div>报表正文</div>
        </ArtifactPanel>
        <ConversationList
          items={[
            { id: 's1', title: '组件库评审', updatedAt: '14:20', unreadCount: 2 },
            { id: 's2', title: '空间交互设计', updatedAt: '昨天' },
          ]}
          activeId="s1"
          onSelect={onSelectConv}
        />
      </UIProvider>,
    )

    await user.click(screen.getByRole('button', { name: '查看来源' }))
    expect(onOpenSource).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: '移除附件 spec.pdf' }))
    expect(onRemoveAttach).toHaveBeenCalledTimes(1)

    expect(screen.getByRole('progressbar', { name: 'Token 配额使用率' })).toHaveAttribute('aria-valuenow', '50')

    await user.click(screen.getByRole('button', { name: '复制代码' }))
    expect(onCopy).toHaveBeenCalledWith('const x = 1\nexport default x')

    expect(screen.getByText('报表正文')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /空间交互设计/ }))
    expect(onSelectConv).toHaveBeenCalledWith('s2')
  })
})
