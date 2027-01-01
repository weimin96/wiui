import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { UIProvider, type AIMessage } from '../packages/ui/src/index.js'
import { ChatWorkspace } from '../registry/blocks/ChatWorkspace.js'

describe('Stage 4: AI Agent Studio end-to-end ChatWorkspace workflow', () => {
  it('renders execution plan, streaming markdown, tool calls, approval, diff review, and token usage', () => {
    const onSend = vi.fn()
    const onApprove = vi.fn()
    const onAcceptChange = vi.fn()
    const onRejectChange = vi.fn()

    const messages: AIMessage[] = [
      {
        id: 'm1',
        sessionId: 's1',
        role: 'assistant',
        status: 'completed',
        lastSeq: 2,
        chunks: [{ seq: 1, text: '### 已定位问题\n\n准备修复编辑身份映射。' }],
        content: '### 已定位问题\n\n准备修复编辑身份映射。',
        citations: [{ id: 'c1', title: 'data-grid.tsx', source: 'packages/ui/src/components/data-grid.tsx' }],
        toolCalls: [{ id: 't1', name: 'read_file', status: 'completed', summary: '读取 data-grid.tsx' }],
        approvals: [{ id: 'ap1', target: 'data-grid.tsx', impact: '修改编辑事务提交逻辑', status: 'pending' }],
      },
    ]

    render(
      <UIProvider>
        <ChatWorkspace
          messages={messages}
          onSend={onSend}
          onApprove={onApprove}
          planSteps={[
            { id: 'p1', title: '分析根因', status: 'completed', durationMs: 120 },
            { id: 'p2', title: '应用补丁并验证', status: 'running' },
          ]}
          pendingChange={{
            id: 'chg-1',
            fileName: 'packages/ui/src/components/data-grid.tsx',
            before: 'row: pos.row',
            after: 'rowId: row.id',
          }}
          onAcceptChange={onAcceptChange}
          onRejectChange={onRejectChange}
          tokenUsage={{ promptTokens: 1200, completionTokens: 450, limit: 8000 }}
        />
      </UIProvider>,
    )

    expect(screen.getByText('Agent 执行计划')).toBeInTheDocument()
    expect(screen.getByText('已定位问题')).toBeInTheDocument()
    expect(screen.getByText('read_file')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '接受修改' }))
    expect(onAcceptChange).toHaveBeenCalledWith('chg-1')

    fireEvent.click(screen.getByRole('button', { name: '拒绝修改' }))
    expect(onRejectChange).toHaveBeenCalledWith('chg-1')
  })
})
