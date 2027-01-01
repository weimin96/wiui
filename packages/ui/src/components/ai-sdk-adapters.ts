export interface NormalizedAIStreamChunk {
  type:
    | 'text.delta'
    | 'tool.start'
    | 'tool.delta'
    | 'tool.done'
    | 'tool.result'
    | 'message.done'
    | 'message.incomplete'
    | 'error'
  delta?: string
  toolName?: string
  toolCallId?: string
  itemId?: string
  argumentsDelta?: string
  arguments?: string
  output?: string
  reason?: string
  error?: string
}

export interface OpenAIResponsesToolCallState {
  itemId: string
  callId: string
  name: string
  arguments: string
  done: boolean
}

export interface OpenAIResponsesAdapter {
  /** Feeds a single OpenAI Responses API SSE event and returns the normalized WiUI chunk (or null if ignored/deduped). */
  push: (eventName: string, payload: Record<string, unknown>) => NormalizedAIStreamChunk | null
  /** Returns a snapshot of all tool calls tracked in the current stream session. */
  getToolCalls: () => OpenAIResponsesToolCallState[]
  /** Clears tracked tool call and sequence deduplication state for a new stream. */
  reset: () => void
}

function extractOpenAIErrorMessage(payload: Record<string, unknown>): string {
  if (typeof payload.message === 'string' && payload.message) return payload.message
  const errObj = payload.error as Record<string, unknown> | undefined
  if (typeof errObj?.message === 'string' && errObj.message) return errObj.message
  const responseObj = payload.response as Record<string, unknown> | undefined
  const responseErr = responseObj?.error as Record<string, unknown> | undefined
  if (typeof responseErr?.message === 'string' && responseErr.message) return responseErr.message
  return 'OpenAI stream failed'
}

function extractOpenAIIncompleteReason(payload: Record<string, unknown>): string {
  if (typeof payload.reason === 'string' && payload.reason) return payload.reason
  const responseObj = payload.response as Record<string, unknown> | undefined
  const details = responseObj?.incomplete_details as Record<string, unknown> | undefined
  if (typeof details?.reason === 'string' && details.reason) return details.reason
  return 'incomplete'
}

/**
 * Creates a stateful OpenAI Responses API SSE adapter that correlates
 * `response.output_item.added` (`item.id`, `item.call_id`, `item.name`) with subsequent
 * `response.function_call_arguments.delta` and `response.function_call_arguments.done` events,
 * supports parallel tool calls, incomplete/failed streams, and `sequence_number` deduplication.
 */
