import { Card, DataTable, Dock, Toolbar, type DataTableColumn } from '@weimin96/wiui'

export type DashboardMetric = {
  id: string
  label: string
  value: string
}

export type DashboardTask = {
  id: string
  title: string
  status: string
}

export type DashboardProps = {
  metrics: DashboardMetric[]
  tasks: DashboardTask[]
  onRefresh?: () => void
}

export function Dashboard({ metrics, tasks, onRefresh }: DashboardProps) {
  const columns: DataTableColumn<DashboardTask>[] = [
    { id: 'title', header: '任务', sortable: true, sortValue: r => r.title, cell: r => r.title },
    { id: 'status', header: '状态', cell: r => r.status },
  ]

  return (
    <div style={{ display: 'grid', gap: '12px' }}>
      <Toolbar.Root aria-label="仪表盘操作">
        <Toolbar.Button variant="primary" onClick={() => onRefresh?.()}>
          刷新概览
        </Toolbar.Button>
      </Toolbar.Root>
      <div style={{ display: 'grid', gap: '8px', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
        {metrics.map(m => (
          <Card.Root key={m.id}>
            <Card.Header>
              <Card.Title>{m.label}</Card.Title>
            </Card.Header>
            <Card.Content>{m.value}</Card.Content>
          </Card.Root>
        ))}
      </div>
      <div style={{ display: 'grid', gap: '12px', gridTemplateColumns: 'minmax(0, 1fr) 220px' }}>
        <DataTable rows={tasks} columns={columns} getRowKey={r => r.id} pageSize={5} />
        <Dock title="活动摘要">共 {tasks.length} 条任务</Dock>
      </div>
    </div>
  )
}
