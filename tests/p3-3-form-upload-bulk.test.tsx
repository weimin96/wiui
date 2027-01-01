import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { BulkActions, FileUpload, Form, Input, UIProvider } from '@weimin96/wiui'

describe('Form, FileUpload & BulkActions (P3.3)', () => {
  it('preserves valid form input when submission fails and displays inline error', async () => {
    function Demo() {
      const [name, setName] = useState('有效数据源')
      const [endpoint, setEndpoint] = useState('')
      const [error, setError] = useState('')
      return (
        <UIProvider>
          <Form.Root
            onSubmit={() => {
              if (!endpoint.trim()) setError('请填写接入地址')
            }}
          >
            <Form.Field label="名称">
              {p => <Input {...p} value={name} onChange={e => setName(e.target.value)} />}
            </Form.Field>
            <Form.Field label="地址" error={error}>
              {p => <Input {...p} value={endpoint} onChange={e => setEndpoint(e.target.value)} />}
            </Form.Field>
            <Form.Submit>保存</Form.Submit>
          </Form.Root>
        </UIProvider>
      )
    }

    render(<Demo />)
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('请填写接入地址')
    expect(screen.getByLabelText('名称')).toHaveValue('有效数据源')
  })

  it('uploads files with success/skipped/failed breakdown and retries ONLY failed files', async () => {
    let attempt = 0
    const onUpload = vi.fn(async (file: File) => {
      if (file.name === 'ok.md') return { status: 'success' as const }
      if (file.name === 'dup.md') return { status: 'skipped' as const, message: '已存在' }
      attempt += 1
      if (attempt === 1) return { status: 'failed' as const, message: '超时' }
      return { status: 'success' as const }
    })

    render(
      <UIProvider>
        <FileUpload onUpload={onUpload} />
      </UIProvider>,
    )

    const input = screen.getByLabelText('选择文件上传')
    const files = [
      new File(['a'], 'ok.md'),
      new File(['b'], 'dup.md'),
      new File(['c'], 'bad.md'),
    ]
    fireEvent.change(input, { target: { files } })

    expect(await screen.findByTestId('upload-summary')).toHaveTextContent('共 3 项：成功 1，跳过 1，失败 1')
    expect(onUpload).toHaveBeenCalledTimes(3)

    // Retry ONLY failed item (bad.md) -> total calls becomes 4, not 6!
    fireEvent.click(screen.getByRole('button', { name: '仅重试失败项 (1)' }))
    expect(await screen.findByTestId('upload-summary')).toHaveTextContent('共 3 项：成功 2，跳过 1，失败 0')
    expect(onUpload).toHaveBeenCalledTimes(4)
  })

  it('executes bulk action and retries ONLY failed IDs', async () => {
    let retryCall = false
    const onExecute = vi.fn(async (ids: string[]) => {
      if (!retryCall) {
        retryCall = true
        return ids.map(id =>
          id === 'id-2'
            ? { id, status: 'failed' as const, reason: '权限不足' }
            : id === 'id-3'
              ? { id, status: 'skipped' as const, reason: '已归档' }
              : { id, status: 'success' as const },
        )
      }
      return ids.map(id => ({ id, status: 'success' as const }))
    })

    render(
      <UIProvider>
        <BulkActions
          selectedIds={['id-1', 'id-2', 'id-3']}
          actions={[{ id: 'sync', label: '批量同步', onExecute }]}
        />
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: '批量同步' }))
    expect(await screen.findByTestId('bulk-summary')).toHaveTextContent(
      '批量结果（共 3 项）：成功 1，跳过 1，失败 1',
    )

    fireEvent.click(screen.getByRole('button', { name: '仅重试失败项 (1)' }))
    expect(await screen.findByTestId('bulk-summary')).toHaveTextContent(
      '批量结果（共 3 项）：成功 2，跳过 1，失败 0',
    )
    expect(onExecute).toHaveBeenNthCalledWith(2, ['id-2'])
  })
})
