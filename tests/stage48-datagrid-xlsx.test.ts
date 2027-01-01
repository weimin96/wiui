import { describe, expect, it } from 'vitest'
import { exportGridXLSX, parseGridXLSX, type GridXlsxColumn } from '@weimin96/wiui'

describe('Stage 48 — Zero-dependency OOXML Excel (.xlsx) import & export', () => {
  it('round-trips strings (XML/Unicode), numbers, booleans, and empty cells cleanly', () => {
    const columns: GridXlsxColumn[] = [
      { id: 'sku', header: '编号', type: 'text' },
      { id: 'name', header: 'Name & <Desc>', type: 'text' },
      { id: 'price', header: 'Price', type: 'number' },
      { id: 'active', header: 'Active', type: 'boolean' },
    ]
    const rows = [
      { sku: 'WII-1', name: 'Alpha & "Beta" <v2>', price: 19.5, active: true },
      { sku: 'WII-2', name: '中文工作台', price: 0, active: false },
      { sku: 'WII-3', name: '', price: 42, active: true },
    ]

    const bytes = exportGridXLSX(rows, columns, { sheetName: 'WiUI Data' })
    // Valid PKZIP header (PK\x03\x04)
    expect(bytes[0]).toBe(0x50)
    expect(bytes[1]).toBe(0x4b)
    expect(bytes[2]).toBe(0x03)
    expect(bytes[3]).toBe(0x04)

    const parsed = parseGridXLSX(bytes, columns)
    expect(parsed.headers).toEqual(['编号', 'Name & <Desc>', 'Price', 'Active'])
    expect(parsed.rows).toHaveLength(3)
    expect(parsed.rows[0]).toMatchObject({
      sku: 'WII-1',
      name: 'Alpha & "Beta" <v2>',
      price: 19.5,
      active: true,
    })
    expect(parsed.rows[1]).toMatchObject({
      sku: 'WII-2',
      name: '中文工作台',
      price: 0,
      active: false,
    })
    expect(parsed.rows[2]).toMatchObject({
      sku: 'WII-3',
      name: '',
      price: 42,
      active: true,
    })
  })

  it('handles spreadsheets with > 26 columns (AA, AB, ...) accurately', () => {
    const columns: GridXlsxColumn[] = Array.from({ length: 30 }, (_, i) => ({
      id: `c${i}`,
      header: `Col ${i}`,
      type: 'number',
    }))
    const row = Object.fromEntries(columns.map((c, i) => [c.id, i * 10]))
    const bytes = exportGridXLSX([row], columns)
    const parsed = parseGridXLSX(bytes, columns)

    expect(parsed.headers).toHaveLength(30)
    expect(parsed.rows[0]?.c0).toBe(0)
    expect(parsed.rows[0]?.c26).toBe(260)
    expect(parsed.rows[0]?.c29).toBe(290)
  })
})
