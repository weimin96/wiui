import {
  createAIStore,
  reduceAIEvents,
  type AIEvent,
  type AIStoreState,
} from './ai-protocol.js'

/**
 * Transport-agnostic AI conversation stream runtime.
 *
 * Protocol notes (verified against `ai-protocol.ts` reducer):
 * - `AIEvent` has no `message.error` variant. Terminal message states are produced only by
 *   `message.done` (`completed`) or `message.stop` (`stopped`). Transport failures that exhaust
 *   retries (or non-retryable HTTP 4xx) therefore converge to `message.stop` (`status: 'stopped'`),
 *   `connection.state` `status: 'disconnected'`, and `snapshot.errors[sessionId] = message`.
 * - Message window rule: `isInsideWindow` requires `startSeq < seq < terminalSeq` when `startSeq` /
 *   `terminalSeq` exist. Local optimistic `message.start` uses `seq: 0`; server deltas normally start
 *   at `seq: 1`; synthesized/user stop and auto `done` use `run.lastSeq + 1` so already-received
 *   deltas (`seq <= run.lastSeq`) stay strictly inside the terminal window and are never truncated.
 * - `connection.state` is ordered by its own `seq` (`event.seq >= session.connectionSeq`), so it uses a
 *   dedicated monotonic `connSeqCounter` separate from message `lastSeq` and never pollutes message cursors.
 * - Non-`message.start` events carrying a `runId` that differs from the message's bound `runId` are ignored
 *   by the reducer (cross-run precheck), and higher `runGeneration` `message.start` rotates and clears
 *   deltas, terminal, toolCalls, citations and approvals (R60 generation isolation).
 */

export type SSEMessage = {
  data: string
  event?: string
  id?: string
}

/**
 * Incremental UTF-8 + SSE frame decoder.
 * - `TextDecoder('utf-8')` in `stream: true` mode keeps multi-byte code points split across chunks intact.
 * - Supports `\r\n`, `\n` and standalone `\r`; a trailing `\r` is held until the next chunk (or `flush`)
 *   so a split CRLF never produces a phantom blank line.
 * - Blank line dispatches the frame only when `data` is non-empty; multiple `data:` lines join with `\n`.
 * - `:` comments (keepalives) and unknown fields are ignored without disturbing open frame state.
 */
export function createSSEDecoder(): {
  push(chunk: Uint8Array | string): SSEMessage[]
  flush(): SSEMessage[]
} {
  const textDecoder = new TextDecoder('utf-8')
  let buffer = ''
  let dataLines: string[] = []
  let eventType: string | undefined
  let frameId: string | undefined

  const resetFrame = () => {
    dataLines = []
    eventType = undefined
    frameId = undefined
  }

  const dispatchFrame = (out: SSEMessage[]) => {
    const data = dataLines.join('\n')
    if (data !== '') {
      const message: SSEMessage = { data }
      if (eventType !== undefined && eventType !== '') message.event = eventType
      if (frameId !== undefined) message.id = frameId
      out.push(message)
    }
    resetFrame()
  }

  const processLine = (line: string, out: SSEMessage[]) => {
    if (line === '') {
      dispatchFrame(out)
      return
    }
    if (line.startsWith(':')) return
    const colon = line.indexOf(':')
    const field = colon === -1 ? line : line.slice(0, colon)
    let value = colon === -1 ? '' : line.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    if (field === 'data') {
      dataLines.push(value)
    } else if (field === 'event') {
      eventType = value
    } else if (field === 'id') {
      if (!value.includes('\u0000')) frameId = value
    }
  }

  const drainLines = (flushAll: boolean, out: SSEMessage[]) => {
    const len = buffer.length
    let start = 0
    while (start < len) {
      let i = start
      while (i < len && buffer[i] !== '\n' && buffer[i] !== '\r') i++
      if (i >= len) break
      if (buffer[i] === '\r') {
        if (i + 1 === len && !flushAll) break
        if (i + 1 < len && buffer[i + 1] === '\n') {
          processLine(buffer.slice(start, i), out)
          start = i + 2
          continue
        }
      }
      processLine(buffer.slice(start, i), out)
      start = i + 1
    }
    buffer = buffer.slice(start)
    if (flushAll) {
      if (buffer.length > 0) {
        processLine(buffer, out)
        buffer = ''
      }
      dispatchFrame(out)
    }
  }

  return {
    push(chunk: Uint8Array | string): SSEMessage[] {
      const out: SSEMessage[] = []
      buffer += typeof chunk === 'string' ? chunk : textDecoder.decode(chunk, { stream: true })
      drainLines(false, out)
      return out
    },
    flush(): SSEMessage[] {
      const out: SSEMessage[] = []
      buffer += textDecoder.decode()
      drainLines(true, out)
      resetFrame()
      return out
    },
  }
}

