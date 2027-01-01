import { describe, expect, it } from 'vitest'
import {
  createAIStore,
  getAIEventDiagnostics,
  reduceAIEvent,
  reduceAIEvents,
  validateAIEventSequence,
  type AIEvent,
  type AIMessage,
} from '@weimin96/wiui'

type MsgOverrides = { runId?: string; messageId?: string; sessionId?: string }

function delta(seq: number, text = String(seq), eventId = `d${seq}`, extra?: MsgOverrides & { visibility?: 'public' | 'private_reasoning' }): AIEvent {
  return {
    type: 'message.delta',
    sessionId: extra?.sessionId ?? 's',
    messageId: extra?.messageId ?? 'm',
    eventId,
    seq,
    chunk: text,
    ...(extra?.runId !== undefined ? { runId: extra.runId } : {}),
    ...(extra?.visibility !== undefined ? { visibility: extra.visibility } : {}),
  }
}

function start(seq: number, eventId = `start${seq}`, extra?: MsgOverrides): AIEvent {
  return {
    type: 'message.start',
    sessionId: extra?.sessionId ?? 's',
    messageId: extra?.messageId ?? 'm',
    eventId,
    seq,
    role: 'assistant',
    ...(extra?.runId !== undefined ? { runId: extra.runId } : {}),
  }
}

function stop(seq: number, eventId = `stop${seq}`, extra?: MsgOverrides): AIEvent {
  return {
    type: 'message.stop',
    sessionId: extra?.sessionId ?? 's',
    messageId: extra?.messageId ?? 'm',
    eventId,
    seq,
    ...(extra?.runId !== undefined ? { runId: extra.runId } : {}),
  }
}

function done(seq: number, finalText?: string, eventId = `done${seq}`, extra?: MsgOverrides): AIEvent {
  return {
    type: 'message.done',
    sessionId: extra?.sessionId ?? 's',
    messageId: extra?.messageId ?? 'm',
    eventId,
    seq,
    ...(finalText !== undefined ? { finalText } : {}),
    ...(extra?.runId !== undefined ? { runId: extra.runId } : {}),
  }
}

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [items.slice()]
  const result: T[][] = []
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)]
    for (const tail of permutations(rest)) result.push([items[i]!, ...tail])
  }
  return result
}

function shuffleWith<T>(items: readonly T[], rand: () => number): T[] {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = copy[i]!
    copy[i] = copy[j]!
    copy[j] = tmp
  }
  return copy
}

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

function foldSingle(events: readonly AIEvent[]) {
  return events.reduce(reduceAIEvent, createAIStore('s'))
}

function msgOf(state: ReturnType<typeof createAIStore>, sessionId = 's'): AIMessage {
  return state.sessions[sessionId]!.messages[0]!
}

