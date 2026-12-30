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
  seenEvents: Record<string, true>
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
    seenEvents: {},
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

function ensureMessage(
  session: AISessionState,
  messageId: string,
  role: AIRole = 'assistant',
): AIMessage {
  const existing = session.messages.find(m => m.id === messageId)
  if (existing) return existing
  return {
    id: messageId,
    sessionId: session.id,
    role,
    status: 'streaming',
    chunks: [],
    content: '',
    citations: [],
    toolCalls: [],
    approvals: [],
  }
}

function upsertMessage(messages: AIMessage[], next: AIMessage): AIMessage[] {
  const exists = messages.some(m => m.id === next.id)
  if (!exists) return [...messages, next]
  return messages.map(m => (m.id === next.id ? next : m))
}

export function reduceAIEvent(state: AIStoreState, event: AIEvent): AIStoreState {
  const dedupeKey = `${event.sessionId}:${event.eventId}`
  if (state.seenEvents[dedupeKey]) {
    return state
  }

  const nextSeen: Record<string, true> = { ...state.seenEvents, [dedupeKey]: true }
  const session = ensureSession(state, event.sessionId)

  if (event.type === 'connection.state') {
    return {
      ...state,
      seenEvents: nextSeen,
      sessions: {
        ...state.sessions,
        [event.sessionId]: { ...session, connection: event.status },
      },
    }
  }

  const currentMsg = ensureMessage(
    session,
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
      return { ...state, seenEvents: nextSeen }
    }
    const mergedChunks = [...currentMsg.chunks, { seq: event.seq, text: event.chunk }].sort(
      (a, b) => a.seq - b.seq,
    )
    nextMsg = {
      ...currentMsg,
      chunks: mergedChunks,
      content: mergedChunks.map(c => c.text).join(''),
    }
  } else if (event.type === 'message.stop') {
    nextMsg = { ...currentMsg, status: 'stopped' }
  } else if (event.type === 'message.done') {
    if (currentMsg.status === 'stopped') {
      return { ...state, seenEvents: nextSeen }
    }
    nextMsg = {
      ...currentMsg,
      status: 'completed',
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
    seenEvents: nextSeen,
    sessions: {
      ...state.sessions,
      [event.sessionId]: {
        ...session,
        messages: upsertMessage(session.messages, nextMsg),
      },
    },
  }
}

export function reduceAIEvents(state: AIStoreState, events: AIEvent[]): AIStoreState {
  return events.reduce(reduceAIEvent, state)
}