export type AIStreamTransportRequest = {
  sessionId: string
  messageId: string
  runId: string
  runGeneration: number
  attempt: number
  payload?: unknown
  resume?: {
    lastEventId?: string
    lastSeq: number
  }
}

export type AIStreamTransport = (
  request: AIStreamTransportRequest,
  signal: AbortSignal,
) => Promise<ReadableStream<Uint8Array> | AsyncIterable<Uint8Array | string>>

/**
 * Default fetch-based SSE transport. Pure transport: only builds the HTTP request and returns the
 * raw `ReadableStream`; SSE decoding, retry classification and cursor resumption live in the runtime.
 */
export function createFetchStreamTransport(options: {
  url: string | ((request: AIStreamTransportRequest) => string)
  method?: string
  headers?: Record<string, string> | (() => Record<string, string>)
  credentials?: RequestCredentials
  fetchImpl?: typeof fetch
  buildBody?: (request: AIStreamTransportRequest) => unknown
}): AIStreamTransport {
  return async (request, signal) => {
    const url = typeof options.url === 'function' ? options.url(request) : options.url
    const method = options.method ?? 'POST'
    const upperMethod = method.toUpperCase()
    const callerHeaders = typeof options.headers === 'function' ? options.headers() : options.headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(callerHeaders ?? {}),
    }
    let body: BodyInit | undefined
    if (upperMethod !== 'GET' && upperMethod !== 'HEAD') {
      if (options.buildBody) {
        const built = options.buildBody(request)
        body = typeof built === 'string' ? built : JSON.stringify(built)
      } else {
        body = JSON.stringify({
          sessionId: request.sessionId,
          messageId: request.messageId,
          runId: request.runId,
          runGeneration: request.runGeneration,
          attempt: request.attempt,
          payload: request.payload,
          resume: request.resume,
        })
      }
    }
    const init: RequestInit = { method, headers, signal }
    if (body !== undefined) init.body = body
    if (options.credentials !== undefined) init.credentials = options.credentials
    const fetchImpl = options.fetchImpl ?? fetch
    const response = await fetchImpl(url, init)
    if (!response.ok) {
      const rawText = await response.text().catch(() => '')
      const excerpt = rawText.slice(0, 300)
      const err = new Error(`AI stream HTTP ${response.status}: ${excerpt}`) as Error & { status: number }
      err.name = 'AIStreamHTTPError'
      err.status = response.status
      throw err
    }
    if (!response.body) {
      throw new Error(`AI stream response has no body (HTTP ${response.status})`)
    }
    return response.body
  }
}

export type AIStreamRuntimeOptions = {
  transport: AIStreamTransport
  initialSessionId?: string
  maxRetries?: number
  retryDelayMs?: number
  scheduler?: (callback: () => void) => void
  mapStreamData?: (
    data: string,
    context: { sessionId: string; messageId: string; runId: string; runGeneration: number },
  ) => AIEvent[]
  onDiagnostic?: (message: string) => void
  /** Emit an optimistic local `message.start` (seq 0) immediately on `start`. Default `true`. */
  emitStartLocally?: boolean
  /**
   * Controls how stream EOF without an explicit `message.done` event or `[DONE]` sentinel is handled:
   * - `'eof'` (default): treats clean EOF as normal completion and synthesizes `message.done`.
   * - `'explicit'`: treats unexpected EOF without explicit completion as an interrupted stream
   *   (retries if retry budget remains, otherwise settles to `message.stop` + `disconnected` + error).
   */
  completionPolicy?: 'eof' | 'explicit'
}

export type AIStreamRuntimeSnapshot = {
  state: AIStoreState
  errors: Record<string, string>
}

