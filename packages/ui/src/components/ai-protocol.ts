export type AIRole = 'user' | 'assistant' | 'system'

export type AIToolStatus = 'pending' | 'running' | 'partial' | 'completed' | 'denied' | 'failed'

export type AICitation = {
  id: string
  title: string
  source: string
  excerpt?: string
}

export type AIToolCallRecord = {
  id: string
  name: string
  status: AIToolStatus
  summary?: string
  safeArgs?: Record<string, string>
  error?: string
  lastSeq?: number
}

export type AIApprovalRecord = {
  id: string
  target: string
  impact: string
  status: 'pending' | 'approved' | 'denied'
  lastSeq?: number
}

export type AIMessageChunk = {
  seq: number
  text: string
}

export type AIMessage = {
  id: string
  sessionId: string
  role: AIRole
  status: 'streaming' | 'stopped' | 'completed' | 'failed'
  lastSeq: number
  startSeq?: number
  terminalSeq?: number
  hasAuthoritativeFinalText?: boolean
  chunks: AIMessageChunk[]
  content: string
  citations: AICitation[]
  toolCalls: AIToolCallRecord[]
  approvals: AIApprovalRecord[]
}

export type AIConnectionStatus = 'connected' | 'reconnecting' | 'disconnected'

export type AISessionState = {
  id: string
  connection: AIConnectionStatus
  connectionSeq?: number
  messages: AIMessage[]
}

export type AIStoreState = {
  activeSessionId: string
  sessions: Record<string, AISessionState>
  seenEvents: Set<string>
}

export type AIEvent =
  | {
      type: 'message.start'
      sessionId: string
      eventId: string
      messageId: string
      role: AIRole
      seq: number
    }
  | {
      type: 'message.delta'
      sessionId: string
      eventId: string
      messageId: string
      seq: number
      chunk: string
      visibility?: 'public' | 'private_reasoning'
    }
  | {
      type: 'message.stop'
      sessionId: string
      eventId: string
      messageId: string
      seq: number
    }
  | {
      type: 'message.done'
      sessionId: string
      eventId: string
      messageId: string
      seq: number
      finalText?: string
    }
  | {
      type: 'tool.update'
      sessionId: string
      eventId: string
      messageId: string
      seq: number
      toolCallId: string
      name: string
      status: AIToolStatus
      summary?: string
      safeArgs?: Record<string, string>
      rawSensitiveArgs?: unknown
      error?: string
    }
  | {
      type: 'citation.add'
      sessionId: string
      eventId: string
      messageId: string
      seq: number
      citation: AICitation
    }
  | {
      type: 'approval.update'
      sessionId: string
      eventId: string
      messageId: string
      seq: number
      approval: AIApprovalRecord
    }
  | {
      type: 'connection.state'
      sessionId: string
      eventId: string
      status: AIConnectionStatus
      seq: number
    }

const TERMINAL_TOOL_STATUSES = new Set<AIToolStatus>(['completed', 'denied', 'failed'])

/**
 * Unambiguous composite key:
 * - Uses `a:b` for simple colon-free IDs (preserves backwards-compatible key format).
 * - Uses length-prefixed `\u001f`-delimited encoding whenever either ID contains `:` or `\u001f`,
 *   making cross-session collisions mathematically impossible.
 */
function makeCompositeKey(a: string, b: string): string {
  if (!a.includes(':') && !b.includes(':') && !a.includes('\u001f') && !b.includes('\u001f')) {
    return `${a}:${b}`
  }
  return `\u001f${a.length}:${a}\u001f${b}`
}

export function createAIStore(initialSessionId: string): AIStoreState {
  return {
    activeSessionId: initialSessionId,
    sessions: {
      [initialSessionId]: {
        id: initialSessionId,
        connection: 'connected',
        connectionSeq: -Infinity,
        messages: [],
      },
    },
    seenEvents: new Set<string>(),
  }
}

function ensureSession(state: AIStoreState, sessionId: string): AISessionState {
  return (
    Object.hasOwn(state.sessions, sessionId) ? state.sessions[sessionId]! : {
      id: sessionId,
      connection: 'connected',
      connectionSeq: -Infinity,
      messages: [],
    }
  )
}

function createEmptyMessage(sessionId: string, messageId: string, role: AIRole): AIMessage {
  return {
    id: messageId,
    sessionId,
    role,
    status: 'streaming',
    lastSeq: -Infinity,
    terminalSeq: undefined,
    hasAuthoritativeFinalText: false,
    chunks: [],
    content: '',
    citations: [],
    toolCalls: [],
    approvals: [],
  }
}

// Without a start marker a missing first delta may still arrive at sequence zero.
function compactCompleteMessage(msg: AIMessage) {
  if (msg.status !== 'completed' || msg.terminalSeq === undefined || !msg.chunks.length) return
  const first = msg.startSeq === undefined ? 0 : msg.startSeq + 1
  if (msg.chunks.length === msg.terminalSeq - first &&
      msg.chunks.every((chunk, i) => chunk.seq === first + i)) {
    msg.chunks = []
  }
}

/**
 * Unified reducer for both single-event and batch processing.
 * Guarantees `reduceAIEvents(state, events)` === `events.reduce(reduceAIEvent, state)`.
 */
