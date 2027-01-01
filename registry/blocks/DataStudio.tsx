import { useMemo, useState } from 'react'
import { formatGridTSV, parseGridTSV } from '@weimin96/wiui-interaction'
import {
  applyGridBatchTransaction,
  Button,
  CopyButton,
  createFilterGroup,
  DataGrid,
  filterRowsByGroup,
  Input,
  revertGridBatchTransaction,
  Select,
  StatusBar,
  type DataGridChangeMeta,
  type DataGridColumn,
  type DataGridRow,
  type FilterCombinator,
  type FilterOperator,
  type FilterRule,
  type GridBatchChangeProposal,
  type GridBatchUndoEntry,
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

const OPERATOR_OPTIONS: Array<{ value: FilterOperator; label: string }> = [
  { value: 'contains', label: '包含' },
  { value: 'eq', label: '等于' },
  { value: 'neq', label: '不等于' },
  { value: 'gt', label: '大于' },
  { value: 'gte', label: '大于等于' },
  { value: 'lt', label: '小于' },
  { value: 'lte', label: '小于等于' },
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
  const [combinator, setCombinator] = useState<FilterCombinator>('and')
  const [rules, setRules] = useState<FilterRule[]>([])
  const [ruleSeq, setRuleSeq] = useState(1)
  const [editCount, setEditCount] = useState(0)
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [proposals, setProposals] = useState<GridBatchChangeProposal[]>([])
  const [lastBatchUndo, setLastBatchUndo] = useState<GridBatchUndoEntry[]>([])
  const [batchMessage, setBatchMessage] = useState<string>('')

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const baseFiltered = rows.filter(row => {
      if (categoryFilter !== 'all' && String(row.category ?? '') !== categoryFilter) return false
      if (!q) return true
      return columns.some(col => String(row[col.id] ?? '').toLowerCase().includes(q))
    })
    if (rules.length === 0) return baseFiltered
    return filterRowsByGroup(baseFiltered, createFilterGroup(combinator, rules))
  }, [rows, query, categoryFilter, columns, combinator, rules])

  const handleImportTsv = () => {
    const matrix = parseGridTSV(importText)
    if (matrix.length === 0) return
    const imported: DataGridRow[] = matrix.map((cells, idx) => {
      const row: DataGridRow = { id: `imp-${Date.now()}-${idx}` }
      columns.forEach((col, colIdx) => {
        const raw = cells[colIdx] ?? ''
        if (col.type === 'number') row[col.id] = Number(raw) || 0
        else if (col.type === 'boolean') row[col.id] = raw.toLowerCase() === 'true' || raw === '1'
        else row[col.id] = raw
      })
      return row
    })
    setRows(prev => [...prev, ...imported])
    setImportText('')
    setImportOpen(false)
    setBatchMessage(`已导入 ${imported.length} 行数据`)
  }

  const handleGenerateAiProposals = () => {
    const targetCol = columns.find(c => c.editable !== false && c.type === 'number') ?? columns.find(c => c.editable !== false)
    if (!targetCol || filteredRows.length === 0) return
    const nextProposals: GridBatchChangeProposal[] = filteredRows.slice(0, 3).map((row, idx) => {
      const cur = row[targetCol.id]
      const after =
        targetCol.type === 'number'
          ? Math.max(1, Number(cur ?? 10) - 2)
          : `${String(cur ?? '')} (优化)`
      return {
        id: `ai-prop-${idx + 1}`,
        rowId: row.id,
        columnId: targetCol.id,
        expectedBefore: cur,
        after,
        approved: true,
      }
    })
    setProposals(nextProposals)
    setBatchMessage(`已生成 ${nextProposals.length} 条 AI 变更建议`)
  }

  const batchColumns = useMemo(
    () =>
      columns.map(col => ({
        id: col.id,
        editable: col.editable,
        validate: col.validate ? (v: string | number | boolean | null | undefined, r: DataGridRow) => col.validate?.(v ?? '', r) : undefined,
      })),
    [columns],
  )

  const handleCommitProposals = () => {
    const result = applyGridBatchTransaction(rows, batchColumns, proposals)
    if (result.committed) {
      setRows(result.nextRows)
      setEditCount(prev => prev + result.applied.length)
      setLastBatchUndo(result.undoPatch)
      setProposals([])
      setBatchMessage(`已提交 ${result.applied.length} 项审批变更，跳过 ${result.rejected.length} 项`)
    } else {
      setBatchMessage(`未提交变更（${result.rejected.length} 项未通过审批或校验）`)
    }
  }

  const handleUndoBatch = () => {
    if (lastBatchUndo.length === 0) return
    const res = revertGridBatchTransaction(rows, batchColumns, lastBatchUndo)
    setRows(res.nextRows)
    setLastBatchUndo([])
    setBatchMessage(
      res.conflicts.length > 0
        ? `已撤销 ${res.reverted.length} 项，${res.conflicts.length} 项因外部并发修改跳过`
        : `已统一撤销 ${res.reverted.length} 项批量变更`,
    )
  }

  const handleGridChange = (nextFiltered: DataGridRow[], meta: DataGridChangeMeta) => {
    const byId = new Map(nextFiltered.map(r => [r.id, r]))
    const merged = rows.map(r => byId.get(r.id) ?? r)
    setRows(merged)
    setEditCount(prev => prev + meta.cells.length)
    onRowsChange?.(merged, meta)
  }

  const addFilterRule = () => {
    const defaultField = columns[1]?.id ?? columns[0]?.id ?? 'name'
    setRules(prev => [
      ...prev,
      { id: `rule-${ruleSeq}`, field: defaultField, operator: 'contains', value: '' },
    ])
    setRuleSeq(n => n + 1)
  }

  const exportTsv = useMemo(() => {
    const headerRow = columns.map(c => c.header)
    const bodyRows = filteredRows.map(r =>
      columns.map(c => {
        const val = r[c.id]
        if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') return val
        return val == null ? '' : String(val)
      }),
    )
    return formatGridTSV([headerRow, ...bodyRows])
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
        <Button type="button" variant="outline" size="sm" onClick={addFilterRule}>
          添加条件
        </Button>
        {(query || categoryFilter !== 'all' || rules.length > 0) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery('')
              setCategoryFilter('all')
              setRules([])
            }}
          >
            重置筛选
          </Button>
        )}
        <Button type="button" variant="outline" size="sm" onClick={() => setImportOpen(prev => !prev)}>
          导入 TSV
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={handleGenerateAiProposals}>
          AI 批量建议
        </Button>
        {lastBatchUndo.length > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={handleUndoBatch}>
            撤销批量变更
          </Button>
        )}
        <CopyButton value={exportTsv} label="复制 TSV" copiedLabel="已复制 TSV" size="sm" variant="outline" />
      </div>

      {importOpen && (
        <div
          data-data-studio-import=""
          style={{
            display: 'grid',
            gap: 8,
            padding: '10px 12px',
            borderBottom: '1px solid var(--wii-border)',
            background: 'var(--wii-layer-surface, var(--wii-surface))',
          }}
        >
          <textarea
            aria-label="粘贴 TSV 数据"
            rows={3}
            value={importText}
            onChange={e => setImportText(e.target.value)}
            placeholder="按列顺序粘贴 Tab 分隔的行数据…"
            style={{
              width: '100%',
              fontFamily: 'monospace',
              fontSize: 12,
              padding: 8,
              borderRadius: 6,
              border: '1px solid var(--wii-border)',
              background: 'var(--wii-surface)',
              color: 'var(--wii-fg)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
            <Button type="button" size="xs" variant="ghost" onClick={() => setImportOpen(false)}>
              取消
            </Button>
            <Button type="button" size="xs" variant="primary" onClick={handleImportTsv}>
              确认导入
            </Button>
          </div>
        </div>
      )}

      {proposals.length > 0 && (
        <div
          data-data-studio-proposals=""
          style={{
            display: 'grid',
            gap: 8,
            padding: '10px 12px',
            borderBottom: '1px solid var(--wii-border)',
            background: 'var(--wii-layer-panel, var(--wii-surface-subtle))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <strong style={{ fontSize: 12 }}>AI 批量变更审批（勾选要提交的项）</strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <Button type="button" size="xs" variant="ghost" onClick={() => setProposals([])}>
                放弃
              </Button>
              <Button type="button" size="xs" variant="primary" onClick={handleCommitProposals}>
                提交已审批变更
              </Button>
            </div>
          </div>
          {proposals.map(p => (
            <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <input
                type="checkbox"
                checked={p.approved !== false}
                onChange={e =>
                  setProposals(prev =>
                    prev.map(item => (item.id === p.id ? { ...item, approved: e.target.checked } : item)),
                  )
                }
              />
              <span>
                行 {p.rowId} · {p.columnId}: {String(p.expectedBefore ?? '')} → {String(p.after ?? '')}
              </span>
            </label>
          ))}
        </div>
      )}

      {rules.length > 0 && (
        <div
          data-data-studio-rules=""
          style={{
            display: 'grid',
            gap: 8,
            padding: '8px 12px',
            borderBottom: '1px solid var(--wii-border)',
            background: 'var(--wii-layer-surface, var(--wii-surface))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--wii-muted)' }}>
            <span>组合逻辑</span>
            <Button
              type="button"
              size="xs"
              variant={combinator === 'and' ? 'secondary' : 'ghost'}
              onClick={() => setCombinator(prev => (prev === 'and' ? 'or' : 'and'))}
            >
              {combinator === 'and' ? '满足全部 (AND)' : '满足任一 (OR)'}
            </Button>
          </div>
          {rules.map((rule, idx) => (
            <div key={rule.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 130 }}>
                <Select
                  aria-label={`条件 ${idx + 1} 字段`}
                  value={rule.field}
                  onValueChange={field =>
                    setRules(prev => prev.map(r => (r.id === rule.id ? { ...r, field } : r)))
                  }
                  options={columns.map(c => ({ value: c.id, label: c.header }))}
                />
              </div>
              <div style={{ width: 112 }}>
                <Select
                  aria-label={`条件 ${idx + 1} 运算符`}
                  value={rule.operator}
                  onValueChange={op =>
                    setRules(prev =>
                      prev.map(r => (r.id === rule.id ? { ...r, operator: op as FilterOperator } : r)),
                    )
                  }
                  options={OPERATOR_OPTIONS}
                />
              </div>
              <div style={{ flex: '1 1 120px', minWidth: 100 }}>
                <Input
                  aria-label={`条件 ${idx + 1} 值`}
                  value={String(rule.value ?? '')}
                  placeholder="输入匹配值…"
                  onChange={e =>
                    setRules(prev => prev.map(r => (r.id === rule.id ? { ...r, value: e.target.value } : r)))
                  }
                />
              </div>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                aria-label={`删除条件 ${idx + 1}`}
                onClick={() => setRules(prev => prev.filter(r => r.id !== rule.id))}
              >
                ×
              </Button>
            </div>
          ))}
        </div>
      )}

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
          {batchMessage && <StatusBar.Item>{batchMessage}</StatusBar.Item>}
          <StatusBar.Item>已修改单元格: {editCount}</StatusBar.Item>
        </StatusBar.Section>
      </StatusBar.Root>
    </section>
  )
}