describe('R45 AI protocol causal seq ordering & convergence (P0-04)', () => {
  it('delta1 → stop2 → delta3 → done4 converges to the same state across all permutations', () => {
    const events = [delta(1, '1'), stop(2), delta(3, '3'), done(4)]
    const ref = foldSingle(events)
    expect(msgOf(ref).status).toBe('completed')
    expect(msgOf(ref).terminalSeq).toBe(4)
    expect(msgOf(ref).content).toBe('13')

    for (const perm of permutations(events)) {
      const single = foldSingle(perm)
      const batch = reduceAIEvents(createAIStore('s'), perm)
      expect(msgOf(single)).toEqual(msgOf(ref))
      expect(single).toEqual(ref)
      expect(batch).toEqual(ref)
    }
  })

  it('delta1 → delta4 → done3 excludes seq=4 outside done3 boundary in all permutations', () => {
    const events = [delta(1, '1'), delta(4, '4'), done(3)]
    for (const perm of permutations(events)) {
      const result = foldSingle(perm)
      const msg = msgOf(result)
      expect(msg.status).toBe('completed')
      expect(msg.terminalSeq).toBe(3)
      expect(msg.content).toBe('1')
      expect(result).toEqual(reduceAIEvents(createAIStore('s'), perm))
    }
    expect(msgOf(foldSingle(events)).content).toBe('1')
  })

  it('late message.start prunes <= startSeq fragments regardless of arrival order', () => {
    const events = [
      start(2),
      delta(0, '0'),
      delta(1, '1'),
      delta(2, '2'),
      delta(3, '3'),
      done(4),
    ]
    const expectedContent = '3'
    const ref = foldSingle(events)
    expect(msgOf(ref).content).toBe(expectedContent)
    expect(msgOf(ref).startSeq).toBe(2)
    expect(msgOf(ref).status).toBe('completed')

    // 6! = 720 full permutations: verify both single-step fold and batched reduce
    for (const perm of permutations(events)) {
      const single = foldSingle(perm)
      expect(msgOf(single).content).toBe(expectedContent)
      expect(msgOf(single).startSeq).toBe(2)
      expect(msgOf(single)).toEqual(msgOf(ref))
      expect(single).toEqual(ref)
      expect(reduceAIEvents(createAIStore('s'), perm)).toEqual(ref)
    }
  })

  it('property: random stream event sets converge across randomized permutations and batch chunkings', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rand = mulberry32(seed * 7919)
      const pool: AIEvent[] = []
      const usedIds = new Set<string>()
      const pushUnique = (ev: AIEvent) => {
        if (usedIds.has(ev.eventId)) return
        usedIds.add(ev.eventId)
        pool.push(ev)
      }

      pushUnique(start(0, 's-start'))
      const seqs = [0, 1, 2, 3, 4, 5, 6].sort(() => rand() - 0.5)
      for (const s of seqs) {
        if (rand() < 0.8) pushUnique(delta(s, `c${s}`, `d-${s}`))
      }
      pushUnique(stop(3, 'term-stop-3'))
      if (rand() < 0.5) pushUnique(stop(5, 'term-stop-5'))
      if (rand() < 0.6) pushUnique(done(4, undefined, 'term-done-4'))
      if (rand() < 0.5) pushUnique(done(6, `FINAL-${seed}`, 'term-done-6'))

      const reference = foldSingle(pool)
      for (let trial = 0; trial < 15; trial++) {
        const perm = shuffleWith(pool, rand)
        const single = foldSingle(perm)
        expect(single).toEqual(reference)

        let chunked = createAIStore('s')
        for (let cursor = 0; cursor < perm.length; ) {
          const size = 1 + Math.floor(rand() * 4)
          chunked = reduceAIEvents(chunked, perm.slice(cursor, cursor + size))
          cursor += size
        }
        expect(chunked).toEqual(reference)
      }
    }
  })

  it('keeps zero-start out-of-order compatibility and compactCompleteMessage behavior', () => {
    const d0 = delta(0, '0', 'e0')
    const d1 = delta(1, '1', 'e1')
    const d2 = delta(2, '2', 'e2')
    const dn = done(3, undefined, 'edone')
    for (const seq of [
      [d0, d2, dn, d1],
      [d1, d2, dn, d0],
      [dn, d2, d1, d0],
      [d0, d1, d2, dn, stop(2, 'st2')],
    ]) {
      const msg = msgOf(foldSingle(seq))
      expect(msg.content).toBe('012')
      expect(msg.status).toBe('completed')
      expect(msg.chunks).toEqual([])
    }
  })

  it('defines deterministic terminal priority for stop vs done and authoritative finalText', () => {
    // Higher-seq done overrides earlier stop; lower-seq late stop never regresses done to stopped
    const t1 = [delta(1, '1'), stop(2), done(4)]
    for (const perm of permutations(t1)) {
      expect(msgOf(foldSingle(perm))).toMatchObject({ status: 'completed', terminalSeq: 4 })
    }

    // Same-seq stop vs done: stop wins tie deterministically in every order
    const t2 = [done(3), stop(3)]
    for (const perm of permutations(t2)) {
      expect(msgOf(foldSingle(perm))).toMatchObject({ status: 'stopped', terminalSeq: 3 })
    }

    // Authoritative finalText wins over fragment concatenation regardless of delta arrival order
    const t3 = [delta(1, 'a'), delta(2, 'b'), done(3, '快照文本'), delta(3, 'c')]
    for (const perm of permutations(t3)) {
      const msg = msgOf(foldSingle(perm))
      expect(msg.content).toBe('快照文本')
      expect(msg.hasAuthoritativeFinalText).toBe(true)
      expect(msg.chunks).toEqual([])
    }

    // Higher-seq done without finalText supersedes earlier authoritative snapshot and rebuilds from window chunks
    const s1 = foldSingle([delta(1, 'a'), done(2, '早'), done(4)])
    const s2 = foldSingle([done(4), done(2, '早'), delta(1, 'a')])
    expect(s1).toEqual(s2)
    expect(msgOf(s1).hasAuthoritativeFinalText).toBe(false)
    expect(msgOf(s1).content).toBe('a')
  })

  it('handles same-seq conflicting delta texts deterministically independent of arrival order', () => {
    const a = delta(1, 'A', 'evt-a')
    const b = delta(1, 'B', 'evt-b')
    const first = foldSingle([a, b])
    const second = foldSingle([b, a])
    expect(first).toEqual(second)
    expect(msgOf(first).content).toBe('A')
    expect(msgOf(first).chunks).toEqual([{ seq: 1, text: 'A' }])
  })

  it('preserves exact in-window backfill after done while excluding out-of-window deltas', () => {
    const s = foldSingle([delta(1, 'A'), done(3), delta(2, 'B'), delta(5, 'E')])
    expect(msgOf(s).status).toBe('completed')
    expect(msgOf(s).content).toBe('AB')
    expect(msgOf(s).chunks).toEqual([
      { seq: 1, text: 'A' },
      { seq: 2, text: 'B' },
    ])
  })
})

