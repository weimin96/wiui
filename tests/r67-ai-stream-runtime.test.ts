import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { AIEvent, AIStoreState } from '@weimin96/wiui'
import {
  createAIStreamRuntime,
  createFetchStreamTransport,
  createSSEDecoder,
  type AIStreamTransport,
  type AIStreamTransportRequest,
  type SSEMessage,
} from '../packages/ui/src/components/ai-conversation-runtime.js'
import { useAIConversation } from '../packages/ui/src/components/use-ai-conversation.js'

const enc = new TextEncoder()

function sseData(payload: unknown, id?: string): string {
  const prefix = id !== undefined ? `id: ${id}\n` : ''
  return `${prefix}data: ${typeof payload === 'string' ? payload : JSON.stringify(payload)}\n\n`
}

function deltaEvent(
  sessionId: string,
  messageId: string,
  seq: number,
  chunk: string,
  extra: Partial<Extract<AIEvent, { type: 'message.delta' }>> = {},
): Extract<AIEvent, { type: 'message.delta' }> {
  return {
    type: 'message.delta',
    sessionId,
    eventId: `${messageId}-d-${seq}`,
    messageId,
    seq,
    chunk,
    ...extra,
  }
}

function asyncBytes(chunks: string[] | Uint8Array[]): AsyncIterable<Uint8Array> {
  const copy = [...chunks]
  return {
    async *[Symbol.asyncIterator]() {
      for (const c of copy) yield typeof c === 'string' ? enc.encode(c) : c
    },
  }
}

function manualScheduler() {
  const callbacks: Array<() => void> = []
  return {
    callbacks,
    scheduler: (cb: () => void) => {
      callbacks.push(cb)
    },
    runNext() {
      const cb = callbacks.shift()
      if (!cb) return false
      cb()
      return true
    },
    runAll() {
      let guard = 0
      while (callbacks.length > 0 && guard++ < 1000) callbacks.shift()!()
    },
  }
}

async function settle(ms = 10): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, ms))
}

async function waitForCondition(check: () => boolean, timeoutMs = 2000): Promise<void> {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('Timed out waiting for condition')
    await settle(5)
  }
}

function getOnlyMessage(state: AIStoreState, sessionId: string, messageId: string) {
  const session = state.sessions[sessionId]
  const msg = session?.messages.find(m => m.id === messageId)
  expect(msg, `expected message ${messageId} in session ${sessionId}`).toBeDefined()
  return msg!
}

afterEach(() => {
  vi.useRealTimers()
})

describe('createSSEDecoder (R67)', () => {
  it('decodes 4-byte emoji and Chinese characters split at arbitrary UTF-8 byte boundaries', () => {
    const payload = JSON.stringify({ text: '你好，世界 🚀🌟' })
    const raw = enc.encode(`event: delta\nid: m-1\ndata: ${payload}\n\n`)
    for (const step of [1, 2, 3, 5, 7]) {
      const decoder = createSSEDecoder()
      const out: SSEMessage[] = []
      for (let i = 0; i < raw.length; i += step) {
        out.push(...decoder.push(raw.slice(i, i + step)))
      }
      out.push(...decoder.flush())
      expect(out).toEqual([{ data: payload, event: 'delta', id: 'm-1' }])
      expect(JSON.parse(out[0]!.data).text).toBe('你好，世界 🚀🌟')
    }
  })

  it('handles CRLF, LF and lone CR mixed, never splitting CRLF across chunks into a phantom blank line', () => {
    const decoder = createSSEDecoder()
    // `data: a\r` then `\n` is ONE CRLF line break, NOT a line + blank line.
    expect(decoder.push('data: a\r')).toEqual([])
    expect(decoder.push('\n')).toEqual([])
    expect(decoder.push('data: b\rid: keep\n\r')).toEqual([])
    expect(decoder.push('\n')).toEqual([{ data: 'a\nb', id: 'keep' }])

    // Mixed standalone CR and LF delimiters
    expect(decoder.push('data: c\ndata: d\rid: 2\n\n')).toEqual([{ data: 'c\nd', id: '2' }])
    expect(decoder.push('data: next\ronly-cr-end\r')).toEqual([])
    expect(decoder.flush()).toEqual([{ data: 'next' }]) // `id` is per-frame, not carried across frames
  })

  it('merges multi-line data with newline, strips one optional space, supports values with colons and ignores comments', () => {
    const decoder = createSSEDecoder()
    const input = [
      ': keepalive ping\n',
      '\n',
      'event: custom.type\n',
      'id: evt-42\n',
      'data: {"a":1}\n',
      ': mid-frame comment should not break frame\n',
      'data:  two-leading-spaces-keeps-one\n',
      'data:无空格\n',
      'data: trailing:colon:value\n',
      '\n',
      'data:x\n',
      'id: nul\0char\n\n',
      'data: second\n\n',
      'retry: 3000\n\n',
    ].join('')
    const messages = [...decoder.push(input), ...decoder.flush()]
    expect(messages).toHaveLength(3)
    expect(messages[0]).toEqual({
      event: 'custom.type',
      id: 'evt-42',
      data: '{"a":1}\n two-leading-spaces-keeps-one\n无空格\ntrailing:colon:value',
    })
    expect(messages[1]).toEqual({ data: 'x' }) // id containing NUL ignored per SSE spec
    expect(messages[2]).toEqual({ data: 'second' }) // frame state resets after blank-line dispatch
  })

  it('accepts string chunks and flushes unterminated final line and pending multi-line frame exactly once', () => {
    const decoder = createSSEDecoder()
    expect(decoder.push('data: first\n\ndata: second')).toEqual([{ data: 'first' }])
    expect(decoder.push('\ndata: third')).toEqual([])
    expect(decoder.flush()).toEqual([{ data: 'second\nthird' }])
    expect(decoder.flush()).toEqual([])

    const decoder2 = createSSEDecoder()
    decoder2.push('data: alpha\r')
    expect(decoder2.flush()).toEqual([{ data: 'alpha' }])
  })
})

