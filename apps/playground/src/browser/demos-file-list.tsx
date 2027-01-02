import { useState } from 'react'
import { FileList, type FileListRow } from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

const files: FileListRow[] = [
  { key: 'docs', name: 'documents', kind: 'folder', modified: '2027/01/01' },
  { key: 'archive', name: 'archive', kind: 'folder', selectionDisabled: true, selectionDisabledReason: '当前目录不可批量选择', modified: '2027/01/01' },
  { key: 'readme', name: 'README.md', kind: 'file', size: '2.3 KB', modified: '2026/12/31' },
  { key: 'build', name: 'release-package-with-a-deliberately-long-artifact-name.tar.gz', kind: 'file', size: '20 MB', modified: '2026/12/31' },
]
function FileListExample() {
  const [selected, setSelected] = useState<string[]>([])
  const [opened, setOpened] = useState('')
  return <div style={{ display: 'grid', gap: 12, width: 'min(100%, 480px)', minWidth: 0 }}>
    <FileList aria-label="示例文件列表" rows={files} density="compact" selectedKeys={selected}
      onSelectionChange={setSelected} onOpen={row => setOpened(row.name)} showHeader />
    <div aria-live="polite">已选：{selected.join('、') || '—'}；打开：{opened || '—'}</div>
  </div>
}

export const fileListDemos: DemoRegistry = {
  FileList: {
    summary: '在任意父面板内渲染受控文件列表。文件选择与打开目录互不干扰；宿主负责权限、排序及分页。',
    render: () => <FileListExample />,
    code: () => `
import { useState } from 'react'
import { FileList, type FileListRow } from '@weimin96/wiui'

const rows: FileListRow[] = [
  { key: 'docs', name: 'documents', kind: 'folder', modified: '2027/01/01' },
  { key: 'note', name: 'README.md', kind: 'file', size: '2.3 KB' },
]

export function Files() {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [opened, setOpened] = useState('')
  return <>
    <FileList rows={rows} selectedKeys={selectedKeys} onSelectionChange={setSelectedKeys}
      onOpen={row => setOpened(row.name)} density="compact" showHeader />
    <p>已打开：{opened}</p>
  </>
}
`,
    compact: true,
  },
}
