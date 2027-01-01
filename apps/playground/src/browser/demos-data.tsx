import { useRef, useState } from 'react'
import {
  Badge,
  BulkActions,
  Button,
  Calendar,
  Cascader,
  ChartLegend,
  ChartTooltip,
  createFilterGroup,
  DataGrid,
  DataTable,
  EditableTable,
  FileExplorer,
  FilePicker,
  FilePreview,
  FileTree,
  Heatmap,
  Input,
  JSONEditor,
  LogViewer,
  MiniChart,
  QueryBuilder,
  RichTextEditor,
  Scheduler,
  SchemaForm,
  Sparkline,
  Timeline,
  TransferList,
  Tree,
  TreeGrid,
  Trend,
  VirtualList,
  type BulkActionDef,
  type BulkActionOutcome,
  type DataGridColumn,
  type DataGridRow,
  type DataTableColumn,
  type FilterGroup,
  type LogEntry,
  type SelectionState,
  type TimelineItem,
  type TransferItem,
  type TreeNode,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

const wait = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms)
  })

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function triggerDownload(name: string, href: string) {
  const anchor = document.createElement('a')
  anchor.href = href
  anchor.download = name
  anchor.click()
}

function downloadText(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  triggerDownload(name, url)
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/* ================= DataTable ================= */

type DocRow = {
  id: string
  title: string
  owner: string
  status: '待审核' | '已通过' | '已撤回'
  updated: string
}

const DOC_ROWS: DocRow[] = [
  { id: 'doc-01', title: '发布流程升级说明', owner: '周岚', status: '待审核', updated: '2026-12-29 09:40' },
  { id: 'doc-02', title: '结算对账字段口径', owner: '陈屿', status: '已通过', updated: '2026-12-28 17:12' },
  { id: 'doc-03', title: '移动端表格适配记录', owner: '林溪', status: '待审核', updated: '2026-12-28 11:05' },
  { id: 'doc-04', title: '权限中心接入指南', owner: '周岚', status: '已通过', updated: '2026-12-27 15:48' },
  { id: 'doc-05', title: '导出任务失败排查', owner: '许禾', status: '已撤回', updated: '2026-12-27 10:22' },
  { id: 'doc-06', title: '灰度发布检查清单', owner: '林溪', status: '待审核', updated: '2026-12-26 16:30' },
]

const DOC_STATUS_TONE: Record<DocRow['status'], 'warning' | 'success' | 'neutral'> = {
  待审核: 'warning',
  已通过: 'success',
  已撤回: 'neutral',
}

const DOC_COLUMNS: DataTableColumn<DocRow>[] = [
  { id: 'title', header: '文档标题', width: 200, sortable: true, sortValue: row => row.title, cell: row => row.title },
  { id: 'owner', header: '负责人', width: 100, cell: row => row.owner },
  {
    id: 'status',
    header: '状态',
    width: 100,
    cell: row => <Badge tone={DOC_STATUS_TONE[row.status]}>{row.status}</Badge>,
  },
  { id: 'updated', header: '更新时间', width: 150, sortable: true, sortValue: row => row.updated, cell: row => row.updated.slice(5) },
]

function DataTableBasicDemo({ simple = false, mixed = false, aligned = false }: { simple?: boolean; mixed?: boolean; aligned?: boolean }) {
  const [query, setQuery] = useState('')
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <Input
          type="search"
          aria-label="筛选文档"
          placeholder="按标题或负责人筛选"
          value={query}
          onChange={event => setQuery(event.target.value)}
          style={{ maxWidth: 240 }}
        />
        {query && (
          <Button size="sm" variant="ghost" onClick={() => setQuery('')}>
            清空筛选
          </Button>
        )}
      </div>
      <DataTable
        rows={DOC_ROWS}
        columns={aligned ? DOC_COLUMNS.map(col => ({
          ...col, align: col.id === 'status' ? 'center' : col.id === 'title' ? 'start' : 'end',
          headerAlign: col.id === 'title' || col.id === 'updated' ? 'center' : undefined,
          resizable: col.id === 'title',
        })) : mixed ? DOC_COLUMNS.map((col, i) => ({ ...col, resizable: i === 0, pinned: i === 0 || i === 1 ? 'left' : undefined })) : DOC_COLUMNS}
        getRowKey={row => row.id}
        pageSize={3}
        selectable={!simple && !mixed && !aligned}
        pagination={!simple && !mixed && !aligned}
        resizable={!simple && !mixed && !aligned}
        filterQuery={query}
        filterPredicate={(row, keyword) => row.title.includes(keyword) || row.owner.includes(keyword)}
        emptyText="没有匹配的文档"
        ariaLabel="发布文档列表"
      />
    </div>
  )
}

type IncidentRow = {
  id: string
  title: string
  level: '高' | '中' | '低'
  owner: string
  status: '待处理' | '处理中'
}

const INCIDENT_ROWS: IncidentRow[] = [
  { id: 'inc-101', title: '支付回调重试堆积', level: '高', owner: '陈屿', status: '处理中' },
  { id: 'inc-102', title: '报表导出偶发超时', level: '中', owner: '林溪', status: '待处理' },
  { id: 'inc-103', title: '消息推送延迟升高', level: '高', owner: '周岚', status: '待处理' },
  { id: 'inc-104', title: '移动端登录态失效', level: '中', owner: '许禾', status: '处理中' },
  { id: 'inc-105', title: '搜索索引更新滞后', level: '低', owner: '林溪', status: '待处理' },
]

const INCIDENT_LEVEL_TONE: Record<IncidentRow['level'], 'danger' | 'warning' | 'neutral'> = {
  高: 'danger',
  中: 'warning',
  低: 'neutral',
}

const INCIDENT_COLUMNS: DataTableColumn<IncidentRow>[] = [
  { id: 'title', header: '事项', width: 200, sortable: true, sortValue: row => row.title, cell: row => row.title },
  {
    id: 'level',
    header: '级别',
    width: 92,
    cell: row => <Badge tone={INCIDENT_LEVEL_TONE[row.level]}>{row.level}</Badge>,
  },
  { id: 'owner', header: '负责人', width: 110, cell: row => row.owner },
  { id: 'status', header: '状态', width: 110, cell: row => row.status },
]

function DataTableSelectedDemo() {
  const [rows, setRows] = useState(INCIDENT_ROWS)
  const [selection, setSelection] = useState<SelectionState>({ scope: 'page', selectedKeys: ['inc-101', 'inc-103'] })
  const [notice, setNotice] = useState('')
  const selectedSet = new Set(selection.selectedKeys)
  const visibleSelected = rows.filter(row => selectedSet.has(row.id)).map(row => row.id)

  const closeSelected = () => {
    if (visibleSelected.length === 0) return
    const removing = new Set(visibleSelected)
    setRows(prev => prev.filter(row => !removing.has(row.id)))
    setSelection({ scope: 'page', selectedKeys: [] })
    setNotice(`已关闭 ${removing.size} 条事项`)
  }

  const restore = () => {
    setRows(INCIDENT_ROWS)
    setSelection({ scope: 'page', selectedKeys: ['inc-101', 'inc-103'] })
    setNotice('已恢复示例事项')
  }

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <DataTable
        rows={rows}
        columns={INCIDENT_COLUMNS}
        getRowKey={row => row.id}
        selection={selection}
        onSelectionChange={setSelection}
        pageSize={5}
        emptyText="没有待处理事项"
        ariaLabel="待处理事项"
      />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button size="sm" variant="danger" disabled={visibleSelected.length === 0} onClick={closeSelected}>
          关闭所选（{visibleSelected.length}）
        </Button>
        {rows.length === 0 && (
          <Button size="sm" variant="outline" onClick={restore}>
            恢复示例数据
          </Button>
        )}
        {notice && <span role="status">{notice}</span>}
      </div>
    </div>
  )
}

const DATA_TABLE_BASIC_CODE = `import { useState } from 'react'
import { Badge, Button, DataTable, Input, type DataTableColumn } from '@weimin96/wiui'

type DocRow = {
  id: string
  title: string
  owner: string
  status: '待审核' | '已通过' | '已撤回'
  updated: string
}

const rows: DocRow[] = [
  { id: 'doc-01', title: '发布流程升级说明', owner: '周岚', status: '待审核', updated: '2026-12-29 09:40' },
  { id: 'doc-02', title: '结算对账字段口径', owner: '陈屿', status: '已通过', updated: '2026-12-28 17:12' },
  { id: 'doc-03', title: '移动端表格适配记录', owner: '林溪', status: '待审核', updated: '2026-12-28 11:05' },
  { id: 'doc-04', title: '权限中心接入指南', owner: '周岚', status: '已通过', updated: '2026-12-27 15:48' },
]

const columns: DataTableColumn<DocRow>[] = [
  { id: 'title', header: '文档标题', width: 200, sortable: true, sortValue: row => row.title, cell: row => row.title },
  { id: 'owner', header: '负责人', width: 100, cell: row => row.owner },
  {
    id: 'status',
    header: '状态',
    width: 100,
    cell: row => (
      <Badge tone={row.status === '待审核' ? 'warning' : row.status === '已通过' ? 'success' : 'neutral'}>
        {row.status}
      </Badge>
    ),
  },
  { id: 'updated', header: '更新时间', width: 150, sortable: true, sortValue: row => row.updated, cell: row => row.updated.slice(5) },
]

export default function Example() {
  const [query, setQuery] = useState('')

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Input
          type="search"
          aria-label="筛选文档"
          placeholder="按标题或负责人筛选"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        {query && (
          <Button size="sm" variant="ghost" onClick={() => setQuery('')}>
            清空筛选
          </Button>
        )}
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={row => row.id}
        pageSize={3}
        filterQuery={query}
        filterPredicate={(row, keyword) => row.title.includes(keyword) || row.owner.includes(keyword)}
        emptyText="没有匹配的文档"
      />
    </div>
  )
}
`

