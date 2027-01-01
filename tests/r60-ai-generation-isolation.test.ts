import { describe, expect, it } from 'vitest'
import {
  createAIStore,
  getAIEventDiagnostics,
  reduceAIEvent,
  reduceAIEvents,
  type AIEvent,
  type AIStoreState,
} from '@weimin96/wiui'

const sessionId = 's'
const messageId = 'm'

function start(
  seq: number,
  eventId: string,
  extra: { runId?: string; runGeneration?: number } = {},
): AIEvent {
  return {
    type: 'message.start',
    sessionId,
    eventId,
    messageId,
    role: 'assistant',
    seq,
    ...extra,
  }
}

function delta(seq: number, chunk: string, eventId: string, runId?: string): AIEvent {
  return {
    type: 'message.delta',
    sessionId,
    eventId,
    messageId,
    seq,
    chunk,
    ...(runId !== undefined ? { runId } : {}),
  }
}

function done(seq: number, eventId: string, runId?: string): AIEvent {
  return {
    type: 'message.done',
    sessionId,
    eventId,
    messageId,
    seq,
    ...(runId !== undefined ? { runId } : {}),
  }
}

function tool(
  seq: number,
  eventId: string,
  runId: string,
  toolCallId: string,
  name: string,
  status: 'running' | 'completed',
): AIEvent {
  return {
    type: 'tool.update',
    sessionId,
    eventId,
    messageId,
    runId,
    seq,
    toolCallId,
    name,
    status,
  }
}

function approval(seq: number, eventId: string, runId: string, status: 'pending' | 'approved') {
  return {
    type: 'approval.update' as const,
    sessionId,
    eventId,
    messageId,
    runId,
    seq,
    approval: {
      id: 'approval-shared',
      target: '发布配置',
      impact: '更新数据源',
      status,
    },
  }
}

function citation(seq: number, eventId: string, runId: string, id: string, title: string): AIEvent {
  return {
    type: 'citation.add',
    sessionId,
    eventId,
    messageId,
    runId,
    seq,
    citation: { id, title, source: 'https://example.test/source' },
  }
}

function fold(state: AIStoreState, events: AIEvent[]): AIStoreState {
  return events.reduce((current, event) => reduceAIEvent(current, event), state)
}

function messageOf(state: AIStoreState) {
  return state.sessions[sessionId]!.messages[0]!
}

