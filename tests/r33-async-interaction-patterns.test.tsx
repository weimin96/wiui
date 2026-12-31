import { useEffect, useState } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  Button,
  Dialog,
  Input,
  Pagination,
  UIProvider,
  useAsyncDialog,
  useIdempotentAction,
  useLatestAsync,
  useOptimisticAction,
  usePaginatedState,
  useScopedState,
} from '../packages/ui/src/index.js'

type Deferred<T> = {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason?: unknown) => void
  signal: AbortSignal
}

function createDeferred<T>(signal: AbortSignal): Deferred<T> {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject, signal }
}

describe('R33 Async interaction behavior patterns', () => {
  it('async detail panel cancels previous request and discards late-arriving stale responses & errors when rapidly switching objects', async () => {
    const user = userEvent.setup()
    const requests = new Map<string, Deferred<{ id: string; title: string }>>()

    function AsyncDetailPanel() {
      const [selectedId, setSelectedId] = useState<'A' | 'B'>('A')
      const { run: runDetail, loading, data, error } = useLatestAsync<{ id: string; title: string }>()

      useEffect(() => {
        void runDetail(signal => {
          const deferred = createDeferred<{ id: string; title: string }>(signal)
          requests.set(selectedId, deferred)
          return deferred.promise
        })
      }, [selectedId, runDetail])

      return (
        <div>
          <button type="button" onClick={() => setSelectedId('A')}>对象 A</button>
          <button type="button" onClick={() => setSelectedId('B')}>对象 B</button>
          <div data-testid="detail-status">{loading ? '加载中' : '就绪'}</div>
          <div data-testid="detail-title">{data?.title ?? '无'}</div>
          {error && <div role="alert">{error.message}</div>}
        </div>
      )
    }

    render(<UIProvider><AsyncDetailPanel /></UIProvider>)

    // Request A is in flight
    await waitFor(() => expect(requests.has('A')).toBe(true))
    const reqA = requests.get('A')!
    expect(reqA.signal.aborted).toBe(false)

    // User rapidly switches to Object B before A finishes
    await user.click(screen.getByRole('button', { name: '对象 B' }))
    await waitFor(() => expect(requests.has('B')).toBe(true))
    const reqB = requests.get('B')!

    // Request A's AbortSignal MUST be aborted immediately
    expect(reqA.signal.aborted).toBe(true)
    expect(reqB.signal.aborted).toBe(false)

    // Request B resolves first -> displays B
    await act(async () => {
      reqB.resolve({ id: 'B', title: '详情 B（最新）' })
    })
    expect(screen.getByTestId('detail-title')).toHaveTextContent('详情 B（最新）')
    expect(screen.getByTestId('detail-status')).toHaveTextContent('就绪')

    // Earlier Request A resolves LATER -> MUST be discarded and MUST NOT overwrite B!
    await act(async () => {
      reqA.resolve({ id: 'A', title: '详情 A（过期）' })
    })
    expect(screen.getByTestId('detail-title')).toHaveTextContent('详情 B（最新）')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('optimistic update reflects immediately in UI and rolls back cleanly to snapshot on failure', async () => {
    const user = userEvent.setup()
    let shouldFail = true

    function StarToggle() {
      const star = useOptimisticAction(false)
      const toggle = () => {
        void star.mutate(
          prev => !prev,
          async () => {
            await new Promise(resolve => setTimeout(resolve, 15))
            if (shouldFail) throw new Error('网络异常，收藏失败')
          },
        )
      }
      return (
        <div>
          <button type="button" aria-pressed={star.value} onClick={toggle}>
            {star.value ? '已收藏' : '未收藏'}
          </button>
          {star.error && <span role="alert">{star.error.message}</span>}
        </div>
      )
    }

    render(<UIProvider><StarToggle /></UIProvider>)
    const btn = screen.getByRole('button', { name: '未收藏' })

    // Click -> immediately optimistic "已收藏"
    await user.click(btn)
    expect(btn).toHaveTextContent('已收藏')

    // Server fails -> rolls back to "未收藏" and shows error
    expect(await screen.findByRole('alert')).toHaveTextContent('网络异常，收藏失败')
    expect(btn).toHaveTextContent('未收藏')

    // Retry succeeds -> stays "已收藏" and clears error
    shouldFail = false
    await user.click(btn)
    expect(btn).toHaveTextContent('已收藏')
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(btn).toHaveTextContent('已收藏')
  })

  it('idempotent action blocks duplicate concurrent submits and reuses idempotency key on unchanged retry', async () => {
    const user = userEvent.setup()
    const keys: string[] = []
    let resolvers: Array<{ resolve: () => void; reject: (e: Error) => void }> = []
    let seq = 0

    function SaveAction() {
      const [name, setName] = useState('初稿')
      const action = useIdempotentAction<{ name: string }>({ createKey: () => `key-${++seq}` })

      const handleSave = () => {
        void action.execute({ name }, async (_payload, { idempotencyKey }) => {
          keys.push(idempotencyKey)
          await new Promise<void>((resolve, reject) => {
            resolvers.push({ resolve, reject })
          })
        })
      }

      return (
        <div>
          <Input aria-label="名称" value={name} onValueChange={setName} />
          <Button onClick={handleSave}>保存</Button>
          {action.error && <span role="alert">{action.error.message}</span>}
        </div>
      )
    }

    render(<UIProvider><SaveAction /></UIProvider>)
    const saveBtn = screen.getByRole('button', { name: '保存' })

    // Triple-click while in flight -> executes only ONCE
    await user.click(saveBtn)
    await user.click(saveBtn)
    await user.click(saveBtn)
    expect(keys).toEqual(['key-1'])

    // First attempt fails -> retry with unchanged payload reuses 'key-1'
    await act(async () => {
      resolvers[0]!.reject(new Error('503 服务繁忙'))
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('503 服务繁忙')
    resolvers = []

    await user.click(saveBtn)
    expect(keys).toEqual(['key-1', 'key-1'])
    await act(async () => {
      resolvers[0]!.resolve()
    })

    // After success, changing payload generates a fresh key 'key-2'
    resolvers = []
    await user.type(screen.getByRole('textbox', { name: '名称' }), '2')
    await user.click(saveBtn)
    expect(keys).toEqual(['key-1', 'key-1', 'key-2'])
  })

  it('async dialog blocks closing while submitting, preserves draft on failure, and closes on success', async () => {
    const user = userEvent.setup()
    let pendingReject: ((err: Error) => void) | null = null
    let pendingResolve: (() => void) | null = null

    function RenameDialogDemo() {
      const dialog = useAsyncDialog(true)
      const [draft, setDraft] = useState('旧名称')

      return (
        <Dialog.Root open={dialog.open} onOpenChange={dialog.onOpenChange}>
          <Dialog.Content aria-label="重命名对话框">
            <Input aria-label="新名称" value={draft} onValueChange={setDraft} />
            {dialog.error && <p role="alert">{dialog.error}</p>}
            <Button
              loading={dialog.submitting}
              onClick={() =>
                void dialog.submit(
                  () =>
                    new Promise<void>((resolve, reject) => {
                      pendingResolve = resolve
                      pendingReject = reject
                    }),
                )
              }
            >
              确认保存
            </Button>
            <Button variant="ghost" onClick={() => dialog.requestClose(false)}>
              取消
            </Button>
          </Dialog.Content>
        </Dialog.Root>
      )
    }

    render(<UIProvider><RenameDialogDemo /></UIProvider>)
    const input = screen.getByRole('textbox', { name: '新名称' })
    await user.clear(input)
    await user.type(input, '新工作区名称')

    // Start async submit -> trying to close while submitting is blocked
    await user.click(screen.getByRole('button', { name: '确认保存' }))
    await user.click(screen.getByRole('button', { name: '取消' }))
    expect(screen.getByRole('dialog', { name: '重命名对话框' })).toBeInTheDocument()

    // Submit fails -> dialog remains open, shows error, and preserves draft
    await act(async () => {
      pendingReject?.(new Error('名称冲突'))
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('名称冲突')
    expect(screen.getByRole('textbox', { name: '新名称' })).toHaveValue('新工作区名称')

    // Retry succeeds -> dialog closes cleanly
    await user.click(screen.getByRole('button', { name: '确认保存' }))
    await act(async () => {
      pendingResolve?.()
    })
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '重命名对话框' })).toBeNull())
  })

  it('paginated state clamps back to valid page when last row on final page is deleted and resets to page 1 on filter change', async () => {
    const user = userEvent.setup()

    function PaginatedListDemo() {
      const [total, setTotal] = useState(21) // 3 pages of 10 items (page 3 has 1 item)
      const [query, setQuery] = useState('')
      const pagination = usePaginatedState({ total, initialPage: 3, initialPageSize: 10, filterKey: query })

      return (
        <div>
          <Input aria-label="筛选" value={query} onValueChange={setQuery} />
          <div data-testid="page-info">
            第 {pagination.page} / {pagination.totalPages} 页
          </div>
          <button type="button" onClick={() => setTotal(t => Math.max(0, t - 1))}>删除末行</button>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={pagination.setPage}
          />
        </div>
      )
    }

    render(<UIProvider><PaginatedListDemo /></UIProvider>)
    expect(screen.getByTestId('page-info')).toHaveTextContent('第 3 / 3 页')

    // Delete the single item on page 3 -> total becomes 20 (2 pages) -> automatically clamps to page 2!
    await user.click(screen.getByRole('button', { name: '删除末行' }))
    expect(screen.getByTestId('page-info')).toHaveTextContent('第 2 / 2 页')

    // Changing filter resets page back to 1
    await user.type(screen.getByRole('textbox', { name: '筛选' }), 'alpha')
    expect(screen.getByTestId('page-info')).toHaveTextContent('第 1 / 2 页')
  })

  it('cross-workspace scoped state isolates drafts across workspaces without leaking or overwriting', async () => {
    const user = userEvent.setup()

    function MultiWorkspaceEditor() {
      const [workspace, setWorkspace] = useState<'ws-a' | 'ws-b'>('ws-a')
      const [draft, setDraft, { resetScope }] = useScopedState(workspace, '')

      return (
        <div>
          <button type="button" onClick={() => setWorkspace('ws-a')}>工作区 A</button>
          <button type="button" onClick={() => setWorkspace('ws-b')}>工作区 B</button>
          <Input aria-label="工作区草稿" value={draft} onValueChange={setDraft} />
          <button type="button" onClick={resetScope}>重置当前工作区</button>
        </div>
      )
    }

    render(<UIProvider><MultiWorkspaceEditor /></UIProvider>)
    const input = screen.getByRole('textbox', { name: '工作区草稿' })

    // Type in Workspace A
    await user.type(input, 'A 的草稿')
    expect(input).toHaveValue('A 的草稿')

    // Switch to Workspace B -> clean isolated state
    await user.click(screen.getByRole('button', { name: '工作区 B' }))
    expect(input).toHaveValue('')
    await user.type(input, 'B 的独立草稿')
    expect(input).toHaveValue('B 的独立草稿')

    // Switch back to Workspace A -> A's draft is intact
    await user.click(screen.getByRole('button', { name: '工作区 A' }))
    expect(input).toHaveValue('A 的草稿')

    // Resetting Workspace A does NOT affect Workspace B
    await user.click(screen.getByRole('button', { name: '重置当前工作区' }))
    expect(input).toHaveValue('')
    await user.click(screen.getByRole('button', { name: '工作区 B' }))
    expect(input).toHaveValue('B 的独立草稿')
  })
})
