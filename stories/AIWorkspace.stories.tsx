import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import {
  AgentTimeline,
  ApprovalCard,
  ChatComposer,
  ChatMessage,
  ChatTranscript,
  Citation,
  ToolCall,
  UIProvider,
  createAIStore,
  reduceAIEvents,
} from '@weimin96/wiui'

const meta = {
  title: 'P4/AIWorkspace',
  component: ChatComposer,
} satisfies Meta<typeof ChatComposer>

export default meta
type Story = StoryObj<typeof meta>

export const SyntheticSessionReplay: Story = {
  args: { onSend: () => {} },
  render: () => {
    function Demo() {
      const [store, setStore] = useState(() =>
        reduceAIEvents(createAIStore('s1'), [
          { type: 'message.start', sessionId: 's1', eventId: '1', messageId: 'm1', role: 'assistant', seq: 0 },
          { type: 'message.delta', sessionId: 's1', eventId: '2', messageId: 'm1', seq: 1, chunk: '已检索到 2 份发布规范。' },
          {
            type: 'tool.update',
            sessionId: 's1',
            eventId: '3',
            messageId: 'm1',
            seq: 2,
            toolCallId: 't1',
            name: 'search_docs',
            status: 'completed',
            safeArgs: { scope: 'release' },
            summary: '命中 2 条记录',
          },
          {
            type: 'citation.add',
            sessionId: 's1',
            eventId: '4',
            messageId: 'm1',
            seq: 3,
            citation: { id: 'c1', title: '发布流程', source: 'docs/release.md' },
          },
          {
            type: 'approval.update',
            sessionId: 's1',
            eventId: '5',
            messageId: 'm1',
            seq: 4,
            approval: {
              id: 'ap-1',
              target: '灰度环境配置',
              impact: '更新 1 个路由权重',
              status: 'pending',
            },
          },
          { type: 'message.done', sessionId: 's1', eventId: '6', messageId: 'm1', seq: 5 },
        ]),
      )
      const session = store.sessions.s1!
      return (
        <UIProvider theme="light">
          <div style={{ display: 'grid', gap: '12px', maxWidth: '560px' }}>
            <AgentTimeline
              steps={[
                { id: '1', title: '检索知识库', status: 'completed' },
                { id: '2', title: '等待审批', status: 'pending' },
              ]}
            />
            <ChatTranscript dependency={session.messages.length} height={260}>
              {session.messages.map(msg => (
                <ChatMessage key={msg.id} role={msg.role} content={msg.content}>
                  {msg.toolCalls.map(t => (
                    <ToolCall key={t.id} tool={t} />
                  ))}
                  <Citation citations={msg.citations} />
                  {msg.approvals.map(a => (
                    <ApprovalCard
                      key={a.id}
                      approval={a}
                      onApprove={id =>
                        setStore(prev =>
                          reduceAIEvents(prev, [
                            {
                              type: 'approval.update',
                              sessionId: 's1',
                              eventId: `approve-${id}`,
                              messageId: msg.id,
                              seq: 99,
                              approval: { ...a, status: 'approved' },
                            },
                          ]),
                        )
                      }
                      onDeny={id =>
                        setStore(prev =>
                          reduceAIEvents(prev, [
                            {
                              type: 'approval.update',
                              sessionId: 's1',
                              eventId: `deny-${id}`,
                              messageId: msg.id,
                              seq: 99,
                              approval: { ...a, status: 'denied' },
                            },
                          ]),
                        )
                      }
                    />
                  ))}
                </ChatMessage>
              ))}
            </ChatTranscript>
            <ChatComposer onSend={() => {}} />
          </div>
        </UIProvider>
      )
    }
    return <Demo />
  },
}