describe('createFetchStreamTransport (R67)', () => {
  it('sends POST JSON body with run metadata and payload, default Content-Type, and returns response.body', async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = []
    const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), ...(init !== undefined ? { init } : {}) })
      return new Response('data: {}\n\n', { status: 200 })
    }) as unknown as typeof fetch

    const transport = createFetchStreamTransport({
      url: req => `http://example.test/stream?run=${req.runId}`,
      headers: { Authorization: 'Bearer token' },
      fetchImpl,
    })
    const signal = new AbortController().signal
    const body = await transport(
      {
        sessionId: 's1',
        messageId: 'm1',
        runId: 'r1',
        runGeneration: 3,
        attempt: 1,
        payload: { prompt: 'hi' },
      },
      signal,
    )
    expect(body).toBeInstanceOf(ReadableStream)
    expect(calls).toHaveLength(1)
    expect(calls[0]!.url).toBe('http://example.test/stream?run=r1')
    const init = calls[0]!.init!
    expect(init.method).toBe('POST')
    expect(init.signal).toBe(signal)
    const headers = init.headers as Record<string, string>
    expect(headers['Content-Type']).toBe('application/json')
    expect(headers.Authorization).toBe('Bearer token')
    const parsed = JSON.parse(String(init.body))
    expect(parsed).toMatchObject({
      sessionId: 's1',
      messageId: 'm1',
      runId: 'r1',
      runGeneration: 3,
      attempt: 1,
      payload: { prompt: 'hi' },
    })
    expect(parsed.resume).toBeUndefined()

    // GET transport omits body
    const getTransport = createFetchStreamTransport({ url: 'http://example.test/get', method: 'GET', fetchImpl })
    await getTransport({ sessionId: 's', messageId: 'm', runId: 'r', runGeneration: 1, attempt: 1 }, signal)
    expect(calls[1]!.init!.method).toBe('GET')
    expect(calls[1]!.init!.body).toBeUndefined()
  })

  it('throws AIStreamHTTPError with status and 300-char excerpt on non-2xx, and descriptive error on empty body', async () => {
    const longBody = 'x'.repeat(600)
    const httpErrorFetch = (async () => new Response(longBody, { status: 503 })) as unknown as typeof fetch
    const transport = createFetchStreamTransport({ url: 'http://example.test/err', fetchImpl: httpErrorFetch })
    try {
      await transport({ sessionId: 's', messageId: 'm', runId: 'r', runGeneration: 1, attempt: 1 }, new AbortController().signal)
      throw new Error('should have thrown')
    } catch (err) {
      expect(err).toBeInstanceOf(Error)
      const e = err as Error & { status?: number }
      expect(e.name).toBe('AIStreamHTTPError')
      expect(e.status).toBe(503)
      expect(e.message).toBe(`AI stream HTTP 503: ${longBody.slice(0, 300)}`)
    }

    const noBodyFetch = (async () => new Response(null, { status: 200 })) as unknown as typeof fetch
    const emptyTransport = createFetchStreamTransport({ url: 'http://example.test/empty', fetchImpl: noBodyFetch })
    await expect(
      emptyTransport({ sessionId: 's', messageId: 'm', runId: 'r', runGeneration: 1, attempt: 1 }, new AbortController().signal),
    ).rejects.toThrow(/no body/i)
  })
})