describe('R45 runId generation isolation', () => {
  it('binds first non-undefined runId, keeps runId permutations convergent, and isolates foreign late events', () => {
    const r1Events = [
      start(0, 'r1-start', { runId: 'r1' }),
      delta(1, 'A', 'r1-d1', { runId: 'r1' }),
      delta(2, 'B', 'r1-d2', { runId: 'r1' }),
      done(3, undefined, 'r1-done', { runId: 'r1' }),
    ]
    const ref = foldSingle(r1Events)
    expect(msgOf(ref).runId).toBe('r1')
    expect(msgOf(ref).content).toBe('AB')
    for (const perm of permutations(r1Events)) {
      expect(foldSingle(perm)).toEqual(ref)
    }

    // Foreign runId non-start events arriving later cannot mutate the bound generation
    const foreign = reduceAIEvents(ref, [
      delta(2, 'FOREIGN', 'r2-d2', { runId: 'r2' }),
      stop(1, 'r2-stop', { runId: 'r2' }),
      done(9, 'FOREIGN-DONE', 'r2-done', { runId: 'r2' }),
    ])
    expect(foreign.sessions.s!.messages[0]).toEqual(ref.sessions.s!.messages[0])

    // Diagnostic for cross-run injection
    const diags = getAIEventDiagnostics([
      ...r1Events,
      delta(2, 'FOREIGN', 'r2-late', { runId: 'r2' }),
    ])
    expect(diags.some(d => d.code === 'cross-run-event' && d.category === 'stale')).toBe(true)
  })

  it('starts a new generation on message.start with a different runId and ignores stale old-run late events', () => {
    let state = foldSingle([
      delta(1, 'old', 'r1-a', { runId: 'run-1' }),
      done(2, undefined, 'r1-done', { runId: 'run-1' }),
    ])
    expect(msgOf(state).content).toBe('old')
    expect(msgOf(state).status).toBe('completed')

    state = reduceAIEvent(state, start(0, 'r2-start', { runId: 'run-2' }))
    expect(msgOf(state).runId).toBe('run-2')
    expect(msgOf(state).status).toBe('streaming')
    expect(msgOf(state).content).toBe('')
    expect(msgOf(state).terminalSeq).toBeUndefined()

    // Late events from old generation run-1 arrive after run-2 started -> ignored
    state = reduceAIEvents(state, [
      delta(1, 'STALE1', 'r1-late-1', { runId: 'run-1' }),
      done(9, 'STALE-DONE', 'r1-late-done', { runId: 'run-1' }),
      delta(1, '新', 'r2-d1', { runId: 'run-2' }),
    ])
    expect(msgOf(state).runId).toBe('run-2')
    expect(msgOf(state).content).toBe('新')
    expect(msgOf(state).status).toBe('streaming')
  })

  it('deduplicates eventId per session+runId so different runIds can reuse eventIds without cross-talk', () => {
    let state = foldSingle([delta(1, 'R1', 'shared-id', { runId: 'run-1' })])
    // Non-start event with new runId is ignored while run-1 bound; new run via message.start resets
    state = reduceAIEvent(state, start(0, 'shared-start', { runId: 'run-2' }))
    state = reduceAIEvent(state, delta(1, 'R2', 'shared-id', { runId: 'run-2' }))
    expect(msgOf(state).content).toBe('R2')
    expect(msgOf(state).runId).toBe('run-2')
  })
})