export type AIStreamRuntimePersistedState = {
  version: 1
  exportedAt: number
  state: AIStoreState
  errors: Record<string, string>
}

export type AIStreamRuntime = {
  start(options?: {
    sessionId?: string
    messageId?: string
    runId?: string
    payload?: unknown
  }): { sessionId: string; messageId: string; runId: string; runGeneration: number }
  stop(sessionId?: string): void
  flush(): void
  getState(): AIStoreState
  getSnapshot(): AIStreamRuntimeSnapshot
  getActiveRun(sessionId?: string): { messageId: string; runId: string; runGeneration: number } | null
  /** Exports a JSON-serializable snapshot of all sessions, messages, tool calls, and errors. */
  exportHistory(): AIStreamRuntimePersistedState
  /** Restores a previously exported snapshot, stopping any active runs first. */
  restoreHistory(persisted: AIStreamRuntimePersistedState): void
  subscribe(listener: () => void): () => void
  dispose(): void
}

type ActiveRun = {
  token: symbol
  controller: AbortController
  sessionId: string
  messageId: string
  runId: string
  runGeneration: number
  payload: unknown
  lastSeq: number
  lastEventId: string | undefined
  pendingEvents: AIEvent[]
  scheduled: boolean
  stopped: boolean
  retryTimers: Map<ReturnType<typeof setTimeout>, () => void>
}

function getMessageStatus(
  state: AIStoreState,
  sessionId: string,
  messageId: string,
): 'streaming' | 'stopped' | 'completed' | 'failed' | undefined {
  const session = state.sessions[sessionId]
  if (!session) return undefined
  return session.messages.find(m => m.id === messageId)?.status
}

export function getActiveMessageStatus(
  state: AIStoreState,
  sessionId: string,
  messageId: string,
): 'streaming' | 'stopped' | 'completed' | 'failed' | undefined {
  return getMessageStatus(state, sessionId, messageId)
}

function isValidAIEventShape(value: unknown): value is AIEvent {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as { type?: unknown }).type === 'string' &&
    typeof (value as { eventId?: unknown }).eventId === 'string'
  )
}

function defaultMapStreamData(
  data: string,
  onDiagnostic: ((message: string) => void) | undefined,
): unknown[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(data)
  } catch (err) {
    onDiagnostic?.(`AI stream frame JSON parse failed: ${err instanceof Error ? err.message : String(err)}`)
    return []
  }
  if (Array.isArray(parsed)) return parsed
  if (parsed !== null && typeof parsed === 'object' && Array.isArray((parsed as { events?: unknown }).events)) {
    return (parsed as { events: unknown[] }).events
  }
  if (parsed !== null && typeof parsed === 'object') return [parsed]
  onDiagnostic?.('AI stream frame JSON did not contain an event object or array; skipped')
  return []
}

function isRetryableFailure(err: unknown, signal: AbortSignal): boolean {
  if (signal.aborted) return false
  if (err !== null && typeof err === 'object') {
    const status = (err as { status?: unknown }).status
    if (typeof status === 'number' && Number.isFinite(status)) {
      return status >= 500 || status === 429
    }
    if ((err as { name?: unknown }).name === 'AbortError') return false
  }
  // Network TypeError and ordinary Errors without an HTTP status are treated as transient.
  return true
}

