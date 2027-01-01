import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import {
  clampValidPage,
  createAIStore,
  reduceAIEvent,
  reduceAIEvents,
  resolveEffectiveSelection,
  UIProvider,
  VirtualList,
  type AIEvent,
} from '@weimin96/wiui'

/** Deterministic PRNG (Mulberry32) for reproducible property-based tests. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function normalizeStateForEq(state: ReturnType<typeof createAIStore>) {
  return {
    activeSessionId: state.activeSessionId,
    sessions: Object.fromEntries(
      Object.entries(state.sessions).map(([sid, session]) => [
        sid,
        {
          id: session.id,
          connection: session.connection,
          messages: session.messages.map(m => ({
            id: m.id,
            sessionId: m.sessionId,
            status: m.status,
            content: m.content,
            lastSeq: m.lastSeq,
            terminalSeq: m.terminalSeq,
          })),
        },
      ]),
    ),
  }
}

describe('R40: Property-Based Invariants & Performance Smoke Benchmarks', () => {
  it('AI protocol property: batch replay === single-step fold === random chunked replay across 40 randomized seeds', () => {
    const sessions = ['s:alpha', 's', 'alpha:beta']
    const msgIds = ['m:1', '1:m', 'plain']

    for (let seed = 1; seed <= 40; seed++) {
      const rand = mulberry32(seed)
      const events: AIEvent[] = []
      const seqByMsg = new Map<string, number>()

      const count = 15 + Math.floor(rand() * 25)
      for (let i = 0; i < count; i++) {
        const sessionId = sessions[Math.floor(rand() * sessions.length)]!
        const messageId = msgIds[Math.floor(rand() * msgIds.length)]!
        const key = `${sessionId}\u001f${messageId}`
        const seq = (seqByMsg.get(key) ?? 0) + 1
        seqByMsg.set(key, seq)
        const eventId = `ev:${seed}:${i}`

        const roll = rand()
        if (roll < 0.72) {
          events.push({
            type: 'message.delta',
            sessionId,
            eventId,
            messageId,
            seq,
            chunk: `[${i}]`,
          })
        } else if (roll < 0.86) {
          events.push({
            type: 'message.done',
            sessionId,
            eventId,
            messageId,
            seq,
          })
        } else {
          events.push({
            type: 'message.stop',
            sessionId,
            eventId,
            messageId,
            seq,
          })
        }

        // Inject occasional duplicate event to verify idempotency
        if (rand() < 0.15) {
          events.push(events[events.length - 1]!)
        }
      }

      // 1. Single-step fold
      let folded = createAIStore('s:alpha')
      for (const e of events) {
        folded = reduceAIEvent(folded, e)
      }

      // 2. Single full batch
      const batched = reduceAIEvents(createAIStore('s:alpha'), events)

      // 3. Random chunked replay
      let chunked = createAIStore('s:alpha')
      let cursor = 0
      while (cursor < events.length) {
        const size = 1 + Math.floor(rand() * 5)
        chunked = reduceAIEvents(chunked, events.slice(cursor, cursor + size))
        cursor += size
      }

      expect(normalizeStateForEq(batched)).toEqual(normalizeStateForEq(folded))
      expect(normalizeStateForEq(chunked)).toEqual(normalizeStateForEq(folded))
    }
  })

  it('DataTable pagination & selection property invariants hold across 200 randomized states', () => {
    const rand = mulberry32(2026)
    for (let i = 0; i < 200; i++) {
      const totalItems = Math.floor(rand() * 500)
      const pageSize = 1 + Math.floor(rand() * 50)
      const requestedPage = -5 + Math.floor(rand() * 40)
      const validPage = clampValidPage(requestedPage, totalItems, pageSize)
      const maxPage = Math.max(1, Math.ceil(totalItems / pageSize))

      expect(validPage).toBeGreaterThanOrEqual(1)
      expect(validPage).toBeLessThanOrEqual(maxPage)

      const rows = Array.from({ length: Math.min(totalItems, 30) }, (_, idx) => ({ id: `row-${idx}` }))
      const selected = rows.filter(() => rand() < 0.4).map(r => r.id)
      const { visibleSelectedKeys, hiddenSelectedKeys } = resolveEffectiveSelection(
        rows,
        r => r.id,
        [...selected, 'deleted-row-1', 'deleted-row-2'],
      )
      expect(visibleSelectedKeys).toEqual(selected)
      expect(hiddenSelectedKeys).toEqual(['deleted-row-1', 'deleted-row-2'])
    }
  })

  it('processes 5,000 AI streaming delta events cleanly within performance budget', () => {
    const events: AIEvent[] = Array.from({ length: 5000 }, (_, i) => ({
      type: 'message.delta',
      sessionId: 'perf-session',
      eventId: `ev-${i}`,
      messageId: 'perf-msg',
      seq: i + 1,
      chunk: 'a',
    }))

    const start = performance.now()
    const state = reduceAIEvents(createAIStore('perf-session'), events)
    const elapsedMs = performance.now() - start

    expect(state.sessions['perf-session']?.messages[0]?.content.length).toBe(5000)
    expect(elapsedMs).toBeLessThan(500)
  })

  it('VirtualList mounts bounded DOM nodes for 10,000 items', () => {
    const items = Array.from({ length: 10000 }, (_, i) => ({ id: `item-${i}`, label: `行 ${i}` }))
    const { container } = render(
      <UIProvider>
        <VirtualList
          items={items}
          height={400}
          itemHeight={40}
          overscan={3}
          getItemKey={item => item.id}
          renderItem={item => <div data-virtual-row="">{item.label}</div>}
        />
      </UIProvider>,
    )

    const mountedRows = container.querySelectorAll('[data-virtual-row]')
    expect(mountedRows.length).toBeGreaterThan(0)
    expect(mountedRows.length).toBeLessThan(35)
  })
})
