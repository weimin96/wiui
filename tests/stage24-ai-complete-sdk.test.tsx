import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import {
  AgentGraph,
  ArtifactViewer,
  PromptEditor,
  RunReplay,
  adaptAnthropicStreamEvent,
  adaptOpenAIResponsesEvent,
  adaptVercelAIDataChunk,
} from '@weimin96/wiui'

describe('Stage 24: AI Core Components & SDK Stream Adapters', () => {
  it('ArtifactViewer switches versions, formats JSON, and triggers copy/download', () => {
    const onCopy = vi.fn()
    render(
      <ArtifactViewer
        title="config.json"
        kind="json"
        content='{"a":1}'
        versions={[
          { id: 'v1', label: 'v1', content: '{"a":1}' },
          { id: 'v2', label: 'v2', content: '{"a":2}' },
        ]}
        onCopy={onCopy}
      />,
    )
    expect(screen.getByText(/"a": 2/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Artifact version'), { target: { value: 'v1' } })
    expect(screen.getByText(/"a": 1/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(onCopy).toHaveBeenCalledWith('{"a":1}')
  })

  it('PromptEditor inserts token suggestions and extracts files/variables/commands on submit', () => {
    const onSubmit = vi.fn()
    render(
      <PromptEditor
        suggestions={[
          { id: 'f1', kind: 'file', label: '@data-grid.tsx', insertText: '@data-grid.tsx' },
          { id: 'v1', kind: 'variable', label: '{{target}}', insertText: '{{target}}' },
          { id: 'c1', kind: 'command', label: '/review', insertText: '/review' },
        ]}
        onSubmit={onSubmit}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '/review' }))
    fireEvent.click(screen.getByRole('button', { name: '@data-grid.tsx' }))
    fireEvent.click(screen.getByRole('button', { name: '{{target}}' }))
    fireEvent.click(screen.getByRole('button', { name: 'Run' }))
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        commands: ['/review'],
        files: ['data-grid.tsx'],
        variables: ['target'],
      }),
    )
  })

  it('AgentGraph renders nodes and invokes onSelectNode', () => {
    const onSelectNode = vi.fn()
    render(
      <AgentGraph
        nodes={[
          { id: 'planner', label: 'Planner', status: 'completed' },
          { id: 'coder', label: 'Coder', status: 'running' },
        ]}
        edges={[{ id: 'e1', from: 'planner', to: 'coder', label: 'spec' }]}
        onSelectNode={onSelectNode}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Coder (running)' }))
    expect(onSelectNode).toHaveBeenCalledWith(expect.objectContaining({ id: 'coder' }))
  })

  it('RunReplay steps through frames via Next/Prev controls', () => {
    render(
      <RunReplay
        frames={[
          { id: 'f1', timestamp: '10:00:01', label: 'Plan generated', kind: 'message' },
          { id: 'f2', timestamp: '10:00:03', label: 'Run tests', kind: 'tool', summary: '575 passed' },
        ]}
      />,
    )
    expect(screen.getByText('Plan generated')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Run tests')).toBeTruthy()
    expect(screen.getByText('575 passed')).toBeTruthy()
  })

  it('AI SDK adapters normalize OpenAI, Vercel AI, and Anthropic stream events', () => {
    expect(adaptOpenAIResponsesEvent('response.output_text.delta', { delta: 'Hi' })).toEqual({
      type: 'text.delta',
      delta: 'Hi',
    })
    expect(adaptOpenAIResponsesEvent('response.completed', {})).toEqual({ type: 'message.done' })
    expect(adaptVercelAIDataChunk('0:"world"')).toEqual({ type: 'text.delta', delta: 'world' })
    expect(adaptVercelAIDataChunk('d:{"finishReason":"stop"}')).toEqual({ type: 'message.done' })
    expect(
      adaptAnthropicStreamEvent('content_block_delta', { delta: { type: 'text_delta', text: 'hello' } }),
    ).toEqual({ type: 'text.delta', delta: 'hello' })
    expect(adaptAnthropicStreamEvent('message_stop', {})).toEqual({ type: 'message.done' })
  })
})
