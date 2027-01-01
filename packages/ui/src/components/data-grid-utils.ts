import { useCallback, useEffect, useRef, useState } from 'react'
import type { GridDataSource, GridDataSourceStats } from '@weimin96/wiui-interaction'
import type { DataGridColumn, DataGridRow } from './data-grid.js'

export type GridAggregationOp = 'sum' | 'avg' | 'min' | 'max' | 'count'

export function computeColumnAggregation(rows: DataGridRow[], columnId: string, op: GridAggregationOp): number {
  if (op === 'count') return rows.length
  const nums = rows
    .map(r => Number(r[columnId]))
    .filter(n => Number.isFinite(n))
  if (nums.length === 0) return 0
  if (op === 'sum') return nums.reduce((a, b) => a + b, 0)
  if (op === 'avg') return nums.reduce((a, b) => a + b, 0) / nums.length
  if (op === 'min') return Math.min(...nums)
  return Math.max(...nums)
}

export interface GridRowGroup {
  key: string
  field: string
  value: string
  count: number
  aggregates: Record<string, number>
  rows: DataGridRow[]
  children: GridRowGroup[]
}

/**
 * Groups DataGrid rows recursively by one or more fields and computes per-group numeric aggregations.
 */
export function groupGridRows(
  rows: DataGridRow[],
  groupBy: string[],
  aggregations: Record<string, GridAggregationOp> = {},
  depth = 0,
): GridRowGroup[] {
  const field = groupBy[depth]
  if (!field) return []
  const buckets = new Map<string, DataGridRow[]>()
  for (const row of rows) {
    const val = String(row[field] ?? '')
    const list = buckets.get(val) ?? []
    list.push(row)
    buckets.set(val, list)
  }
  const groups: GridRowGroup[] = []
  for (const [value, groupRows] of buckets.entries()) {
    const aggregates: Record<string, number> = {}
    for (const [colId, op] of Object.entries(aggregations)) {
      aggregates[colId] = computeColumnAggregation(groupRows, colId, op)
    }
    groups.push({
      key: `${field}:${value}`,
      field,
      value,
      count: groupRows.length,
      aggregates,
      rows: groupRows,
      children: depth + 1 < groupBy.length ? groupGridRows(groupRows, groupBy, aggregations, depth + 1) : [],
    })
  }
  return groups
}

export interface GridPivotConfig {
  rowKey: string
  colKey: string
  valueKey: string
  agg?: GridAggregationOp
}

export interface GridPivotResult {
  columns: string[]
  rows: Array<Record<string, string | number>>
}

/**
 * Transforms flat DataGrid rows into a pivot matrix keyed by rowKey x colKey.
 */
export function pivotGridRows(rows: DataGridRow[], config: GridPivotConfig): GridPivotResult {
  const agg = config.agg ?? 'sum'
  const colValues = Array.from(new Set(rows.map(r => String(r[config.colKey] ?? ''))))
  const rowBuckets = new Map<string, DataGridRow[]>()
  for (const row of rows) {
    const rk = String(row[config.rowKey] ?? '')
    const list = rowBuckets.get(rk) ?? []
    list.push(row)
    rowBuckets.set(rk, list)
  }
  const outRows: Array<Record<string, string | number>> = []
  for (const [rk, bucket] of rowBuckets.entries()) {
    const record: Record<string, string | number> = { [config.rowKey]: rk }
    for (const cv of colValues) {
      const matching = bucket.filter(r => String(r[config.colKey] ?? '') === cv)
      record[cv] = matching.length === 0 ? 0 : computeColumnAggregation(matching, config.valueKey, agg)
    }
    outRows.push(record)
  }
  return { columns: [config.rowKey, ...colValues], rows: outRows }
}

/**
 * Evaluates declarative column formulas on each row (e.g. `=SUM(a,b)`, `=AVG(a,b)`, `=a*b+c`)
 * with dependency ordering and cycle protection.
 */
export function evaluateGridFormulas(rows: DataGridRow[], formulas: Record<string, string>): DataGridRow[] {
  const targets = Object.keys(formulas)
  return rows.map(row => {
    const next: DataGridRow = { ...row }
    const visiting = new Set<string>()
    const resolved = new Set<string>()

    const evalTarget = (colId: string): number => {
      if (resolved.has(colId)) return Number(next[colId] ?? 0)
      if (visiting.has(colId)) return 0 // cycle guard
      visiting.add(colId)
      const expr = (formulas[colId] ?? '').trim()
      let result = 0
      if (expr.startsWith('=')) {
        const body = expr.slice(1).trim()
        const fnMatch = body.match(/^(SUM|AVG|MIN|MAX)\(([^)]+)\)$/i)
        if (fnMatch) {
          const op = (fnMatch[1] ?? 'SUM').toUpperCase()
          const args = (fnMatch[2] ?? '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
            .map(token => {
              if (token in formulas) return evalTarget(token)
              const n = Number(token)
              return Number.isFinite(n) ? n : Number(next[token] ?? 0)
            })
            .filter(n => Number.isFinite(n))
          if (args.length > 0) {
            if (op === 'SUM') result = args.reduce((a, b) => a + b, 0)
            else if (op === 'AVG') result = args.reduce((a, b) => a + b, 0) / args.length
            else if (op === 'MIN') result = Math.min(...args)
            else if (op === 'MAX') result = Math.max(...args)
          }
        } else {
          // Simple safe binary/linear arithmetic: replace identifiers with numbers
          const substituted = body.replace(/\b([a-zA-Z_][\w]*)\b/g, (_, ident: string) => {
            const val = ident in formulas ? evalTarget(ident) : Number(next[ident] ?? 0)
            return Number.isFinite(val) ? String(val) : '0'
          })
          if (/^[\d.\s+\-*/()]+$/.test(substituted)) {
            result = evalSafeArithmetic(substituted)
          }
        }
      }
      next[colId] = Number.isFinite(result) ? Math.round(result * 1e6) / 1e6 : 0
      visiting.delete(colId)
      resolved.add(colId)
      return Number(next[colId])
    }

    for (const colId of targets) {
      evalTarget(colId)
    }
    return next
  })
}

