import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { BulkActions, DataTable, FileTree, Input, UIProvider, type DataTableColumn, type SelectionState } from '@weimin96/wiui'

const meta = {
  title: 'P3/DataDense',
  component: DataTable,
} satisfies Meta<typeof DataTable>

export default meta
type Story = StoryObj<typeof meta>

type SourceRow = { id: string; name: string; status: string; docs: number }

export const EnterpriseKBAndMCPSuite: Story = {
  args: { rows: [], columns: [], getRowKey: () => '' },
  render: () => {
    function Demo() {
      const [query, setQuery] = useState('')
      const [selection, setSelection] = useState<SelectionState>({ scope: 'page', selectedKeys: [] })
      const [rows] = useState<SourceRow[]>([
        { id: 'mcp-1', name: '知识库-研发规范', status: '已同步', docs: 128 },
        { id: 'mcp-2', name: '知识库-安全策略', status: '待更新', docs: 64 },
        { id: 'mcp-3', name: 'MCP-GitHub', status: '已同步', docs: 312 },
      ])
      const cols: DataTableColumn<SourceRow>[] = [
        { id: 'name', header: '数据源', sortable: true, sortValue: r => r.name, cell: r => r.name },
        { id: 'status', header: '状态', cell: r => r.status },
        { id: 'docs', header: '文档数', sortable: true, sortValue: r => r.docs, cell: r => r.docs },
      ]
      return (
        <UIProvider theme="light">
          <div style={{ display: 'grid', gap: '12px', gridTemplateColumns: '220px minmax(0, 1fr)' }}>
            <FileTree
              nodes={[
                {
                  id: 'kb-root',
                  label: '企业知识库',
                  kind: 'folder',
                  children: [
                    { id: 'kb-1', label: '研发规范.md', kind: 'file' },
                    { id: 'kb-2', label: '安全策略.md', kind: 'file' },
                  ],
                },
              ]}
            />
            <div style={{ display: 'grid', gap: '8px' }}>
              <Input aria-label="筛选数据源" placeholder="筛选数据源" value={query} onChange={e => setQuery(e.target.value)} />
              <BulkActions
                selectedIds={selection.selectedKeys}
                onClearSelection={() => setSelection({ scope: 'page', selectedKeys: [] })}
                actions={[
                  {
                    id: 'resync',
                    label: '批量重同步',
                    onExecute: async ids => ids.map(id => ({ id, status: 'success' as const })),
                  },
                ]}
              />
              <DataTable
                rows={rows}
                columns={cols}
                getRowKey={r => r.id}
                filterQuery={query}
                filterPredicate={(r, q) => r.name.includes(q)}
                selection={selection}
                onSelectionChange={setSelection}
                pageSize={2}
              />
            </div>
          </div>
        </UIProvider>
      )
    }
    return <Demo />
  },
}
