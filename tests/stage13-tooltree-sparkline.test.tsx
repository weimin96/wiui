import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  Sparkline,
  ToolCallTree,
  UIProvider,
  type ToolCallTreeNode,
} from '../packages/ui/src/index.js'

describe('Stage 13: ToolCallTree (P0 nested & parallel tool calls)', () => {
  const nodes: ToolCallTreeNode[] = [
    {
      id: 'root',
      name: 'plan_changes',
      status: 'completed',
      durationMs: 220,
      children: [
        { id: 'c1', name: 'read_file', status: 'completed', durationMs: 32, parallel: true, output: 'ok' },
        { id: 'c2', name: 'run_tests', status: 'running', durationMs: 180, parallel: true },
      ],
    },
  ]

  it('renders nested parallel calls, collapses/expands, and cancels running nodes', () => {
    const onCancelNode = vi.fn()
    render(
      <UIProvider>
        <ToolCallTree title="Agent Tools" nodes={nodes} onCancelNode={onCancelNode} />
      </UIProvider>,
    )

    expect(screen.getByText('3 calls · 1 running')).toBeInTheDocument()
    expect(screen.getByText('run_tests')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancelNode).toHaveBeenCalledWith('c2')

    fireEvent.click(screen.getByRole('button', { name: 'Collapse all' }))
    expect(screen.queryByText('run_tests')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }))
    expect(screen.getByText('run_tests')).toBeInTheDocument()
  })
})

describe('Stage 13: Sparkline data visualization', () => {
  it('renders area/bar variants and computes signed delta automatically', () => {
    const { container, rerender } = render(
      <UIProvider>
        <Sparkline data={[10, 14, 12, 20]} showDelta ariaLabel="Latency trend" />
      </UIProvider>,
    )

    expect(screen.getByRole('img', { name: 'Latency trend' })).toBeInTheDocument()
    expect(screen.getByText('+100.0%')).toBeInTheDocument()
    expect(container.querySelector('[data-wii-sparkline]')?.getAttribute('data-tone')).toBe('positive')

    rerender(
      <UIProvider>
        <Sparkline data={[20, 15, 10]} variant="bar" showDelta ariaLabel="Error drop" />
      </UIProvider>,
    )
    expect(screen.getByText('-50.0%')).toBeInTheDocument()
    expect(container.querySelectorAll('rect')).toHaveLength(3)
    expect(container.querySelector('[data-wii-sparkline]')?.getAttribute('data-tone')).toBe('negative')
  })
})
