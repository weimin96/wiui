import {
  AgentTimeline,
  ApprovalCard,
  ChatComposer,
  ChatMessage,
  ChatTranscript,
  Citation,
  ToolCall,
  type AIMessage,
} from '@weimin96/wiui'

export type ChatWorkspaceProps = {
  messages: AIMessage[]
  onSend: (text: string) => void
  onApprove?: (approvalId: string) => void
  onDeny?: (approvalId: string) => void
}

export function ChatWorkspace({ messages, onSend, onApprove, onDeny }: ChatWorkspaceProps) {
  return (
    <div style={{ display: 'grid', gap: '12px' }}>
      <AgentTimeline
        steps={[
          { id: 'session', title: `消息数：${messages.length}`, status: 'completed' },
        ]}
      />
      <ChatTranscript dependency={messages.length} height={240}>
        {messages.map(msg => (
          <ChatMessage
            key={msg.id}
            role={msg.role}
            content={msg.content}
            streaming={msg.status === 'streaming'}
            stopped={msg.status === 'stopped'}
          >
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
      <ChatComposer onSend={({ text }) => onSend(text)} />
    </div>
  )
}
