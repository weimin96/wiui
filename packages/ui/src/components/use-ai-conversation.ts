import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type {
  AIConnectionStatus,
  AIMessage,
  AISessionState,
  AIStoreState,
} from './ai-protocol.js'
import {
  createAIStreamRuntime,
  type AIStreamRuntimeOptions,
  type AIStreamTransport,
} from './ai-conversation-runtime.js'

export type UseAIConversationOptions = {
  transport: AIStreamTransport
  sessionId?: string
  initialSessionId?: string
  maxRetries?: number
  retryDelayMs?: number
  scheduler?: (callback: () => void) => void
  mapStreamData?: AIStreamRuntimeOptions['mapStreamData']
  onDiagnostic?: (message: string) => void
  emitStartLocally?: boolean
}

export type UseAIConversationResult = {
  state: AIStoreState
  session: AISessionState
  messages: AIMessage[]
  connection: AIConnectionStatus
  error: string | null
  activeRun: { messageId: string; runId: string; runGeneration: number } | null
  start: (options?: { payload?: unknown; messageId?: string }) => {
    sessionId: string
    messageId: string
    runId: string
    runGeneration: number
  }
  stop: () => void
  flush: () => void
}

export function useAIConversation(options: UseAIConversationOptions): UseAIConversationResult {
  const [runtime] = useState(() =>
    createAIStreamRuntime({
      transport: options.transport,
      ...(options.initialSessionId !== undefined ? { initialSessionId: options.initialSessionId } : {}),
      ...(options.maxRetries !== undefined ? { maxRetries: options.maxRetries } : {}),
      ...(options.retryDelayMs !== undefined ? { retryDelayMs: options.retryDelayMs } : {}),
      ...(options.scheduler !== undefined ? { scheduler: options.scheduler } : {}),
      ...(options.mapStreamData !== undefined ? { mapStreamData: options.mapStreamData } : {}),
      ...(options.onDiagnostic !== undefined ? { onDiagnostic: options.onDiagnostic } : {}),
      ...(options.emitStartLocally !== undefined ? { emitStartLocally: options.emitStartLocally } : {}),
    }),
  )

  const subscribe = useCallback((listener: () => void) => runtime.subscribe(listener), [runtime])
  const getSnapshot = useCallback(() => runtime.getSnapshot(), [runtime])
  const snapshot = useSyncExternalStore(subscribe, getSnapshot)

  const sid = options.sessionId ?? options.initialSessionId ?? 'default'
  const fallbackSession = useMemo<AISessionState>(
    () => ({ id: sid, connection: 'connected', messages: [] }),
    [sid],
  )
  const session = snapshot.state.sessions[sid] ?? fallbackSession

  const start = useCallback(
    (startOptions?: { payload?: unknown; messageId?: string }) =>
      runtime.start({
        sessionId: sid,
        ...(startOptions?.messageId !== undefined ? { messageId: startOptions.messageId } : {}),
        ...(startOptions?.payload !== undefined ? { payload: startOptions.payload } : {}),
      }),
    [runtime, sid],
  )
  const stop = useCallback(() => {
    runtime.stop(sid)
  }, [runtime, sid])
  const flush = useCallback(() => {
    runtime.flush()
  }, [runtime])

  useEffect(() => () => {
    runtime.dispose()
  }, [runtime])

  return {
    state: snapshot.state,
    session,
    messages: session.messages,
    connection: session.connection,
    error: snapshot.errors[sid] ?? null,
    activeRun: runtime.getActiveRun(sid),
    start,
    stop,
    flush,
  }
}
