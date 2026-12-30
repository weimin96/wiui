import { StrictMode, useReducer, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  CodeBlock,
  Combobox,
  Dialog,
  TreeSelect,
  UIProvider,
  createAIStore,
  reduceAIEvent,
  type AIEvent,
} from '../packages/ui/src/index.js'
import { FileManager, type FileManagerRow } from '../registry/blocks/FileManager.js'

describe('R12 second-review P0/P1 regression locks', () => {
  it('R12.1: reduceAIEvent is strictly pure/immutable (replay + snapshot + React StrictMode useReducer safe)', async () => {
    const user = userEvent.setup()

    const initial = createAIStore('s')
    const ev1: AIEvent = {
      type: 'message.delta',
      sessionId: 's',
      eventId: 'e1',
      messageId: 'm1',
      seq: 1,
      chunk: 'hello',
    }
    const ev2: AIEvent = {
      type: 'message.delta',
      sessionId: 's',
      eventId: 'e2',
      messageId: 'm1',
      seq: 2,
      chunk: ' world',
    }

    // Replaying same event against initial state must yield identical output and never mutate initial
    const first = reduceAIEvent(initial, ev1)
    const second = reduceAIEvent(initial, ev1)
    expect(initial.seenEvents.size).toBe(0)
    expect(first.sessions.s!.messages).toHaveLength(1)
    expect(second.sessions.s!.messages).toHaveLength(1)
    expect(second.sessions.s!.messages[0]!.content).toBe('hello')

    // Appending ev2 must NOT mutate first snapshot's chunks
    const next = reduceAIEvent(first, ev2)
    expect(first.sessions.s!.messages[0]!.chunks).toHaveLength(1)
    expect(first.sessions.s!.messages[0]!.content).toBe('hello')
    expect(next.sessions.s!.messages[0]!.chunks).toHaveLength(2)
    expect(next.sessions.s!.messages[0]!.content).toBe('hello world')

    // React StrictMode + useReducer must not drop events
    function StrictReducerHarness() {
      const [state, dispatch] = useReducer(reduceAIEvent, 's', createAIStore)
      return (
        <div>
          <button type="button" onClick={() => dispatch(ev1)}>
            发送测试事件
          </button>
          <span data-testid="strict-count">{state.sessions.s!.messages.length}</span>
        </div>
      )
    }

    render(
      <StrictMode>
        <StrictReducerHarness />
      </StrictMode>,
    )
    await user.click(screen.getByRole('button', { name: '发送测试事件' }))
    expect(screen.getByTestId('strict-count')).toHaveTextContent('1')
  })

  it('R12.2: FileManager Registry Block does not execute bulk sync on rows removed after dataset switch', async () => {
    const user = userEvent.setup()
    const onBulkSync = vi.fn(async (ids: string[]) =>
      ids.map(id => ({ id, status: 'success' as const })),
    )

    function Host() {
      const [rows, setRows] = useState<FileManagerRow[]>([
        { id: 'A', name: '文件 A', status: '就绪' },
      ])
      return (
        <UIProvider>
          <button
            type="button"
            onClick={() => setRows([{ id: 'B', name: '文件 B', status: '就绪' }])}
          >
            切换目录
          </button>
          <FileManager tree={[{ id: 'root', label: '根目录' }]} rows={rows} onBulkSync={onBulkSync} />
        </UIProvider>
      )
    }

    render(<Host />)
    // Select row A
    await user.click(screen.getByRole('checkbox', { name: /选择行 A/ }))
    expect(screen.getByRole('button', { name: '批量同步' })).toBeInTheDocument()

    // Switch dataset to only row B -> BulkActions disappears because visibleSelectedKeys is empty!
    await user.click(screen.getByRole('button', { name: '切换目录' }))
    expect(screen.queryByRole('button', { name: '批量同步' })).not.toBeInTheDocument()
    expect(onBulkSync).not.toHaveBeenCalled()
  })

  it('R12.3: Combobox syncs external controlled value changes and closes cleanly on Tab', async () => {
    const user = userEvent.setup()
    const options = [
      { value: 'A', label: 'Alpha' },
      { value: 'B', label: 'Beta' },
    ]

    function ControlledHost() {
      const [val, setVal] = useState('A')
      return (
        <UIProvider>
          <Combobox aria-label="模型" options={options} value={val} onValueChange={setVal} />
          <button type="button" onClick={() => setVal('B')}>
            外部切换为 B
          </button>
        </UIProvider>
      )
    }

    render(<ControlledHost />)
    const combo = screen.getByRole('combobox', { name: '模型' })
    expect(combo).toHaveValue('Alpha')

    await user.click(screen.getByRole('button', { name: '外部切换为 B' }))
    expect(combo).toHaveValue('Beta')

    // Type non-matching query then press Tab -> popup closes and restores committed label "Beta"
    await user.click(combo)
    await user.clear(combo)
    await user.type(combo, 'unknown')
    expect(combo).toHaveAttribute('aria-expanded', 'true')
    await user.tab()
    expect(combo).toHaveAttribute('aria-expanded', 'false')
    expect(combo).toHaveValue('Beta')
  })

  it('R12.4: TreeSelect supports keyboard ArrowDown+Enter selection and Escape closes only TreeSelect inside Dialog', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()

    render(
      <UIProvider>
        <Dialog.Root defaultOpen>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>配置目录</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <TreeSelect
                aria-label="目标目录"
                nodes={[
                  { id: 'n1', label: '根目录', children: [{ id: 'n2', label: '安全规范' }] },
                ]}
                onValueChange={onSelect}
              />
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Root>
      </UIProvider>,
    )

    const trigger = screen.getByRole('combobox', { name: '目标目录' })
    trigger.focus()
    await user.keyboard('{ArrowDown}')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    // Escape closes ONLY TreeSelect, NOT parent Dialog
    await user.keyboard('{Escape}')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('dialog', { name: '配置目录' })).toBeInTheDocument()

    // Re-open with ArrowDown, move to second node (安全规范), press Enter to select
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(onSelect).toHaveBeenCalledWith('n2')
    expect(trigger).toHaveTextContent('安全规范')
  })

  it('R12.5: CodeBlock reports copy failure honestly when clipboard rejects', async () => {
    const user = userEvent.setup()
    const onCopy = vi.fn()
    const onCopyError = vi.fn()

    const origClipboard = navigator.clipboard
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error('Permission denied')),
      },
    })

    try {
      render(
        <UIProvider>
          <CodeBlock code="const a = 1" language="ts" onCopy={onCopy} onCopyError={onCopyError} />
        </UIProvider>,
      )

      await user.click(screen.getByRole('button', { name: '复制代码' }))
      expect(screen.getByRole('button', { name: '复制失败' })).toBeInTheDocument()
      expect(onCopy).not.toHaveBeenCalled()
      expect(onCopyError).toHaveBeenCalledTimes(1)
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: origClipboard,
      })
    }
  })
})