export function createOpenAIResponsesAdapter(): OpenAIResponsesAdapter {
  const toolCallsByItemId = new Map<string, OpenAIResponsesToolCallState>()
  const seenSequences = new Set<number>()

  const push = (
    eventName: string,
    payload: Record<string, unknown>,
  ): NormalizedAIStreamChunk | null => {
    if (typeof payload.sequence_number === 'number') {
      if (seenSequences.has(payload.sequence_number)) return null
      seenSequences.add(payload.sequence_number)
    }

    if (eventName === 'response.output_text.delta' && typeof payload.delta === 'string') {
      return { type: 'text.delta', delta: payload.delta }
    }

    if (eventName === 'response.output_item.added') {
      const item = payload.item as Record<string, unknown> | undefined
      if (item?.type === 'function_call') {
        const itemId =
          typeof item.id === 'string' && item.id
            ? item.id
            : typeof item.call_id === 'string' && item.call_id
              ? item.call_id
              : `fc_${toolCallsByItemId.size + 1}`
        const callId = typeof item.call_id === 'string' && item.call_id ? item.call_id : itemId
        const name = typeof item.name === 'string' && item.name ? item.name : 'tool'
        const initialArgs = typeof item.arguments === 'string' ? item.arguments : ''
        toolCallsByItemId.set(itemId, {
          itemId,
          callId,
          name,
          arguments: initialArgs,
          done: false,
        })
        return {
          type: 'tool.start',
          toolCallId: callId,
          itemId,
          toolName: name,
          arguments: initialArgs,
        }
      }
      return null
    }

    if (eventName === 'response.function_call_arguments.delta') {
      const itemId = typeof payload.item_id === 'string' ? payload.item_id : undefined
      const delta = typeof payload.delta === 'string' ? payload.delta : ''
      const existing = itemId ? toolCallsByItemId.get(itemId) : undefined
      if (existing) {
        existing.arguments += delta
        return {
          type: 'tool.delta',
          toolCallId: existing.callId,
          itemId: existing.itemId,
          toolName: existing.name,
          argumentsDelta: delta,
          arguments: existing.arguments,
        }
      }
      const fallbackCallId = typeof payload.call_id === 'string' ? payload.call_id : itemId
      if (!fallbackCallId) return null
      const fallbackItemId = itemId ?? fallbackCallId
      const name = typeof payload.name === 'string' && payload.name ? payload.name : 'tool'
      const created: OpenAIResponsesToolCallState = {
        itemId: fallbackItemId,
        callId: fallbackCallId,
        name,
        arguments: delta,
        done: false,
      }
      toolCallsByItemId.set(fallbackItemId, created)
      return {
        type: 'tool.delta',
        toolCallId: created.callId,
        itemId: created.itemId,
        toolName: created.name,
        argumentsDelta: delta,
        arguments: created.arguments,
      }
    }

    if (eventName === 'response.function_call_arguments.done') {
      const itemId = typeof payload.item_id === 'string' ? payload.item_id : undefined
      const existing = itemId ? toolCallsByItemId.get(itemId) : undefined
      const finalArgs =
        typeof payload.arguments === 'string' ? payload.arguments : existing?.arguments ?? ''
      if (existing) {
        existing.arguments = finalArgs
        existing.done = true
        return {
          type: 'tool.done',
          toolCallId: existing.callId,
          itemId: existing.itemId,
          toolName: existing.name,
          arguments: finalArgs,
        }
      }
      const fallbackCallId = typeof payload.call_id === 'string' ? payload.call_id : itemId
      if (!fallbackCallId) return null
      return {
        type: 'tool.done',
        toolCallId: fallbackCallId,
        itemId,
        toolName: typeof payload.name === 'string' ? payload.name : 'tool',
        arguments: finalArgs,
      }
    }

    if (eventName === 'response.output_item.done') {
      const item = payload.item as Record<string, unknown> | undefined
      if (item?.type === 'function_call' && typeof item.id === 'string') {
        const existing = toolCallsByItemId.get(item.id)
        if (existing && !existing.done) {
          if (typeof item.arguments === 'string') existing.arguments = item.arguments
          existing.done = true
          return {
            type: 'tool.done',
            toolCallId: existing.callId,
            itemId: existing.itemId,
            toolName: existing.name,
            arguments: existing.arguments,
          }
        }
      }
      return null
    }

    if (eventName === 'response.completed') {
      return { type: 'message.done' }
    }

    if (eventName === 'response.incomplete') {
      return {
        type: 'message.incomplete',
        reason: extractOpenAIIncompleteReason(payload),
      }
    }

    if (eventName === 'error' || eventName === 'response.failed') {
      return {
        type: 'error',
        error: extractOpenAIErrorMessage(payload),
      }
    }

    return null
  }

  return {
    push,
    getToolCalls: () => Array.from(toolCallsByItemId.values()).map(tc => ({ ...tc })),
    reset: () => {
      toolCallsByItemId.clear()
      seenSequences.clear()
    },
  }
}

/**
 * Adapts a single stateless OpenAI Responses API SSE event payload into a WiUI normalized stream chunk.
 * For full multi-event function call correlation (`output_item.added` -> `arguments.delta` -> `done`),
 * prefer `createOpenAIResponsesAdapter()`.
 */
