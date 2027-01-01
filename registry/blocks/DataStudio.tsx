import { useMemo, useState } from 'react'
import {
  Button,
  CopyButton,
  DataGrid,
  Input,
  Select,
  StatusBar,
  type DataGridChangeMeta,
  type DataGridColumn,
  type DataGridRow,
} from '@weimin96/wiui'

export type DataStudioProps = {
  title?: string
  initialRows?: DataGridRow[]
  columns?: DataGridColumn[]
  onRowsChange?: (rows: DataGridRow[], meta: DataGridChangeMeta) => void
}

const DEFAULT_COLUMNS: DataGridColumn[] = [
  { id: 'sku', header: '编号', width: 110, editable: false },
  { id: 'name', header: '名称', width: 180, editable: true },
  {
    id: 'category',
    header: '分类',
    width: 120,
    editable: true,
    type: 'select',
    options: [
      { value: 'Core', label: 'Core' },
      { value: 'Data', label: 'Data' },
      { value: 'Workspace', label: 'Workspace' },
      { value: 'AI', label: 'AI' },
    ],
  },
  { id: 'latencyMs', header: 'P95 (ms)', width: 110, editable: true, type: 'number' },
  { id: 'verified', header: '已验收', width: 96, editable: true, type: 'boolean' },
]

const DEFAULT_ROWS: DataGridRow[] = [
  { id: '1', sku: 'WII-001', name: 'DataGrid 双向虚拟化', category: 'Data', latencyMs: 14, verified: true },
  { id: '2', sku: 'WII-002', name: 'StreamingMarkdown 缓存', category: 'AI', latencyMs: 9, verified: true },
  { id: '3', sku: 'WII-003', name: 'DockLayout 空间布局', category: 'Workspace', latencyMs: 18, verified: true },
  { id: '4', sku: 'WII-004', name: 'Form 并发状态内核', category: 'Core', latencyMs: 11, verified: true },
  { id: '5', sku: 'WII-005', name: 'CommandRegistry 命令系统', category: 'Workspace', latencyMs: 6, verified: false },
]

export function DataStudio({
  title = 'WiUI Data Studio',
  initialRows = DEFAULT_ROWS,
  columns = DEFAULT_COLUMNS,
  onRowsChange,
}: DataStudioProps) {
  const [rows, setRows] = useState<DataGridRow[]>(initialRows)
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [editCount, setEditCount] = useState(0)

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter(row => {
      if (categoryFilter !== 'all' && String(row.category ?? '') !== categoryFilter) return false
      if (!q) return true
      return columns.some(col => String(row[col.id] ?? '').toLowerCase().includes(q))
    })
  }, [rows, query, categoryFilter, columns])

  const handleGridChange = (nextFiltered: DataGridRow[], meta: DataGridChangeMeta) => {
    const byId = new Map(nextFiltered.map(r => [r.id, r]))
    const merged = rows.map(r => byId.get(r.id) ?? r)
    setRows(merged)
    setEditCount(prev => prev + meta.cells.length)
    onRowsChange?.(merged, meta)
  }

  const exportTsv = useMemo(() => {
    const header = columns.map(c => c.header).join('\t')
    const body = filteredRows.map(r => columns.map(c => String(r[c.id] ?? '')).join('\t')).join('\n')
    return `${header}\n${body}`
  }, [columns, filteredRows])

  return (
    <section
      aria-label={title}
      style={{
        display: 'grid',
        border: '1px solid var(--wii-border)',
        borderRadius: 'var(--wii-radius-container, 12px)',
        background: 'var(--wii-surface)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
          padding: '10px 12px',
          borderBottom: '1px solid var(--wii-border)',
          background: 'var(--wii-layer-panel, var(--wii-surface-subtle))',
        }}
      >
        <div style={{ flex: '1 1 180px', minWidth: 140 }}>
          <Input
            aria-label="筛选数据行"
            placeholder="搜索名称、编号或分类…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>
        <div style={{ width: 140 }}>
          <Select
            aria-label="按分类筛选"
            value={categoryFilter}
            onValueChange={setCategoryFilter}
            options={[
              { value: 'all', label: '全部分类' },
              { value: 'Core', label: 'Core' },
              { value: 'Data', label: 'Data' },
              { value: 'Workspace', label: 'Workspace' },
              { value: 'AI', label: 'AI' },
            ]}
          />
        </div>
        {(query || categoryFilter !== 'all') && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery('')
              setCategoryFilter('all')
            }}
          >
            重置筛选
          </Button>
        )}
        <CopyButton value={exportTsv} label="复制 TSV" copiedLabel="已复制 TSV" size="sm" variant="outline" />
      </div>

      <div style={{ padding: 12 }}>
        <DataGrid
          rows={filteredRows}
          columns={columns}
          height={280}
          onRowsChange={handleGridChange}
        />
      </div>

      <StatusBar.Root>
        <StatusBar.Section>
          <StatusBar.Item>{title}</StatusBar.Item>
          <StatusBar.Item>
            显示 {filteredRows.length} / {rows.length} 行
          </StatusBar.Item>
        </StatusBar.Section>
        <StatusBar.Section align="end">
          <StatusBar.Item>已修改单元格: {editCount}</StatusBar.Item>
        </StatusBar.Section>
      </StatusBar.Root>
    </section>
  )
}
