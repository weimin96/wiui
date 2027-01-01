import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AgentTimeline, ApprovalCard, Citation, ToolCall, UIProvider } from '@weimin96/wiui'

describe('ToolCall, Citation, ApprovalCard & AgentTimeline (P4.3)', () => {
  it('distinguishes pending, running, partial, denied, and failed tool states', () => {
    render(
      <UIProvider>
        <ToolCall tool={{ id: '1', name: 'search_kb', status: 'pending' }} />
        <ToolCall tool={{ id: '2', name: 'sync_index', status: 'running' }} />
        <ToolCall tool={{ id: '3', name: 'batch_import', status: 'partial', summary: '完成 8/10' }} />
        <ToolCall tool={{ id: '4', name: 'drop_table', status: 'denied' }} />
        <ToolCall tool={{ id: '5', name: 'push_release', status: 'failed', error: '超时' }} />
      </UIProvider>,
    )

    expect(screen.getByText('等待中')).toBeInTheDocument()
    expect(screen.getByText('执行中')).toBeInTheDocument()
    expect(screen.getByText('部分完成')).toBeInTheDocument()
    expect(screen.getByText('已拒绝')).toBeInTheDocument()
    expect(screen.getByText('失败')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('超时')
  })

  it('shows target and impact on ApprovalCard and delegates execution to host callbacks', () => {
    const onApprove = vi.fn()
    const onDeny = vi.fn()
    const onCite = vi.fn()

    render(
      <UIProvider>
        <ApprovalCard
          approval={{
            id: 'ap-1',
            target: '生产环境 MCP 路由表',
            impact: '将重启 3 个只读连接器，持续约 5 秒',
            status: 'pending',
          }}
          onApprove={onApprove}
          onDeny={onDeny}
        />
        <Citation
          citations={[{ id: 'c1', title: '部署手册', source: 'docs/release.md' }]}
          onSelect={onCite}
        />
        <AgentTimeline
          steps={[
            { id: 's1', title: '检索知识库', status: 'completed' },
            { id: 's2', title: '等待人工审批', status: 'pending' },
          ]}
        />
      </UIProvider>,
    )

    expect(screen.getByText(/生产环境 MCP 路由表/)).toBeInTheDocument()
    expect(screen.getByText(/将重启 3 个只读连接器/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '批准执行' }))
    expect(onApprove).toHaveBeenCalledWith('ap-1')

    fireEvent.click(screen.getByRole('button', { name: /部署手册/ }))
    expect(onCite).toHaveBeenCalledTimes(1)
  })
})
