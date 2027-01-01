import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  BulkActions,
  Button,
  DataTable,
  Dialog,
  FloatingWindow,
  Input,
  UIProvider,
  resolveEffectiveSelection,
} from '@weimin96/wiui'

describe('R1.1–R1.4 Correctness Regressions', () => {
  it('R1.1: keeps focus in Dialog input across continuous typing when onOpenChange is recreated every render', () => {
    function InlineHandlerDialog() {
      const [open, setOpen] = useState(true)
      const [draft, setDraft] = useState('初始')
      return (
        <UIProvider>
          <Dialog.Root
            open={open}
            // Deliberately inline arrow capturing draft so its reference changes every keystroke
            onOpenChange={next => {
              if (!next && draft.length > 0) setOpen(false)
            }}
          >
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>连续输入测试</Dialog.Title>
                <Dialog.Close>
                  <Button>关闭</Button>
                </Dialog.Close>
              </Dialog.Header>
              <Dialog.Body>
                <Input aria-label="草稿" value={draft} onChange={e => setDraft(e.target.value)} />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </UIProvider>
      )
    }

    render(<InlineHandlerDialog />)
    const input = screen.getByRole('textbox', { name: '草稿' })
    input.focus()
    expect(input).toHaveFocus()

    for (const ch of ['a', 'b', 'c', 'd', 'e', 'f']) {
      fireEvent.change(input, { target: { value: (input as HTMLInputElement).value + ch } })
      expect(input).toHaveFocus()
    }
    expect(input).toHaveValue('初始abcdef')
  })

  it('R1.2: binds BulkActions retry strictly to the failed run and never executes action B on action A failures', async () => {
    const calls: Array<{ action: string; ids: string[] }> = []
    const actionA = {
      id: 'sync',
      label: '同步',
      onExecute: vi.fn(async (ids: string[]) => {
        calls.push({ action: 'A', ids })
        return [
          { id: '1', status: 'failed' as const, reason: '超时' },
          { id: '2', status: 'success' as const },
        ]
      }),
    }
    const actionB = {
      id: 'delete',
      label: '删除',
      onExecute: vi.fn(async (ids: string[]) => {
        calls.push({ action: 'B', ids })
        throw new Error('网络中断')
      }),
    }

    render(
      <UIProvider>
        <BulkActions selectedIds={['1', '2']} actions={[actionA, actionB]} />
      </UIProvider>,
    )

    // Action A partially fails on id '1'
    fireEvent.click(screen.getByRole('button', { name: '同步' }))
    expect(await screen.findByTestId('bulk-summary')).toHaveTextContent('失败 1')

    // Action B throws -> old A outcomes MUST be replaced by B error state; no "仅重试失败项 (1)" for B!
    fireEvent.click(screen.getByRole('button', { name: '删除' }))
    expect(await screen.findByTestId('bulk-error')).toHaveTextContent('「删除」执行失败：网络中断')
    expect(screen.queryByRole('button', { name: /仅重试失败项/ })).toBeNull()

    // Retrying B retries B on its own targetIds ['1', '2'], never A's subset ['1']
    fireEvent.click(screen.getByRole('button', { name: '重试「删除」(2)' }))
    expect(await screen.findByTestId('bulk-error')).toBeInTheDocument()
    expect(calls).toEqual([
      { action: 'A', ids: ['1', '2'] },
      { action: 'B', ids: ['1', '2'] },
      { action: 'B', ids: ['1', '2'] },
    ])
  })

  it('R1.3: separates visible vs hidden selected keys when DataTable filter hides selected rows', () => {
    const rows = [
      { id: 'ds-1', name: 'MCP-研发知识库' },
      { id: 'ds-2', name: 'MCP-安全审计库' },
    ]
    const resolved = resolveEffectiveSelection(rows, r => r.id, ['ds-1'], '安全', (r, q) =>
      r.name.includes(q),
    )
    expect(resolved.visibleSelectedKeys).toEqual([])
    expect(resolved.hiddenSelectedKeys).toEqual(['ds-1'])

    render(
      <UIProvider>
        <DataTable
          rows={rows}
          columns={[{ id: 'name', header: '名称', cell: r => r.name }]}
          getRowKey={r => r.id}
          filterQuery="安全"
          filterPredicate={(r, q) => r.name.includes(q)}
          selection={{ scope: 'page', selectedKeys: ['ds-1'] }}
        />
      </UIProvider>,
    )
    expect(screen.getByTestId('datatable-selection-summary')).toHaveTextContent('另有 1 项被筛选隐藏')
  })

  it('R1.4: cancels FloatingWindow resize on Escape without persisting', () => {
    const key = 'wii-test-fw-resize-cancel'
    window.localStorage.removeItem(key)
    const onCommit = vi.fn()

    render(
      <UIProvider>
        <FloatingWindow
          id="fw-1"
          title="属性窗口"
          storageKey={key}
          defaultRect={{ x: 20, y: 20, width: 220, height: 150 }}
          onLayoutCommit={onCommit}
        >
          内容
        </FloatingWindow>
      </UIProvider>,
    )

    const fw = screen.getByRole('region', { name: '属性窗口' })
    const se = screen.getByRole('separator', { name: '调整 属性窗口 尺寸' })

    fireEvent.pointerDown(se, { pointerId: 1, clientX: 240, clientY: 170 })
    fireEvent.pointerMove(se, { pointerId: 1, clientX: 320, clientY: 210 })
    expect(fw.style.width).toBe('300px')

    // Press Escape during resize -> reverts to 220px and does NOT persist
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.pointerUp(se, { pointerId: 1, clientX: 320, clientY: 210 })

    expect(fw.style.width).toBe('220px')
    expect(onCommit).not.toHaveBeenCalled()
    expect(window.localStorage.getItem(key)).toBeNull()
  })
})