function evalSafeArithmetic(expr: string): number {
  const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/()]/g) ?? []
  let pos = 0
  const parseExpr = (): number => {
    let val = parseTerm()
    while (tokens[pos] === '+' || tokens[pos] === '-') {
      const op = tokens[pos++]
      const rhs = parseTerm()
      val = op === '+' ? val + rhs : val - rhs
    }
    return val
  }
  const parseTerm = (): number => {
    let val = parseFactor()
    while (tokens[pos] === '*' || tokens[pos] === '/') {
      const op = tokens[pos++]
      const rhs = parseFactor()
      val = op === '*' ? val * rhs : rhs === 0 ? 0 : val / rhs
    }
    return val
  }
  const parseFactor = (): number => {
    if (tokens[pos] === '(') {
      pos++
      const val = parseExpr()
      if (tokens[pos] === ')') pos++
      return val
    }
    return Number(tokens[pos++] ?? 0)
  }
  return parseExpr()
}

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val)
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export function exportGridToCsv(rows: DataGridRow[], columns: DataGridColumn[]): string {
  const header = columns.map(c => escapeCsvCell(c.header)).join(',')
  const body = rows.map(row => columns.map(c => escapeCsvCell(row[c.id])).join(','))
  return [header, ...body].join('\n')
}

export function parseGridCsv(csv: string, columns: DataGridColumn[]): DataGridRow[] {
  const lines = csv
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
  if (lines.length <= 1) return []
  return lines.slice(1).map((line, index) => {
    const cells = line.split(',').map(s => s.trim().replace(/^"|"$/g, '').replace(/""/g, '"'))
    const row: DataGridRow = { id: `csv-${index + 1}` }
    columns.forEach((col, cIdx) => {
      const raw = cells[cIdx] ?? ''
      row[col.id] = col.type === 'number' ? Number(raw) : col.type === 'boolean' ? raw === 'true' : raw
    })
    return row
  })
}

export type UseDataGridServerDataSourceOptions<Query = Record<string, unknown>> = {
  startRow: number
  endRow: number
  query?: Query
  enabled?: boolean
}

export type UseDataGridServerDataSourceResult<Row> = {
  rows: Row[]
  totalCount: number | undefined
  loading: boolean
  error: string | null
  stats: GridDataSourceStats
  refresh: () => void
}

/**
 * React hook binding `@weimin96/wiui-interaction`'s `GridDataSource` (block LRU cache + in-flight
 * request coalescing) to `DataGrid`, with automatic stale-response cancellation.
 */
export function useDataGridServerDataSource<
  Row extends DataGridRow = DataGridRow,
  Query = Record<string, unknown>,
>(
  dataSource: GridDataSource<Row, Query>,
  options: UseDataGridServerDataSourceOptions<Query>,
): UseDataGridServerDataSourceResult<Row> {
  const { startRow, endRow, query, enabled = true } = options
  const queryKey = query === undefined ? '' : JSON.stringify(query)
  const [rows, setRows] = useState<Row[]>([])
  const [totalCount, setTotalCount] = useState<number | undefined>(undefined)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<GridDataSourceStats>(() => dataSource.getStats())
  const [reloadTick, setReloadTick] = useState(0)
  const genRef = useRef(0)
  const queryRef = useRef(query)
  useEffect(() => {
    queryRef.current = query
  }, [query])

  const refresh = useCallback(() => {
    dataSource.invalidate(queryRef.current)
    setReloadTick(n => n + 1)
  }, [dataSource])

  useEffect(() => {
    if (!enabled) return
    const gen = ++genRef.current
    queueMicrotask(() => {
      if (genRef.current === gen) {
        setLoading(true)
        setError(null)
      }
    })
    dataSource
      .getRange(startRow, endRow, queryRef.current)
      .then(page => {
        if (genRef.current !== gen) return
        setRows(page.rows)
        setTotalCount(page.totalCount)
        setStats(dataSource.getStats())
        setLoading(false)
      })
      .catch(err => {
        if (genRef.current !== gen) return
        setError(err instanceof Error ? err.message : String(err))
        setStats(dataSource.getStats())
        setLoading(false)
      })
  }, [dataSource, startRow, endRow, queryKey, enabled, reloadTick])

  return { rows, totalCount, loading, error, stats, refresh }
}