const DATA_TABLE_SELECTED_CODE = `import { useState } from 'react'
import { Badge, Button, DataTable, type DataTableColumn, type SelectionState } from '@weimin96/wiui'

type IncidentRow = {
  id: string
  title: string
  level: '高' | '中' | '低'
  owner: string
  status: '待处理' | '处理中'
}

const initialRows: IncidentRow[] = [
  { id: 'inc-101', title: '支付回调重试堆积', level: '高', owner: '陈屿', status: '处理中' },
  { id: 'inc-102', title: '报表导出偶发超时', level: '中', owner: '林溪', status: '待处理' },
  { id: 'inc-103', title: '消息推送延迟升高', level: '高', owner: '周岚', status: '待处理' },
  { id: 'inc-104', title: '移动端登录态失效', level: '中', owner: '许禾', status: '处理中' },
]

const columns: DataTableColumn<IncidentRow>[] = [
  { id: 'title', header: '事项', sortable: true, sortValue: row => row.title, cell: row => row.title },
  {
    id: 'level',
    header: '级别',
    width: 92,
    cell: row => (
      <Badge tone={row.level === '高' ? 'danger' : row.level === '中' ? 'warning' : 'neutral'}>{row.level}</Badge>
    ),
  },
  { id: 'owner', header: '负责人', width: 110, cell: row => row.owner },
  { id: 'status', header: '状态', width: 110, cell: row => row.status },
]

export default function Example() {
  const [rows, setRows] = useState(initialRows)
  const [selection, setSelection] = useState<SelectionState>({
    scope: 'page',
    selectedKeys: ['inc-101', 'inc-103'],
  })
  const selectedSet = new Set(selection.selectedKeys)
  const selectedCount = rows.filter(row => selectedSet.has(row.id)).length

  const closeSelected = () => {
    setRows(prev => prev.filter(row => !selectedSet.has(row.id)))
    setSelection({ scope: 'page', selectedKeys: [] })
  }

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={row => row.id}
        selection={selection}
        onSelectionChange={setSelection}
        emptyText="没有待处理事项"
      />
      <Button size="sm" variant="danger" disabled={selectedCount === 0} onClick={closeSelected}>
        关闭所选（{selectedCount}）
      </Button>
    </div>
  )
}
`

/* ================= Tree ================= */

const TREE_DOCS: TreeNode[] = [
  {
    id: 'docs',
    label: '文档',
    kind: 'folder',
    children: [
      {
        id: 'docs-spec',
        label: '规范',
        kind: 'folder',
        children: [
          { id: 'spec-table', label: '数据表格.md', kind: 'file' },
          { id: 'spec-form', label: '表单校验.md', kind: 'file' },
        ],
      },
      { id: 'docs-changelog', label: '更新记录.md', kind: 'file' },
    ],
  },
  {
    id: 'src',
    label: '源码',
    kind: 'folder',
    children: [
      { id: 'src-table', label: 'data-table.tsx', kind: 'file' },
      { id: 'src-tree', label: 'tree.tsx', kind: 'file' },
    ],
  },
  { id: 'readme', label: 'README.md', kind: 'file' },
]

const TREE_DOC_PATHS: Record<string, string> = {
  docs: '文档',
  'docs-spec': '文档 / 规范',
  'spec-table': '文档 / 规范 / 数据表格.md',
  'spec-form': '文档 / 规范 / 表单校验.md',
  'docs-changelog': '文档 / 更新记录.md',
  src: '源码',
  'src-table': '源码 / data-table.tsx',
  'src-tree': '源码 / tree.tsx',
  readme: 'README.md',
}

function TreeBasicDemo() {
  const [selected, setSelected] = useState<TreeNode | null>(null)
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Tree nodes={TREE_DOCS} selectedId={selected?.id} onSelect={node => setSelected(node)} height={220} ariaLabel="项目文档" />
      <p role="status" style={{ margin: 0 }}>
        当前节点：{selected ? (TREE_DOC_PATHS[selected.id] ?? selected.label) : '未选择'}
      </p>
    </div>
  )
}

const LAZY_TREE_ROOTS: TreeNode[] = [
  { id: 'svc-order', label: 'order-service', kind: 'folder', hasChildren: true },
  { id: 'svc-billing', label: 'billing-service', kind: 'folder', hasChildren: true },
  { id: 'svc-notify', label: 'notify-service', kind: 'folder', hasChildren: true },
]

const LAZY_TREE_CHILDREN: Record<string, TreeNode[]> = {
  'svc-order': [
    { id: 'order-api', label: 'order-api.yaml', kind: 'file' },
    { id: 'order-worker', label: 'order-worker.yaml', kind: 'file' },
  ],
  'svc-billing': [
    { id: 'billing-api', label: 'billing-api.yaml', kind: 'file' },
    { id: 'billing-cron', label: 'billing-cron.yaml', kind: 'file' },
  ],
  'svc-notify': [
    { id: 'notify-push', label: 'push-provider.yaml', kind: 'file' },
    { id: 'notify-sms', label: 'sms-provider.yaml', kind: 'file' },
  ],
}

const LAZY_TREE_FILES: TreeNode[] = Object.values(LAZY_TREE_CHILDREN).flat()

function TreeLazyDemo() {
  const [selected, setSelected] = useState<TreeNode | null>(null)
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Tree
        nodes={LAZY_TREE_ROOTS}
        selectedId={selected?.id}
        onSelect={node => setSelected(node)}
        searchable
        height={220}
        ariaLabel="服务配置目录"
        onLoadChildren={async nodeId => {
          await wait(180)
          return LAZY_TREE_CHILDREN[nodeId] ?? []
        }}
        onSearch={async query => {
          await wait(140)
          const keyword = query.trim().toLowerCase()
          return LAZY_TREE_FILES.filter(node => node.label.toLowerCase().includes(keyword))
        }}
      />
      <p role="status" style={{ margin: 0 }}>
        当前文件：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}

const PERMISSION_TREE: TreeNode[] = [
  {
    id: 'grp-order',
    label: '订单',
    kind: 'folder',
    children: [
      { id: 'perm-order-read', label: '查看订单', kind: 'file' },
      { id: 'perm-order-refund', label: '发起退款', kind: 'file' },
      { id: 'perm-order-export', label: '导出订单', kind: 'file' },
    ],
  },
  {
    id: 'grp-member',
    label: '会员',
    kind: 'folder',
    children: [
      { id: 'perm-member-read', label: '查看会员', kind: 'file' },
      { id: 'perm-member-level', label: '调整等级', kind: 'file' },
    ],
  },
]

const PERMISSION_LABELS: Record<string, string> = {
  'perm-order-read': '查看订单',
  'perm-order-refund': '发起退款',
  'perm-order-export': '导出订单',
  'perm-member-read': '查看会员',
  'perm-member-level': '调整等级',
}

const PERMISSION_ORDER = Object.keys(PERMISSION_LABELS)

function markPermissionNodes(nodes: TreeNode[], selected: ReadonlySet<string>): TreeNode[] {
  return nodes.map(node => ({
    ...node,
    label: node.kind === 'file' ? `${selected.has(node.id) ? '☑' : '☐'} ${node.label}` : node.label,
    children: node.children ? markPermissionNodes(node.children, selected) : undefined,
  }))
}

function TreeMultiDemo() {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(['perm-order-read', 'perm-member-read']))
  const [activeId, setActiveId] = useState('perm-order-read')
  const markedNodes = markPermissionNodes(PERMISSION_TREE, selected)
  const selectedIds = PERMISSION_ORDER.filter(id => selected.has(id))

  const handleSelect = (node: TreeNode) => {
    setActiveId(node.id)
    if (node.kind !== 'file') return
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(node.id)) next.delete(node.id)
      else next.add(node.id)
      return next
    })
  }

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Tree nodes={markedNodes} selectedId={activeId} onSelect={handleSelect} height={220} ariaLabel="角色权限" />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span role="status">
          已选 {selectedIds.length} 项：{selectedIds.length > 0 ? selectedIds.map(id => PERMISSION_LABELS[id] ?? id).join('、') : '无'}
        </span>
        {selectedIds.length > 0 && (
          <Button size="xs" variant="ghost" onClick={() => setSelected(new Set())}>
            清空
          </Button>
        )}
      </div>
    </div>
  )
}

const TREE_BASIC_CODE = `import { useState } from 'react'
import { Tree, type TreeNode } from '@weimin96/wiui'

const nodes: TreeNode[] = [
  {
    id: 'docs',
    label: '文档',
    kind: 'folder',
    children: [
      { id: 'spec-table', label: '数据表格.md', kind: 'file' },
      { id: 'spec-form', label: '表单校验.md', kind: 'file' },
    ],
  },
  { id: 'readme', label: 'README.md', kind: 'file' },
]

export default function Example() {
  const [selected, setSelected] = useState<TreeNode | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Tree nodes={nodes} selectedId={selected?.id} onSelect={setSelected} height={200} />
      <p role="status" style={{ margin: 0 }}>
        当前节点：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}
`

const TREE_LAZY_CODE = `import { useState } from 'react'
import { Tree, type TreeNode } from '@weimin96/wiui'

const roots: TreeNode[] = [
  { id: 'svc-order', label: 'order-service', kind: 'folder', hasChildren: true },
  { id: 'svc-billing', label: 'billing-service', kind: 'folder', hasChildren: true },
]

const children: Record<string, TreeNode[]> = {
  'svc-order': [
    { id: 'order-api', label: 'order-api.yaml', kind: 'file' },
    { id: 'order-worker', label: 'order-worker.yaml', kind: 'file' },
  ],
  'svc-billing': [
    { id: 'billing-api', label: 'billing-api.yaml', kind: 'file' },
    { id: 'billing-cron', label: 'billing-cron.yaml', kind: 'file' },
  ],
}

const allFiles = Object.values(children).flat()

export default function Example() {
  const [selected, setSelected] = useState<TreeNode | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Tree
        nodes={roots}
        selectedId={selected?.id}
        onSelect={setSelected}
        searchable
        height={220}
        onLoadChildren={async id => {
          await new Promise(resolve => setTimeout(resolve, 180))
          return children[id] ?? []
        }}
        onSearch={async query => {
          await new Promise(resolve => setTimeout(resolve, 140))
          const keyword = query.trim().toLowerCase()
          return allFiles.filter(node => node.label.toLowerCase().includes(keyword))
        }}
      />
      <p role="status" style={{ margin: 0 }}>
        当前文件：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}
`

