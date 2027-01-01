/**
 * Pure editable-grid selection, keyboard navigation, TSV clipboard, and atomic paste planning.
 * Zero React or DOM dependencies. Row and column coordinates are 0-based; GridRect bounds are inclusive.
 */

export type GridPos = { row: number; col: number }

export type GridRect = {
  rowStart: number
  rowEnd: number
  colStart: number
  colEnd: number
}

export type GridPasteErrorCode = 'empty' | 'outside' | 'readonly' | 'invalid'

function finiteInt(value: number): number {
  return Number.isFinite(value) ? Math.trunc(value) : 0
}

function nonNegativeCount(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
}

/**
 * Normalizes anchor/focus into a 0-based inclusive rect (rowStart <= rowEnd, colStart <= colEnd).
 * Non-finite coordinates fall back to 0 before ordering.
 */
export function normalizeGridRect(anchor: GridPos, focus: GridPos): GridRect {
  const ar = finiteInt(anchor.row)
  const ac = finiteInt(anchor.col)
  const fr = finiteInt(focus.row)
  const fc = finiteInt(focus.col)
  return {
    rowStart: Math.min(ar, fr),
    rowEnd: Math.max(ar, fr),
    colStart: Math.min(ac, fc),
    colEnd: Math.max(ac, fc),
  }
}

/** Returns true when (row, col) lies inside the non-null inclusive rect. */
export function containsGridRect(rect: GridRect | null, row: number, col: number): boolean {
  if (!rect || !Number.isFinite(row) || !Number.isFinite(col)) return false
  return row >= rect.rowStart && row <= rect.rowEnd && col >= rect.colStart && col <= rect.colEnd
}

/**
 * Computes the next active cell for keyboard navigation.
 * - ArrowUp/ArrowDown/ArrowLeft/ArrowRight: move by one cell (Ctrl/Cmd held jumps to the first/last row or column).
 * - Home: first column of current row; End: last column of current row.
 * - Ctrl+Home: top-left corner {0, 0}; Ctrl+End: bottom-right corner {maxRow, maxCol}.
 * - PageUp/PageDown: move by options.pageSize rows (default 10, non-finite or <= 0 falls back to 10).
 * All results are clamped to [0, max(0, rowCount - 1)] x [0, max(0, colCount - 1)].
 * Unknown keys return `current` unchanged.
 */
export function nextGridPos(
  current: GridPos,
  key: string,
  rowCount: number,
  colCount: number,
  options: { ctrlKey?: boolean; pageSize?: number } = {},
): GridPos {
  const maxRow = Math.max(0, nonNegativeCount(rowCount) - 1)
  const maxCol = Math.max(0, nonNegativeCount(colCount) - 1)
  const row = Math.min(maxRow, Math.max(0, finiteInt(current.row)))
  const col = Math.min(maxCol, Math.max(0, finiteInt(current.col)))
  const ctrl = options.ctrlKey === true
  const rawPageSize = options.pageSize ?? 10
  const pageSize = Number.isFinite(rawPageSize) && rawPageSize > 0 ? Math.floor(rawPageSize) : 10

  switch (key) {
    case 'ArrowUp':
      return { row: ctrl ? 0 : Math.max(0, row - 1), col }
    case 'ArrowDown':
      return { row: ctrl ? maxRow : Math.min(maxRow, row + 1), col }
    case 'ArrowLeft':
      return { row, col: ctrl ? 0 : Math.max(0, col - 1) }
    case 'ArrowRight':
      return { row, col: ctrl ? maxCol : Math.min(maxCol, col + 1) }
    case 'Home':
      return ctrl ? { row: 0, col: 0 } : { row, col: 0 }
    case 'End':
      return ctrl ? { row: maxRow, col: maxCol } : { row, col: maxCol }
    case 'PageUp':
      return { row: Math.max(0, row - pageSize), col }
    case 'PageDown':
      return { row: Math.min(maxRow, row + pageSize), col }
    default:
      return current
  }
}