describe('R60 AI execution generation isolation', () => {
  it('clears approvals, tool calls and citations from the previous run when a new run starts', () => {
    const base = createAIStore(sessionId)
    const runA: AIEvent[] = [
      start(0, 'a-start', { runId: 'run-a' }),
      tool(1, 'a-tool', 'run-a', 'tool-shared', '工具 A', 'completed'),
      approval(2, 'a-approval', 'run-a', 'approved'),
      citation(3, 'a-citation', 'run-a', 'cite-a', '旧引用'),
      delta(4, '旧正文', 'a-delta', 'run-a'),
      done(5, 'a-done', 'run-a'),
    ]
    const afterA = reduceAIEvents(base, runA)
    expect(messageOf(afterA).approvals[0]?.status).toBe('approved')
    expect(messageOf(afterA).toolCalls[0]?.status).toBe('completed')

    const runB: AIEvent[] = [
      start(0, 'b-start', { runId: 'run-b', runGeneration: 2 }),
      tool(1, 'b-tool', 'run-b', 'tool-shared', '工具 B', 'running'),
      approval(2, 'b-approval', 'run-b', 'pending'),
      delta(3, '新正文', 'b-delta', 'run-b'),
    ]

    const patch = reduceAIEvents(afterA, runB)
    const single = fold(afterA, runB)
    expect(messageOf(patch)).toEqual(messageOf(single))
    expect(messageOf(patch)).toMatchObject({
      runId: 'run-b',
      runGeneration: 2,
      status: 'streaming',
      content: '新正文',
      citations: [],
      toolCalls: [{ id: 'tool-shared', name: '工具 B', status: 'running', lastSeq: 1 }],
      approvals: [{ id: 'approval-shared', status: 'pending', lastSeq: 2 }],
    })
    expect(messageOf(patch).startSeq).toBe(0)
    expect(messageOf(patch).terminalSeq).toBeUndefined()
    expect(messageOf(patch).lastSeq).toBe(3)
  })

  it('does not carry old run tool/citation records even when the new run has no runGeneration', () => {
    let state = reduceAIEvent(createAIStore(sessionId), start(0, 'a-start', { runId: 'run-a' }))
    state = reduceAIEvent(state, tool(1, 'a-tool', 'run-a', 'tool-a', '工具 A', 'completed'))
    state = reduceAIEvent(state, citation(2, 'a-cite', 'run-a', 'cite-a', '旧引用'))
    state = reduceAIEvent(state, approval(3, 'a-approval', 'run-a', 'approved'))
    state = reduceAIEvent(state, delta(4, 'old', 'a-delta', 'run-a'))

    state = reduceAIEvent(state, start(0, 'b-start', { runId: 'run-b' }))
    state = reduceAIEvents(state, [
      tool(1, 'b-tool', 'run-b', 'tool-b', '工具 B', 'running'),
      delta(2, 'new', 'b-delta', 'run-b'),
    ])
    const message = messageOf(state)
    expect(message.runId).toBe('run-b')
    expect(message.content).toBe('new')
    expect(message.citations).toEqual([])
    expect(message.toolCalls).toEqual([
      expect.objectContaining({ id: 'tool-b', name: '工具 B', status: 'running', lastSeq: 1 }),
    ])
    expect(message.approvals).toEqual([])
  })

  it('rejects a late start from an older runGeneration and keeps the newer execution intact', () => {
    const events: AIEvent[] = [
      start(0, 'a-start', { runId: 'run-a', runGeneration: 1 }),
      delta(1, 'AA', 'a-delta', 'run-a'),
      start(0, 'b-start', { runId: 'run-b', runGeneration: 2 }),
      delta(1, 'BB', 'b-delta', 'run-b'),
      start(0, 'a-start-late', { runId: 'run-a', runGeneration: 1 }),
      delta(1, 'old', 'a-delta-late', 'run-a'),
    ]
    const ref = reduceAIEvents(createAIStore(sessionId), events)
    expect(messageOf(ref)).toMatchObject({
      runId: 'run-b',
      runGeneration: 2,
      content: 'BB',
      status: 'streaming',
    })
    expect(fold(createAIStore(sessionId), events)).toEqual(ref)
    // Seeded then replayed in the reported order converges to the same public message.
    let replay = createAIStore(sessionId)
    for (const event of events) replay = reduceAIEvent(replay, event)
    expect(messageOf(replay)).toEqual(messageOf(ref))

    const diagnostics = getAIEventDiagnostics(events)
    expect(
      diagnostics.some(
        d =>
          d.code === 'stale-run-start' &&
          d.category === 'stale' &&
          d.eventId === 'a-start-late' &&
          d.runId === 'run-a',
      ),
    ).toBe(true)
    expect(diagnostics.some(d => d.eventId === 'a-delta-late' && d.code === 'cross-run-event')).toBe(true)
  })

  it('rejects a conflicting unversioned late start once runGeneration is authoritative', () => {
    const base = createAIStore(sessionId)
    const afterB = reduceAIEvents(base, [
      start(0, 'a-start', { runId: 'run-a', runGeneration: 1 }),
      delta(1, 'AA', 'a-delta', 'run-a'),
      start(0, 'b-start', { runId: 'run-b', runGeneration: 2 }),
      delta(1, 'BB', 'b-delta', 'run-b'),
    ])
    const late = reduceAIEvent(afterB, start(5, 'c-start-late', { runId: 'run-c' }))
    expect(messageOf(late)).toEqual(messageOf(afterB))
    expect(messageOf(late).runId).toBe('run-b')
    expect(messageOf(late).content).toBe('BB')
    const diagnostics = getAIEventDiagnostics([
      start(0, 'a-start', { runId: 'run-a', runGeneration: 1 }),
      start(0, 'b-start', { runId: 'run-b', runGeneration: 2 }),
      start(5, 'c-start-late', { runId: 'run-c' }),
    ])
    expect(diagnostics.some(d => d.code === 'stale-run-start' && d.eventId === 'c-start-late')).toBe(true)
  })

  it('accepts a newer generation with a fresh runId and ignores its own late duplicates', () => {
    let state = reduceAIEvent(createAIStore(sessionId), start(0, 'a-start', { runId: 'run-a', runGeneration: 1 }))
    state = reduceAIEvent(state, delta(1, 'AA', 'a-delta', 'run-a'))
    state = reduceAIEvents(state, [
      start(0, 'b-start', { runId: 'run-b', runGeneration: 2 }),
      delta(1, 'BB', 'b-delta', 'run-b'),
    ])
    expect(messageOf(state)).toMatchObject({ runId: 'run-b', runGeneration: 2, content: 'BB' })
    const replayedLate = reduceAIEvent(state, start(0, 'b-start-dup-title', { runId: 'run-b', runGeneration: 2 }))
    expect(messageOf(replayedLate)).toMatchObject({ runId: 'run-b', runGeneration: 2, content: 'BB' })
  })
})

describe('R60 AI late start without generation ordering', () => {
  it('rejects a superseded runId start even when events carry no runGeneration', () => {
    const events: AIEvent[] = [
      start(0, 'a-start', { runId: 'run-a' }),
      delta(1, 'AA', 'a-delta', 'run-a'),
      start(0, 'b-start', { runId: 'run-b' }),
      delta(1, 'BB', 'b-delta', 'run-b'),
      start(0, 'a-start-again', { runId: 'run-a' }),
      delta(1, 'old', 'a-delta-late', 'run-a'),
    ]
    const state = reduceAIEvents(createAIStore(sessionId), events)
    expect(messageOf(state)).toMatchObject({
      runId: 'run-b',
      content: 'BB',
      status: 'streaming',
      toolCalls: [],
      approvals: [],
      citations: [],
    })
    const diagnostics = getAIEventDiagnostics(events)
    expect(
      diagnostics.some(
        d => d.code === 'stale-run-start' && d.category === 'stale' && d.eventId === 'a-start-again',
      ),
    ).toBe(true)
    expect(diagnostics.some(d => d.eventId === 'a-delta-late' && d.code === 'cross-run-event')).toBe(true)
  })
})