const TREE_MULTI_CODE = `import { useState } from 'react'
import { Tree, type TreeNode } from '@weimin96/wiui'

const nodes: TreeNode[] = [
  {
    id: 'grp-order',
    label: '订单',
    kind: 'folder',
    children: [
      { id: 'perm-order-read', label: '查看订单', kind: 'file' },
      { id: 'perm-order-refund', label: '发起退款', kind: 'file' },
    ],
  },
  {
    id: 'grp-member',
    label: '会员',
    kind: 'folder',
    children: [{ id: 'perm-member-read', label: '查看会员', kind: 'file' }],
  },
]

const labels: Record<string, string> = {
  'perm-order-read': '查看订单',
  'perm-order-refund': '发起退款',
  'perm-member-read': '查看会员',
}

function markNodes(list: TreeNode[], selected: ReadonlySet<string>): TreeNode[] {
  return list.map(node => ({
    ...node,
    label: node.kind === 'file' ? (selected.has(node.id) ? '☑ ' : '☐ ') + node.label : node.label,
    children: node.children ? markNodes(node.children, selected) : undefined,
  }))
}

export default function Example() {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(['perm-order-read']))
  const [activeId, setActiveId] = useState('perm-order-read')

  const handleSelect = (node: TreeNode) => {
    setActiveId(node.id)
    if (node.kind !== 'file') return
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(node.id)) next.delete(node.id)
      else next.add(node.id)
      return next
    })
  }

  const names = Array.from(selected).map(id => labels[id] ?? id)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Tree nodes={markNodes(nodes, selected)} selectedId={activeId} onSelect={handleSelect} height={220} />
      <p role="status" style={{ margin: 0 }}>
        已选 {selected.size} 项：{names.length > 0 ? names.join('、') : '无'}
      </p>
    </div>
  )
}
`

/* ================= VirtualList ================= */

type NoticeRow = { id: string; title: string; time: string }

const SMALL_NOTICES: NoticeRow[] = [
  { id: 'note-01', title: '发布单 #1042 已进入灰度', time: '09:12' },
  { id: 'note-02', title: '结算任务重试队列已清空', time: '09:26' },
  { id: 'note-03', title: '库存服务扩容到 6 个实例', time: '09:41' },
  { id: 'note-04', title: '搜索索引重建完成', time: '10:03' },
  { id: 'note-05', title: '权限中心配置已刷新', time: '10:18' },
  { id: 'note-06', title: '消息通道切换到备用线路', time: '10:35' },
]

function VirtualListSmallDemo() {
  const [selected, setSelected] = useState<NoticeRow | null>(null)
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <VirtualList
        items={SMALL_NOTICES}
        getItemKey={item => item.id}
        itemHeight={36}
        height={216}
        ariaLabel="最近通知"
        onSelect={item => setSelected(item)}
        renderItem={item => (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%', padding: '0 12px' }}>
            <span>{item.title}</span>
            <span style={{ color: 'var(--wii-muted)' }}>{item.time}</span>
          </div>
        )}
      />
      <p role="status" style={{ margin: 0 }}>
        当前项：{selected ? `${selected.title} ${selected.time}` : '未选择'}
      </p>
    </div>
  )
}

type AuditRow = { id: string; code: string; title: string }

const LARGE_AUDIT_ROWS: AuditRow[] = Array.from({ length: 2000 }, (_, index) => ({
  id: `audit-${index + 1}`,
  code: `AUD-${String(index + 1).padStart(4, '0')}`,
  title: `操作审计记录 ${index + 1}`,
}))

function VirtualListLargeDemo() {
  const [selected, setSelected] = useState<AuditRow | null>(null)
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <VirtualList
        items={LARGE_AUDIT_ROWS}
        getItemKey={item => item.id}
        itemHeight={32}
        height={224}
        overscan={4}
        ariaLabel="操作审计记录"
        onSelect={item => setSelected(item)}
        renderItem={(item, meta) => (
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', height: '100%', padding: '0 12px' }}>
            <span style={{ color: 'var(--wii-muted)', fontSize: 12 }}>{String(meta.index + 1).padStart(4, '0')}</span>
            <span>{item.code}</span>
            <span>{item.title}</span>
          </div>
        )}
      />
      <p role="status" style={{ margin: 0 }}>
        共 {LARGE_AUDIT_ROWS.length} 条 · 当前：{selected ? `${selected.code} ${selected.title}` : '未选择'}
      </p>
    </div>
  )
}

const VIRTUAL_LIST_SMALL_CODE = `import { useState } from 'react'
import { VirtualList } from '@weimin96/wiui'

type NoticeRow = { id: string; title: string; time: string }

const items: NoticeRow[] = [
  { id: 'note-01', title: '发布单 #1042 已进入灰度', time: '09:12' },
  { id: 'note-02', title: '结算任务重试队列已清空', time: '09:26' },
  { id: 'note-03', title: '库存服务扩容到 6 个实例', time: '09:41' },
  { id: 'note-04', title: '搜索索引重建完成', time: '10:03' },
]

export default function Example() {
  const [selected, setSelected] = useState<NoticeRow | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <VirtualList
        items={items}
        getItemKey={item => item.id}
        itemHeight={36}
        height={144}
        onSelect={item => setSelected(item)}
        renderItem={item => (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%', padding: '0 12px' }}>
            <span>{item.title}</span>
            <span style={{ color: 'var(--wii-muted)' }}>{item.time}</span>
          </div>
        )}
      />
      <p role="status" style={{ margin: 0 }}>
        当前项：{selected ? selected.title : '未选择'}
      </p>
    </div>
  )
}
`

const VIRTUAL_LIST_LARGE_CODE = `import { useState } from 'react'
import { VirtualList } from '@weimin96/wiui'

type AuditRow = { id: string; code: string; title: string }

const rows: AuditRow[] = Array.from({ length: 2000 }, (_, index) => ({
  id: 'audit-' + (index + 1),
  code: 'AUD-' + String(index + 1).padStart(4, '0'),
  title: '操作审计记录 ' + (index + 1),
}))

export default function Example() {
  const [selected, setSelected] = useState<AuditRow | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <VirtualList
        items={rows}
        getItemKey={item => item.id}
        itemHeight={32}
        height={224}
        onSelect={item => setSelected(item)}
        renderItem={(item, meta) => (
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', height: '100%', padding: '0 12px' }}>
            <span>{item.code}</span>
            <span>{item.title}</span>
            <span>{meta.index + 1}</span>
          </div>
        )}
      />
      <p role="status" style={{ margin: 0 }}>
        共 {rows.length} 条 · 当前：{selected ? selected.code : '未选择'}
      </p>
    </div>
  )
}
`

/* ================= Timeline ================= */

const RELEASE_TIMELINE: TimelineItem[] = [
  { id: 'tl-1', title: '提交发布申请', time: '14:02', description: '变更单 CR-2841，影响范围：结算页与导出任务。', tone: 'primary' },
  { id: 'tl-2', title: '构建通过', time: '14:09', description: '单元测试 148 项通过，产物版本 2026.12.29-3。', tone: 'success' },
  { id: 'tl-3', title: '灰度发布至 10%', time: '14:21', description: '观察 15 分钟，错误率保持在 0.02%。', tone: 'neutral' },
  { id: 'tl-4', title: '全量发布完成', time: '14:52', description: '全部实例已切换到新版本。', tone: 'success' },
]

const ALERT_TIMELINE: TimelineItem[] = [
  { id: 'al-1', title: '构建成功', time: '02:10', description: '镜像 ci-4821 推送完成。', tone: 'success' },
  { id: 'al-2', title: '灰度实例响应变慢', time: '02:24', description: 'P95 延迟升至 1.8s，触发告警阈值。', tone: 'warning' },
  { id: 'al-3', title: '自动回滚失败', time: '02:27', description: '旧版本镜像校验不通过，已停止自动流程。', tone: 'danger' },
  { id: 'al-4', title: '人工回滚完成', time: '02:46', description: '流量切回上一稳定版本，延迟恢复至 210ms。', tone: 'success' },
]

function TimelineReleaseDemo() {
  return <Timeline items={RELEASE_TIMELINE} aria-label="发布流程" />
}

function TimelineAlertDemo() {
  return <Timeline items={ALERT_TIMELINE} aria-label="故障处理流程" />
}

const TIMELINE_RELEASE_CODE = `import { Timeline, type TimelineItem } from '@weimin96/wiui'

const items: TimelineItem[] = [
  { id: 'submit', title: '提交发布申请', time: '14:02', description: '变更单 CR-2841，影响结算页与导出任务。', tone: 'primary' },
  { id: 'build', title: '构建通过', time: '14:09', description: '单元测试 148 项通过。', tone: 'success' },
  { id: 'gray', title: '灰度发布至 10%', time: '14:21', description: '观察 15 分钟，错误率 0.02%。', tone: 'neutral' },
  { id: 'full', title: '全量发布完成', time: '14:52', description: '全部实例已切换到新版本。', tone: 'success' },
]

export default function Example() {
  return <Timeline items={items} aria-label="发布流程" />
}
`

const TIMELINE_ALERT_CODE = `import { Timeline, type TimelineItem } from '@weimin96/wiui'

const items: TimelineItem[] = [
  { id: 'build', title: '构建成功', time: '02:10', description: '镜像 ci-4821 推送完成。', tone: 'success' },
  { id: 'slow', title: '灰度实例响应变慢', time: '02:24', description: 'P95 延迟升至 1.8s，触发告警阈值。', tone: 'warning' },
  { id: 'rollback-fail', title: '自动回滚失败', time: '02:27', description: '旧版本镜像校验不通过，已停止自动流程。', tone: 'danger' },
  { id: 'manual', title: '人工回滚完成', time: '02:46', description: '流量切回上一稳定版本，延迟恢复至 210ms。', tone: 'success' },
]

export default function Example() {
  return <Timeline items={items} aria-label="故障处理流程" />
}
`