/**
 * Parses TSV text with RFC-4180-style double-quoted fields.
 * - Quoted fields may contain tabs, CR/LF line breaks, and escaped double quotes (`""` -> `"`).
 * - Unquoted CRLF, CR, and LF are treated as row separators; line endings inside quotes are preserved verbatim.
 * - A single trailing line break does not emit an extra trailing empty row; interior empty lines are preserved.
 * - `parseGridTSV('')` returns `[]`.
 */
export function parseGridTSV(text: string): string[][] {
  if (typeof text !== 'string' || text.length === 0) return []

  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let fieldTouched = false

  const pushField = () => {
    row.push(field)
    field = ''
    fieldTouched = false
  }

  const pushRow = () => {
    pushField()
    rows.push(row)
    row = []
  }

  let i = 0
  while (i < text.length) {
    const ch = text[i]!

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i += 1
        continue
      }
      field += ch
      i += 1
      continue
    }

    if (ch === '"' && field.length === 0 && !fieldTouched) {
      inQuotes = true
      fieldTouched = true
      i += 1
      continue
    }

    if (ch === '\t') {
      pushField()
      i += 1
      continue
    }

    if (ch === '\r' || ch === '\n') {
      pushRow()
      i += ch === '\r' && text[i + 1] === '\n' ? 2 : 1
      continue
    }

    field += ch
    fieldTouched = true
    i += 1
  }

  // Flush only an unfinished record so one trailing newline never produces a phantom empty row.
  if (field.length > 0 || fieldTouched || row.length > 0) {
    pushRow()
  }

  return rows
}

/**
 * Formats rows into TSV using `\t` between fields and `\n` between rows.
 * Cells containing tab, LF, CR, or `"` are wrapped in `"` with internal `"` doubled.
 * Nullish values serialize as an empty string; other values use `String(v)`.
 */
export function formatGridTSV(rows: Array<Array<string | number | boolean | undefined>>): string {
  return rows
    .map(sourceRow =>
      sourceRow
        .map(value => {
          const str = String(value ?? '')
          return /[\t\n\r"]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
        })
        .join('\t'),
    )
    .join('\n')
}

/**
 * Builds an all-or-nothing paste plan starting at `start`.
 * - Cells outside `[0, rowCount) x [0, colCount)` are clipped away.
 * - If no cells remain after clipping: `code: 'empty'` when `matrix.length === 0`, otherwise `code: 'outside'`.
 * - If any remaining target cell is not editable (`!isEditable`): `code: 'readonly'` and nothing is written.
 * - If any target cell's `validate` returns a non-empty error message: `code: 'invalid'` with `message`.
 * - Only when every target cell is editable and valid does it return `ok: true` with all clipped cells.
 */
export function buildGridPastePlan(
  matrix: string[][],
  start: GridPos,
  rowCount: number,
  colCount: number,
  isEditable: (row: number, col: number) => boolean,
  validate: (row: number, col: number, raw: string) => string | undefined,
):
  | { ok: true; cells: Array<{ row: number; col: number; raw: string }> }
  | { ok: false; code: GridPasteErrorCode; message?: string } {
  const safeRowCount = nonNegativeCount(rowCount)
  const safeColCount = nonNegativeCount(colCount)
  const startRow = finiteInt(start.row)
  const startCol = finiteInt(start.col)
  const cells: Array<{ row: number; col: number; raw: string }> = []

  for (let i = 0; i < matrix.length; i += 1) {
    const sourceRow = matrix[i] ?? []
    const r = startRow + i
    if (r < 0 || r >= safeRowCount) continue
    for (let j = 0; j < sourceRow.length; j += 1) {
      const c = startCol + j
      if (c < 0 || c >= safeColCount) continue
      cells.push({ row: r, col: c, raw: sourceRow[j] ?? '' })
    }
  }

  if (cells.length === 0) {
    return { ok: false, code: matrix.length === 0 ? 'empty' : 'outside' }
  }

  for (const cell of cells) {
    if (!isEditable(cell.row, cell.col)) {
      return { ok: false, code: 'readonly' }
    }
  }

  for (const cell of cells) {
    const message = validate(cell.row, cell.col, cell.raw)
    if (typeof message === 'string' && message.length > 0) {
      return { ok: false, code: 'invalid', message }
    }
  }

  return { ok: true, cells }
}
