import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  Button,
  createAIStreamRuntime,
  DataGrid,
  Dialog,
  Form,
  Input,
  Popover,
  Select,
  UIProvider,
  type DataGridChangeMeta,
  type DataGridColumn,
  type DataGridRow,
} from '../packages/ui/src/index.js'
import { WorkbenchIDE } from '../registry/blocks/WorkbenchIDE.js'

const COL_NAME: DataGridColumn = { id: 'name', header: '名称', editable: true }
const COL_DEPT: DataGridColumn = { id: 'dept', header: '部门', editable: true }
const BASE_COLUMNS: DataGridColumn[] = [COL_NAME, COL_DEPT]

const ROW_A: DataGridRow = { id: 'A', name: 'alpha', dept: 'eng' }
const ROW_B: DataGridRow = { id: 'B', name: 'beta', dept: 'ops' }
const BASE_ROWS: DataGridRow[] = [ROW_A, ROW_B]

describe('Stage 1: DataGrid edit identity & concurrency safety (P0)', () => {
  it('commits to the same rowId when rows are reordered mid-edit', () => {
    const changes: DataGridChangeMeta[] = []
    let latestRows: DataGridRow[] = BASE_ROWS
    const onRowsChange = (next: DataGridRow[], meta: DataGridChangeMeta) => {
      latestRows = next
      changes.push(meta)
    }

    const { rerender } = render(
      <UIProvider>
        <DataGrid rows={BASE_ROWS} columns={BASE_COLUMNS} onRowsChange={onRowsChange} />
      </UIProvider>,
    )

    const grid = screen.getByRole('grid')
    fireEvent.keyDown(grid, { key: 'Enter' })
    const editor = screen.getByRole('textbox')
    fireEvent.change(editor, { target: { value: 'alpha-new' } })

    // Reorder rows externally: [B, A]
    rerender(
      <UIProvider>
        <DataGrid rows={[ROW_B, ROW_A]} columns={BASE_COLUMNS} onRowsChange={onRowsChange} />
      </UIProvider>,
    )

    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })

    expect(changes).toHaveLength(1)
    expect(changes[0]?.cells).toEqual([
      { rowId: 'A', columnId: 'name', before: 'alpha', after: 'alpha-new' },
    ])
    expect(latestRows.find(r => r.id === 'A')?.name).toBe('alpha-new')
    expect(latestRows.find(r => r.id === 'B')?.name).toBe('beta')
  })

  it('cancels edit cleanly without corrupting other rows when the edited row is deleted', () => {
    const onRowsChange = vi.fn()
    const { rerender } = render(
      <UIProvider>
        <DataGrid rows={BASE_ROWS} columns={BASE_COLUMNS} onRowsChange={onRowsChange} />
      </UIProvider>,
    )

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter' })
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'alpha-deleted' } })

    // Delete row A externally
    rerender(
      <UIProvider>
        <DataGrid rows={[ROW_B]} columns={BASE_COLUMNS} onRowsChange={onRowsChange} />
      </UIProvider>,
    )

    expect(screen.queryByRole('textbox')).toBeNull()
    expect(onRowsChange).not.toHaveBeenCalled()
  })

  it('commits to the same columnId when columns are swapped mid-edit', () => {
    const changes: DataGridChangeMeta[] = []
    let latestRows: DataGridRow[] = BASE_ROWS
    const onRowsChange = (next: DataGridRow[], meta: DataGridChangeMeta) => {
      latestRows = next
      changes.push(meta)
    }

    const { rerender } = render(
      <UIProvider>
        <DataGrid rows={BASE_ROWS} columns={BASE_COLUMNS} onRowsChange={onRowsChange} />
      </UIProvider>,
    )

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter' })
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'alpha-renamed' } })

    // Swap columns externally: [dept, name]
    rerender(
      <UIProvider>
        <DataGrid rows={BASE_ROWS} columns={[COL_DEPT, COL_NAME]} onRowsChange={onRowsChange} />
      </UIProvider>,
    )

    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })

    expect(changes).toHaveLength(1)
    expect(changes[0]?.cells).toEqual([
      { rowId: 'A', columnId: 'name', before: 'alpha', after: 'alpha-renamed' },
    ])
    expect(latestRows.find(r => r.id === 'A')?.name).toBe('alpha-renamed')
    expect(latestRows.find(r => r.id === 'A')?.dept).toBe('eng')
  })

  it('invokes onEditConflict and cancels when cell changed externally during edit', () => {
    const onRowsChange = vi.fn()
    const onEditConflict = vi.fn(() => 'cancel' as const)

    const { rerender } = render(
      <UIProvider>
        <DataGrid
          rows={BASE_ROWS}
          columns={BASE_COLUMNS}
          onRowsChange={onRowsChange}
          onEditConflict={onEditConflict}
        />
      </UIProvider>,
    )

    fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter' })
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'user-draft' } })

    // External concurrent update to row A's name
    rerender(
      <UIProvider>
        <DataGrid
          rows={[{ id: 'A', name: 'server-push', dept: 'eng' }, ROW_B]}
          columns={BASE_COLUMNS}
          onRowsChange={onRowsChange}
          onEditConflict={onEditConflict}
        />
      </UIProvider>,
    )

    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })

    expect(onEditConflict).toHaveBeenCalledWith({
      rowId: 'A',
      columnId: 'name',
      originalValue: 'alpha',
      currentValue: 'server-push',
      draftValue: 'user-draft',
    })
    expect(onRowsChange).not.toHaveBeenCalled()
  })
})