export function reduceAIEvents(state: AIStoreState, events: AIEvent[]): AIStoreState {
  if (events.length === 0) return state

  const seenEvents = new Set<string>(state.seenEvents)
  const sessions: Record<string, AISessionState> = { ...state.sessions }
  const clonedSessions = new Set<string>()
  const clonedMsgs = new Map<string, AIMessage>()
  let changed = false

  const getMutableSession = (sessionId: string): AISessionState => {
    if (!clonedSessions.has(sessionId)) {
      const base = ensureSession(state, sessionId)
      Object.defineProperty(sessions, sessionId, {
        value: { ...base, messages: base.messages.slice() },
        enumerable: true, configurable: true, writable: true,
      })
      clonedSessions.add(sessionId)
    }
    return sessions[sessionId]!
  }

  for (const event of events) {
    const dedupeKey = makeCompositeKey(event.sessionId, event.eventId)
    if (seenEvents.has(dedupeKey)) continue
    seenEvents.add(dedupeKey)
    changed = true

    const session = getMutableSession(event.sessionId)
    if (event.type === 'connection.state') {
      const prevConnSeq = session.connectionSeq ?? -Infinity
      if (event.seq >= prevConnSeq) {
        session.connection = event.status
        session.connectionSeq = event.seq
      }
      continue
    }

    const msgKey = makeCompositeKey(event.sessionId, event.messageId)
    let msg = clonedMsgs.get(msgKey)
    if (!msg) {
      const idx = session.messages.findIndex(m => m.id === event.messageId)
      if (idx === -1) {
        msg = createEmptyMessage(
          session.id,
          event.messageId,
          event.type === 'message.start' ? event.role : 'assistant',
        )
        session.messages.push(msg)
      } else {
        const existing = session.messages[idx]!
        msg = {
          ...existing,
          chunks: existing.chunks.slice(),
          citations: existing.citations.slice(),
          toolCalls: existing.toolCalls.slice(),
          approvals: existing.approvals.slice(),
        }
        session.messages[idx] = msg
      }
      clonedMsgs.set(msgKey, msg)
    }

    if (event.type === 'message.start') {
      msg.role = event.role
      msg.startSeq = event.seq
    } else if (event.type === 'message.delta') {
      if (event.visibility === 'private_reasoning' || msg.status === 'stopped' ||
          (msg.startSeq !== undefined && event.seq <= msg.startSeq)) {
        continue
      }
      if (msg.status === 'completed') {
        // Reject deltas after authoritative finalText or after terminalSeq; accept late out-of-order gaps with seq < terminalSeq
        if (msg.hasAuthoritativeFinalText || (msg.terminalSeq !== undefined && event.seq >= msg.terminalSeq)) {
          continue
        }
      }
      if (event.seq <= msg.lastSeq && (
        msg.chunks.length === 0 || msg.chunks.some(chunk => chunk.seq === event.seq)
      )) continue
      if (event.seq > msg.lastSeq) {
        msg.chunks.push({ seq: event.seq, text: event.chunk })
        msg.lastSeq = event.seq
        msg.content += event.chunk
      } else {
        msg.chunks.push({ seq: event.seq, text: event.chunk })
        msg.chunks.sort((a, b) => a.seq - b.seq)
        msg.lastSeq = msg.chunks[msg.chunks.length - 1]!.seq
        msg.content = msg.chunks.map(c => c.text).join('')
      }
      compactCompleteMessage(msg)
    } else if (event.type === 'message.stop') {
      // Reject stale stop arriving out of order after a newer done/terminal event
      if (msg.terminalSeq !== undefined && event.seq < msg.terminalSeq) {
        continue
      }
      msg.status = 'stopped'
      msg.terminalSeq = event.seq
    } else if (event.type === 'message.done') {
      if (msg.status === 'stopped' && event.seq === msg.terminalSeq) continue
      if (msg.terminalSeq !== undefined && event.seq < msg.terminalSeq) continue
      msg.status = 'completed'
      msg.terminalSeq = event.seq
      if (event.finalText !== undefined) {
        msg.hasAuthoritativeFinalText = true
        msg.content = event.finalText
        msg.chunks = []
      } else {
        compactCompleteMessage(msg)
      }
    } else if (event.type === 'tool.update') {
      const idx = msg.toolCalls.findIndex(t => t.id === event.toolCallId)
      const prev = idx !== -1 ? msg.toolCalls[idx] : undefined
      if (prev) {
        const prevSeq = prev.lastSeq ?? -Infinity
        if (event.seq < prevSeq) continue
        if (TERMINAL_TOOL_STATUSES.has(prev.status) && !TERMINAL_TOOL_STATUSES.has(event.status) && event.seq <= prevSeq) {
          continue
        }
      }
      const record: AIToolCallRecord = {
        id: event.toolCallId,
        name: event.name,
        status: event.status,
        summary: event.summary,
        safeArgs: event.safeArgs,
        error: event.error,
        lastSeq: event.seq,
      }
      if (idx === -1) msg.toolCalls.push(record)
      else msg.toolCalls[idx] = record
    } else if (event.type === 'citation.add') {
      if (!msg.citations.some(c => c.id === event.citation.id)) {
        msg.citations.push(event.citation)
      }
    } else if (event.type === 'approval.update') {
      const idx = msg.approvals.findIndex(a => a.id === event.approval.id)
      const prev = idx !== -1 ? msg.approvals[idx] : undefined
      if (prev && prev.lastSeq !== undefined && event.seq < prev.lastSeq) {
        continue
      }
      const nextApproval: AIApprovalRecord = { ...event.approval, lastSeq: event.seq }
      if (idx === -1) msg.approvals.push(nextApproval)
      else msg.approvals[idx] = nextApproval
    }
  }

  return changed ? { ...state, seenEvents, sessions } : state
}

export function reduceAIEvent(state: AIStoreState, event: AIEvent): AIStoreState {
  return reduceAIEvents(state, [event])
}
