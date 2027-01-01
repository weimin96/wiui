import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  ApprovalQueue,
  ConversationTree,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('Stage 14: ApprovalQueue & ConversationTree', () => {
  it('filters by risk and executes batch approvals in ApprovalQueue', () => {
    const onBatchDecision = vi.fn()
    render(
      <UIProvider>
        <ApprovalQueue
          items={[
            { id: 'a1', title: 'Deploy prod', target: 'prod', impact: 'High', risk: 'high', status: 'pending' },
            { id: 'a2', title: 'Format docs', target: 'docs', impact: 'Low', risk: 'low', status: 'pending' },
          ]}
          onBatchDecision={onBatchDecision}
        />
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'High' }))
    expect(screen.getByText('Deploy prod')).toBeInTheDocument()
    expect(screen.queryByText('Format docs')).toBeNull()

    fireEvent.click(screen.getByLabelText('Select Deploy prod'))
    fireEvent.click(screen.getByRole('button', { name: 'Approve (1)' }))
    expect(onBatchDecision).toHaveBeenCalledWith(['a1'], 'approved')
  })

  it('highlights active ancestor path and switches branches in ConversationTree', () => {
    const onSelectNode = vi.fn()
    const { container } = render(
      <UIProvider>
        <ConversationTree
          activeNodeId="n3"
          onSelectNode={onSelectNode}
          nodes={[
            { id: 'n1', parentId: null, role: 'user', label: 'Root prompt' },
            { id: 'n2', parentId: 'n1', role: 'assistant', label: 'Branch A' },
            { id: 'n3', parentId: 'n1', role: 'assistant', label: 'Branch B' },
          ]}
        />
      </UIProvider>,
    )

    expect(container.querySelectorAll('[data-on-path]').length).toBeGreaterThanOrEqual(2)
    fireEvent.click(screen.getByRole('button', { name: /Branch A/ }))
    expect(onSelectNode).toHaveBeenCalledWith('n2')
  })
})