describe('createAIStreamRuntime (R67)', () => {
  it('returns stable getSnapshot reference, creates initial session and notifies with snapshot objects', () => {
    const runtime = createAIStreamRuntime({
      initialSessionId: 'boot-session',
      transport: () => Promise.resolve(asyncBytes([])),
    })
    const s1 = runtime.getSnapshot()
    expect(runtime.getSnapshot()).toBe(s1)
    expect(s1.state.sessions['boot-session']).toBeDefined()
    expect(s1.errors).toEqual({})
    expect(runtime.getActiveRun('boot-session')).toBeNull()
    runtime.dispose()
  })

  it('batches 100 delta chunks pushed over an open stream into exactly one scheduled store update', async () => {
    const ms = manualScheduler()
    let streamController!: ReadableStreamDefaultController<Uint8Array>
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        streamController = c
      },
    })
    const transport: AIStreamTransport = () => Promise.resolve(stream)
    const runtime = createAIStreamRuntime({ transport, scheduler: ms.scheduler })
    let notifications = 0
    runtime.subscribe(() => {
      notifications++
    })

    const handle = runtime.start({ sessionId: 'batch-s' })
    expect(runtime.getActiveRun('batch-s')).toEqual({
      messageId: handle.messageId,
      runId: handle.runId,
      runGeneration: handle.runGeneration,
    })
    expect(notifications).toBe(1) // initial optimistic start + connected notification only
    const baselineNotifications = notifications

    const expectedParts: string[] = []
    for (let i = 1; i <= 100; i++) {
      const text = `片段${i}`
      expectedParts.push(text)
      streamController.enqueue(enc.encode(sseData(deltaEvent('batch-s', handle.messageId, i, text, { runId: handle.runId }))))
    }
    // Let microtask reader loop drain all 100 enqueued chunks (manual scheduler callbacks are not timer callbacks).
    await settle(10)
    expect(ms.callbacks).toHaveLength(1)
    expect(notifications).toBe(baselineNotifications)
    const beforeFlush = getOnlyMessage(runtime.getState(), 'batch-s', handle.messageId)
    expect(beforeFlush.content).toBe('')

    expect(ms.runNext()).toBe(true)
    expect(notifications).toBe(baselineNotifications + 1)
    const afterFlush = getOnlyMessage(runtime.getState(), 'batch-s', handle.messageId)
    expect(afterFlush.content).toBe(expectedParts.join(''))
    expect(afterFlush.status).toBe('streaming')

    // Public flush() is synchronous and idempotent for already-flushed queue.
    runtime.flush()
    expect(notifications).toBe(baselineNotifications + 1)
    ms.runAll()
    expect(notifications).toBe(baselineNotifications + 1)

    streamController.close()
    await waitForCondition(() => !runtime.getActiveRun('batch-s'))
    expect(getOnlyMessage(runtime.getState(), 'batch-s', handle.messageId).status).toBe('completed')
    runtime.dispose()
  })

  it('synthesizes message.done on clean EOF without done, keeps server message.done terminal, and stops at [DONE] ignoring trailing bytes', async () => {
    // Case A: clean EOF without message.done -> synthesized done -> completed.
    const runtimeA = createAIStreamRuntime({
      transport: ({ messageId, runId }) =>
        Promise.resolve(
          asyncBytes([
            sseData(deltaEvent('s', messageId, 1, '你', { runId })),
            sseData(deltaEvent('s', messageId, 2, '好', { runId })),
            sseData(deltaEvent('s', messageId, 3, '🚀', { runId })),
          ]),
        ),
    })
    const ha = runtimeA.start({ sessionId: 's' })
    await waitForCondition(() => runtimeA.getActiveRun('s') === null)
    const msgA = getOnlyMessage(runtimeA.getState(), 's', ha.messageId)
    expect(msgA.status).toBe('completed')
    expect(msgA.content).toBe('你好🚀')
    expect(msgA.terminalSeq).toBe(4) // lastSeq 3 + 1

    // Case B: server sends message.done -> no extra synthesized done overrides terminalSeq or finalText.
    const runtimeB = createAIStreamRuntime({
      transport: ({ messageId, runId }) =>
        Promise.resolve(
          asyncBytes([
            sseData(deltaEvent('s', messageId, 1, 'ignored-by-authoritative', { runId })),
            sseData(
              {
                type: 'message.done',
                sessionId: 's',
                eventId: 'server-done',
                messageId,
                runId,
                seq: 2,
                finalText: 'SERVER FINAL',
              } satisfies AIEvent,
            ),
          ]),
        ),
    })
    const hb = runtimeB.start({ sessionId: 's' })
    await waitForCondition(() => runtimeB.getActiveRun('s') === null)
    const msgB = getOnlyMessage(runtimeB.getState(), 's', hb.messageId)
    expect(msgB.status).toBe('completed')
    expect(msgB.content).toBe('SERVER FINAL')
    expect(msgB.terminalSeq).toBe(2)
    expect(msgB.hasAuthoritativeFinalText).toBe(true)

    // Case C: `[DONE]` sentinel in same chunk as later frames + trailing chunk garbage -> all ignored after sentinel.
    const runtimeC = createAIStreamRuntime({
      transport: ({ messageId, runId }) =>
        Promise.resolve(
          asyncBytes([
            sseData(deltaEvent('s', messageId, 1, 'KEEP', { runId }), 'id-keep') +
              'data: [DONE]\n\n' +
              sseData(deltaEvent('s', messageId, 2, 'DROP-SAME-CHUNK', { runId })),
            sseData(deltaEvent('s', messageId, 3, 'DROP-LATE-CHUNK', { runId })),
          ]),
        ),
    })
    const hc = runtimeC.start({ sessionId: 's' })
    await waitForCondition(() => runtimeC.getActiveRun('s') === null)
    const msgC = getOnlyMessage(runtimeC.getState(), 's', hc.messageId)
    expect(msgC.status).toBe('completed')
    expect(msgC.content).toBe('KEEP')
    runtimeA.dispose()
    runtimeB.dispose()
    runtimeC.dispose()
  })

  it('coexists optimistic local start (seq 0) with server message.start (seq 0) and server deltas from seq 1 without duplicates', async () => {
    // Protocol finding (documented & verified against ai-protocol.ts):
    // - Local optimistic start binds runId + runGeneration at seq 0; `betterStart` keeps max seq so a server
    //   `message.start` with seq 0 never raises `startSeq` above 0 and never clears deltas.
    // - Deltas must have `seq > startSeq` (repo convention: start seq 0, deltas seq 1..N, done seq N+1).
    // - Reducer `getWork` is keyed by `(sessionId, messageId)`, so repeated starts produce ONE message entry.
    for (const serverEventId of ['a-server-start', 'z-server-start']) {
      let receivedReq: AIStreamTransportRequest | undefined
      const runtime = createAIStreamRuntime({
        transport: req => {
          receivedReq = req
          const events: AIEvent[] = [
            {
              type: 'message.start',
              sessionId: req.sessionId,
              eventId: serverEventId,
              messageId: req.messageId,
              runId: req.runId,
              runGeneration: req.runGeneration,
              role: 'assistant',
              seq: 0,
            },
            deltaEvent(req.sessionId, req.messageId, 1, 'Hel', { runId: req.runId }),
            deltaEvent(req.sessionId, req.messageId, 2, 'lo', { runId: req.runId }),
          ]
          // Also exercise `{ events: [...] }` wrapper support of default mapper on second frame.
          return Promise.resolve(
            asyncBytes([sseData({ events: [events[0], events[1]] }), sseData(events[2])]),
          )
        },
      })
      const h = runtime.start({ sessionId: 's-local' })
      await waitForCondition(() => runtime.getActiveRun('s-local') === null)
      const session = runtime.getState().sessions['s-local']!
      expect(session.messages).toHaveLength(1)
      const msg = getOnlyMessage(runtime.getState(), 's-local', h.messageId)
      expect(msg.content).toBe('Hello')
      expect(msg.status).toBe('completed')
      expect(msg.startSeq).toBe(0)
      expect(msg.runId).toBe(h.runId)
      expect(msg.runGeneration).toBe(h.runGeneration)
      expect(receivedReq?.sessionId).toBe('s-local')
      runtime.dispose()
    }
  })

  it('applies tool.update, approval.update and citation.add and isolates old generation records when regenerating same messageId (R60)', async () => {
    const sessionId = 's-tools'
    const messageId = 'm-shared'
    const gen1Chunks = (runId: string): string[] => [
      sseData({
        type: 'tool.update',
        sessionId,
        eventId: 't1',
        messageId,
        runId,
        seq: 1,
        toolCallId: 'tool-1',
        name: 'search',
        status: 'completed',
      } satisfies AIEvent),
      sseData({
        type: 'approval.update',
        sessionId,
        eventId: 'ap1',
        messageId,
        runId,
        seq: 2,
        approval: { id: 'appr-1', target: 'deploy', impact: 'prod', status: 'pending' },
      } satisfies AIEvent),
      sseData({
        type: 'citation.add',
        sessionId,
        eventId: 'c1',
        messageId,
        runId,
        seq: 3,
        citation: { id: 'cite-1', title: 'Doc', source: 'https://example.test/doc' },
      } satisfies AIEvent),
      sseData(deltaEvent(sessionId, messageId, 4, 'gen1 text', { runId })),
    ]
    let call = 0

    let push1!: (s: string) => void
    const s1 = new ReadableStream<Uint8Array>({
      start(c) {
        push1 = v => c.enqueue(enc.encode(v))
      },
    })
    let push2!: (s: string) => void
    const s2 = new ReadableStream<Uint8Array>({
      start(c) {
        push2 = v => c.enqueue(enc.encode(v))
      },
    })
    const r = createAIStreamRuntime({ transport: () => Promise.resolve(call++ === 0 ? s1 : s2) })
    const first = r.start({ sessionId, messageId })
    for (const f of gen1Chunks(first.runId)) push1(f)
    await settle(10)
    r.flush()
    const m1 = getOnlyMessage(r.getState(), sessionId, messageId)
    expect(m1.toolCalls).toHaveLength(1)
    expect(m1.approvals).toHaveLength(1)
    expect(m1.citations).toHaveLength(1)
    expect(m1.content).toBe('gen1 text')

    // Regenerate same messageId with explicit same runId? Use fresh runId to test normal R60 rotation.
    const second = r.start({ sessionId, messageId })
    expect(second.runGeneration).toBeGreaterThan(first.runGeneration)
    expect(second.runId).not.toBe(first.runId)
    const m2rotated = getOnlyMessage(r.getState(), sessionId, messageId)
    expect(m2rotated.content).toBe('')
    expect(m2rotated.toolCalls).toEqual([])
    expect(m2rotated.approvals).toEqual([])
    expect(m2rotated.citations).toEqual([])
    expect(m2rotated.status).toBe('streaming')

    push2(sseData({
      type: 'tool.update',
      sessionId,
      eventId: 't2',
      messageId,
      runId: second.runId,
      seq: 1,
      toolCallId: 'tool-2',
      name: 'calc',
      status: 'running',
    } satisfies AIEvent))
    push2(sseData(deltaEvent(sessionId, messageId, 2, 'gen2 text', { runId: second.runId })))
    await settle(10)
    r.flush()
    const m2 = getOnlyMessage(r.getState(), sessionId, messageId)
    expect(m2.content).toBe('gen2 text')
    expect(m2.toolCalls.map(t => t.id)).toEqual(['tool-2'])
    expect(m2.approvals).toEqual([])
    expect(m2.citations).toEqual([])
    r.dispose()
  })

  it('keeps content received before stop and drops all late chunks from a transport that ignores AbortSignal', async () => {
    const ms = manualScheduler()
    let pushChunk!: (s: string) => void
    const transport: AIStreamTransport = (_req, signal) => {
      const stream = new ReadableStream<Uint8Array>({
        start(c) {
          pushChunk = s => {
            // Deliberately ignores `signal.aborted` and keeps pushing after stop.
            try {
              c.enqueue(enc.encode(s))
            } catch {
              // controller closed externally
            }
          }
          void signal
        },
      })
      return Promise.resolve(stream)
    }
    const runtime = createAIStreamRuntime({ transport, scheduler: ms.scheduler })
    const sessionId = 's-stop'
    const h = runtime.start({ sessionId })
    pushChunk(sseData(deltaEvent(sessionId, h.messageId, 1, 'A', { runId: h.runId })))
    pushChunk(sseData(deltaEvent(sessionId, h.messageId, 2, 'B', { runId: h.runId })))
    await settle(10)
    // Manual scheduler has not run yet: stop() must flush pending received deltas before emitting message.stop.
    expect(getOnlyMessage(runtime.getState(), sessionId, h.messageId).content).toBe('')
    runtime.stop(sessionId)

    const stoppedMsg = getOnlyMessage(runtime.getState(), sessionId, h.messageId)
    expect(stoppedMsg.status).toBe('stopped')
    expect(stoppedMsg.content).toBe('AB')
    expect(runtime.getState().sessions[sessionId]!.connection).toBe('connected')
    expect(runtime.getSnapshot().errors[sessionId]).toBeUndefined()
    expect(runtime.getActiveRun(sessionId)).toBeNull()

    // Late chunks arrive from non-cooperative transport after stop; flush timers and scheduler callbacks run.
    pushChunk(sseData(deltaEvent(sessionId, h.messageId, 3, 'LATE-1', { runId: h.runId })))
    pushChunk(sseData(deltaEvent(sessionId, h.messageId, 4, 'LATE-2', { runId: h.runId })))
    await settle(20)
    ms.runAll()
    runtime.flush()
    expect(getOnlyMessage(runtime.getState(), sessionId, h.messageId).content).toBe('AB')
    expect(getOnlyMessage(runtime.getState(), sessionId, h.messageId).status).toBe('stopped')

    // stop is idempotent for inactive sessions and repeated stops.
    const snap = runtime.getSnapshot()
    runtime.stop(sessionId)
    runtime.stop('never-started-session')
    expect(runtime.getSnapshot()).toBe(snap)
    runtime.dispose()
  })

  it('replaces an existing active run in the same session: stops old messageId and ignores late old-run chunks', async () => {
    const controllers: ReadableStreamDefaultController<Uint8Array>[] = []
    const signals: AbortSignal[] = []
    const transport: AIStreamTransport = (_req, signal) => {
      signals.push(signal)
      return Promise.resolve(
        new ReadableStream<Uint8Array>({
          start(c) {
            controllers.push(c)
          },
        }),
      )
    }
    const runtime = createAIStreamRuntime({ transport })
    const sessionId = 's-replace'
    const first = runtime.start({ sessionId, messageId: 'm-old' })
    controllers[0]!.enqueue(enc.encode(sseData(deltaEvent(sessionId, 'm-old', 1, 'old-content', { runId: first.runId }))))
    await settle(5)
    runtime.flush()
    expect(getOnlyMessage(runtime.getState(), sessionId, 'm-old').content).toBe('old-content')

    const second = runtime.start({ sessionId, messageId: 'm-new' })
    expect(signals[0]!.aborted).toBe(true)
    expect(second.runGeneration).toBe(first.runGeneration + 1)
    const oldMsg = getOnlyMessage(runtime.getState(), sessionId, 'm-old')
    expect(oldMsg.status).toBe('stopped')
    expect(oldMsg.content).toBe('old-content')
    expect(runtime.getActiveRun(sessionId)?.messageId).toBe('m-new')

    // Late old-run delta arrives after replacement: must not append to either message.
    controllers[0]!.enqueue(enc.encode(sseData(deltaEvent(sessionId, 'm-old', 2, '-LATE-OLD', { runId: first.runId }))))
    controllers[1]!.enqueue(enc.encode(sseData(deltaEvent(sessionId, 'm-new', 1, 'new-content', { runId: second.runId }))))
    await settle(10)
    runtime.flush()

    expect(getOnlyMessage(runtime.getState(), sessionId, 'm-old').content).toBe('old-content')
    expect(getOnlyMessage(runtime.getState(), sessionId, 'm-old').status).toBe('stopped')
    expect(getOnlyMessage(runtime.getState(), sessionId, 'm-new').content).toBe('new-content')
    expect(getOnlyMessage(runtime.getState(), sessionId, 'm-new').status).toBe('streaming')
    runtime.dispose()
  })

  it('retries transient disconnect with resume cursor, dedupes replayed eventIds and transitions reconnecting -> connected', async () => {
    const sessionId = 's-retry'
    const requests: AIStreamTransportRequest[] = []
    const transport: AIStreamTransport = req => {
      requests.push({ ...req, ...(req.resume ? { resume: { ...req.resume } } : {}) })
      if (req.attempt === 1) {
        return Promise.resolve(
          (async function* () {
            yield enc.encode(sseData(deltaEvent(req.sessionId, req.messageId, 1, '[1]', { eventId: 'ev-1' }), 'id-1'))
            yield enc.encode(sseData(deltaEvent(req.sessionId, req.messageId, 2, '[2]', { eventId: 'ev-2' }), 'id-2'))
            yield enc.encode(sseData(deltaEvent(req.sessionId, req.messageId, 3, '[3]', { eventId: 'ev-3' }), 'id-3'))
            throw new TypeError('socket hang up')
          })(),
        )
      }
      return Promise.resolve(
        (async function* () {
          // Replay starting from seq 2 (includes already-seen eventIds ev-2, ev-3, plus new seq 4..5).
          for (const [seq, id] of [[2, 'id-2'], [3, 'id-3'], [4, 'id-4'], [5, 'id-5']] as const) {
            yield enc.encode(sseData(deltaEvent(req.sessionId, req.messageId, seq, `[${seq}]`, { eventId: `ev-${seq}` }), id))
          }
          yield enc.encode('data: [DONE]\n\n')
        })(),
      )
    }

    const runtime = createAIStreamRuntime({ transport, retryDelayMs: 15, maxRetries: 2 })
    const connectionHistory: string[] = []
    runtime.subscribe(() => {
      const conn = runtime.getState().sessions[sessionId]?.connection
      if (conn && connectionHistory[connectionHistory.length - 1] !== conn) connectionHistory.push(conn)
    })
    const h = runtime.start({ sessionId })
    await waitForCondition(() => runtime.getActiveRun(sessionId) === null, 3000)

    expect(requests).toHaveLength(2)
    expect(requests[0]!.attempt).toBe(1)
    expect(requests[0]!.resume).toBeUndefined()
    expect(requests[1]!.attempt).toBe(2)
    expect(requests[1]!.resume).toEqual({ lastSeq: 3, lastEventId: 'id-3' })
    expect(requests[1]!.runId).toBe(requests[0]!.runId)
    expect(requests[1]!.runGeneration).toBe(requests[0]!.runGeneration)

    expect(connectionHistory).toContain('reconnecting')
    const reconnectIdx = connectionHistory.indexOf('reconnecting')
    expect(connectionHistory.lastIndexOf('connected')).toBeGreaterThan(reconnectIdx)
    expect(runtime.getState().sessions[sessionId]!.connection).toBe('connected')

    const msg = getOnlyMessage(runtime.getState(), sessionId, h.messageId)
    expect(msg.content).toBe('[1][2][3][4][5]')
    expect(msg.status).toBe('completed')
    expect(runtime.getSnapshot().errors).toEqual({})
    runtime.dispose()
  })

  it('clears retry backoff timer on stop so no further transport attempts fire after stop', async () => {
    vi.useFakeTimers()
    try {
      let calls = 0
      const transport: AIStreamTransport = () => {
        calls++
        return Promise.reject(new Error('network unreachable'))
      }
      const runtime = createAIStreamRuntime({ transport, maxRetries: 5, retryDelayMs: 1000 })
      const h = runtime.start({ sessionId: 's-timer' })
      await vi.advanceTimersByTimeAsync(0)
      await vi.advanceTimersByTimeAsync(0)
      expect(calls).toBe(1)
      expect(runtime.getState().sessions['s-timer']!.connection).toBe('reconnecting')
      expect(vi.getTimerCount()).toBeGreaterThan(0)

      runtime.stop('s-timer')
      expect(vi.getTimerCount()).toBe(0)
      await vi.advanceTimersByTimeAsync(60000)
      expect(calls).toBe(1)
      expect(getOnlyMessage(runtime.getState(), 's-timer', h.messageId).status).toBe('stopped')
      runtime.dispose()
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not retry HTTP 400 via createFetchStreamTransport and converges to stopped/disconnected/errors immediately', async () => {
    let fetchCalls = 0
    const fetchImpl = (async () => {
      fetchCalls++
      return new Response('invalid prompt field', { status: 400 })
    }) as unknown as typeof fetch
    const transport = createFetchStreamTransport({ url: 'http://example.test/400', fetchImpl })
    const runtime = createAIStreamRuntime({ transport, maxRetries: 3, retryDelayMs: 10 })
    const h = runtime.start({ sessionId: 's-400' })
    await waitForCondition(() => runtime.getActiveRun('s-400') === null)

    expect(fetchCalls).toBe(1)
    expect(h.runId).toBeDefined()
    expect(runtime.getSnapshot().errors['s-400']).toContain('400')
    expect(runtime.getSnapshot().errors['s-400']).toContain('invalid prompt field')
    expect(runtime.getState().sessions['s-400']!.connection).toBe('disconnected')
    const msg = getOnlyMessage(runtime.getState(), 's-400', h.messageId)
    expect(msg.status).toBe('stopped')

    // Non-retryable failure mid-stream preserves partial content received before failure.
    const err403 = Object.assign(new Error('forbidden mid-stream'), { status: 403 })
    const partialRuntime = createAIStreamRuntime({
      transport: req =>
        Promise.resolve(
          (async function* () {
            yield enc.encode(sseData(deltaEvent('sp', req.messageId, 1, 'partial-ok', { runId: req.runId })))
            throw err403
          })(),
        ),
      maxRetries: 3,
      retryDelayMs: 10,
    })
    const hp = partialRuntime.start({ sessionId: 'sp' })
    await waitForCondition(() => partialRuntime.getActiveRun('sp') === null)
    expect(getOnlyMessage(partialRuntime.getState(), 'sp', hp.messageId).content).toBe('partial-ok')
    expect(getOnlyMessage(partialRuntime.getState(), 'sp', hp.messageId).status).toBe('stopped')
    expect(partialRuntime.getSnapshot().errors.sp).toBe('forbidden mid-stream')
    expect(partialRuntime.getState().sessions.sp!.connection).toBe('disconnected')
    runtime.dispose()
    partialRuntime.dispose()
  })

  it('retries HTTP 503 (retryable 5xx) and recovers when third attempt succeeds with 200 SSE stream', async () => {
    const attempts: Array<{ status: number; body: string }> = []
    let call = 0
    const fetchImpl = (async (_url: unknown, init?: RequestInit) => {
      call++
      attempts.push({ status: call < 3 ? 503 : 200, body: String(init?.body ?? '') })
      if (call < 3) return new Response('service unavailable', { status: 503 })
      return new Response(
        sseData(deltaEvent('s503', JSON.parse(String(init!.body)).messageId, 1, 'recovered-ok')) + 'data: [DONE]\n\n',
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      )
    }) as unknown as typeof fetch
    const transport = createFetchStreamTransport({ url: 'http://example.test/503', fetchImpl })
    const runtime = createAIStreamRuntime({ transport, maxRetries: 2, retryDelayMs: 5 })
    const h = runtime.start({ sessionId: 's503' })
    await waitForCondition(() => runtime.getActiveRun('s503') === null)

    expect(call).toBe(3)
    expect(JSON.parse(attempts[0]!.body).attempt).toBe(1)
    expect(JSON.parse(attempts[1]!.body).attempt).toBe(2)
    expect(JSON.parse(attempts[2]!.body).attempt).toBe(3)
    expect(JSON.parse(attempts[2]!.body).resume).toBeDefined()
    expect(getOnlyMessage(runtime.getState(), 's503', h.messageId).content).toBe('recovered-ok')
    expect(getOnlyMessage(runtime.getState(), 's503', h.messageId).status).toBe('completed')
    expect(runtime.getSnapshot().errors['s503']).toBeUndefined()
    expect(runtime.getState().sessions.s503!.connection).toBe('connected')
    runtime.dispose()
  })

  it('reports diagnostics for malformed frames/events and continues processing valid frames', async () => {
    const diagnostics: string[] = []
    const runtime = createAIStreamRuntime({
      onDiagnostic: m => diagnostics.push(m),
      transport: req =>
        Promise.resolve(
          asyncBytes([
            'data: {not-valid-json\n\n',
            sseData({ noType: true, eventId: 'x' }) + sseData([{ type: 'message.delta' }]),
            sseData([deltaEvent('sdiag', req.messageId, 1, 'ok-1', { runId: req.runId })]),
            sseData({ events: [deltaEvent('sdiag', req.messageId, 2, '-ok-2', { runId: req.runId }), { bad: true }] }),
          ]),
        ),
    })
    const h = runtime.start({ sessionId: 'sdiag' })
    await waitForCondition(() => runtime.getActiveRun('sdiag') === null)
    expect(diagnostics.length).toBeGreaterThanOrEqual(4)
    expect(getOnlyMessage(runtime.getState(), 'sdiag', h.messageId).content).toBe('ok-1-ok-2')
    expect(getOnlyMessage(runtime.getState(), 'sdiag', h.messageId).status).toBe('completed')
    runtime.dispose()
  })

  it('uses custom mapStreamData when provided and respects explicit runGeneration on explicit runId reuse', async () => {
    const contextSeen: Array<{ sessionId: string; runGeneration: number }> = []
    const runtime = createAIStreamRuntime({
      mapStreamData: (data, context) => {
        contextSeen.push({ sessionId: context.sessionId, runGeneration: context.runGeneration })
        return [
          {
            type: 'message.delta',
            sessionId: context.sessionId,
            eventId: `custom-${context.runGeneration}-${data}`,
            messageId: context.messageId,
            runId: context.runId,
            seq: Number(data),
            chunk: `v${data}`,
          },
        ]
      },
      transport: req => Promise.resolve(asyncBytes([sseData(String(req.runGeneration))])),
    })
    const first = runtime.start({ sessionId: 's-map', messageId: 'm-reuse', runId: 'custom-run' })
    await waitForCondition(() => runtime.getActiveRun('s-map') === null)
    // Same explicit runId repeated: runGeneration still increments so new start wins.
    const second = runtime.start({ sessionId: 's-map', messageId: 'm-reuse', runId: 'custom-run' })
    expect(second.runGeneration).toBe(first.runGeneration + 1)
    await waitForCondition(() => runtime.getActiveRun('s-map') === null)
    expect(contextSeen).toHaveLength(2)
    const msg = getOnlyMessage(runtime.getState(), 's-map', 'm-reuse')
    expect(msg.runGeneration).toBe(second.runGeneration)
    expect(msg.content).toBe('v2')
    expect(runtime.getState().sessions['s-map']!.messages).toHaveLength(1)
    runtime.dispose()
  })

  it('dispose aborts active transports and stops notifying cleared listeners, idempotently', async () => {
    let observedSignal: AbortSignal | undefined
    let push!: (s: string) => void
    const runtime = createAIStreamRuntime({
      transport: (_req, signal) => {
        observedSignal = signal
        return Promise.resolve(
          new ReadableStream<Uint8Array>({
            start(c) {
              push = s => {
                try {
                  c.enqueue(enc.encode(s))
                } catch {
                  // closed
                }
              }
            },
          }),
        )
      },
    })
    let calls = 0
    const unsub = runtime.subscribe(() => {
      calls++
    })
    runtime.start({ sessionId: 'sd' })
    expect(observedSignal!.aborted).toBe(false)
    runtime.dispose()
    expect(observedSignal!.aborted).toBe(true)
    expect(runtime.getActiveRun('sd')).toBeNull()
    const callsAtDispose = calls
    push(sseData(deltaEvent('sd', 'x', 1, 'after-dispose')))
    runtime.dispose()
    unsub()
    await settle(10)
    expect(calls).toBe(callsAtDispose)
  })
})

