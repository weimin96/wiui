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
}

export type AIApprovalRecord = {
  id: string
  target: string
  impact: string
  status: 'pending' | 'approved' | 'denied'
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

export function createAIStore(initialSessionId: string): AIStoreState {
  return {
    activeSessionId: initialSessionId,
    sessions: {
      [initialSessionId]: {
        id: initialSessionId,
        connection: 'connected',
        messages: [],
      },
    },
    seenEvents: new Set<string>(),
  }
}

function ensureSession(state: AIStoreState, sessionId: string): AISessionState {
  return (
    state.sessions[sessionId] ?? {
      id: sessionId,
      connection: 'connected',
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
    chunks: [],
    content: '',
    citations: [],
    toolCalls: [],
    approvals: [],
  }
}

function upsertMessage(messages: AIMessage[], next: AIMessage): AIMessage[] {
  const idx = messages.findIndex(m => m.id === next.id)
  if (idx === -1) return [...messages, next]
  const copy = messages.slice()
  copy[idx] = next
  return copy
}

function addSeenEvent(seen: Set<string>, key: string): Set<string> {
  // Always return a real native Set<string> so values(), Array.from(), and structuredClone() work identically.
  const next = new Set<string>(seen)
  next.add(key)
  return next
}

export function reduceAIEvent(state: AIStoreState, event: AIEvent): AIStoreState {
  const dedupeKey = `${event.sessionId}:${event.eventId}`
  if (state.seenEvents.has(dedupeKey)) {
    return state
  }
  const seenEvents = addSeenEvent(state.seenEvents, dedupeKey)

  const session = ensureSession(state, event.sessionId)

  if (event.type === 'connection.state') {
    return {
      ...state,
      seenEvents,
      sessions: {
        ...state.sessions,
        [event.sessionId]: { ...session, connection: event.status },
      },
    }
  }

  const existingMsg = session.messages.find(m => m.id === event.messageId)
  const currentMsg =
    existingMsg ??
    createEmptyMessage(
      session.id,
      event.messageId,
      event.type === 'message.start' ? event.role : 'assistant',
    )
  let nextMsg: AIMessage = currentMsg

  if (event.type === 'message.start') {
    nextMsg = { ...currentMsg, role: event.role }
  } else if (event.type === 'message.delta') {
    // Reject late chunks after stop/done and NEVER surface private_reasoning
    if (
      currentMsg.status === 'stopped' ||
      currentMsg.status === 'completed' ||
      event.visibility === 'private_reasoning'
    ) {
      return { ...state, seenEvents }
    }

    // Pure immutable in-order fast path (no sorting, no mutation of prior snapshots)
    if (event.seq > currentMsg.lastSeq) {
      nextMsg = {
        ...currentMsg,
        lastSeq: event.seq,
        chunks: [...currentMsg.chunks, { seq: event.seq, text: event.chunk }],
        content: currentMsg.content + event.chunk,
      }
    } else {
      // Out-of-order fallback: insert sorted and rebuild content
      const sorted = [...currentMsg.chunks, { seq: event.seq, text: event.chunk }].sort(
        (a, b) => a.seq - b.seq,
      )
      nextMsg = {
        ...currentMsg,
        lastSeq: sorted[sorted.length - 1]!.seq,
        chunks: sorted,
        content: sorted.map(c => c.text).join(''),
      }
    }
  } else if (event.type === 'message.stop') {
    // Compact temporary chunk buffer on stop
    nextMsg = { ...currentMsg, status: 'stopped', chunks: [] }
  } else if (event.type === 'message.done') {
    if (currentMsg.status === 'stopped') {
      return { ...state, seenEvents }
    }
    // Compact temporary chunk buffer on finalize
    nextMsg = {
      ...currentMsg,
      status: 'completed',
      chunks: [],
      content: event.finalText !== undefined ? event.finalText : currentMsg.content,
    }
  } else if (event.type === 'tool.update') {
    // Explicitly omit rawSensitiveArgs from UI state
    const record: AIToolCallRecord = {
      id: event.toolCallId,
      name: event.name,
      status: event.status,
      summary: event.summary,
      safeArgs: event.safeArgs,
      error: event.error,
    }
    const exists = currentMsg.toolCalls.some(t => t.id === record.id)
    nextMsg = {
      ...currentMsg,
      toolCalls: exists
        ? currentMsg.toolCalls.map(t => (t.id === record.id ? record : t))
        : [...currentMsg.toolCalls, record],
    }
  } else if (event.type === 'citation.add') {
    const exists = currentMsg.citations.some(c => c.id === event.citation.id)
    nextMsg = {
      ...currentMsg,
      citations: exists ? currentMsg.citations : [...currentMsg.citations, event.citation],
    }
  } else if (event.type === 'approval.update') {
    const exists = currentMsg.approvals.some(a => a.id === event.approval.id)
    nextMsg = {
      ...currentMsg,
      approvals: exists
        ? currentMsg.approvals.map(a => (a.id === event.approval.id ? event.approval : a))
        : [...currentMsg.approvals, event.approval],
    }
  }

  return {
    ...state,
    seenEvents,
    sessions: {
      ...state.sessions,
      [event.sessionId]: {
        ...session,
        messages: upsertMessage(session.messages, nextMsg),
      },
    },
  }
}

/**
 * Batch reducer: clones the native Set<string> and touched message buffers ONCE per batch
 * so 16,000+ streaming chunks run in true O(N) linear time while keeping prior snapshots
 * 100% immutable and native-Set/structuredClone compatible.
 */
export function reduceAIEvents(state: AIStoreState, events: AIEvent[]): AIStoreState {
  if (events.length === 0) return state
  if (events.length === 1) return reduceAIEvent(state, events[0]!)

  const seenEvents = new Set<string>(state.seenEvents)
  const sessions: Record<string, AISessionState> = { ...state.sessions }
  const clonedSessions = new Set<string>()
  const clonedMsgs = new Map<string, AIMessage>()
  let changed = false

  const getMutableSession = (sessionId: string): AISessionState => {
    if (!clonedSessions.has(sessionId)) {
      const base = ensureSession(state, sessionId)
      sessions[sessionId] = { ...base, messages: base.messages.slice() }
      clonedSessions.add(sessionId)
    }
    return sessions[sessionId]!
  }

  for (const event of events) {
    const dedupeKey = `${event.sessionId}:${event.eventId}`
    if (seenEvents.has(dedupeKey)) continue
    seenEvents.add(dedupeKey)
    changed = true

    const session = getMutableSession(event.sessionId)
    if (event.type === 'connection.state') {
      session.connection = event.status
      continue
    }

    const msgKey = `${event.sessionId}:${event.messageId}`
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
    } else if (event.type === 'message.delta') {
      if (
        msg.status === 'stopped' ||
        msg.status === 'completed' ||
        event.visibility === 'private_reasoning'
      ) {
        continue
      }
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
    } else if (event.type === 'message.stop') {
      msg.status = 'stopped'
      msg.chunks = []
    } else if (event.type === 'message.done') {
      if (msg.status === 'stopped') continue
      msg.status = 'completed'
      msg.chunks = []
      if (event.finalText !== undefined) msg.content = event.finalText
    } else if (event.type === 'tool.update') {
      const record: AIToolCallRecord = {
        id: event.toolCallId,
        name: event.name,
        status: event.status,
        summary: event.summary,
        safeArgs: event.safeArgs,
        error: event.error,
      }
      const idx = msg.toolCalls.findIndex(t => t.id === record.id)
      if (idx === -1) msg.toolCalls.push(record)
      else msg.toolCalls[idx] = record
    } else if (event.type === 'citation.add') {
      if (!msg.citations.some(c => c.id === event.citation.id)) {
        msg.citations.push(event.citation)
      }
    } else if (event.type === 'approval.update') {
      const idx = msg.approvals.findIndex(a => a.id === event.approval.id)
      if (idx === -1) msg.approvals.push(event.approval)
      else msg.approvals[idx] = event.approval
    }
  }

  return changed ? { ...state, seenEvents, sessions } : state
}
