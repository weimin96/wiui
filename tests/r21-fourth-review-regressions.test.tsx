import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  BulkActions,
  SplitPanel,
  TreeSelect,
  UIProvider,
  createAIStore,
  reduceAIEvents,
  type AIEvent,
} from '../packages/ui/src/index.js'

describe('R21–R23 fourth-review regression locks', () => {
  it('R21.1 & R21.2: BulkActions invalidates history on scopeKey switch and never calls removed actions', async () => {
    const user = userEvent.setup()
    const onProjectA = vi.fn(async (ids: string[]) =>
      ids.map(id => ({ id, status: 'failed' as const, reason: 'A 失败' })),
    )
    const onProjectB = vi.fn(async (ids: string[]) =>
      ids.map(id => ({ id, status: 'success' as const })),
    )

    function ScopedHost() {
      const [project, setProject] = useState<'A' | 'B'>('A')
      const [hideAction, setHideAction] = useState(false)
      return (
        <UIProvider>
          <button type="button" onClick={() => setProject('B')}>切换到项目 B</button>
          <button type="button" onClick={() => setHideAction(true)}>移除同步动作</button>
          <BulkActions
            scopeKey={project}
            selectedIds={project === 'A' ? ['A1'] : ['B1']}
            actions={
              hideAction
                ? []
                : [{ id: 'sync', label: '同步', onExecute: project === 'A' ? onProjectA : onProjectB }]
            }
          />
        </UIProvider>
      )
    }

    render(<ScopedHost />)
    await user.click(screen.getByRole('button', { name: '同步' }))
    expect(onProjectA).toHaveBeenCalledWith(['A1'])
    expect(screen.getByRole('button', { name: /仅重试失败项/ })).toBeInTheDocument()

    // Removing the action must hide retry immediately (never invoke removed action!)
    await user.click(screen.getByRole('button', { name: '移除同步动作' }))
    expect(screen.queryByRole('button', { name: /仅重试失败项/ })).not.toBeInTheDocument()

    // Switching scopeKey to Project B must completely invalidate Project A's failed run
    await user.click(screen.getByRole('button', { name: '切换到项目 B' }))
    expect(screen.queryByTestId('bulk-summary')).not.toBeInTheDocument()
    expect(onProjectB).not.toHaveBeenCalled()
  })

  it('R21.3 & R21.4: reduceAIEvents processes 16,000 sequential chunks in linear O(N) time with pure immutability', () => {
    const initial = createAIStore('perf')
    const makeEvents = (n: number): AIEvent[] =>
      Array.from({ length: n }, (_, i) => ({
        type: 'message.delta',
        sessionId: 'perf',
        eventId: `e-${i + 1}`,
        messageId: 'm1',
        seq: i + 1,
        chunk: 'a',
      }))

    const events16k = makeEvents(16000)
    const t0 = performance.now()
    const next = reduceAIEvents(initial, events16k)
    const elapsed = performance.now() - t0

    expect(initial.seenEvents.size).toBe(0)
    expect(next.seenEvents.size).toBe(16000)
    expect(next.sessions.perf!.messages[0]!.content.length).toBe(16000)
    expect(structuredClone(next).seenEvents.size).toBe(16000)
    expect(elapsed).toBeLessThan(150)
  })

  it('R22.1: SplitPanel.Handle ignores right-click (button === 2) pointer drag', () => {
    const onCommit = vi.fn()
    render(
      <UIProvider>
        <SplitPanel.Group onLayoutCommit={onCommit}>
          <SplitPanel.Pane id="a" label="A" defaultSize={50}>A</SplitPanel.Pane>
          <SplitPanel.Handle before="a" after="b" aria-label="分栏手柄" />
          <SplitPanel.Pane id="b" label="B" defaultSize={50}>B</SplitPanel.Pane>
        </SplitPanel.Group>
      </UIProvider>,
    )

    const handle = screen.getByRole('separator', { name: '分栏手柄' })
    fireEvent.pointerDown(handle, { pointerId: 1, pointerType: 'mouse', button: 2, clientX: 100 })
    fireEvent.pointerMove(handle, { pointerId: 1, pointerType: 'mouse', clientX: 220 })
    fireEvent.pointerUp(handle, { pointerId: 1, pointerType: 'mouse', clientX: 220 })
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('R22.2: TreeSelect focuses search input on keyboard open so keyboard users can filter and select', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(
      <UIProvider>
        <TreeSelect
          aria-label="组件树"
          nodes={[
            { id: 'n1', label: '首页' },
            { id: 'n2', label: '安全审计' },
          ]}
          onValueChange={onSelect}
        />
      </UIProvider>,
    )

    const trigger = screen.getByRole('combobox', { name: '组件树' })
    trigger.focus()
    await user.keyboard('{ArrowDown}')

    const search = screen.getByRole('combobox', { name: '筛选 组件树' })
    await waitFor(() => expect(search).toHaveFocus())

    await user.type(search, '安全')
    await user.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledWith('n2')
  })
})