describe('useAIConversation React hook (R67)', () => {
  it('drives messages via useSyncExternalStore, returns activeRun to null on completion and disposes on unmount', async () => {
    let streamController!: ReadableStreamDefaultController<Uint8Array>
    let capturedSignal: AbortSignal | undefined
    let capturedPayload: unknown
    const transport: AIStreamTransport = (req, signal) => {
      capturedSignal = signal
      capturedPayload = req.payload
      return Promise.resolve(
        new ReadableStream<Uint8Array>({
          start(c) {
            streamController = c
          },
        }),
      )
    }

    const { result, unmount } = renderHook(() =>
      useAIConversation({ transport, sessionId: 'hook-s' }),
    )
    expect(result.current.session.id).toBe('hook-s')
    expect(result.current.messages).toEqual([])
    expect(result.current.connection).toBe('connected')
    expect(result.current.error).toBeNull()
    expect(result.current.activeRun).toBeNull()

    let started!: { sessionId: string; messageId: string; runId: string; runGeneration: number }
    act(() => {
      started = result.current.start({ payload: { prompt: 'hello hook' } })
    })
    expect(capturedPayload).toEqual({ prompt: 'hello hook' })
    expect(result.current.activeRun?.messageId).toBe(started.messageId)
    expect(result.current.messages).toHaveLength(1)
    expect(result.current.messages[0]!.status).toBe('streaming')

    act(() => {
      streamController.enqueue(
        enc.encode(sseData(deltaEvent('hook-s', started.messageId, 1, 'hook-delta', { runId: started.runId }))),
      )
    })
    await act(async () => {
      await settle(10)
      result.current.flush()
    })
    expect(result.current.messages[0]!.content).toBe('hook-delta')

    await act(async () => {
      streamController.close()
      await settle(10)
    })
    expect(result.current.messages[0]!.status).toBe('completed')
    expect(result.current.activeRun).toBeNull()

    unmount()
    expect(capturedSignal!.aborted).toBe(false) // run already completed -> controller was never aborted by dispose
  })

  it('exposes stop() and transport error from hook state and aborts in-flight run on unmount', async () => {
    let push!: (s: string) => void
    let capturedSignal: AbortSignal | undefined
    const transport: AIStreamTransport = (_req, signal) => {
      capturedSignal = signal
      return Promise.resolve(
        new ReadableStream<Uint8Array>({
          start(c) {
            push = s => {
              try {
                c.enqueue(enc.encode(s))
              } catch {
                // closed
              }
            }
          },
        }),
      )
    }
    const { result, unmount } = renderHook(() => useAIConversation({ transport, sessionId: 'hook-s2' }))
    let handle!: { sessionId: string; messageId: string; runId: string; runGeneration: number }
    act(() => {
      handle = result.current.start()
    })
    act(() => {
      push(sseData(deltaEvent('hook-s2', handle.messageId, 1, 'kept-before-stop')))
    })
    await act(async () => {
      await settle(10)
      result.current.flush()
    })
    act(() => {
      result.current.stop()
    })
    expect(result.current.messages[0]!.content).toBe('kept-before-stop')
    expect(result.current.messages[0]!.status).toBe('stopped')
    expect(result.current.activeRun).toBeNull()
    expect(result.current.error).toBeNull()

    // Start a new run and unmount while active -> controller aborts.
    act(() => {
      result.current.start()
    })
    const signalBeforeUnmount = capturedSignal
    unmount()
    expect(signalBeforeUnmount!.aborted).toBe(true)
  })
})
