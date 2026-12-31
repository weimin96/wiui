import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import apiManifest from '../apps/playground/src/api-manifest.json'
import {
  AsyncButton,
  Button,
  createAIStore,
  DataTable,
  reduceAIEvent,
  reduceAIEvents,
  UIProvider,
  useUIOptions,
  VirtualList,
  type AIEvent,
} from '../packages/ui/src/index.js'

describe('R37 Audit P0/P1 regression suite', () => {
  it('2.1 AI protocol: sessionId/messageId/eventId containing colons NEVER collide across sessions and single === batch', () => {
    const events: AIEvent[] = [
      { type: 'message.delta', sessionId: 'a:b', eventId: 'e1', messageId: 'c', seq: 1, chunk: '0' },
      { type: 'message.delta', sessionId: 'a', eventId: 'b:e1', messageId: 'b:c', seq: 1, chunk: '1' },
      { type: 'message.delta', sessionId: 'a:b', eventId: 'e2', messageId: 'c', seq: 2, chunk: 'X' },
    ]

    const single = events.reduce(reduceAIEvent, createAIStore('a:b'))
    const batch = reduceAIEvents(createAIStore('a:b'), events)

    expect(single.sessions['a:b']?.messages[0]?.content).toBe('0X')
    expect(single.sessions['a']?.messages[0]?.content).toBe('1')
    expect(batch.sessions['a:b']?.messages[0]?.content).toBe('0X')
    expect(batch.sessions['a']?.messages[0]?.content).toBe('1')
  })

  it('2.2 AI protocol: out-of-order stop/tool/connection events cannot overwrite newer terminal states, and missing delta before done without finalText fills gap', () => {
    const events: AIEvent[] = [
      { type: 'message.delta', sessionId: 's1', eventId: 'e1', messageId: 'm1', seq: 1, chunk: 'A' },
      { type: 'message.done', sessionId: 's1', eventId: 'e3', messageId: 'm1', seq: 3 },
      { type: 'message.stop', sessionId: 's1', eventId: 'e2', messageId: 'm1', seq: 2 }, // stale stop < done(3)
      { type: 'message.delta', sessionId: 's1', eventId: 'e4', messageId: 'm1', seq: 2, chunk: 'B' }, // missing gap < done(3)
      { type: 'tool.update', sessionId: 's1', eventId: 't2', messageId: 'm1', seq: 5, toolCallId: 'tc1', name: 'search', status: 'completed' },
      { type: 'tool.update', sessionId: 's1', eventId: 't1', messageId: 'm1', seq: 4, toolCallId: 'tc1', name: 'search', status: 'running' },
      { type: 'connection.state', sessionId: 's1', eventId: 'c2', seq: 5, status: 'connected' },
      { type: 'connection.state', sessionId: 's1', eventId: 'c1', seq: 4, status: 'disconnected' },
    ]

    const state = reduceAIEvents(createAIStore('s1'), events)
    const session = state.sessions['s1']!
    const msg = session.messages[0]!

    expect(msg.status).toBe('completed')
    expect(msg.content).toBe('AB')
    expect(msg.toolCalls[0]?.status).toBe('completed')
    expect(session.connection).toBe('connected')
  })

  it('2.3 Button asChild disabled blocks child onClick on both click and Enter/Space keyboard activation', async () => {
    const user = userEvent.setup()
    const executeAction = vi.fn()

    render(
      <UIProvider>
        <Button asChild disabled>
          <a href="#abc" onClick={executeAction}>
            禁用操作
          </a>
        </Button>
      </UIProvider>,
    )

    const link = screen.getByRole('link', { name: '禁用操作' })
    expect(link).toHaveAttribute('aria-disabled', 'true')
    expect(link).toHaveAttribute('tabindex', '-1')

    await user.click(link)
    link.focus()
    await user.keyboard('{Enter}')
    await user.keyboard(' ')
    expect(executeAction).not.toHaveBeenCalled()
  })

  it('2.4 & 2.5 & 2.6 DataTable: reports cross-page selection accurately, renders server-paginated page without double-slicing, and computes cumulative multi-pin offsets', async () => {
    const user = userEvent.setup()
    type Item = { id: string; name: string; role: string }
    const allRows: Item[] = [
      { id: '1', name: '行 1', role: 'A' },
      { id: '2', name: '行 2', role: 'B' },
      { id: '3', name: '行 3', role: 'C' },
      { id: '4', name: '行 4', role: 'D' },
    ]

    const { rerender } = render(
      <UIProvider>
        <DataTable
          rows={allRows}
          getRowKey={r => r.id}
          pageSize={2}
          columns={[
            { id: 'name', header: '名称', pinned: 'left', width: 120, cell: r => r.name },
            { id: 'role', header: '角色', pinned: 'left', width: 100, cell: r => r.role },
          ]}
        />
      </UIProvider>,
    )

    // 2.6 Multi-column left pinning cumulative offsets (40px checkbox + 120px col1 = 160px col2)
    const nameTh = screen.getByText('名称').closest('th')!
    const roleTh = screen.getByText('角色').closest('th')!
    expect(nameTh.style.insetInlineStart).toBe('40px')
    expect(roleTh.style.insetInlineStart).toBe('160px')

    // 2.4 Cross-page selection scope
    await user.click(screen.getByRole('checkbox', { name: '选择行 1' }))
    expect(screen.getByTestId('datatable-selection-summary')).toHaveTextContent('范围：当前页')
    await user.click(screen.getByRole('button', { name: '下一页' }))
    await user.click(screen.getByRole('checkbox', { name: '选择行 3' }))
    expect(screen.getByTestId('datatable-selection-summary')).toHaveTextContent('已选择 2 项（范围：跨页选择）')

    // 2.5 Server-paginated rows={[3, 4]} with page=2, pageSize=2, totalCount=4 renders both rows instead of empty
    rerender(
      <UIProvider>
        <DataTable
          rows={allRows.slice(2)}
          getRowKey={r => r.id}
          page={2}
          pageSize={2}
          totalCount={4}
          columns={[{ id: 'name', header: '名称', cell: r => r.name }]}
        />
      </UIProvider>,
    )
    expect(screen.getByText('行 3')).toBeInTheDocument()
    expect(screen.getByText('行 4')).toBeInTheDocument()
    expect(screen.queryByText('没有匹配的数据')).toBeNull()
  })

  it('preserves server selections across pages including select and deselect page', async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const page = (n: number) => <DataTable manualPagination page={n} pageSize={2} totalCount={4}
      rows={n === 1 ? [1, 2] : [3, 4]} getRowKey={String} onSelectionChange={change}
      columns={[{ id: 'id', header: 'ID', cell: String }]} />
    const { rerender } = render(page(1))
    await user.click(screen.getByLabelText('选择行 1'))
    rerender(page(2))
    expect(screen.queryByText(/被筛选隐藏/)).toBeNull()
    await user.click(screen.getByLabelText('选择行 3'))
    expect(change).toHaveBeenLastCalledWith({ scope: 'cross-page', selectedKeys: ['1', '3'] })
    await user.click(screen.getByLabelText('选择当前页'))
    await user.click(screen.getByLabelText('选择当前页'))
    expect(change.mock.lastCall?.[0].selectedKeys).toEqual(['1'])
    rerender(page(1))
    expect(screen.getByLabelText('选择行 1')).toBeChecked()
  })

  it('2.7 VirtualList dynamicHeight uses ResizeObserver so post-mount height growth shifts subsequent rows without overlap', async () => {
    const callbacks: Array<ResizeObserverCallback> = []
    const observed = new Set<Element>()
    const OriginalRO = globalThis.ResizeObserver

    class MockRO {
      constructor(cb: ResizeObserverCallback) {
        callbacks.push(cb)
      }
      observe(el: Element) {
        observed.add(el)
      }
      unobserve(el: Element) {
        observed.delete(el)
      }
      disconnect() {
        observed.clear()
      }
    }
    globalThis.ResizeObserver = MockRO as unknown as typeof ResizeObserver

    try {
      const items = [
        { id: 'r0', text: '第一行' },
        { id: 'r1', text: '第二行' },
      ]
      render(
        <UIProvider>
          <VirtualList
            items={items}
            getItemKey={i => i.id}
            itemHeight={40}
            dynamicHeight
            height={240}
            renderItem={item => <div>{item.text}</div>}
          />
        </UIProvider>,
      )

      const row0 = screen.getByText('第一行').closest('[data-wii-virtual-item]') as HTMLElement
      const row1 = screen.getByText('第二行').closest('[data-wii-virtual-item]') as HTMLElement
      expect(row1.style.top).toBe('40px')

      // Simulate row0 growing to 105px after mount (e.g. image load / streaming content)
      vi.spyOn(row0, 'getBoundingClientRect').mockReturnValue({
        height: 105,
        width: 300,
        top: 0,
        left: 0,
        right: 300,
        bottom: 105,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      })

      await act(async () => {
        for (const cb of callbacks) {
          cb([{ target: row0 } as unknown as ResizeObserverEntry], {} as ResizeObserver)
        }
      })

      expect(row1.style.top).toBe('105px')
    } finally {
      globalThis.ResizeObserver = OriginalRO
    }
  })

  it('2.8 & 2.9 AsyncButton retains accessible name in default pending state and isolates onSuccess errors from action failure', async () => {
    const user = userEvent.setup()
    let resolveAction!: () => void
    const onError = vi.fn()
    const onCallbackError = vi.fn()

    render(
      <UIProvider>
        <AsyncButton
          action={() => new Promise<void>(resolve => { resolveAction = resolve })}
          onSuccess={() => {
            throw new Error('UI callback boom')
          }}
          onCallbackError={onCallbackError}
          onError={onError}
        >
          保存
        </AsyncButton>
      </UIProvider>,
    )

    const btn = screen.getByRole('button', { name: '保存' })
    await user.click(btn)

    // 2.8 While pending without pendingLabel, button MUST still have accessible name '保存'
    expect(btn).toHaveAttribute('data-async-state', 'pending')
    expect(screen.getByRole('button', { name: '保存' })).toBe(btn)

    // 2.9 Action resolves, onSuccess throws -> stays 'success', NEVER enters 'error', calls onCallbackError
    await act(async () => {
      resolveAction()
    })
    await waitFor(() => expect(btn).toHaveAttribute('data-async-state', 'success'))
    expect(onError).not.toHaveBeenCalled()
    expect(onCallbackError).toHaveBeenCalledTimes(1)
  })

  it('2.10 & 5.2 API manifest does not truncate DataTable props at 24 and UIProvider propagates locale & dir', () => {
    const dtEntry = apiManifest.components.find(c => c.name === 'DataTable')
    expect(dtEntry).toBeDefined()
    expect(dtEntry!.props.length).toBeGreaterThan(24)

    function Reader() {
      const opts = useUIOptions()
      return <span data-testid="ui-opts">{opts.locale}:{opts.dir}</span>
    }

    render(
      <UIProvider locale="ar-EG" dir="rtl">
        <Reader />
      </UIProvider>,
    )
    expect(screen.getByTestId('ui-opts')).toHaveTextContent('ar-EG:rtl')
    expect(screen.getByTestId('ui-opts').closest('[data-wii]')).toHaveAttribute('dir', 'rtl')
  })
})