describe('R45 pure AI event sequence diagnostics', () => {
  it('returns empty diagnostics for a clean ordered sequence', () => {
    const clean: AIEvent[] = [
      start(0),
      delta(1, 'a'),
      delta(2, 'b'),
      done(3),
    ]
    expect(getAIEventDiagnostics(clean)).toEqual([])
    expect(validateAIEventSequence(clean)).toEqual([])
  })

  it('distinguishes legal in-window backfill from stale out-of-window late deltas', () => {
    const backfillSeq = [delta(1, 'A'), done(3), delta(2, 'B')]
    const backfillDiags = getAIEventDiagnostics(backfillSeq)
    expect(backfillDiags.some(d => d.category === 'backfill' && d.seq === 2)).toBe(true)
    expect(backfillDiags.some(d => d.category === 'stale' && d.seq === 2)).toBe(false)
    expect(msgOf(foldSingle(backfillSeq)).content).toBe('AB')

    const staleLate = [delta(1, 'A'), done(3), delta(4, 'X')]
    const staleDiags = getAIEventDiagnostics(staleLate)
    expect(staleDiags.some(d => d.code === 'late-delta-after-terminal' && d.category === 'stale')).toBe(true)
    expect(msgOf(foldSingle(staleLate)).content).toBe('A')

    // Arrived before done3 but still outside final terminal boundary
    const preTerminal = getAIEventDiagnostics([delta(1, '1'), delta(4, '4'), done(3)])
    expect(preTerminal.some(d => d.code === 'delta-out-of-window' && d.category === 'stale' && d.seq === 4)).toBe(true)
  })

  it('reports seq regression/backfill, before-start delta, same-seq conflict, and stale terminal', () => {
    const outOfOrder = getAIEventDiagnostics([delta(2, 'b'), delta(1, 'a')])
    expect(outOfOrder.some(d => d.code === 'out-of-order-delta' && d.category === 'backfill')).toBe(true)
    expect(msgOf(foldSingle([delta(2, 'b'), delta(1, 'a')])).content).toBe('ab')

    const beforeStart = getAIEventDiagnostics([start(2), delta(1, 'early')])
    expect(beforeStart.some(d => d.code === 'delta-before-start')).toBe(true)
    expect(msgOf(foldSingle([start(2), delta(1, 'early')])).content).toBe('')

    const conflict = getAIEventDiagnostics([delta(1, 'A', 'e1'), delta(1, 'B', 'e2')])
    expect(conflict.some(d => d.code === 'chunk-seq-conflict')).toBe(true)

    const staleStop = getAIEventDiagnostics([done(5), stop(2)])
    expect(staleStop.some(d => d.code === 'stale-terminal' && d.category === 'stale')).toBe(true)
  })

  it('is pure and does not mutate input events', () => {
    const input = [done(3), delta(5, 'x'), stop(1), delta(2, 'y')]
    const snapshot = structuredClone(input)
    const a = getAIEventDiagnostics(input)
    const b = getAIEventDiagnostics(input)
    expect(a).toEqual(b)
    expect(input).toEqual(snapshot)
  })
})

