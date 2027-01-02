import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FileList, type FileListRow } from '@weimin96/wiui'
import { FileList as Subpath } from '@weimin96/wiui/file-list'

const rows: FileListRow[] = [
  { key: 'a', name: 'src', kind: 'folder', modified: '1/2' },
  { key: 'b', name: 'README.md', kind: 'file', size: '2 KB', modified: '1/1' },
  { key: 'c', name: 'private', kind: 'folder', selectionDisabled: true, selectionDisabledReason: '不可选择' },
  { key: 'd', name: 'unavailable', kind: 'folder', openDisabled: true, openDisabledReason: '不可打开' },
  { key: 'e', name: 'locked', kind: 'folder', disabled: true, disabledReason: '无权限' },
]

describe('FileList', () => {
  it('provides one controlled root and subpath component, independently toggles rows and opens folders', () => {
    const opened = vi.fn()
    expect(FileList).toBe(Subpath)
    function Host() {
      const [keys, setKeys] = useState<string[]>(['off-page'])
      return <FileList rows={rows} selectedKeys={keys} onSelectionChange={setKeys} onOpen={opened} aria-label="本地" />
    }
    render(<Host />)
    const table = screen.getByRole('table', { name: '本地' })
    const folderCheck = within(table).getByRole('checkbox', { name: '选择 src' })
    fireEvent.click(folderCheck)
    expect(folderCheck).toBeChecked()
    expect(opened).not.toHaveBeenCalled()
    fireEvent.click(within(table).getByRole('button', { name: 'src' }))
    expect(opened).toHaveBeenCalledWith(rows[0])
    expect(folderCheck).toBeChecked()
    fireEvent.click(within(table).getByRole('checkbox', { name: '选择 README.md' }))
    expect(within(table).getByRole('checkbox', { name: '选择 README.md' })).toBeChecked()
    expect(opened).toHaveBeenCalledTimes(1)
  })

  it('never mutates the current selection prop or loses off-page keys', () => {
    const change = vi.fn()
    const keys = ['off-page', 'a']
    const { rerender } = render(<FileList rows={rows} selectedKeys={keys} onSelectionChange={change} />)
    const check = screen.getByRole('checkbox', { name: '选择 README.md' })
    fireEvent.click(check)
    expect(change).toHaveBeenCalledWith(['off-page', 'a', 'b'])
    expect(keys).toEqual(['off-page', 'a'])
    expect(check).not.toBeChecked()
    rerender(<FileList rows={[rows[1]!]} selectedKeys={['off-page', 'a', 'b']} onSelectionChange={change} />)
    fireEvent.click(check)
    expect(change).toHaveBeenLastCalledWith(['off-page', 'a'])
  })

  it('disables each operation independently and keeps reasons readable before tooltip is opened', () => {
    const opened = vi.fn()
    const change = vi.fn()
    render(<FileList rows={rows} selectedKeys={[]} onSelectionChange={change} onOpen={opened} />)
    const lockedCheck = screen.getByRole('checkbox', { name: '选择 private' })
    expect(lockedCheck).toBeDisabled()
    expect(lockedCheck).toHaveAccessibleDescription('不可选择')
    fireEvent.click(screen.getByRole('button', { name: 'private' }))
    expect(opened).toHaveBeenCalledWith(rows[2])
    expect(screen.getByRole('button', { name: 'unavailable' })).toHaveAccessibleDescription('不可打开')
    fireEvent.click(screen.getByRole('button', { name: 'unavailable' }))
    expect(opened).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('checkbox', { name: '选择 unavailable' }))
    expect(change).toHaveBeenCalledWith(['d'])
    expect(screen.getByRole('checkbox', { name: '选择 locked' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'locked' }))
    expect(opened).toHaveBeenCalledTimes(1)
  })

  it('accepts custom metadata columns and explicit file opening without creating selection when absent', () => {
    const opened = vi.fn()
    const entries = [{ ...rows[1]!, openable: true, checksum: 'ABC' }]
    const { rerender } = render(<FileList rows={entries} columns={[{ key: 'hash', label: '摘要', render: r => r.checksum }]}
      onOpen={opened} showHeader />)
    expect(screen.getByRole('columnheader', { name: '摘要' })).toBeTruthy()
    expect(screen.getByText('ABC')).toBeTruthy()
    expect(screen.queryByRole('checkbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'README.md' }))
    expect(opened).toHaveBeenCalledWith(entries[0])
    rerender(<FileList rows={[]} empty="空文件夹" />)
    expect(screen.getByText('空文件夹')).toBeTruthy()
  })
})