export function adaptOpenAIResponsesEvent(
  eventName: string,
  payload: Record<string, unknown>,
): NormalizedAIStreamChunk | null {
  if (eventName === 'response.output_text.delta' && typeof payload.delta === 'string') {
    return { type: 'text.delta', delta: payload.delta }
  }
  if (eventName === 'response.output_item.added') {
    const item = payload.item as Record<string, unknown> | undefined
    if (item?.type === 'function_call') {
      const itemId = typeof item.id === 'string' ? item.id : undefined
      const callId = typeof item.call_id === 'string' ? item.call_id : itemId
      return {
        type: 'tool.start',
        toolCallId: callId,
        itemId,
        toolName: typeof item.name === 'string' ? item.name : 'tool',
        arguments: typeof item.arguments === 'string' ? item.arguments : '',
      }
    }
  }
  if (eventName === 'response.function_call_arguments.delta') {
    if (typeof payload.call_id === 'string') {
      return {
        type: 'tool.start',
        toolCallId: payload.call_id,
        itemId: typeof payload.item_id === 'string' ? payload.item_id : undefined,
        toolName: typeof payload.name === 'string' ? payload.name : 'tool',
        argumentsDelta: typeof payload.delta === 'string' ? payload.delta : undefined,
      }
    }
    if (typeof payload.item_id === 'string' && typeof payload.delta === 'string') {
      return {
        type: 'tool.delta',
        itemId: payload.item_id,
        argumentsDelta: payload.delta,
      }
    }
  }
  if (eventName === 'response.function_call_arguments.done') {
    const itemId = typeof payload.item_id === 'string' ? payload.item_id : undefined
    const callId = typeof payload.call_id === 'string' ? payload.call_id : itemId
    if (callId || itemId) {
      return {
        type: 'tool.done',
        toolCallId: callId,
        itemId,
        toolName: typeof payload.name === 'string' ? payload.name : undefined,
        arguments: typeof payload.arguments === 'string' ? payload.arguments : '',
      }
    }
  }
  if (eventName === 'response.completed') {
    return { type: 'message.done' }
  }
  if (eventName === 'response.incomplete') {
    return {
      type: 'message.incomplete',
      reason: extractOpenAIIncompleteReason(payload),
    }
  }
  if (eventName === 'error' || eventName === 'response.failed') {
    return {
      type: 'error',
      error: extractOpenAIErrorMessage(payload),
    }
  }
  return null
}

/**
 * Adapts a Vercel AI SDK Data Stream line (e.g. `0:"hello"`, `9:{...}`, `d:{...}`) into a normalized chunk.
 */
export function adaptVercelAIDataChunk(line: string): NormalizedAIStreamChunk | null {
  const trimmed = line.trim()
  if (!trimmed) return null
  const colon = trimmed.indexOf(':')
  if (colon <= 0) return null
  const prefix = trimmed.slice(0, colon)
  const raw = trimmed.slice(colon + 1)
  try {
    const parsed = JSON.parse(raw) as unknown
    if (prefix === '0' && typeof parsed === 'string') {
      return { type: 'text.delta', delta: parsed }
    }
    if (prefix === '9' && parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>
      return {
        type: 'tool.start',
        toolCallId: typeof obj.toolCallId === 'string' ? obj.toolCallId : undefined,
        toolName: typeof obj.toolName === 'string' ? obj.toolName : 'tool',
      }
    }
    if (prefix === 'a' && parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>
      return {
        type: 'tool.result',
        toolCallId: typeof obj.toolCallId === 'string' ? obj.toolCallId : undefined,
        output: typeof obj.result === 'string' ? obj.result : JSON.stringify(obj.result ?? ''),
      }
    }
    if (prefix === 'd') {
      return { type: 'message.done' }
    }
    if (prefix === '3' && typeof parsed === 'string') {
      return { type: 'error', error: parsed }
    }
  } catch {
    return null
  }
  return null
}

/**
 * Adapts an Anthropic Messages SSE event payload into a WiUI normalized stream chunk.
 */
export function adaptAnthropicStreamEvent(
  eventName: string,
  payload: Record<string, unknown>,
): NormalizedAIStreamChunk | null {
  if (eventName === 'content_block_delta') {
    const delta = payload.delta as Record<string, unknown> | undefined
    if (delta?.type === 'text_delta' && typeof delta.text === 'string') {
      return { type: 'text.delta', delta: delta.text }
    }
    if (delta?.type === 'input_json_delta' && typeof delta.partial_json === 'string') {
      return { type: 'tool.delta', argumentsDelta: delta.partial_json }
    }
  }
  if (eventName === 'content_block_start') {
    const block = payload.content_block as Record<string, unknown> | undefined
    if (block?.type === 'tool_use') {
      return {
        type: 'tool.start',
        toolCallId: typeof block.id === 'string' ? block.id : undefined,
        toolName: typeof block.name === 'string' ? block.name : 'tool',
      }
    }
  }
  if (eventName === 'message_stop') {
    return { type: 'message.done' }
  }
  if (eventName === 'error') {
    const err = payload.error as Record<string, unknown> | undefined
    return {
      type: 'error',
      error: typeof err?.message === 'string' ? err.message : 'Anthropic stream failed',
    }
  }
  return null
}