describe('R45 immutability, reference identity, dedupe and cross-session keys', () => {
  it('returns the exact same state reference when nothing changes', () => {
    const ev = delta(1, 'a')
    const s1 = reduceAIEvent(createAIStore('s'), ev)
    const dup = reduceAIEvent(s1, ev)
    expect(dup).toBe(s1)
    expect(reduceAIEvents(s1, [])).toBe(s1)
    expect(reduceAIEvents(s1, [ev, { ...ev }])).toBe(s1)
  })

  it('never mutates previous snapshots, survives structuredClone, and isolates cross-session keys', () => {
    const initial = createAIStore('s')
    const ev1 = delta(1, 'a')
    const s1 = reduceAIEvent(initial, ev1)
    expect(initial.seenEvents.size).toBe(0)
    expect(initial.sessions.s!.messages).toHaveLength(0)

    const s2 = reduceAIEvent(s1, done(3))
    expect(msgOf(s1).status).toBe('streaming')
    expect(msgOf(s1).content).toBe('a')
    expect(msgOf(s2).content).toBe('a')

    const cloned = structuredClone(s2)
    expect(cloned.seenEvents instanceof Set).toBe(true)
    expect([...cloned.seenEvents]).toContain('s:d1')
    const dupOnCloned = reduceAIEvent(cloned, ev1)
    expect(dupOnCloned).toBe(cloned)

    // Same eventId in different sessions or with colon-delimited IDs never collide
    const cross: AIEvent[] = [
      delta(1, '0', 'e1', { sessionId: 'a:b', messageId: 'c' }),
      delta(1, '1', 'b:e1', { sessionId: 'a', messageId: 'b:c' }),
      delta(1, '2', 'e1', { sessionId: 's2', messageId: 'm' }),
    ]
    const st = reduceAIEvents(createAIStore('s'), cross)
    expect(st.sessions['a:b']!.messages[0]!.content).toBe('0')
    expect(st.sessions['a']!.messages[0]!.content).toBe('1')
    expect(st.sessions.s2!.messages[0]!.content).toBe('2')
  })

  it('keeps branching replays from shared intermediate states isolated (transient index ownership)', () => {
    const base = foldSingle([delta(1, 'a', 'e1'), delta(2, 'b', 'e2')])
    const branchA = reduceAIEvents(base, [delta(3, 'A', 'e3'), delta(4, 'B', 'e4'), done(6, undefined, 'dA')])
    const branchB = reduceAIEvents(base, [delta(3, 'X', 'x3'), done(4, undefined, 'dB')])
    const againFromBase = reduceAIEvents(base, [delta(3, 'A', 'e3'), delta(4, 'B', 'e4'), done(6, undefined, 'dA')])

    expect(msgOf(branchA).content).toBe('abAB')
    expect(msgOf(branchB).content).toBe('abX')
    expect(msgOf(base).content).toBe('ab')
    expect(msgOf(base).status).toBe('streaming')
    expect(base.seenEvents.size).toBe(2)
    expect(branchA.seenEvents.size).toBe(5)
    expect(branchB.seenEvents.size).toBe(4)
    expect(branchA).toEqual(againFromBase)
    expect(branchA.sessions.s!.messages[0]).not.toBe(branchB.sessions.s!.messages[0])
  })

  it('handles FNV hash collisions in seenEvents dedupe keys without dropping distinct eventIds', () => {
    // Locate two distinct strings with identical 32-bit FNV-1a hash to exercise HAMT collision leaves.
    const fnv = (s: string) => {
      let h = 0x811c9dc5
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i)
        h = Math.imul(h, 0x01000193)
      }
      return h >>> 0
    }
    const buckets = new Map<number, string>()
    let pair: [string, string] | undefined
    const rand = mulberry32(123456)
    for (let i = 0; i < 1000000 && !pair; i++) {
      let s = ''
      for (let j = 0; j < 10; j++) s += Math.floor(rand() * 36).toString(36)
      const h = fnv(s)
      const prev = buckets.get(h)
      if (prev !== undefined && prev !== s) pair = [prev, s]
      else buckets.set(h, s)
    }
    expect(pair).toBeDefined()
    const [idA, idB] = pair!

    let state = createAIStore('s')
    const s0 = state
    state = reduceAIEvent(state, delta(1, 'A', idA))
    const s1 = state
    state = reduceAIEvent(state, delta(2, 'B', idB))
    expect(msgOf(state).content).toBe('AB')
    expect(state.seenEvents.size).toBe(2)
    expect(state.seenEvents.has(`s:${idA}`)).toBe(true)
    expect(state.seenEvents.has(`s:${idB}`)).toBe(true)
    expect(s1.seenEvents.size).toBe(1)
    expect(s0.seenEvents.size).toBe(0)

    // Replaying both ids is still deduped after further growth
    state = reduceAIEvents(state, Array.from({ length: 200 }, (_, i) => delta(i + 10, 'x', `extra-${i}`)))
    expect(reduceAIEvent(state, delta(1, 'A', idA))).toBe(state)
    expect(reduceAIEvent(state, delta(2, 'B', idB))).toBe(state)
  })

  it('continues incremental updates after structuredClone on non-compacted messages', () => {
    const base = foldSingle([delta(1, 'A'), delta(3, 'C')])
    const cloned = structuredClone(base)
    expect(msgOf(cloned).chunks).toHaveLength(2)
    const next = reduceAIEvent(cloned, delta(2, 'B'))
    expect(msgOf(next).content).toBe('ABC')
    expect(msgOf(next).chunks).toEqual([
      { seq: 1, text: 'A' },
      { seq: 2, text: 'B' },
      { seq: 3, text: 'C' },
    ])
    expect(msgOf(cloned).content).toBe('AC')
  })

  it('handles 5000 monotonic single-event deltas with content integrity and exact dedupe', () => {
    let state = createAIStore('s')
    for (let seq = 0; seq < 5000; seq++) {
      state = reduceAIEvent(state, delta(seq, 'a', `m-${seq}`))
    }
    const msg = msgOf(state)
    expect(msg.content).toHaveLength(5000)
    expect(msg.lastSeq).toBe(4999)
    expect(state.seenEvents.size).toBe(5000)
    // Replaying oldest event after 5000 events must still be deduped (no unbounded-window regression)
    const replayed = reduceAIEvent(state, delta(0, 'a', 'm-0'))
    expect(replayed).toBe(state)
  })
})