/* ================= LogViewer ================= */

const SERVICE_LOGS: LogEntry[] = [
  { id: 'log-01', timestamp: '10:02:11', level: 'info', source: 'gateway', message: '服务启动完成，监听端口 8080' },
  { id: 'log-02', timestamp: '10:02:14', level: 'debug', source: 'router', message: '加载路由表 42 条' },
  { id: 'log-03', timestamp: '10:03:02', level: 'info', source: 'order', message: '创建订单 ORD-20481' },
  { id: 'log-04', timestamp: '10:03:19', level: 'info', source: 'billing', message: '账单 B-7781 支付成功' },
  { id: 'log-05', timestamp: '10:04:07', level: 'warn', source: 'inventory', message: '库存缓存未命中，回源查询耗时 380ms' },
  { id: 'log-06', timestamp: '10:04:31', level: 'info', source: 'notify', message: '发送短信通知成功' },
]

const INCIDENT_LOGS: LogEntry[] = [
  { id: 'log-11', timestamp: '02:24:03', level: 'warn', source: 'gateway', message: '上游响应时间超过阈值：1850ms' },
  { id: 'log-12', timestamp: '02:24:08', level: 'error', source: 'gateway', message: '转发失败：connection reset by peer' },
  { id: 'log-13', timestamp: '02:24:12', level: 'error', source: 'order', message: '读取超时，重试第 2 次' },
  { id: 'log-14', timestamp: '02:24:40', level: 'warn', source: 'deploy', message: '回滚任务排队中，等待实例释放' },
  { id: 'log-15', timestamp: '02:25:02', level: 'error', source: 'deploy', message: '回滚镜像校验失败：digest mismatch' },
  { id: 'log-16', timestamp: '02:27:15', level: 'info', source: 'deploy', message: '切换至手动回滚流程' },
  { id: 'log-17', timestamp: '02:46:20', level: 'info', source: 'gateway', message: '流量恢复，错误率回落至 0.01%' },
]

function LogViewerServiceDemo() {
  return <LogViewer entries={SERVICE_LOGS} height={220} />
}

function LogViewerIncidentDemo() {
  return <LogViewer entries={INCIDENT_LOGS} height={220} />
}

const LOG_VIEWER_SERVICE_CODE = `import { LogViewer, type LogEntry } from '@weimin96/wiui'

const entries: LogEntry[] = [
  { id: '1', timestamp: '10:02:11', level: 'info', source: 'gateway', message: '服务启动完成，监听端口 8080' },
  { id: '2', timestamp: '10:02:14', level: 'debug', source: 'router', message: '加载路由表 42 条' },
  { id: '3', timestamp: '10:04:07', level: 'warn', source: 'inventory', message: '库存缓存未命中，回源耗时 380ms' },
  { id: '4', timestamp: '10:04:31', level: 'info', source: 'notify', message: '发送短信通知成功' },
]

export default function Example() {
  return <LogViewer entries={entries} height={200} />
}
`

const LOG_VIEWER_INCIDENT_CODE = `import { LogViewer, type LogEntry } from '@weimin96/wiui'

const entries: LogEntry[] = [
  { id: '1', timestamp: '02:24:03', level: 'warn', source: 'gateway', message: '上游响应时间超过阈值：1850ms' },
  { id: '2', timestamp: '02:24:08', level: 'error', source: 'gateway', message: '转发失败：connection reset by peer' },
  { id: '3', timestamp: '02:25:02', level: 'error', source: 'deploy', message: '回滚镜像校验失败：digest mismatch' },
  { id: '4', timestamp: '02:46:20', level: 'info', source: 'gateway', message: '流量恢复，错误率回落至 0.01%' },
]

export default function Example() {
  return <LogViewer entries={entries} height={220} />
}
`

/* ================= FileTree ================= */

const PROJECT_FILES: TreeNode[] = [
  {
    id: 'repo-docs',
    label: 'docs',
    kind: 'folder',
    children: [
      { id: 'file-readme', label: 'README.md', kind: 'file' },
      { id: 'file-guide', label: '接入指南.md', kind: 'file' },
    ],
  },
  {
    id: 'repo-src',
    label: 'src',
    kind: 'folder',
    children: [
      { id: 'file-app', label: 'App.tsx', kind: 'file' },
      { id: 'file-config', label: 'config.ts', kind: 'file' },
      { id: 'file-api', label: 'api.ts', kind: 'file' },
    ],
  },
  { id: 'file-pkg', label: 'package.json', kind: 'file' },
]

const PROJECT_FILE_PATHS: Record<string, string> = {
  'repo-docs': 'docs',
  'file-readme': 'docs / README.md',
  'file-guide': 'docs / 接入指南.md',
  'repo-src': 'src',
  'file-app': 'src / App.tsx',
  'file-config': 'src / config.ts',
  'file-api': 'src / api.ts',
  'file-pkg': 'package.json',
}

function FileTreeBrowseDemo() {
  const [selected, setSelected] = useState<TreeNode | null>(null)
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <FileTree nodes={PROJECT_FILES} selectedId={selected?.id} onSelect={node => setSelected(node)} height={240} />
      <p role="status" style={{ margin: 0 }}>
        当前文件：{selected ? (PROJECT_FILE_PATHS[selected.id] ?? selected.label) : '未选择'}
      </p>
    </div>
  )
}

const DELIVERY_ROOTS: TreeNode[] = [
  { id: 'pkg-1229', label: '2026-12-29 发布包', kind: 'folder', hasChildren: true },
  { id: 'pkg-1228', label: '2026-12-28 发布包', kind: 'folder', hasChildren: true },
]

const DELIVERY_CHILDREN: Record<string, TreeNode[]> = {
  'pkg-1229': [
    { id: 'pkg-1229-web', label: 'web-dist.zip', kind: 'file' },
    { id: 'pkg-1229-notes', label: '发布说明.md', kind: 'file' },
  ],
  'pkg-1228': [
    { id: 'pkg-1228-web', label: 'web-dist.zip', kind: 'file' },
    { id: 'pkg-1228-notes', label: '发布说明.md', kind: 'file' },
  ],
}

function FileTreeLazyDemo() {
  const [selected, setSelected] = useState<TreeNode | null>(null)
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <FileTree
        nodes={DELIVERY_ROOTS}
        selectedId={selected?.id}
        onSelect={node => setSelected(node)}
        height={220}
        onLoadChildren={async nodeId => {
          await wait(180)
          return DELIVERY_CHILDREN[nodeId] ?? []
        }}
      />
      <p role="status" style={{ margin: 0 }}>
        当前文件：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}

const FILE_TREE_BROWSE_CODE = `import { useState } from 'react'
import { FileTree, type TreeNode } from '@weimin96/wiui'

const nodes: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    kind: 'folder',
    children: [
      { id: 'app', label: 'App.tsx', kind: 'file' },
      { id: 'api', label: 'api.ts', kind: 'file' },
    ],
  },
  { id: 'pkg', label: 'package.json', kind: 'file' },
]

export default function Example() {
  const [selected, setSelected] = useState<TreeNode | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <FileTree nodes={nodes} selectedId={selected?.id} onSelect={setSelected} height={200} />
      <p role="status" style={{ margin: 0 }}>
        当前文件：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}
`

const FILE_TREE_LAZY_CODE = `import { useState } from 'react'
import { FileTree, type TreeNode } from '@weimin96/wiui'

const roots: TreeNode[] = [
  { id: 'pkg-1229', label: '2026-12-29 发布包', kind: 'folder', hasChildren: true },
  { id: 'pkg-1228', label: '2026-12-28 发布包', kind: 'folder', hasChildren: true },
]

const files: Record<string, TreeNode[]> = {
  'pkg-1229': [
    { id: 'pkg-1229-web', label: 'web-dist.zip', kind: 'file' },
    { id: 'pkg-1229-notes', label: '发布说明.md', kind: 'file' },
  ],
  'pkg-1228': [
    { id: 'pkg-1228-web', label: 'web-dist.zip', kind: 'file' },
    { id: 'pkg-1228-notes', label: '发布说明.md', kind: 'file' },
  ],
}

export default function Example() {
  const [selected, setSelected] = useState<TreeNode | null>(null)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <FileTree
        nodes={roots}
        selectedId={selected?.id}
        onSelect={setSelected}
        height={200}
        onLoadChildren={async id => {
          await new Promise(resolve => setTimeout(resolve, 180))
          return files[id] ?? []
        }}
      />
      <p role="status" style={{ margin: 0 }}>
        当前文件：{selected ? selected.label : '未选择'}
      </p>
    </div>
  )
}
`

/* ================= FilePicker ================= */

type PickedText = { name: string; mimeType: string; sizeBytes: number; previewText: string }