async function readStreamWithDecoder(
  stream: ReadableStream<Uint8Array> | AsyncIterable<Uint8Array | string>,
  isActive: () => boolean,
  onChunkText: (chunk: Uint8Array | string) => boolean,
  onEofFlush: () => boolean,
): Promise<'eof' | 'done' | 'inactive'> {
  // Duck-type `getReader` so non-async-iterable and cross-realm ReadableStream instances both work.
  const maybeGetReader = (stream as { getReader?: unknown }).getReader
  if (typeof maybeGetReader === 'function') {
    const reader = (stream as ReadableStream<Uint8Array>).getReader()
    let cancelOnExit = true
    try {
      while (true) {
        if (!isActive()) return 'inactive'
        const { done, value } = await reader.read()
        if (!isActive()) return 'inactive'
        if (done) {
          cancelOnExit = false
          const finished = onEofFlush()
          return finished ? 'done' : 'eof'
        }
        if (value !== undefined && !onChunkText(value)) {
          return 'done'
        }
      }
    } finally {
      if (cancelOnExit) {
        try {
          await reader.cancel().catch(() => {})
        } catch {
          // Reader may already be released or errored; best-effort cancellation only.
        }
      }
      try {
        reader.releaseLock()
      } catch {
        // Ignore lock cleanup errors after stream teardown.
      }
    }
  }

  const iterable = stream as AsyncIterable<Uint8Array | string>
  const iterator = iterable[Symbol.asyncIterator]()
  let finishedNormally = false
  try {
    while (true) {
      if (!isActive()) return 'inactive'
      const step = await iterator.next()
      if (!isActive()) return 'inactive'
      if (step.done) {
        finishedNormally = true
        const finished = onEofFlush()
        return finished ? 'done' : 'eof'
      }
      if (step.value !== undefined && !onChunkText(step.value)) {
        return 'done'
      }
    }
  } finally {
    if (!finishedNormally && typeof iterator.return === 'function') {
      try {
        void Promise.resolve(iterator.return()).catch(() => {})
      } catch {
        // Async generators ignoring early return must not block stream teardown.
      }
    }
  }
}

