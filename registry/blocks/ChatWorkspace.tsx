import {
  AgentTimeline,
  ApprovalCard,
  Button,
  ChatComposer,
  ChatMessage,
  ChatTranscript,
  Citation,
  DiffViewer,
  ExecutionPlan,
  StreamingMarkdown,
  TokenUsage,
  ToolCall,
  type AIMessage,
  type ExecutionPlanStep,
} from '@weimin96/wiui'

export type ChatWorkspaceChangeReview = {
  id: string
  fileName: string
  before: string
  after: string
}

export type ChatWorkspaceProps = {
  messages: AIMessage[]
  onSend: (text: string) => void
  onApprove?: (approvalId: string) => void
  onDeny?: (approvalId: string) => void
  /** Optional structured agent execution plan shown above the conversation stream. */
  planSteps?: ExecutionPlanStep[]
  /** Optional pending file modification for inline DiffViewer review & accept/reject. */
  pendingChange?: ChatWorkspaceChangeReview
  onAcceptChange?: (changeId: string) => void
  onRejectChange?: (changeId: string) => void
  /** Optional token usage meter displayed alongside the composer. */
  tokenUsage?: { promptTokens: number; completionTokens: number; limit?: number }
  /** Optional artifact output preview rendered in the workspace. */
  artifact?: { title: string; language?: string; content: string }
  /** Optional callbacks to export or restore AIStreamRuntime execution history snapshots. */
  onExportHistory?: () => void
  onRestoreHistory?: () => void
}

export function ChatWorkspace({
  messages,
  onSend,
  onApprove,
  onDeny,
  planSteps,
  pendingChange,
  onAcceptChange,
  onRejectChange,
  tokenUsage,
  artifact,
  onExportHistory,
  onRestoreHistory,
}: ChatWorkspaceProps) {
  return (
    <div style={{ display: 'grid', gap: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
        <AgentTimeline
          steps={[
            { id: 'session', title: `消息数：${messages.length}`, status: 'completed' },
          ]}
        />
        {(onExportHistory || onRestoreHistory) && (
          <div style={{ display: 'flex', gap: '6px' }}>
            {onExportHistory && (
              <Button type="button" size="xs" variant="outline" onClick={onExportHistory}>
                保存会话快照
              </Button>
            )}
            {onRestoreHistory && (
              <Button type="button" size="xs" variant="ghost" onClick={onRestoreHistory}>
                恢复会话快照
              </Button>
            )}
          </div>
        )}
      </div>
      {planSteps && planSteps.length > 0 && (
        <ExecutionPlan title="Agent 执行计划" steps={planSteps} />
      )}
      <ChatTranscript dependency={messages.length} height={260}>
        {messages.map(msg => (
          <ChatMessage
            key={msg.id}
            role={msg.role}
            content={msg.role === 'assistant' ? '' : msg.content}
            streaming={msg.status === 'streaming'}
            stopped={msg.status === 'stopped'}
          >
            {msg.role === 'assistant' && msg.content && (
              <StreamingMarkdown content={msg.content} streaming={msg.status === 'streaming'} />
            )}
            {msg.toolCalls.map(tool => (
              <ToolCall key={tool.id} tool={tool} />
            ))}
            <Citation citations={msg.citations} />
            {msg.approvals.map(approval => (
              <ApprovalCard
                key={approval.id}
                approval={approval}
                onApprove={id => onApprove?.(id)}
                onDeny={id => onDeny?.(id)}
              />
            ))}
          </ChatMessage>
        ))}
      </ChatTranscript>
      {pendingChange && (
        <section
          aria-label={`代码变更审阅: ${pendingChange.fileName}`}
          style={{
            display: 'grid',
            gap: '8px',
            padding: '10px',
            border: '1px solid var(--wii-border)',
            borderRadius: 'var(--wii-radius-container, 12px)',
            background: 'var(--wii-layer-panel, var(--wii-surface))',
          }}
        >
          <DiffViewer
            fileName={pendingChange.fileName}
            before={pendingChange.before}
            after={pendingChange.after}
          />
          {(onAcceptChange || onRejectChange) && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              {onRejectChange && (
                <Button type="button" size="xs" variant="outline" onClick={() => onRejectChange(pendingChange.id)}>
                  拒绝修改
                </Button>
              )}
              {onAcceptChange && (
                <Button type="button" size="xs" variant="primary" onClick={() => onAcceptChange(pendingChange.id)}>
                  接受修改
                </Button>
              )}
            </div>
          )}
        </section>
      )}
      {artifact && (
        <section
          aria-label={`产物预览: ${artifact.title}`}
          style={{
            display: 'grid',
            gap: '6px',
            padding: '10px',
            border: '1px solid var(--wii-border)',
            borderRadius: 'var(--wii-radius-container, 12px)',
            background: 'var(--wii-layer-panel, var(--wii-surface))',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <strong>{artifact.title}</strong>
            {artifact.language && <span style={{ color: 'var(--wii-muted)' }}>{artifact.language}</span>}
          </div>
          <pre style={{ margin: 0, fontSize: 12, overflowX: 'auto' }}>
            <code>{artifact.content}</code>
          </pre>
        </section>
      )}
      {tokenUsage && (
        <TokenUsage
          promptTokens={tokenUsage.promptTokens}
          completionTokens={tokenUsage.completionTokens}
          limit={tokenUsage.limit}
        />
      )}
      <ChatComposer onSend={({ text }) => onSend(text)} />
    </div>
  )
}
