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
}: ChatWorkspaceProps) {
  return (
    <div style={{ display: 'grid', gap: '12px' }}>
      <AgentTimeline
        steps={[
          { id: 'session', title: `消息数：${messages.length}`, status: 'completed' },
        ]}
      />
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
