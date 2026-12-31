import { useMemo, type ComponentPropsWithRef } from 'react'
import { cn } from './cn.js'

export type DiffLine = {
  type: 'context' | 'add' | 'remove'
  oldLine?: number
  newLine?: number
  text: string
}

export type DiffViewerProps = ComponentPropsWithRef<'div'> & {
  before: string
  after: string
  fileName?: string
  showLineNumbers?: boolean
}

/**
 * Simple LCS-based line diff so DiffViewer has zero external dependencies and deterministic output.
 */
function computeLineDiff(before: string, after: string): DiffLine[] {
  const a = before === '' ? [] : before.split('\n')
  const b = after === '' ? [] : after.split('\n')
  const m = a.length
  const n = b.length

  // Guard against huge quadratic matrices by falling back to linear head/tail diff beyond 400 lines
  if (m * n > 160000) {
    const out: DiffLine[] = []
    let i = 0
    let j = 0
    while (i < m && j < n && a[i] === b[j]) {
      out.push({ type: 'context', oldLine: i + 1, newLine: j + 1, text: a[i]! })
      i++
      j++
    }
    for (; i < m; i++) out.push({ type: 'remove', oldLine: i + 1, text: a[i]! })
    for (; j < n; j++) out.push({ type: 'add', newLine: j + 1, text: b[j]! })
    return out
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0))
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i]![j] = dp[i + 1]![j + 1]! + 1
      else dp[i]![j] = Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
    }
  }

  const result: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'context', oldLine: i + 1, newLine: j + 1, text: a[i]! })
      i++
      j++
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      result.push({ type: 'remove', oldLine: i + 1, text: a[i]! })
      i++
    } else {
      result.push({ type: 'add', newLine: j + 1, text: b[j]! })
      j++
    }
  }
  while (i < m) {
    result.push({ type: 'remove', oldLine: i + 1, text: a[i]! })
    i++
  }
  while (j < n) {
    result.push({ type: 'add', newLine: j + 1, text: b[j]! })
    j++
  }
  return result
}

export function DiffViewer({
  before,
  after,
  fileName,
  showLineNumbers = true,
  className,
  ...props
}: DiffViewerProps) {
  const lines = useMemo(() => computeLineDiff(before, after), [before, after])
  const added = useMemo(() => lines.filter(l => l.type === 'add').length, [lines])
  const removed = useMemo(() => lines.filter(l => l.type === 'remove').length, [lines])

  return (
    <div
      {...props}
      data-wii-diff-viewer=""
      className={cn('wii-diff-viewer', className)}
    >
      <div className="wii-diff-header">
        <span className="wii-diff-filename">{fileName ?? '差异对比'}</span>
        <span className="wii-diff-stats" aria-label={`新增 ${added} 行，删除 ${removed} 行`}>
          <span className="wii-diff-stat-add">+{added}</span>
          <span className="wii-diff-stat-remove">-{removed}</span>
        </span>
      </div>
      <div className="wii-diff-body" role="region" aria-label={fileName ? `${fileName} 变更内容` : '代码变更内容'}>
        {lines.map((line, index) => (
          <div key={index} className="wii-diff-line" data-diff={line.type}>
            {showLineNumbers && (
              <>
                <span className="wii-diff-ln" aria-hidden="true">{line.oldLine ?? ''}</span>
                <span className="wii-diff-ln" aria-hidden="true">{line.newLine ?? ''}</span>
              </>
            )}
            <span className="wii-diff-marker" aria-hidden="true">
              {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
            </span>
            <code className="wii-diff-code">{line.text || ' '}</code>
          </div>
        ))}
      </div>
    </div>
  )
}
