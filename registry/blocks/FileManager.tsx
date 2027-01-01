import { useMemo, useState } from 'react'
import {
  BulkActions,
  DataTable,
  FileTree,
  SplitPanel,
  resolveEffectiveSelection,
  type DataTableColumn,
  type SelectionState,
  type TreeNode,
} from '@weimin96/wiui'

export type FileManagerRow = {
  id: string
  name: string
  status: string
}

export type FileManagerProps = {
  tree: TreeNode[]
  rows: FileManagerRow[]
  onBulkSync?: (ids: string[]) => Promise<Array<{ id: string; status: 'success' | 'skipped' | 'failed'; reason?: string }>>
}

export function FileManager({ tree, rows, onBulkSync }: FileManagerProps) {
  const [selection, setSelection] = useState<SelectionState>({ scope: 'page', selectedKeys: [] })
  const { visibleSelectedKeys } = useMemo(
    () => resolveEffectiveSelection(rows, r => r.id, selection.selectedKeys),
    [rows, selection.selectedKeys],
  )
  const columns: DataTableColumn<FileManagerRow>[] = [
    { id: 'name', header: '文件名', sortable: true, sortValue: r => r.name, cell: r => r.name },
    { id: 'status', header: '状态', cell: r => r.status },
  ]

  return (
    <SplitPanel.Group storageKey="wii-block-file-manager">
      <SplitPanel.Pane id="tree" label="目录" defaultSize={32} minSize={160}>
        <FileTree nodes={tree} height={220} />
      </SplitPanel.Pane>
      <SplitPanel.Handle before="tree" after="files" />
      <SplitPanel.Pane id="files" label="文件列表" defaultSize={68} minSize={240}>
        <div style={{ display: 'grid', gap: '8px' }}>
          {onBulkSync && (
            <BulkActions
              selectedIds={visibleSelectedKeys}
              onClearSelection={() => setSelection({ scope: 'page', selectedKeys: [] })}
              actions={[{ id: 'sync', label: '批量同步', onExecute: onBulkSync }]}
            />
          )}
          <DataTable
            rows={rows}
            columns={columns}
            getRowKey={r => r.id}
            selection={selection}
            onSelectionChange={setSelection}
          />
        </div>
      </SplitPanel.Pane>
    </SplitPanel.Group>
  )
}