function FilePickerSingleDemo() {
  const [picked, setPicked] = useState<PickedText | null>(null)
  const [error, setError] = useState('')
  const requestSeq = useRef(0)

  const handleFiles = (files: File[]) => {
    const file = files[0]
    if (!file) return
    const seq = ++requestSeq.current
    setError('')
    void file
      .text()
      .then(text => {
        if (seq !== requestSeq.current) return
        setPicked({
          name: file.name,
          mimeType: file.type || 'text/plain',
          sizeBytes: file.size,
          previewText: text.slice(0, 1200),
        })
      })
      .catch(() => {
        if (seq !== requestSeq.current) return
        setError('无法读取该文件，请选择文本文件')
      })
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <FilePicker accept=".txt,.md,.json,text/plain" label="选择说明文档" onFilesSelected={handleFiles} />
      {error && (
        <p role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      {picked && (
        <FilePreview
          name={picked.name}
          mimeType={picked.mimeType}
          sizeBytes={picked.sizeBytes}
          previewText={picked.previewText}
        />
      )}
    </div>
  )
}

type PickedMeta = { key: string; name: string; type: string; size: number }

function FilePickerMultiDemo() {
  const [files, setFiles] = useState<PickedMeta[]>([])
  const totalSize = files.reduce((sum, file) => sum + file.size, 0)
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <FilePicker
        multiple
        accept=".md,.pdf,.png,.zip"
        label="选择交付文件"
        onFilesSelected={list => {
          setFiles(
            list.map((file, index) => ({
              key: file.name + '-' + file.lastModified + '-' + index,
              name: file.name,
              type: file.type || '未知类型',
              size: file.size,
            })),
          )
        }}
      />
      {files.length > 0 && (
        <div style={{ display: 'grid', gap: 4 }}>
          <p role="status" style={{ margin: 0 }}>
            本次选择 {files.length} 个文件，共 {formatSize(totalSize)}
          </p>
          <ul style={{ margin: 0, paddingInlineStart: 18 }}>
            {files.map(file => (
              <li key={file.key}>
                {file.name} · {formatSize(file.size)} · {file.type}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function FilePickerDisabledDemo() {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <FilePicker accept=".csv" label="选择 CSV 文件" disabled onFilesSelected={() => undefined} />
      <p role="status" style={{ margin: 0 }}>
        当前账号没有上传权限
      </p>
    </div>
  )
}

const FILE_PICKER_SINGLE_CODE = `import { useRef, useState } from 'react'
import { FilePicker, FilePreview } from '@weimin96/wiui'

type Picked = { name: string; mimeType: string; sizeBytes: number; previewText: string }

export default function Example() {
  const [picked, setPicked] = useState<Picked | null>(null)
  const [error, setError] = useState('')
  const requestSeq = useRef(0)

  const handleFiles = (files: File[]) => {
    const file = files[0]
    if (!file) return
    const seq = ++requestSeq.current
    setError('')
    void file.text()
      .then(text => {
        if (seq !== requestSeq.current) return
        setPicked({
          name: file.name,
          mimeType: file.type || 'text/plain',
          sizeBytes: file.size,
          previewText: text.slice(0, 1200),
        })
      })
      .catch(() => {
        if (seq !== requestSeq.current) return
        setError('无法读取该文件，请选择文本文件')
      })
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <FilePicker accept=".txt,.md,.json,text/plain" label="选择说明文档" onFilesSelected={handleFiles} />
      {error && <p role="alert" style={{ margin: 0 }}>{error}</p>}
      {picked && (
        <FilePreview
          name={picked.name}
          mimeType={picked.mimeType}
          sizeBytes={picked.sizeBytes}
          previewText={picked.previewText}
        />
      )}
    </div>
  )
}
`

const FILE_PICKER_MULTI_CODE = `import { useState } from 'react'
import { FilePicker } from '@weimin96/wiui'

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  return (bytes / 1024).toFixed(1) + ' KB'
}

export default function Example() {
  const [files, setFiles] = useState<File[]>([])

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <FilePicker multiple accept=".md,.pdf,.png,.zip" label="选择交付文件" onFilesSelected={setFiles} />
      {files.length > 0 && (
        <ul style={{ margin: 0, paddingInlineStart: 18 }}>
          {files.map((file, index) => (
            <li key={file.name + '-' + index}>
              {file.name} · {formatSize(file.size)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
`

const FILE_PICKER_DISABLED_CODE = `import { FilePicker } from '@weimin96/wiui'

export default function Example() {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <FilePicker accept=".csv" label="选择 CSV 文件" disabled onFilesSelected={() => undefined} />
      <p role="status" style={{ margin: 0 }}>
        当前账号没有上传权限
      </p>
    </div>
  )
}
`

/* ================= FilePreview ================= */

const PREVIEW_CONFIG_TEXT = [
  '# deploy.yaml',
  'service: checkout-api',
  'replicas: 4',
  'rollout:',
  '  strategy: canary',
  '  steps: [10, 50, 100]',
  '  pauseSeconds: 60',
].join('\n')

function FilePreviewTextDemo() {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <FilePreview
        name="deploy.yaml"
        mimeType="text/yaml"
        sizeBytes={1284}
        previewText={PREVIEW_CONFIG_TEXT}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard
                  .writeText(PREVIEW_CONFIG_TEXT)
                  .then(() => setCopyState('copied'))
                  .catch(() => setCopyState('failed'))
              }}
            >
              复制内容
            </Button>
            <Button size="sm" variant="ghost" onClick={() => downloadText('deploy.yaml', PREVIEW_CONFIG_TEXT)}>
              下载
            </Button>
          </>
        }
      />
      {copyState === 'copied' && (
        <p role="status" style={{ margin: 0 }}>
          已复制到剪贴板
        </p>
      )}
      {copyState === 'failed' && (
        <p role="alert" style={{ margin: 0 }}>
          浏览器未允许写入剪贴板，请使用下载
        </p>
      )}
    </div>
  )
}

const PREVIEW_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240">',
  '  <rect width="480" height="240" fill="#f1f5f9"/>',
  '  <rect x="32" y="40" width="128" height="72" rx="10" fill="#0f766e"/>',
  '  <rect x="176" y="40" width="128" height="72" rx="10" fill="#14b8a6"/>',
  '  <rect x="320" y="40" width="128" height="72" rx="10" fill="#99f6e4"/>',
  '  <rect x="32" y="148" width="416" height="14" rx="7" fill="#cbd5e1"/>',
  '  <rect x="32" y="178" width="288" height="14" rx="7" fill="#e2e8f0"/>',
  '  <text x="32" y="132" font-family="system-ui, sans-serif" font-size="14" fill="#334155">Queue depth by shard</text>',
  '</svg>',
].join('\n')

const PREVIEW_SVG_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PREVIEW_SVG)}`

function FilePreviewImageDemo() {
  return (
    <FilePreview
      name="shard-queue.svg"
      mimeType="image/svg+xml"
      sizeBytes={PREVIEW_SVG.length}
      imageUrl={PREVIEW_SVG_URL}
      actions={
        <Button size="sm" variant="outline" onClick={() => triggerDownload('shard-queue.svg', PREVIEW_SVG_URL)}>
          下载原图
        </Button>
      }
    />
  )
}

const FILE_PREVIEW_TEXT_CODE = `import { useState } from 'react'
import { Button, FilePreview } from '@weimin96/wiui'

const content = ['# deploy.yaml', 'service: checkout-api', 'replicas: 4', 'rollout:', '  strategy: canary'].join('\\n')

export default function Example() {
  const [copied, setCopied] = useState(false)

  const download = () => {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'deploy.yaml'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <FilePreview
        name="deploy.yaml"
        mimeType="text/yaml"
        sizeBytes={1284}
        previewText={content}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(content).then(() => setCopied(true))
              }}
            >
              复制内容
            </Button>
            <Button size="sm" variant="ghost" onClick={download}>
              下载
            </Button>
          </>
        }
      />
      {copied && <p role="status" style={{ margin: 0 }}>已复制到剪贴板</p>}
    </div>
  )
}
`

const FILE_PREVIEW_IMAGE_CODE = `import { Button, FilePreview } from '@weimin96/wiui'

const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240">',
  '  <rect width="480" height="240" fill="#f1f5f9"/>',
  '  <rect x="32" y="40" width="128" height="72" rx="10" fill="#0f766e"/>',
  '  <rect x="176" y="40" width="128" height="72" rx="10" fill="#14b8a6"/>',
  '  <rect x="320" y="40" width="128" height="72" rx="10" fill="#99f6e4"/>',
  '</svg>',
].join('\\n')

const imageUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

export default function Example() {
  return (
    <FilePreview
      name="shard-queue.svg"
      mimeType="image/svg+xml"
      sizeBytes={svg.length}
      imageUrl={imageUrl}
      actions={
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            const link = document.createElement('a')
            link.href = imageUrl
            link.download = 'shard-queue.svg'
            link.click()
          }}
        >
          下载原图
        </Button>
      }
    />
  )
}
`

/* ================= TransferList ================= */

const NOTIFY_CHANNELS: TransferItem[] = [
  { id: 'inbox', label: '站内信' },
  { id: 'email', label: '邮件通知' },
  { id: 'sms', label: '短信通知' },
  { id: 'webhook', label: 'Webhook 回调' },
  { id: 'digest', label: '每日摘要' },
]

function TransferListBasicDemo() {
  const [targetIds, setTargetIds] = useState<string[]>(['inbox'])
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <TransferList
        items={NOTIFY_CHANNELS}
        targetIds={targetIds}
        onTargetIdsChange={setTargetIds}
        sourceTitle="可选渠道"
        targetTitle="已选渠道"
      />
      <p role="status" style={{ margin: 0 }}>
        已启用 {targetIds.length} 项：
        {targetIds.length > 0
          ? targetIds.map(id => NOTIFY_CHANNELS.find(item => item.id === id)?.label ?? id).join('、')
          : '无'}
      </p>
    </div>
  )
}

const MIGRATION_ITEMS: TransferItem[] = [
  { id: 'orders', label: '订单库' },
  { id: 'refunds', label: '退款单' },
  { id: 'coupons', label: '优惠券' },
  { id: 'settlement', label: '结算中心（只读）', disabled: true },
  { id: 'notices', label: '站内通知' },
]

const MIGRATION_DEFAULT = ['orders', 'refunds']

function TransferListPresetDemo() {
  const [targetIds, setTargetIds] = useState<string[]>(MIGRATION_DEFAULT)
  const [resetKey, setResetKey] = useState(0)

  const reset = () => {
    setTargetIds(MIGRATION_DEFAULT)
    setResetKey(key => key + 1)
  }

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <TransferList
        key={resetKey}
        items={MIGRATION_ITEMS}
        defaultTargetIds={MIGRATION_DEFAULT}
        onTargetIdsChange={setTargetIds}
        sourceTitle="待迁移数据"
        targetTitle="本次迁移"
      />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span role="status">
          已转移 {targetIds.length} 项：
          {targetIds.length > 0
            ? targetIds.map(id => MIGRATION_ITEMS.find(item => item.id === id)?.label ?? id).join('、')
            : '无'}
        </span>
        <Button size="xs" variant="ghost" onClick={reset}>
          恢复初始选择
        </Button>
      </div>
    </div>
  )
}

const TRANSFER_LIST_BASIC_CODE = `import { useState } from 'react'
import { TransferList, type TransferItem } from '@weimin96/wiui'

