import { useMemo, useState } from 'react'
import {
  Banner,
  Button,
  DiffViewer,
  Empty,
  KeyValue,
  SearchInput,
  SegmentedControl,
} from '@weimin96/wiui'

export type ApprovalRequestStatus = 'pending' | 'approved' | 'rejected'

export type ApprovalRequestItem = {
  id: string
  title: string
  actor: string
  target: string
  risk: 'low' | 'medium' | 'high'
  status: ApprovalRequestStatus
  before: string
  after: string
}

export type ApprovalCenterProps = {
  items: ApprovalRequestItem[]
  onDecision?: (id: string, decision: 'approved' | 'rejected') => void
}

export function ApprovalCenter({ items: initialItems, onDecision }: ApprovalCenterProps) {
  const [items, setItems] = useState(initialItems)
  const [filter, setFilter] = useState<'all' | ApprovalRequestStatus>('all')
  const [query, setQuery] = useState('')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(item => {
      if (filter !== 'all' && item.status !== filter) return false
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.actor.toLowerCase().includes(q) ||
        item.target.toLowerCase().includes(q)
      )
    })
  }, [items, filter, query])

  const pendingCount = items.filter(i => i.status === 'pending').length

  const decide = (id: string, decision: 'approved' | 'rejected') => {
    setItems(prev => prev.map(i => (i.id === id ? { ...i, status: decision } : i)))
    onDecision?.(id, decision)
  }

  return (
    <section aria-label="审批中心" style={{ display: 'grid', gap: 14 }}>
      {pendingCount > 0 && (
        <Banner tone="warning" title={`待处理审批：${pendingCount} 项`}>
          高风险变更在批准前均展示完整代码差异与影响目标，宿主负责实际执行与审计落库。
        </Banner>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <SegmentedControl
          aria-label="审批状态筛选"
          value={filter}
          onValueChange={v => setFilter(v as 'all' | ApprovalRequestStatus)}
          options={[
            { value: 'all', label: `全部 (${items.length})` },
            { value: 'pending', label: `待审批 (${pendingCount})` },
            { value: 'approved', label: '已批准' },
            { value: 'rejected', label: '已拒绝' },
          ]}
        />
        <div style={{ minWidth: 220, flex: '0 1 260px' }}>
          <SearchInput value={query} onValueChange={setQuery} placeholder="搜索审批项或目标…" aria-label="搜索审批项" />
        </div>
      </div>

      {visible.length === 0 ? (
        <Empty title="暂无匹配审批" description="尝试切换状态筛选或清空搜索关键词。" />
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {visible.map(item => (
            <article
              key={item.id}
              style={{
                display: 'grid',
                gap: 10,
                padding: 14,
                border: '1px solid var(--wii-border)',
                borderRadius: 'var(--wii-radius-container, 16px)',
                background: 'var(--wii-surface)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: 15 }}>{item.title}</strong>
                <span style={{ fontSize: 12, color: 'var(--wii-muted)' }}>
                  {item.status === 'pending' ? '待审批' : item.status === 'approved' ? '已批准' : '已拒绝'}
                </span>
              </div>
              <KeyValue
                columns={2}
                items={[
                  { key: 'actor', label: '发起方', value: item.actor },
                  { key: 'target', label: '影响对象', value: item.target, mono: true },
                ]}
              />
              <DiffViewer fileName={item.target} before={item.before} after={item.after} />
              {item.status === 'pending' && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Button size="sm" variant="outline" onClick={() => decide(item.id, 'rejected')}>
                    拒绝
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => decide(item.id, 'approved')}>
                    批准执行
                  </Button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