describe('Stage 1: AI stream explicit completion semantics (P1)', () => {
  function makeChunkStream(frames: string[]): AsyncIterable<string> {
    return {
      async *[Symbol.asyncIterator]() {
        for (const frame of frames) yield frame
      },
    }
  }

  it('treats premature EOF as interrupted error under completionPolicy="explicit"', async () => {
    const runtime = createAIStreamRuntime({
      completionPolicy: 'explicit',
      maxRetries: 0,
      transport: async req =>
        makeChunkStream([
          `data: ${JSON.stringify({
            type: 'message.delta',
            sessionId: req.sessionId,
            eventId: 'ev-1',
            messageId: req.messageId,
            runId: req.runId,
            seq: 1,
            chunk: 'partial answer',
          })}\n\n`,
        ]),
    })

    const { sessionId, messageId } = runtime.start()
    await waitFor(() => {
      const snap = runtime.getSnapshot()
      const msg = snap.state.sessions[sessionId]?.messages.find(m => m.id === messageId)
      expect(msg?.status).toBe('stopped')
      expect(msg?.content).toBe('partial answer')
      expect(snap.state.sessions[sessionId]?.connection).toBe('disconnected')
      expect(snap.errors[sessionId]).toMatch(/explicit completion/i)
    })
    runtime.dispose()
  })

  it('completes normally under completionPolicy="explicit" when [DONE] sentinel is received', async () => {
    const runtime = createAIStreamRuntime({
      completionPolicy: 'explicit',
      maxRetries: 0,
      transport: async req =>
        makeChunkStream([
          `data: ${JSON.stringify({
            type: 'message.delta',
            sessionId: req.sessionId,
            eventId: 'ev-1',
            messageId: req.messageId,
            runId: req.runId,
            seq: 1,
            chunk: 'complete answer',
          })}\n\n`,
          'data: [DONE]\n\n',
        ]),
    })

    const { sessionId, messageId } = runtime.start()
    await waitFor(() => {
      const snap = runtime.getSnapshot()
      const msg = snap.state.sessions[sessionId]?.messages.find(m => m.id === messageId)
      expect(msg?.status).toBe('completed')
      expect(msg?.content).toBe('complete answer')
      expect(snap.errors[sessionId]).toBeUndefined()
    })
    runtime.dispose()
  })
})

describe('Stage 1: WorkbenchIDE narrow viewport adaptation (P1)', () => {
  it('switches to compact layout and toggles inspector without crushing primary content', () => {
    let resizeCb: ((entries: Array<{ contentRect: { width: number } }>) => void) | null = null
    const origResizeObserver = globalThis.ResizeObserver
    globalThis.ResizeObserver = class {
      constructor(cb: (entries: Array<{ contentRect: { width: number } }>) => void) {
        resizeCb = cb
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver

    try {
      const { container } = render(
        <UIProvider>
          <WorkbenchIDE workspaceName="Narrow Studio" />
        </UIProvider>,
      )

      const section = container.querySelector('section[aria-label="Narrow Studio"]')!
      expect(section.getAttribute('data-workbench-layout')).toBe('split')

      act(() => {
        resizeCb?.([{ contentRect: { width: 360 } }])
      })

      expect(section.getAttribute('data-workbench-layout')).toBe('compact')
      expect(container.querySelector('[data-workbench-primary]')).not.toBeNull()
      expect(container.querySelector('[data-workbench-inspector]')).toBeNull()

      fireEvent.click(screen.getByRole('button', { name: '属性面板' }))
      expect(container.querySelector('[data-workbench-inspector]')).not.toBeNull()
      expect(container.querySelector('[data-workbench-primary]')).toBeNull()

      fireEvent.click(screen.getByRole('button', { name: '返回编辑区' }))
      expect(container.querySelector('[data-workbench-primary]')).not.toBeNull()
    } finally {
      globalThis.ResizeObserver = origResizeObserver
    }
  })
})

describe('Stage 1: Dialog + Form + Select + Popover nested composition', () => {
  it('submits validated values inside nested Dialog and Popover without losing state', async () => {
    const onSubmit = vi.fn()

    function NestedHarness() {
      const [open, setOpen] = useState(true)
      return (
        <UIProvider>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>配置工作区</Dialog.Title>
              </Dialog.Header>
              <Form.Root
                defaultValues={{ name: '', role: 'editor' }}
                onSubmit={values => onSubmit(values)}
              >
                <Form.Field name="name" label="名称" required>
                  {field => (
                    <Input
                      id={field.id}
                      aria-invalid={field['aria-invalid']}
                      value={String(field.value ?? '')}
                      onChange={e => field.onChange(e.target.value)}
                    />
                  )}
                </Form.Field>
                <Form.Field name="role" label="角色">
                  {field => (
                    <Select
                      aria-label="角色"
                      value={String(field.value ?? 'editor')}
                      onValueChange={field.onChange}
                      options={[
                        { value: 'editor', label: '编辑者' },
                        { value: 'admin', label: '管理员' },
                      ]}
                    />
                  )}
                </Form.Field>
                <Popover.Root>
                  <Popover.Trigger>
                    <Button type="button" variant="ghost">帮助提示</Button>
                  </Popover.Trigger>
                  <Popover.Content>填写后点击保存</Popover.Content>
                </Popover.Root>
                <Button type="submit">保存</Button>
              </Form.Root>
            </Dialog.Content>
          </Dialog.Root>
        </UIProvider>
      )
    }

    render(<NestedHarness />)
    fireEvent.click(screen.getByRole('button', { name: '帮助提示' }))
    expect(screen.getByText('填写后点击保存')).toBeInTheDocument()

    // Submit empty -> validation blocks
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => {
      expect(onSubmit).not.toHaveBeenCalled()
    })

    // Fill name and submit -> succeeds
    fireEvent.change(screen.getByLabelText(/名称/), { target: { value: 'Alpha Workspace' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ name: 'Alpha Workspace', role: 'editor' })
    })
  })
})
