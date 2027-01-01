import { describe, expect, it } from 'vitest'
import {
  adaptAnthropicStreamEvent,
  adaptOpenAIResponsesEvent,
  adaptVercelAIDataChunk,
  createOpenAIResponsesAdapter,
} from '@weimin96/wiui'

describe('Stage 37 — OpenAI Responses API stateful tool-calling & protocol replay (R6–R7)', () => {
  it('replays official OpenAI Responses API function_call sequence (output_item.added -> arguments.delta -> done)', () => {
    const adapter = createOpenAIResponsesAdapter()

    const events: Array<[string, Record<string, unknown>]> = [
      [
        'response.output_item.added',
        {
          type: 'response.output_item.added',
          sequence_number: 1,
          output_index: 0,
          item: {
            id: 'fc_12345xyz',
            type: 'function_call',
            status: 'in_progress',
            call_id: 'call_12345xyz',
            name: 'get_weather',
            arguments: '',
          },
        },
      ],
      [
        'response.function_call_arguments.delta',
        {
          type: 'response.function_call_arguments.delta',
          sequence_number: 2,
          item_id: 'fc_12345xyz',
          output_index: 0,
          delta: '{"location":',
        },
      ],
      [
        'response.function_call_arguments.delta',
        {
          type: 'response.function_call_arguments.delta',
          sequence_number: 3,
          item_id: 'fc_12345xyz',
          output_index: 0,
          delta: '"Paris, France"}',
        },
      ],
      [
        'response.function_call_arguments.done',
        {
          type: 'response.function_call_arguments.done',
          sequence_number: 4,
          item_id: 'fc_12345xyz',
          output_index: 0,
          arguments: '{"location":"Paris, France"}',
        },
      ],
      [
        'response.output_item.done',
        {
          type: 'response.output_item.done',
          sequence_number: 5,
          output_index: 0,
          item: {
            id: 'fc_12345xyz',
            type: 'function_call',
            status: 'completed',
            call_id: 'call_12345xyz',
            name: 'get_weather',
            arguments: '{"location":"Paris, France"}',
          },
        },
      ],
      ['response.completed', { type: 'response.completed', sequence_number: 6 }],
    ]

    const chunks = events.map(([name, payload]) => adapter.push(name, payload)).filter(Boolean)

    expect(chunks).toEqual([
      {
        type: 'tool.start',
        toolCallId: 'call_12345xyz',
        itemId: 'fc_12345xyz',
        toolName: 'get_weather',
        arguments: '',
      },
      {
        type: 'tool.delta',
        toolCallId: 'call_12345xyz',
        itemId: 'fc_12345xyz',
        toolName: 'get_weather',
        argumentsDelta: '{"location":',
        arguments: '{"location":',
      },
      {
        type: 'tool.delta',
        toolCallId: 'call_12345xyz',
        itemId: 'fc_12345xyz',
        toolName: 'get_weather',
        argumentsDelta: '"Paris, France"}',
        arguments: '{"location":"Paris, France"}',
      },
      {
        type: 'tool.done',
        toolCallId: 'call_12345xyz',
        itemId: 'fc_12345xyz',
        toolName: 'get_weather',
        arguments: '{"location":"Paris, France"}',
      },
      { type: 'message.done' },
    ])

    expect(adapter.getToolCalls()).toEqual([
      {
        itemId: 'fc_12345xyz',
        callId: 'call_12345xyz',
        name: 'get_weather',
        arguments: '{"location":"Paris, France"}',
        done: true,
      },
    ])
  })

  it('correlates parallel tool calls, deduplicates replayed sequence_number events, and handles incomplete/failed streams', () => {
    const adapter = createOpenAIResponsesAdapter()

    // Two interleaved parallel tool calls
    adapter.push('response.output_item.added', {
      sequence_number: 10,
      item: { id: 'fc_a', type: 'function_call', call_id: 'call_a', name: 'search_docs', arguments: '' },
    })
    adapter.push('response.output_item.added', {
      sequence_number: 11,
      item: { id: 'fc_b', type: 'function_call', call_id: 'call_b', name: 'read_file', arguments: '' },
    })

    // Duplicate sequence_number is ignored
    const dup = adapter.push('response.function_call_arguments.delta', {
      sequence_number: 11,
      item_id: 'fc_a',
      delta: 'IGNORED',
    })
    expect(dup).toBeNull()

    const deltaA = adapter.push('response.function_call_arguments.delta', {
      sequence_number: 12,
      item_id: 'fc_a',
      delta: '{"q":"grid"}',
    })
    const deltaB = adapter.push('response.function_call_arguments.delta', {
      sequence_number: 13,
      item_id: 'fc_b',
      delta: '{"path":"a.ts"}',
    })
    expect(deltaA?.toolCallId).toBe('call_a')
    expect(deltaA?.toolName).toBe('search_docs')
    expect(deltaB?.toolCallId).toBe('call_b')
    expect(deltaB?.toolName).toBe('read_file')

    const incomplete = adapter.push('response.incomplete', {
      sequence_number: 14,
      response: { incomplete_details: { reason: 'max_output_tokens' } },
    })
    expect(incomplete).toEqual({ type: 'message.incomplete', reason: 'max_output_tokens' })

    const failed = adapter.push('response.failed', {
      sequence_number: 15,
      response: { error: { message: 'rate limit exceeded' } },
    })
    expect(failed).toEqual({ type: 'error', error: 'rate limit exceeded' })

    adapter.reset()
    expect(adapter.getToolCalls()).toEqual([])
  })

  it('keeps stateless OpenAI, Vercel AI Data Stream, and Anthropic adapters working on tool and text events', () => {
    expect(
      adaptOpenAIResponsesEvent('response.output_item.added', {
        item: { id: 'fc_1', type: 'function_call', call_id: 'call_1', name: 'lookup' },
      }),
    ).toMatchObject({ type: 'tool.start', toolCallId: 'call_1', toolName: 'lookup' })

    expect(
      adaptOpenAIResponsesEvent('response.function_call_arguments.done', {
        item_id: 'fc_1',
        arguments: '{"id":1}',
      }),
    ).toMatchObject({ type: 'tool.done', itemId: 'fc_1', arguments: '{"id":1}' })

    expect(adaptVercelAIDataChunk('0:"hello"')).toEqual({ type: 'text.delta', delta: 'hello' })
    expect(adaptVercelAIDataChunk('9:{"toolCallId":"t1","toolName":"calc"}')).toEqual({
      type: 'tool.start',
      toolCallId: 't1',
      toolName: 'calc',
    })
    expect(adaptVercelAIDataChunk('a:{"toolCallId":"t1","result":{"ok":true}}')).toEqual({
      type: 'tool.result',
      toolCallId: 't1',
      output: '{"ok":true}',
    })

    expect(
      adaptAnthropicStreamEvent('content_block_start', {
        content_block: { type: 'tool_use', id: 'toolu_1', name: 'get_time' },
      }),
    ).toEqual({ type: 'tool.start', toolCallId: 'toolu_1', toolName: 'get_time' })
    expect(
      adaptAnthropicStreamEvent('content_block_delta', {
        delta: { type: 'input_json_delta', partial_json: '{"tz":"UTC"}' },
      }),
    ).toEqual({ type: 'tool.delta', argumentsDelta: '{"tz":"UTC"}' })
  })
})
