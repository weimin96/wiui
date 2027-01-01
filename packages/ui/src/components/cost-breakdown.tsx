import { useMemo, type HTMLAttributes } from 'react'
import { cn } from './cn.js'

export interface CostBreakdownItem {
  id: string
  label: string
  model?: string
  promptTokens: number
  completionTokens: number
  cachedTokens?: number
  latencyMs?: number
  costUsd: number
}

export interface CostBreakdownProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  items: CostBreakdownItem[]
  currency?: string
  totalLatencyMs?: number
}

function formatUsd(amount: number, currency: string): string {
  if (currency === 'USD') {
    return `$${amount.toFixed(amount < 0.01 && amount > 0 ? 4 : 2)}`
  }
  return `${amount.toFixed(3)} ${currency}`
}

export function CostBreakdown({
  title = 'Cost Breakdown',
  items,
  currency = 'USD',
  totalLatencyMs,
  className,
  ...rest
}: CostBreakdownProps) {
  const totals = useMemo(() => {
    let cost = 0
    let prompt = 0
    let completion = 0
    let cached = 0
    let latency = 0
    for (const item of items) {
      cost += item.costUsd
      prompt += item.promptTokens
      completion += item.completionTokens
      cached += item.cachedTokens ?? 0
      latency += item.latencyMs ?? 0
    }
    const totalTokens = prompt + completion
    const cacheRate = prompt > 0 ? Math.round((cached / prompt) * 100) : 0
    return {
      cost,
      prompt,
      completion,
      cached,
      totalTokens,
      cacheRate,
      latency: totalLatencyMs ?? latency,
    }
  }, [items, totalLatencyMs])

  return (
    <section className={cn('wii-cost-breakdown', className)} aria-label={title} {...rest}>
      <header className="wii-cost-breakdown-head">
        <strong className="wii-cost-breakdown-title">{title}</strong>
        <span className="wii-cost-breakdown-total">{formatUsd(totals.cost, currency)}</span>
      </header>
      <div className="wii-cost-breakdown-summary">
        <div className="wii-cost-breakdown-metric">
          <span className="wii-cost-breakdown-metric-label">Tokens</span>
          <strong className="wii-cost-breakdown-metric-value">{totals.totalTokens.toLocaleString()}</strong>
        </div>
        <div className="wii-cost-breakdown-metric">
          <span className="wii-cost-breakdown-metric-label">Cache Hit</span>
          <strong className="wii-cost-breakdown-metric-value">{totals.cacheRate}%</strong>
        </div>
        <div className="wii-cost-breakdown-metric">
          <span className="wii-cost-breakdown-metric-label">Latency</span>
          <strong className="wii-cost-breakdown-metric-value">{totals.latency} ms</strong>
        </div>
      </div>
      <ul className="wii-cost-breakdown-list">
        {items.length === 0 ? (
          <li className="wii-cost-breakdown-empty">No usage recorded</li>
        ) : (
          items.map(item => {
            const share = totals.cost > 0 ? Math.max(2, Math.round((item.costUsd / totals.cost) * 100)) : 0
            return (
              <li key={item.id} className="wii-cost-breakdown-row">
                <div className="wii-cost-breakdown-row-top">
                  <span className="wii-cost-breakdown-label">
                    {item.label}
                    {item.model && <span className="wii-cost-breakdown-model">{item.model}</span>}
                  </span>
                  <span className="wii-cost-breakdown-cost">{formatUsd(item.costUsd, currency)}</span>
                </div>
                <div className="wii-cost-breakdown-row-meta">
                  <span>
                    in {item.promptTokens.toLocaleString()} / out {item.completionTokens.toLocaleString()}
                    {item.cachedTokens ? ` (cached ${item.cachedTokens.toLocaleString()})` : ''}
                  </span>
                  {item.latencyMs !== undefined && <span>{item.latencyMs} ms</span>}
                </div>
                <div className="wii-cost-breakdown-bar" aria-hidden="true">
                  <div className="wii-cost-breakdown-bar-fill" style={{ width: `${share}%` }} />
                </div>
              </li>
            )
          })
        )}
      </ul>
    </section>
  )
}