const items: TransferItem[] = [
  { id: 'inbox', label: '站内信' },
  { id: 'email', label: '邮件通知' },
  { id: 'sms', label: '短信通知' },
  { id: 'webhook', label: 'Webhook 回调' },
]

export default function Example() {
  const [targetIds, setTargetIds] = useState<string[]>(['inbox'])

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <TransferList
        items={items}
        targetIds={targetIds}
        onTargetIdsChange={setTargetIds}
        sourceTitle="可选渠道"
        targetTitle="已选渠道"
      />
      <p role="status" style={{ margin: 0 }}>
        已启用 {targetIds.length} 项
      </p>
    </div>
  )
}
`

const TRANSFER_LIST_PRESET_CODE = `import { useState } from 'react'
import { Button, TransferList, type TransferItem } from '@weimin96/wiui'

const items: TransferItem[] = [
  { id: 'orders', label: '订单库' },
  { id: 'refunds', label: '退款单' },
  { id: 'coupons', label: '优惠券' },
  { id: 'settlement', label: '结算中心（只读）', disabled: true },
]
const initialTargets = ['orders', 'refunds']

export default function Example() {
  const [targetIds, setTargetIds] = useState<string[]>(initialTargets)
  const [resetKey, setResetKey] = useState(0)

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <TransferList
        key={resetKey}
        items={items}
        defaultTargetIds={initialTargets}
        onTargetIdsChange={setTargetIds}
        sourceTitle="待迁移数据"
        targetTitle="本次迁移"
      />
      <Button
        size="xs"
        variant="ghost"
        onClick={() => {
          setTargetIds(initialTargets)
          setResetKey(key => key + 1)
        }}
      >
        恢复初始选择（已转移 {targetIds.length} 项）
      </Button>
    </div>
  )
}
`

/* ================= BulkActions ================= */

type PublishRow = { id: string; name: string; state: '草稿' | '待发布' | '已归档' }

const PUBLISH_ROWS: PublishRow[] = [
  { id: 'post-101', name: '年末结算说明', state: '待发布' },
  { id: 'post-102', name: '搜索服务维护通知', state: '草稿' },
  { id: 'post-103', name: '导出功能使用指引', state: '草稿' },
  { id: 'post-104', name: '历史版本归档公告', state: '已归档' },
]

const PUBLISH_LABELS: Record<string, string> = {
  'post-101': '年末结算说明',
  'post-102': '搜索服务维护通知',
  'post-103': '导出功能使用指引',
  'post-104': '历史版本归档公告',
}

function BulkActionsMixedDemo() {
  const [selectedIds, setSelectedIds] = useState<string[]>(['post-101', 'post-102', 'post-103', 'post-104'])
  const failedOnce = useRef<Set<string>>(new Set())

  const toggle = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]))
  }

  const publishAction: BulkActionDef = {
    id: 'publish',
    label: '批量发布',
    variant: 'primary',
    onExecute: async ids => {
      await wait(320)
      const outcomes: BulkActionOutcome[] = []
      for (const id of ids) {
        const name = PUBLISH_LABELS[id] ?? id
        if (id === 'post-104') {
          outcomes.push({ id, label: name, status: 'skipped', reason: '内容已归档' })
        } else if (id === 'post-103' && !failedOnce.current.has(id)) {
          failedOnce.current.add(id)
          outcomes.push({ id, label: name, status: 'failed', reason: '发布服务暂时不可用' })
        } else {
          outcomes.push({ id, label: name, status: 'success' })
        }
      }
      return outcomes
    },
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <fieldset style={{ border: '1px solid var(--wii-border)', borderRadius: 8, padding: '8px 12px', margin: 0 }}>
        <legend style={{ padding: '0 4px' }}>选择要发布的内容</legend>
        <div style={{ display: 'grid', gap: 6 }}>
          {PUBLISH_ROWS.map(row => (
            <label key={row.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={selectedIds.includes(row.id)} onChange={() => toggle(row.id)} />
              <span>{row.name}</span>
              <span style={{ color: 'var(--wii-muted)', fontSize: 12 }}>{row.state}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <BulkActions
        selectedIds={selectedIds}
        actions={[publishAction]}
        onClearSelection={() => setSelectedIds([])}
      />
    </div>
  )
}

type WorkspaceKey = 'alpha' | 'beta'

const BULK_SCOPES: Record<
  WorkspaceKey,
  { label: string; ids: string[]; names: Record<string, string>; lockedId: string }
> = {
  alpha: {
    label: '项目 A',
    ids: ['a-1', 'a-2', 'a-3'],
    names: { 'a-1': '订单服务', 'a-2': '支付服务', 'a-3': '对账服务' },
    lockedId: 'a-3',
  },
  beta: {
    label: '项目 B',
    ids: ['b-1', 'b-2'],
    names: { 'b-1': '会员服务', 'b-2': '通知服务' },
    lockedId: 'b-2',
  },
}

function BulkActionsScopeDemo() {
  const [scope, setScope] = useState<WorkspaceKey>('alpha')
  const current = BULK_SCOPES[scope]

  const syncAction: BulkActionDef = {
    id: 'sync',
    label: '批量同步配置',
    variant: 'primary',
    onExecute: async ids => {
      await wait(260)
      return ids.map(id =>
        id === current.lockedId
          ? { id, label: current.names[id] ?? id, status: 'skipped' as const, reason: '配置由上级项目托管' }
          : { id, label: current.names[id] ?? id, status: 'success' as const },
      )
    },
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span>当前范围：</span>
        {(Object.keys(BULK_SCOPES) as WorkspaceKey[]).map(key => (
          <Button
            key={key}
            size="sm"
            variant={scope === key ? 'primary' : 'outline'}
            onClick={() => setScope(key)}
          >
            {BULK_SCOPES[key].label}
          </Button>
        ))}
      </div>
      <BulkActions scopeKey={scope} selectedIds={current.ids} actions={[syncAction]} />
    </div>
  )
}

const BULK_ACTIONS_MIXED_CODE = `import { useRef, useState } from 'react'
import { BulkActions, type BulkActionDef, type BulkActionOutcome } from '@weimin96/wiui'

const rows = [
  { id: 'post-101', name: '年末结算说明' },
  { id: 'post-102', name: '搜索服务维护通知' },
  { id: 'post-103', name: '导出功能使用指引' },
  { id: 'post-104', name: '历史版本归档公告' },
]
const names: Record<string, string> = {
  'post-101': '年末结算说明',
  'post-102': '搜索服务维护通知',
  'post-103': '导出功能使用指引',
  'post-104': '历史版本归档公告',
}

