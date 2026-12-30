import { describe, expect, it } from 'vitest'
import { createAIStore, reduceAIEvents, type AIEvent } from '@wii/ui'

describe('AI Event Protocol (P4.1)', () => {
  it('deduplicates by sessionId+eventId, reorders out-of-order chunks, and ignores late chunks after stop', () => {
    const events: AIEvent[] = [
      { type: 'message.start', sessionId: 's1', eventId: 'e1', messageId: 'm1', role: 'assistant', seq: 0 },
      // Out of order: seq 2 arrives before seq 1
      { type: 'message.delta', sessionId: 's1', eventId: 'e3', messageId: 'm1', seq: 2, chunk: '世界' },
      { type: 'message.delta', sessionId: 's1', eventId: 'e2', messageId: 'm1', seq: 1, chunk: '你好，' },
      // Duplicate eventId e2 replayed after reconnect -> ignored
      { type: 'message.delta', sessionId: 's1', eventId: 'e2', messageId: 'm1', seq: 1, chunk: '你好，' },
      // Private reasoning -> never exposed in public content
      {
        type: 'message.delta',
        sessionId: 's1',
        eventId: 'e4',
        messageId: 'm1',
        seq: 3,
        chunk: 'SECRET_CHAIN_OF_THOUGHT',
        visibility: 'private_reasoning',
      },
      // User stops stream
      { type: 'message.stop', sessionId: 's1', eventId: 'e5', messageId: 'm1', seq: 4 },
      // Late chunk arrives after stop -> must NOT append
      { type: 'message.delta', sessionId: 's1', eventId: 'e6', messageId: 'm1', seq: 5, chunk: '迟到片段' },
    ]

    const store = reduceAIEvents(createAIStore('s1'), events)
    const msg = store.sessions.s1!.messages[0]!
    expect(msg.status).toBe('stopped')
    expect(msg.content).toBe('你好，世界')
    expect(msg.content).not.toContain('SECRET_CHAIN_OF_THOUGHT')
    expect(msg.content).not.toContain('迟到片段')
  })

  it('isolates cross-session late events and strips rawSensitiveArgs from tool calls', () => {
    const events: AIEvent[] = [
      { type: 'message.start', sessionId: 's1', eventId: 'e1', messageId: 'm1', role: 'assistant', seq: 0 },
      { type: 'message.delta', sessionId: 's2', eventId: 'e1', messageId: 'm9', seq: 1, chunk: '会话2内容' },
      {
        type: 'tool.update',
        sessionId: 's1',
        eventId: 'e2',
        messageId: 'm1',
        seq: 2,
        toolCallId: 't1',
        name: 'deploy',
        status: 'completed',
        safeArgs: { env: 'staging' },
        rawSensitiveArgs: { apiKey: 'sk-secret-123' },
      },
    ]

    const store = reduceAIEvents(createAIStore('s1'), events)
    expect(store.sessions.s1!.messages).toHaveLength(1)
    expect(store.sessions.s1!.messages[0]!.content).toBe('')
    expect(store.sessions.s2!.messages[0]!.content).toBe('会话2内容')

    const tool = store.sessions.s1!.messages[0]!.toolCalls[0]!
    expect(tool.safeArgs).toEqual({ env: 'staging' })
    expect(JSON.stringify(tool)).not.toContain('sk-secret-123')
  })

  it('scales linearly when streaming 4,000 sequential chunks (< 100ms) and compacts on done', () => {
    const start = performance.now()
    let store = createAIStore('s1')
    store = reduceAIEvents(store, [
      { type: 'message.start', sessionId: 's1', eventId: 'start', messageId: 'm-perf', role: 'assistant', seq: 0 },
    ])
    // Simulate realistic frame-batched streaming (40 chunks/frame x 100 frames = 4,000 chunks)
    const BATCH_SIZE = 40
    for (let i = 1; i <= 4000; i += BATCH_SIZE) {
      const batch: AIEvent[] = []
      for (let j = i; j < i + BATCH_SIZE && j <= 4000; j += 1) {
        batch.push({
          type: 'message.delta',
          sessionId: 's1',
          eventId: `c-${j}`,
          messageId: 'm-perf',
          seq: j,
          chunk: 'a',
        })
      }
      store = reduceAIEvents(store, batch)
    }
    store = reduceAIEvents(store, [
      { type: 'message.done', sessionId: 's1', eventId: 'done', messageId: 'm-perf', seq: 4001 },
    ])
    const elapsedMs = performance.now() - start

    const msg = store.sessions.s1!.messages[0]!
    expect(msg.content).toHaveLength(4000)
    expect(msg.chunks).toHaveLength(0)
    expect(elapsedMs).toBeLessThan(100)
  })
})
