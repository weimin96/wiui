export interface NormalizedAIStreamChunk {
  type: 'text.delta' | 'tool.start' | 'tool.result' | 'message.done' | 'error'
  delta?: string
  toolName?: string
  toolCallId?: string
  output?: string
  error?: string
}

/**
 * Adapts an OpenAI Responses API SSE event payload into a WiUI normalized stream chunk.
 */
export function adaptOpenAIResponsesEvent(eventName: string, payload: Record<string, unknown>): NormalizedAIStreamChunk | null {
  if (eventName === 'response.output_text.delta' && typeof payload.delta === 'string') {
    return { type: 'text.delta', delta: payload.delta }
  }
  if (eventName === 'response.function_call_arguments.delta' && typeof payload.call_id === 'string') {
    return {
      type: 'tool.start',
      toolCallId: payload.call_id,
      toolName: typeof payload.name === 'string' ? payload.name : 'tool',
    }
  }
  if (eventName === 'response.completed') {
    return { type: 'message.done' }
  }
  if (eventName === 'error' || eventName === 'response.failed') {
    return {
      type: 'error',
      error: typeof payload.message === 'string' ? payload.message : 'OpenAI stream failed',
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
export function adaptAnthropicStreamEvent(eventName: string, payload: Record<string, unknown>): NormalizedAIStreamChunk | null {
  if (eventName === 'content_block_delta') {
    const delta = payload.delta as Record<string, unknown> | undefined
    if (delta?.type === 'text_delta' && typeof delta.text === 'string') {
      return { type: 'text.delta', delta: delta.text }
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
