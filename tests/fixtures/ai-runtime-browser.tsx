import { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button,
  ChatMessage,
  ChatTranscript,
  UIProvider,
  createFetchStreamTransport,
  useAIConversation,
} from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

declare global {
  interface Window {
    __AI_RUNTIME_BASE_URL__?: string
    __AI_RUNTIME_CONN_HISTORY__?: Record<string, string[]>
  }
}

type ScenarioName = 'normal' | 'flaky' | 'slow' | 'fail'

const scenarios: Array<{ name: ScenarioName; label: string }> = [
  { name: 'normal', label: 'Normal stream' },
  { name: 'flaky', label: 'Flaky reconnect' },
  { name: 'slow', label: 'Slow stream' },
  { name: 'fail', label: 'Failing HTTP' },
]

// 70 static history items + 1 live message = 71 children (> 60 -> ChatTranscript virtualized='auto').
const historyNodes = Array.from({ length: 70 }, (_, i) => (
  <ChatMessage key={`history-${i}`} role="assistant" content={`Historical message ${i + 1} body text.`} />
))

function ScenarioPanel({
  scenario,
  label,
  baseUrl,
  clientNonce,
}: {
  scenario: ScenarioName
  label: string
  baseUrl: string
  clientNonce: string
}) {
  const sessionId = `${scenario}-${clientNonce}`
  const transport = useMemo(
    () => createFetchStreamTransport({ url: `${baseUrl}/sse/${scenario}` }),
    [baseUrl, scenario],
  )
  const { messages, connection, error, activeRun, start, stop } = useAIConversation({
    transport,
    sessionId,
    maxRetries: 3,
    retryDelayMs: 120,
  })
  const [runCount, setRunCount] = useState(0)
  const latest = messages[messages.length - 1]
  const content = latest?.content ?? ''
  const status = latest?.status ?? 'idle'

  useEffect(() => {
    const store = (window.__AI_RUNTIME_CONN_HISTORY__ ??= {})
    const list = (store[scenario] ??= [])
    if (list[list.length - 1] !== connection) list.push(connection)
  }, [connection, scenario])

  return (
    <section data-testid={`panel-${scenario}`} style={{ marginBottom: 24 }}>
      <h2>{label}</h2>
      <div>
        <Button
          type="button"
          data-testid={`${scenario}-start`}
          onClick={() => {
            setRunCount(c => c + 1)
            start({ payload: { scenario, prompt: `Prompt for ${scenario}` } })
          }}
        >
          Start {scenario}
        </Button>
        <Button type="button" data-testid={`${scenario}-stop`} onClick={() => stop()}>
          Stop
        </Button>
      </div>
      <div data-testid={`${scenario}-status`}>{status}</div>
      <div data-testid={`${scenario}-connection`}>{connection}</div>
      <div data-testid={`${scenario}-error`}>{error ?? ''}</div>
      <div data-testid={`${scenario}-active-run`}>{activeRun ? activeRun.runId : 'none'}</div>
      <div data-testid={`${scenario}-run-count`}>{runCount}</div>
      <div data-testid={`${scenario}-content`}>{content}</div>
      <div data-testid={`${scenario}-transcript`}>
        <ChatTranscript dependency={content.length} height={240} itemHeight={80}>
          {historyNodes}
          <ChatMessage
            key="live"
            className="live-ai-message"
            role="assistant"
            content={content}
            streaming={status === 'streaming'}
            stopped={status === 'stopped'}
          />
        </ChatTranscript>
      </div>
    </section>
  )
}

function FixtureApp() {
  const [baseUrl] = useState(() => window.__AI_RUNTIME_BASE_URL__ ?? '')
  const [clientNonce] = useState(() => Math.random().toString(36).slice(2, 10))
  return (
    <UIProvider>
      <main style={{ padding: 12 }}>
        {scenarios.map(s => (
          <ScenarioPanel
            key={s.name}
            scenario={s.name}
            label={s.label}
            baseUrl={baseUrl}
            clientNonce={clientNonce}
          />
        ))}
      </main>
    </UIProvider>
  )
}

const rootEl = document.getElementById('root')
if (rootEl) {
  createRoot(rootEl).render(<FixtureApp />)
}
