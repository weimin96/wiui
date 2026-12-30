import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  FilePicker,
  FilePreview,
  FilterBar,
  LogViewer,
  Table,
  Timeline,
  TransferList,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('R9 data & developer tools (7 components)', () => {
  it('renders Table, Timeline, LogViewer filtering, and FilePreview', async () => {
    const user = userEvent.setup()

    render(
      <UIProvider>
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>名称</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row>
              <Table.Cell>核心包</Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table.Root>
        <Timeline items={[{ id: 't1', title: '构建完成', time: '14:20', tone: 'success' }]} />
        <LogViewer
          entries={[
            { id: '1', timestamp: '14:20:01', level: 'info', message: '服务启动成功' },
            { id: '2', timestamp: '14:20:02', level: 'error', message: '连接超时' },
          ]}
        />
        <FilePreview name="config.json" mimeType="application/json" sizeBytes={512} previewText='{"ok":true}' />
      </UIProvider>,
    )

    expect(screen.getByText('核心包')).toBeInTheDocument()
    expect(screen.getByText('构建完成')).toBeInTheDocument()
    expect(screen.getByText('{"ok":true}')).toBeInTheDocument()

    // Filter LogViewer to ERROR only
    await user.click(screen.getByRole('button', { name: 'ERROR' }))
    expect(screen.getByText('连接超时')).toBeInTheDocument()
    expect(screen.queryByText('服务启动成功')).not.toBeInTheDocument()
  })

  it('handles FilePicker, TransferList moves, and FilterBar chips', async () => {
    const user = userEvent.setup()
    const onFiles = vi.fn()
    const onTransfer = vi.fn()
    const onRemoveChip = vi.fn()

    render(
      <UIProvider>
        <FilePicker label="上传配置" onFilesSelected={onFiles} />
        <TransferList
          items={[
            { id: 'a', label: '权限 A' },
            { id: 'b', label: '权限 B' },
          ]}
          onTargetIdsChange={onTransfer}
        />
        <FilterBar
          chips={[{ id: 'c1', label: '状态', value: '运行中' }]}
          onRemoveChip={onRemoveChip}
        />
      </UIProvider>,
    )

    const fileInput = screen.getByLabelText('上传配置') as HTMLInputElement
    const file = new File(['hello'], 'demo.txt', { type: 'text/plain' })
    await user.upload(fileInput, file)
    expect(onFiles).toHaveBeenCalledWith([file])

    await user.click(screen.getByLabelText('权限 A'))
    await user.click(screen.getByRole('button', { name: '移入已选项' }))
    expect(onTransfer).toHaveBeenCalledWith(['a'])

    await user.click(screen.getByRole('button', { name: '移除筛选 状态' }))
    expect(onRemoveChip).toHaveBeenCalledWith('c1')
  })
})
