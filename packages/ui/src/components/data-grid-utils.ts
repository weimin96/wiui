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