export function createAIStreamRuntime(options: AIStreamRuntimeOptions): AIStreamRuntime {
  const initialSessionId = options.initialSessionId ?? 'default'
  const completionPolicy = options.completionPolicy ?? 'eof'
  let state: AIStoreState = createAIStore(initialSessionId)
  let errors: Record<string, string> = {}
  let snapshot: AIStreamRuntimeSnapshot = { state, errors }
  const listeners = new Set<() => void>()
  const activeRuns = new Map<string, ActiveRun>()
  const generationCounters = new Map<string, number>()
  let connSeqCounter = 0
  let idCounter = 0

  const emit = (nextState: AIStoreState, nextErrors: Record<string, string>) => {
    state = nextState
    errors = nextErrors
    snapshot = { state, errors }
    for (const listener of [...listeners]) listener()
  }

  const makeConnectionEvent = (sessionId: string, status: 'connected' | 'reconnecting' | 'disconnected'): AIEvent => {
    const seq = ++connSeqCounter
    return {
      type: 'connection.state',
      sessionId,
      eventId: `${sessionId}:conn:${seq}`,
      status,
      seq,
    }
  }

  const isRunActive = (run: ActiveRun): boolean =>
    !run.stopped &&
    !run.controller.signal.aborted &&
    activeRuns.get(run.sessionId)?.token === run.token

  const drainPending = (run: ActiveRun): AIEvent[] => {
    const batch = run.pendingEvents
    run.pendingEvents = []
    return batch
  }

  const scheduleFlush = (run: ActiveRun) => {
    if (run.scheduled) return
    run.scheduled = true
    const callback = () => {
      run.scheduled = false
      if (!isRunActive(run)) return
      const batch = drainPending(run)
      if (batch.length > 0) emit(reduceAIEvents(state, batch), errors)
    }
    const scheduler = options.scheduler ?? ((cb: () => void) => { setTimeout(cb, 0) })
    scheduler(callback)
  }

  const clearRetryTimers = (run: ActiveRun) => {
    for (const cancel of [...run.retryTimers.values()]) cancel()
    run.retryTimers.clear()
  }

  const sleepRetry = (run: ActiveRun, delayMs: number): Promise<boolean> =>
    new Promise<boolean>(resolve => {
      const signal = run.controller.signal
      if (signal.aborted || run.stopped || !isRunActive(run)) {
        resolve(false)
        return
      }
      let settled = false
      const finish = (completed: boolean) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal.removeEventListener('abort', onAbort)
        run.retryTimers.delete(timer)
        resolve(completed)
      }
      const onAbort = () => finish(false)
      const timer = setTimeout(() => finish(true), delayMs)
      run.retryTimers.set(timer, () => finish(false))
      signal.addEventListener('abort', onAbort, { once: true })
    })

  const mapDataToEvents = (run: ActiveRun, data: string): AIEvent[] => {
    const context = {
      sessionId: run.sessionId,
      messageId: run.messageId,
      runId: run.runId,
      runGeneration: run.runGeneration,
    }
    let raw: unknown[]
    if (options.mapStreamData) {
      try {
        const mapped: unknown = options.mapStreamData(data, context)
        raw = Array.isArray(mapped) ? mapped : []
      } catch (err) {
        options.onDiagnostic?.(`mapStreamData threw: ${err instanceof Error ? err.message : String(err)}`)
        return []
      }
    } else {
      raw = defaultMapStreamData(data, options.onDiagnostic)
    }
    const events: AIEvent[] = []
    for (const item of raw) {
      if (!isValidAIEventShape(item)) {
        options.onDiagnostic?.(`Skipped invalid AI event from stream frame (session=${run.sessionId})`)
        continue
      }
      if (item.type === 'connection.state') {
        events.push({ ...item, sessionId: run.sessionId })
      } else {
        events.push({
          ...item,
          sessionId: run.sessionId,
          ...(item.runId === undefined ? { runId: run.runId } : {}),
        })
      }
    }
    return events
  }

  const consumeRun = async (run: ActiveRun): Promise<void> => {
    const maxRetries = Math.max(0, options.maxRetries ?? 2)
    const retryDelayMs = options.retryDelayMs ?? 150
    let attempt = 1

    while (true) {
      if (!isRunActive(run)) return
      let failed = false
      let failure: unknown
      let stream: ReadableStream<Uint8Array> | AsyncIterable<Uint8Array | string> | undefined

      try {
        const request: AIStreamTransportRequest = {
          sessionId: run.sessionId,
          messageId: run.messageId,
          runId: run.runId,
          runGeneration: run.runGeneration,
          attempt,
          ...(run.payload !== undefined ? { payload: run.payload } : {}),
          ...(attempt > 1
            ? {
                resume: {
                  ...(run.lastEventId !== undefined ? { lastEventId: run.lastEventId } : {}),
                  lastSeq: run.lastSeq,
                },
              }
            : {}),
        }
        stream = await options.transport(request, run.controller.signal)
        if (!isRunActive(run)) {
          // Transport ignored abort and resolved late: cancel its body stream and drop it.
          const maybeCancel = (stream as { cancel?: (reason?: unknown) => Promise<unknown> }).cancel
          if (typeof maybeCancel === 'function') {
            try {
              void Promise.resolve(maybeCancel.call(stream)).catch(() => {})
            } catch {
              // Best effort cleanup of late transport response.
            }
          }
          return
        }
        // After a reconnect the session is currently `reconnecting`; restore `connected` once transport resolves.
        if (state.sessions[run.sessionId]?.connection !== 'connected') {
          emit(reduceAIEvents(state, [makeConnectionEvent(run.sessionId, 'connected')]), errors)
        }
      } catch (err) {
        if (!isRunActive(run)) return
        failed = true
        failure = err
      }

      let sawDoneSentinel = false

      if (!failed && stream !== undefined) {
        if (!isRunActive(run)) return
        const decoder = createSSEDecoder()

        const handleMessage = (msg: SSEMessage): boolean => {
          if (msg.id !== undefined && msg.id !== '') run.lastEventId = msg.id
          if (msg.data.trim() === '[DONE]') {
            sawDoneSentinel = true
            return false
          }
          const events = mapDataToEvents(run, msg.data)
          if (events.length > 0) {
            for (const ev of events) {
              if (ev.type !== 'connection.state' && 'seq' in ev && typeof ev.seq === 'number' && Number.isFinite(ev.seq)) {
                if (ev.seq > run.lastSeq) run.lastSeq = ev.seq
              }
            }
            run.pendingEvents.push(...events)
            scheduleFlush(run)
          }
          return !sawDoneSentinel
        }

        try {
          const result = await readStreamWithDecoder(
            stream,
            () => isRunActive(run),
            chunk => {
              if (sawDoneSentinel || !isRunActive(run)) return false
              for (const msg of decoder.push(chunk)) {
                if (!handleMessage(msg)) break
              }
              return !sawDoneSentinel
            },
            () => {
              if (sawDoneSentinel) return true
              for (const msg of decoder.flush()) {
                if (!handleMessage(msg)) break
              }
              return sawDoneSentinel
            },
          )
          if (result === 'inactive' || !isRunActive(run)) return
        } catch (err) {
          if (!isRunActive(run)) return
          failed = true
          failure = err
        }
      }

      if (!isRunActive(run)) return

      if (!failed) {
        // Normal stream end (EOF or `[DONE]`): flush remaining batch and ensure a terminal state.
        // Reduce pending deltas/done into `state` FIRST: server `message.done` may still be in the
        // unflushed batch and must not be outranked by a synthesized `message.done` at `lastSeq + 1`.
        const pendingState = reduceAIEvents(state, drainPending(run))
        const status = getMessageStatus(pendingState, run.sessionId, run.messageId)
        if (
          completionPolicy === 'explicit' &&
          !sawDoneSentinel &&
          (status === 'streaming' || status === undefined)
        ) {
          state = pendingState
          failure = new Error('AI stream ended before explicit completion signal')
        } else {
          const extra: AIEvent[] = []
          if (status === 'streaming' || status === undefined) {
            const doneSeq = run.lastSeq + 1
            extra.push({
              type: 'message.done',
              sessionId: run.sessionId,
              eventId: `${run.runId}:auto-done:g${run.runGeneration}:${run.lastSeq}`,
              messageId: run.messageId,
              runId: run.runId,
              seq: doneSeq,
            })
            run.lastSeq = doneSeq
          }
          if (pendingState.sessions[run.sessionId]?.connection !== 'connected') {
            extra.push(makeConnectionEvent(run.sessionId, 'connected'))
          }
          if (activeRuns.get(run.sessionId)?.token === run.token) activeRuns.delete(run.sessionId)
          run.stopped = true
          run.scheduled = false
          emit(extra.length > 0 ? reduceAIEvents(pendingState, extra) : pendingState, errors)
          return
        }
      }

      // Transport/read failure while run is still active.
      if (attempt <= maxRetries && isRetryableFailure(failure, run.controller.signal)) {
        const events = drainPending(run)
        events.push(makeConnectionEvent(run.sessionId, 'reconnecting'))
        emit(reduceAIEvents(state, events), errors)
        const delayMs = Math.min(2000, retryDelayMs * 2 ** (attempt - 1))
        const slept = await sleepRetry(run, delayMs)
        if (!slept || !isRunActive(run)) return
        attempt += 1
        continue
      }

      // Non-retryable error or retries exhausted: partial content kept, terminal `message.stop` + `disconnected` + error record.
      const pendingState = reduceAIEvents(state, drainPending(run))
      const extra: AIEvent[] = [makeConnectionEvent(run.sessionId, 'disconnected')]
      const status = getMessageStatus(pendingState, run.sessionId, run.messageId)
      if (status === 'streaming' || status === undefined) {
        extra.push({
          type: 'message.stop',
          sessionId: run.sessionId,
          eventId: `${run.runId}:fail-stop:g${run.runGeneration}:${attempt}:${run.lastSeq}`,
          messageId: run.messageId,
          runId: run.runId,
          seq: run.lastSeq + 1,
        })
        run.lastSeq += 1
      }
      if (activeRuns.get(run.sessionId)?.token === run.token) activeRuns.delete(run.sessionId)
      run.stopped = true
      run.scheduled = false
      const message = failure instanceof Error && failure.message
        ? failure.message
        : String(failure ?? 'AI stream transport failed')
      emit(reduceAIEvents(pendingState, extra), { ...errors, [run.sessionId]: message })
      return
    }
  }

  const start: AIStreamRuntime['start'] = opts => {
    const sessionId = opts?.sessionId ?? options.initialSessionId ?? 'default'
    const messageId = opts?.messageId ?? `msg-${++idCounter}-${Math.random().toString(36).slice(2, 10)}`

    const batch: AIEvent[] = []
    const prev = activeRuns.get(sessionId)
    if (prev) {
      prev.stopped = true
      clearRetryTimers(prev)
      prev.controller.abort()
      prev.pendingEvents = []
      prev.scheduled = false
      activeRuns.delete(sessionId)
      if (prev.messageId !== messageId && getMessageStatus(state, sessionId, prev.messageId) === 'streaming') {
        batch.push({
          type: 'message.stop',
          sessionId,
          eventId: `${prev.runId}:superseded-stop:g${prev.runGeneration}`,
          messageId: prev.messageId,
          runId: prev.runId,
          seq: prev.lastSeq + 1,
        })
      }
    }

    const runGeneration = (generationCounters.get(sessionId) ?? 0) + 1
    generationCounters.set(sessionId, runGeneration)
    const runId = opts?.runId ?? `run-${sessionId}-${runGeneration}-${++idCounter}`

    const run: ActiveRun = {
      token: Symbol('ai-run'),
      controller: new AbortController(),
      sessionId,
      messageId,
      runId,
      runGeneration,
      payload: opts?.payload,
      lastSeq: 0,
      lastEventId: undefined,
      pendingEvents: [],
      scheduled: false,
      stopped: false,
      retryTimers: new Map(),
    }
    activeRuns.set(sessionId, run)

    if (options.emitStartLocally !== false) {
      batch.push({
        type: 'message.start',
        sessionId,
        eventId: `${runId}:local-start:g${runGeneration}`,
        messageId,
        runId,
        runGeneration,
        role: 'assistant',
        seq: 0,
      })
    }
    batch.push(makeConnectionEvent(sessionId, 'connected'))

    const nextErrors = Object.hasOwn(errors, sessionId)
      ? Object.fromEntries(Object.entries(errors).filter(([key]) => key !== sessionId))
      : errors
    emit(reduceAIEvents(state, batch), nextErrors)

    void consumeRun(run).catch(err => {
      options.onDiagnostic?.(`Unexpected AI runtime loop error: ${err instanceof Error ? err.message : String(err)}`)
    })

    return { sessionId, messageId, runId, runGeneration }
  }

  const stop = (sessionId?: string) => {
    const sid = sessionId ?? options.initialSessionId ?? 'default'
    const run = activeRuns.get(sid)
    if (!run) return
    run.stopped = true
    clearRetryTimers(run)
    const pendingState = reduceAIEvents(state, drainPending(run))
    const extra: AIEvent[] = []
    const status = getMessageStatus(pendingState, sid, run.messageId)
    if (status === 'streaming' || status === undefined) {
      extra.push({
        type: 'message.stop',
        sessionId: sid,
        eventId: `${run.runId}:user-stop:g${run.runGeneration}:${run.lastSeq}`,
        messageId: run.messageId,
        runId: run.runId,
        seq: run.lastSeq + 1,
      })
    }
    run.controller.abort()
    run.scheduled = false
    if (activeRuns.get(sid)?.token === run.token) activeRuns.delete(sid)
    // Manual stop keeps `session.connection` unchanged and records no transport error.
    emit(extra.length > 0 ? reduceAIEvents(pendingState, extra) : pendingState, errors)
  }

  return {
    start,
    stop,
    flush() {
      for (const run of [...activeRuns.values()]) {
        run.scheduled = false
        if (!isRunActive(run)) continue
        const batch = drainPending(run)
        if (batch.length > 0) emit(reduceAIEvents(state, batch), errors)
      }
    },
    getState: () => state,
    getSnapshot: () => snapshot,
    getActiveRun(sessionId?: string) {
      const sid = sessionId ?? options.initialSessionId ?? 'default'
      const run = activeRuns.get(sid)
      return run
        ? { messageId: run.messageId, runId: run.runId, runGeneration: run.runGeneration }
        : null
    },
    exportHistory(): AIStreamRuntimePersistedState {
      return {
        version: 1,
        exportedAt: Date.now(),
        state: JSON.parse(JSON.stringify(state)) as AIStoreState,
        errors: { ...errors },
      }
    },
    restoreHistory(persisted: AIStreamRuntimePersistedState) {
      for (const sid of [...activeRuns.keys()]) {
        stop(sid)
      }
      const nextState = JSON.parse(JSON.stringify(persisted.state)) as AIStoreState
      const nextErrors = { ...(persisted.errors ?? {}) }
      emit(nextState, nextErrors)
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    dispose() {
      const runs = [...activeRuns.values()]
      activeRuns.clear()
      listeners.clear()
      for (const run of runs) {
        run.stopped = true
        run.pendingEvents = []
        run.scheduled = false
        clearRetryTimers(run)
        run.controller.abort()
      }
    },
  }
}