export default function Example() {
  const [selectedIds, setSelectedIds] = useState<string[]>(rows.map(row => row.id))
  const failedOnce = useRef<Set<string>>(new Set())

  const publish: BulkActionDef = {
    id: 'publish',
    label: '批量发布',
    variant: 'primary',
    onExecute: async ids => {
      await new Promise(resolve => setTimeout(resolve, 300))
      return ids.map<BulkActionOutcome>(id => {
        const label = names[id] ?? id
        if (id === 'post-104') return { id, label, status: 'skipped', reason: '内容已归档' }
        if (id === 'post-103' && !failedOnce.current.has(id)) {
          failedOnce.current.add(id)
          return { id, label, status: 'failed', reason: '发布服务暂时不可用' }
        }
        return { id, label, status: 'success' }
      })
    },
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <fieldset style={{ border: '1px solid var(--wii-border)', borderRadius: 8, padding: '8px 12px', margin: 0 }}>
        <legend style={{ padding: '0 4px' }}>选择要发布的内容</legend>
        <div style={{ display: 'grid', gap: 6 }}>
          {rows.map(row => (
            <label key={row.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={selectedIds.includes(row.id)}
                onChange={() =>
                  setSelectedIds(prev =>
                    prev.includes(row.id) ? prev.filter(id => id !== row.id) : [...prev, row.id],
                  )
                }
              />
              <span>{row.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <BulkActions
        selectedIds={selectedIds}
        actions={[publish]}
        onClearSelection={() => setSelectedIds([])}
      />
    </div>
  )
}
`

const BULK_ACTIONS_SCOPE_CODE = `import { useState } from 'react'
import { BulkActions, Button, type BulkActionDef } from '@weimin96/wiui'

type ScopeKey = 'alpha' | 'beta'

const scopes: Record<
  ScopeKey,
  { label: string; ids: string[]; names: Record<string, string>; lockedId: string }
> = {
  alpha: {
    label: '项目 A',
    ids: ['a-1', 'a-2', 'a-3'],
    names: { 'a-1': '订单服务', 'a-2': '支付服务', 'a-3': '对账服务' },
    lockedId: 'a-3',
  },
  beta: {
    label: '项目 B',
    ids: ['b-1', 'b-2'],
    names: { 'b-1': '会员服务', 'b-2': '通知服务' },
    lockedId: 'b-2',
  },
}

export default function Example() {
  const [scope, setScope] = useState<ScopeKey>('alpha')
  const current = scopes[scope]

  const sync: BulkActionDef = {
    id: 'sync',
    label: '批量同步配置',
    variant: 'primary',
    onExecute: async ids => {
      await new Promise(resolve => setTimeout(resolve, 260))
      return ids.map(id =>
        id === current.lockedId
          ? { id, label: current.names[id] ?? id, status: 'skipped' as const, reason: '配置由上级项目托管' }
          : { id, label: current.names[id] ?? id, status: 'success' as const },
      )
    },
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {(Object.keys(scopes) as ScopeKey[]).map(key => (
          <Button
            key={key}
            size="sm"
            variant={scope === key ? 'primary' : 'outline'}
            onClick={() => setScope(key)}
          >
            {scopes[key].label}
          </Button>
        ))}
      </div>
      <BulkActions scopeKey={scope} selectedIds={current.ids} actions={[sync]} />
    </div>
  )
}
`

/* ================= registry ================= */

export const dataDemos: DemoRegistry = {
  DataTable: {
    summary: '展示可排序、分页和筛选的结构化条目，支持受控选择与批量操作。',
    variants: [
      { id: 'basic', label: '默认列表' },
      { id: 'selected', label: '批量选择' },
      { id: 'simple', label: '简洁列表' },
      { id: 'mixed', label: '按列允许调整' },
      { id: 'aligned', label: '列对齐' },
    ],
    render: variant => (variant === 'selected' ? <DataTableSelectedDemo /> : <DataTableBasicDemo simple={variant === 'simple'} mixed={variant === 'mixed'} aligned={variant === 'aligned'} />),
    code: variant => (variant === 'selected' ? DATA_TABLE_SELECTED_CODE : variant === 'simple' ? `const rows = [{ id: '1', title: '文档' }]\n<DataTable rows={rows} columns={[{ id: 'title', header: '文档标题', cell: row => row.title }]} getRowKey={row => row.id} selectable={false} pagination={false} resizable={false} />` : variant === 'mixed' ? `const rows = [{ id: '1', title: '文档', owner: '作者' }]\n<DataTable rows={rows} columns={[{ id: 'title', header: '文档标题', resizable: true, pinned: 'left', cell: row => row.title }, { id: 'owner', header: '负责人', pinned: 'left', cell: row => row.owner }]} getRowKey={row => row.id} selectable={false} pagination={false} resizable={false} />` : variant === 'aligned' ? `const rows = [{ id: '1', title: '文档', count: 12 }]
<DataTable rows={rows} columns={[
  { id: 'title', header: '标题', align: 'start', cell: row => row.title },
  { id: 'count', header: '数量', align: 'end', headerAlign: 'center', cell: row => row.count },
]} getRowKey={row => row.id} selectable={false} pagination={false} resizable={false} />` : DATA_TABLE_BASIC_CODE),
  },
  Tree: {
    summary: '按层级浏览目录，支持键盘导航、异步加载子节点与搜索。',
    variants: [
      { id: 'basic', label: '目录选择' },
      { id: 'lazy', label: '懒加载与搜索' },
      { id: 'multi', label: '权限多选' },
    ],
    render: variant => {
      if (variant === 'lazy') return <TreeLazyDemo />
      if (variant === 'multi') return <TreeMultiDemo />
      return <TreeBasicDemo />
    },
    code: variant => {
      if (variant === 'lazy') return TREE_LAZY_CODE
      if (variant === 'multi') return TREE_MULTI_CODE
      return TREE_BASIC_CODE
    },
  },
  VirtualList: {
    summary: '只渲染可视区域内的定高条目，适合长通知和审计记录。',
    variants: [
      { id: 'small', label: '少量条目' },
      { id: 'large', label: '两千条记录' },
    ],
    render: variant => (variant === 'large' ? <VirtualListLargeDemo /> : <VirtualListSmallDemo />),
    code: variant => (variant === 'large' ? VIRTUAL_LIST_LARGE_CODE : VIRTUAL_LIST_SMALL_CODE),
  },
  Timeline: {
    summary: '按时间顺序呈现流程节点，通过 tone 区分正常、告警和失败。',
    variants: [
      { id: 'release', label: '发布流程' },
      { id: 'incident', label: '告警与回滚' },
    ],
    render: variant => (variant === 'incident' ? <TimelineAlertDemo /> : <TimelineReleaseDemo />),
    code: variant => (variant === 'incident' ? TIMELINE_ALERT_CODE : TIMELINE_RELEASE_CODE),
  },
  LogViewer: {
    summary: '展示带级别的运行日志，内置级别筛选和关键词过滤。',
    variants: [
      { id: 'service', label: '服务日志' },
      { id: 'incident', label: '故障排查' },
    ],
    render: variant => (variant === 'incident' ? <LogViewerIncidentDemo /> : <LogViewerServiceDemo />),
    code: variant => (variant === 'incident' ? LOG_VIEWER_INCIDENT_CODE : LOG_VIEWER_SERVICE_CODE),
  },
  FileTree: {
    summary: '以目录树方式选择文件，支持按需加载子目录。',
    variants: [
      { id: 'browse', label: '项目文件' },
      { id: 'lazy', label: '按需加载' },
    ],
    render: variant => (variant === 'lazy' ? <FileTreeLazyDemo /> : <FileTreeBrowseDemo />),
    code: variant => (variant === 'lazy' ? FILE_TREE_LAZY_CODE : FILE_TREE_BROWSE_CODE),
  },
  FilePicker: {
    summary: '选择本地文件并把结果交给业务逻辑，可限定类型、数量或禁用。',
    variants: [
      { id: 'single', label: '单选并预览' },
      { id: 'multiple', label: '多选清单' },
      { id: 'disabled', label: '无权限禁用' },
    ],
    render: variant => {
      if (variant === 'multiple') return <FilePickerMultiDemo />
      if (variant === 'disabled') return <FilePickerDisabledDemo />
      return <FilePickerSingleDemo />
    },
    code: variant => {
      if (variant === 'multiple') return FILE_PICKER_MULTI_CODE
      if (variant === 'disabled') return FILE_PICKER_DISABLED_CODE
      return FILE_PICKER_SINGLE_CODE
    },
  },
  FilePreview: {
    summary: '预览文本或图片文件，并在头部提供文件信息与操作。',
    variants: [
      { id: 'text', label: '文本配置' },
      { id: 'image', label: 'SVG 图片' },
    ],
    render: variant => (variant === 'image' ? <FilePreviewImageDemo /> : <FilePreviewTextDemo />),
    code: variant => (variant === 'image' ? FILE_PREVIEW_IMAGE_CODE : FILE_PREVIEW_TEXT_CODE),
  },
  TransferList: {
    summary: '在两组列表之间移动选项，支持受控目标、禁用项和初始已选项。',
    variants: [
      { id: 'basic', label: '受控穿梭' },
      { id: 'preset', label: '预设已转移' },
    ],
    render: variant => (variant === 'preset' ? <TransferListPresetDemo /> : <TransferListBasicDemo />),
    code: variant => (variant === 'preset' ? TRANSFER_LIST_PRESET_CODE : TRANSFER_LIST_BASIC_CODE),
  },
  DataGrid: {
    summary: '直接编辑单元格、框选矩形区域并整批复制粘贴，单次粘贴可一步撤销。',
    variants: [{ id: 'budget', label: '预算录入' }],
    render: () => <DataGridBudgetDemo />,
    code: () => DATA_GRID_BUDGET_CODE,
  },
  QueryBuilder: {
    summary: '递归 AND/OR 结构化条件构建器，支持字段类型运算符与嵌套条件分组。',
    variants: [{ id: 'default', label: '默认条件组' }],
    render: () => <QueryBuilderDemo />,
    code: () => `<QueryBuilder fields={fields} value={filterGroup} onChange={setFilterGroup} />`,
  },
  Sparkline: {
    summary: '轻量无依赖 SVG 数据趋势微图，支持面积、折线与柱状及涨跌百分比。',
    variants: [
      { id: 'area', label: '面积趋势' },
      { id: 'bar', label: '柱状微图' },
    ],
    render: variant => (
      <Sparkline
        data={[12, 16, 14, 21, 19, 28]}
        variant={variant === 'bar' ? 'bar' : 'area'}
        showDelta
        ariaLabel="延迟趋势"
      />
    ),
    code: variant =>
      `<Sparkline data={[12, 16, 14, 21, 19, 28]} variant="${variant === 'bar' ? 'bar' : 'area'}" showDelta />`,
  },
  Trend: {
    summary: 'KPI 指标趋势卡片，结合当前值、涨跌百分比、反转语义色与内联 Sparkline。',
    variants: [{ id: 'default', label: '延迟下降（正向）' }],
    render: () => <Trend label="P95 延迟" value="14ms" delta={-22.4} invertColors series={[22, 19, 18, 16, 14]} />,
    code: () => `<Trend label="P95 延迟" value="14ms" delta={-22.4} invertColors series={[22, 19, 18, 16, 14]} />`,
  },
  Heatmap: {
    summary: '二维矩阵热力图，基于语义色阶展示密度并支持单元格交互选中。',
    variants: [{ id: 'default', label: '周活热力图' }],
    render: () => (
      <Heatmap
        title="构建耗时分布"
        rows={['UI', 'Tokens']}
        columns={['Mon', 'Tue', 'Wed']}
        values={[[12, 28, 19], [6, 11, 8]]}
      />
    ),
    code: () => `<Heatmap title="构建耗时分布" rows={['UI', 'Tokens']} columns={['Mon', 'Tue', 'Wed']} values={[[12, 28, 19], [6, 11, 8]]} />`,
  },
  Cascader: {
    summary: '多级级联路径选择器，支持分栏展开、搜索过滤与清空。',
    variants: [{ id: 'default', label: '地区级联' }],
    render: () => (
      <Cascader
        defaultValue={['cn', 'sh']}
        options={[
          { value: 'cn', label: '中国', children: [{ value: 'sh', label: '上海' }, { value: 'bj', label: '北京' }] },
        ]}
      />
    ),
    code: () => `<Cascader options={regionOptions} value={path} onValueChange={setPath} />`,
  },
  JSONEditor: {
    summary: '结构化 JSON 编辑器，提供实时语法校验与格式化/压缩。',
    variants: [{ id: 'default', label: '配置编辑' }],
    render: () => <JSONEditor title="wiui.config.json" defaultValue={'{\n  "preset": "studio",\n  "density": "compact"\n}'} />,
    code: () => `<JSONEditor title="wiui.config.json" value={jsonText} onChange={setJsonText} />`,
  },
  SchemaForm: {
    summary: '声明式配置表单，支持条件显隐与必填校验。',
    variants: [{ id: 'default', label: '工作区配置' }],
    render: () => (
      <SchemaForm
        fields={[
          { name: 'name', label: '项目名称', type: 'text', required: true, defaultValue: 'WiUI Studio' },
          { name: 'strict', label: '启用严格校验', type: 'boolean', defaultValue: true },
        ]}
      />
    ),
    code: () => `<SchemaForm fields={schemaFields} onSubmit={handleSubmit} />`,
  },
  TreeGrid: {
    summary: '层级可展开树形表格，支持节点懒加载与批量展开收起。',
    variants: [{ id: 'default', label: '模块指标树' }],
    render: () => (
      <TreeGrid
        title="包体积树"
        defaultExpandedIds={['ui']}
        columns={[
          { id: 'name', header: '模块', cell: r => String(r.name ?? '') },
          { id: 'size', header: 'Gzip', cell: r => String(r.size ?? '') },
        ]}
        rows={[
          {
            id: 'ui',
            name: '@weimin96/wiui',
            size: '47 KiB',
            children: [{ id: 'btn', name: 'Button', size: '1.3 KiB' }],
          },
        ]}
      />
    ),
    code: () => `<TreeGrid title="包体积树" columns={columns} rows={treeRows} />`,
  },
  EditableTable: {
    summary: '支持行内编辑、增删行、脏标记与保存校验的企业级业务表格。',
    variants: [{ id: 'default', label: '服务配额表' }],
    render: () => (
      <EditableTable
        rows={[
          { id: '1', service: 'gateway', replicas: 3 },
          { id: '2', service: 'billing', replicas: 2 },
        ]}
        columns={[
          { key: 'service', header: '服务名', required: true },
          { key: 'replicas', header: '副本数', type: 'number' },
        ]}
      />
    ),
    code: () => `<EditableTable rows={rows} columns={columns} onChange={setRows} onSave={saveRows} />`,
  },
  Calendar: {
    summary: '月视图日程日历，支持月份切换、日期选择与事件标记。',
    variants: [{ id: 'default', label: '发布日程' }],
    render: () => (
      <Calendar
        month="2026-06"
        selectedDate="2026-06-15"
        events={[
          { id: 'e1', date: '2026-06-15', title: 'v1.0 正式发布', tone: 'primary' },
          { id: 'e2', date: '2026-06-22', title: '无障碍走查', tone: 'success' },
        ]}
      />
    ),
    code: () => `<Calendar month="2026-06" events={events} onSelectDate={setDate} />`,
  },
  FileExplorer: {
    summary: '双栏目录树与文件列表资源管理器，支持面包屑、搜索与排序。',
    variants: [{ id: 'default', label: '工作区目录' }],
    render: () => (
      <FileExplorer
        entries={[
          {
            id: 'packages',
            name: 'packages',
            kind: 'folder',
            children: [{ id: 'ui', name: 'index.tsx', kind: 'file', sizeBytes: 18420 }],
          },
          { id: 'readme', name: 'README.md', kind: 'file', sizeBytes: 6420 },
        ]}
      />
    ),
    code: () => `<FileExplorer entries={entries} onOpenEntry={openFile} />`,
  },
  MiniChart: {
    summary: '轻量级柱状/折线数据图表，带坐标轴标签与交互式数值提示。',
    variants: [{ id: 'default', label: '柱状图' }],
    render: () => (
      <MiniChart
        title="每日活跃构建"
        unit=" 次"
        data={[
          { label: 'Mon', value: 48 },
          { label: 'Tue', value: 64 },
          { label: 'Wed', value: 52 },
          { label: 'Thu', value: 78 },
        ]}
      />
    ),
    code: () => `<MiniChart title="每日活跃构建" data={chartData} unit=" 次" />`,
  },
  Scheduler: {
    summary: '多资源时段排班视图，支持日程块展示、冲突检测与空闲时段点击。',
    variants: [{ id: 'default', label: '团队排班' }],
    render: () => (
      <Scheduler
        startHour={9}
        endHour={13}
        resources={[
          { id: 'r1', label: '平台组', role: 'Core' },
          { id: 'r2', label: 'AI 组', role: 'Agents' },
        ]}
        events={[
          { id: 'e1', resourceId: 'r1', title: '发布评审', startHour: 9, endHour: 11, tone: 'primary' },
          { id: 'e2', resourceId: 'r2', title: '流式基准压测', startHour: 10, endHour: 12, tone: 'success' },
        ]}
      />
    ),
    code: () => `<Scheduler resources={resources} events={events} onSelectEvent={openEvent} />`,
  },
  RichTextEditor: {
    summary: '带格式化工具栏、字数统计与安全预览切换的结构化文档编辑器。',
    variants: [{ id: 'default', label: '文档编辑' }],
    render: () => <RichTextEditor defaultValue={'## 发布说明\n\n支持 **结构化格式** 与即时预览。'} />,
    code: () => `<RichTextEditor value={content} onChange={setContent} />`,
  },
  ChartLegend: {
    summary: '可交互数据图表图例，支持语义色块与系列显隐切换。',
    variants: [{ id: 'default', label: '多系列图例' }],
    render: () => (
      <ChartLegend
        items={[
          { id: 'p50', label: 'P50 延迟', value: '24ms', color: '#0f766e' },
          { id: 'p95', label: 'P95 延迟', value: '68ms', color: '#2563eb' },
        ]}
      />
    ),
    code: () => `<ChartLegend items={series} onToggleSeries={toggleSeries} />`,
  },
  ChartTooltip: {
    summary: '结构化图表提示浮层，支持多指标等宽对齐与底部趋势说明。',
    variants: [{ id: 'default', label: '多指标浮层' }],
    render: () => (
      <ChartTooltip
        title="2026-06-15"
        rows={[
          { id: 'r1', label: '构建吞吐', value: '1,240/h', color: '#0f766e' },
          { id: 'r2', label: '失败率', value: '0.02%', color: '#dc2626' },
        ]}
        footer="环比提升 14%"
      />
    ),
    code: () => `<ChartTooltip title="2026-06-15" rows={rows} footer="环比提升 14%" />`,
  },
  BulkActions: {
    summary: '为选中项提供批量操作，展示成功、跳过、失败与仅重试失败项。',
    variants: [
      { id: 'mixed', label: '混合结果与重试' },
      { id: 'scope', label: '切换业务范围' },
    ],
    render: variant => (variant === 'scope' ? <BulkActionsScopeDemo /> : <BulkActionsMixedDemo />),
    code: variant => (variant === 'scope' ? BULK_ACTIONS_SCOPE_CODE : BULK_ACTIONS_MIXED_CODE),
  },
}

export default dataDemos

const DATA_GRID_INITIAL_ROWS: DataGridRow[] = [
  { id: 'q1-rd', item: '研发基础设施扩容', team: '平台', budget: 120000, approved: true },
  { id: 'q1-qa', item: '兼容性真机测试', team: '质量', budget: 45000, approved: false },
  { id: 'q1-mkt', item: '春季发布会场地', team: '市场', budget: 86000, approved: true },
  { id: 'q1-ops', item: '客服工单系统席位', team: '运营', budget: 30000, approved: false },
]

const DATA_GRID_COLUMNS: DataGridColumn[] = [
  { id: 'item', header: '预算项目', width: 200, editable: true },
  {
    id: 'team',
    header: '负责团队',
    width: 110,
    editable: true,
    type: 'select',
    options: [
      { value: '平台', label: '平台' },
      { value: '质量', label: '质量' },
      { value: '市场', label: '市场' },
      { value: '运营', label: '运营' },
    ],
  },
  {
    id: 'budget',
    header: '预算（元）',
    width: 130,
    editable: true,
    type: 'number',
    validate: value => (typeof value === 'number' && value >= 0 ? undefined : '预算不能为负数'),
  },
  { id: 'approved', header: '已审批', width: 100, editable: true, type: 'boolean' },
]

function DataGridBudgetDemo() {
  const [rows, setRows] = useState<DataGridRow[]>(DATA_GRID_INITIAL_ROWS)
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <DataGrid rows={rows} columns={DATA_GRID_COLUMNS} onRowsChange={next => setRows(next)} height={260} />
    </div>
  )
}

const DATA_GRID_BUDGET_CODE = `import { useState } from 'react'
import { DataGrid, type DataGridColumn, type DataGridRow } from '@weimin96/wiui'

const initialRows: DataGridRow[] = [
  { id: 'q1-rd', item: '研发基础设施扩容', team: '平台', budget: 120000, approved: true },
  { id: 'q1-qa', item: '兼容性真机测试', team: '质量', budget: 45000, approved: false },
  { id: 'q1-mkt', item: '春季发布会场地', team: '市场', budget: 86000, approved: true },
]

const columns: DataGridColumn[] = [
  { id: 'item', header: '预算项目', width: 200, editable: true },
  {
    id: 'team',
    header: '负责团队',
    width: 110,
    editable: true,
    type: 'select',
    options: [
      { value: '平台', label: '平台' },
      { value: '质量', label: '质量' },
      { value: '市场', label: '市场' },
    ],
  },
  {
    id: 'budget',
    header: '预算（元）',
    width: 130,
    editable: true,
    type: 'number',
    validate: value => (typeof value === 'number' && value >= 0 ? undefined : '预算不能为负数'),
  },
  { id: 'approved', header: '已审批', width: 100, editable: true, type: 'boolean' },
]

export default function Example() {
  const [rows, setRows] = useState(initialRows)
  return <DataGrid rows={rows} columns={columns} onRowsChange={next => setRows(next)} height={260} />
}
`

function QueryBuilderDemo() {
  const [group, setGroup] = useState<FilterGroup>(() =>
    createFilterGroup('and', [
      { id: 'r1', field: 'category', operator: 'eq', value: 'Data', enabled: true },
    ]),
  )
  return (
    <QueryBuilder
      fields={[
        { id: 'name', label: '名称', type: 'text' },
        {
          id: 'category',
          label: '分类',
          type: 'select',
          options: [
            { value: 'Core', label: 'Core' },
            { value: 'Data', label: 'Data' },
            { value: 'AI', label: 'AI' },
          ],
        },
        { id: 'latency', label: 'P95 延迟', type: 'number' },
      ]}
      value={group}
      onChange={setGroup}
    />
  )
}
