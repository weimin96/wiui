import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  buildGridPastePlan,
  containsGridRect,
  formatGridTSV,
  nextGridPos,
  normalizeGridRect,
  parseGridTSV,
} from '@weimin96/wiui-interaction'
import { UIProvider } from '@weimin96/wiui'
import {
  DataGrid,
  type DataGridChangeMeta,
  type DataGridColumn,
  type DataGridProps,
  type DataGridRow,
} from '../packages/ui/src/components/data-grid.js'

const cols: DataGridColumn[] = [
  { id: 'name', header: '名称', editable: true, width: 120 },
  { id: 'count', header: '数量', editable: true, type: 'number', width: 100 },
  { id: 'locked', header: '只读列', width: 100 },
  {
    id: 'flag',
    header: '开关',
    editable: true,
    type: 'boolean',
    width: 80,
  },
]

const initialRows: DataGridRow[] = Array.from({ length: 20 }, (_, i) => ({
  id: `row-${i}`,
  name: `项目 ${i}`,
  count: i * 10,
  locked: `L${i}`,
  flag: i % 2 === 0,
}))

function cellAt(container: HTMLElement, row: number, col: number): HTMLElement {
  const el = container.querySelector<HTMLElement>(
    `[role="gridcell"][data-row-index="${row}"][data-col-index="${col}"]`,
  )
  expect(el, `cell (${row}, ${col}) should be rendered`).not.toBeNull()
  return el!
}

type HarnessProps = Partial<DataGridProps> & {
  initial?: DataGridRow[]
  columns?: DataGridColumn[]
  onSpy?: (next: DataGridRow[], meta: DataGridChangeMeta) => void
}

function GridHarness({ initial = initialRows, columns = cols, onSpy, ...rest }: HarnessProps) {
  const [rows, setRows] = useState<DataGridRow[]>(initial)
  return (
    <UIProvider>
      <DataGrid
        rows={rows}
        columns={columns}
        onRowsChange={(next, meta) => {
          onSpy?.(next, meta)
          setRows(next)
        }}
        {...rest}
      />
      <div data-testid="row-snapshot">{JSON.stringify(rows)}</div>
    </UIProvider>
  )
}

function snapshotRows(): DataGridRow[] {
  return JSON.parse(screen.getByTestId('row-snapshot').textContent ?? '[]') as DataGridRow[]
}

describe('grid-engine pure helpers (R65)', () => {
  it('round-trips TSV with quotes, tabs, newlines, CRLF, and Chinese', () => {
    const matrix = [
      ['中文', '含 "引号"', '含\t制表符'],
      ['第一行\n第二行', 'CRLF\r\n测试', 'plain'],
      ['尾部空格 ', '', '100%'],
    ]
    const formatted = formatGridTSV(matrix)
    expect(parseGridTSV(formatted)).toEqual(matrix)

    expect(parseGridTSV('')).toEqual([])
    expect(parseGridTSV('a\tb\n')).toEqual([['a', 'b']])
    expect(parseGridTSV('a\tb\r\n')).toEqual([['a', 'b']])
    expect(parseGridTSV('a\n\nb\n')).toEqual([['a'], [''], ['b']])
    expect(parseGridTSV('"a""b"\t"c\nd"')).toEqual([['a"b', 'c\nd']])
    expect(formatGridTSV([['x\ty'], [1, true, undefined]])).toBe('"x\ty"\n1\ttrue\t')
  })

  it('normalizes inclusive rects and checks containment', () => {
    expect(normalizeGridRect({ row: 3, col: 4 }, { row: 1, col: 2 })).toEqual({
      rowStart: 1,
      rowEnd: 3,
      colStart: 2,
      colEnd: 4,
    })
    expect(
      normalizeGridRect({ row: Number.NaN, col: Number.POSITIVE_INFINITY }, { row: 2, col: 1 }),
    ).toEqual({ rowStart: 0, rowEnd: 2, colStart: 0, colEnd: 1 })

    const rect = normalizeGridRect({ row: 1, col: 1 }, { row: 2, col: 3 })
    expect(containsGridRect(rect, 1, 1)).toBe(true)
    expect(containsGridRect(rect, 2, 3)).toBe(true)
    expect(containsGridRect(rect, 3, 3)).toBe(false)
    expect(containsGridRect(null, 1, 1)).toBe(false)
  })

  it('navigates keys with bounds, page size, Ctrl+Home/End and unknown key fallback', () => {
    expect(nextGridPos({ row: 0, col: 0 }, 'ArrowUp', 5, 5)).toEqual({ row: 0, col: 0 })
    expect(nextGridPos({ row: 4, col: 4 }, 'ArrowRight', 5, 5)).toEqual({ row: 4, col: 4 })
    expect(nextGridPos({ row: 2, col: 3 }, 'Home', 5, 5)).toEqual({ row: 2, col: 0 })
    expect(nextGridPos({ row: 2, col: 0 }, 'End', 5, 5)).toEqual({ row: 2, col: 4 })
    expect(nextGridPos({ row: 2, col: 1 }, 'Home', 5, 5, { ctrlKey: true })).toEqual({ row: 0, col: 0 })
    expect(nextGridPos({ row: 2, col: 1 }, 'End', 5, 5, { ctrlKey: true })).toEqual({ row: 4, col: 4 })
    expect(nextGridPos({ row: 1, col: 2 }, 'PageDown', 30, 5)).toEqual({ row: 11, col: 2 })
    expect(nextGridPos({ row: 25, col: 2 }, 'PageDown', 30, 5, { pageSize: 10 })).toEqual({ row: 29, col: 2 })
    expect(nextGridPos({ row: 3, col: 2 }, 'PageUp', 30, 5, { pageSize: 5 })).toEqual({ row: 0, col: 2 })
    const current = { row: 2, col: 2 }
    expect(nextGridPos(current, 'UnknownKey', 5, 5)).toBe(current)
    expect(nextGridPos({ row: 0, col: 0 }, 'ArrowDown', 0, 0)).toEqual({ row: 0, col: 0 })
  })

  it('plans paste atomically with clipping and all failure codes', () => {
    const editable = (_r: number, c: number) => c !== 1
    const validate = (_r: number, _c: number, raw: string) => (raw === 'bad' ? '宿主校验失败' : undefined)

    expect(buildGridPastePlan([], { row: 0, col: 0 }, 5, 5, () => true, () => undefined)).toEqual({
      ok: false,
      code: 'empty',
    })
    expect(
      buildGridPastePlan([['a', 'b']], { row: 0, col: 0 }, 2, 1, () => true, () => undefined),
    ).toEqual({ ok: true, cells: [{ row: 0, col: 0, raw: 'a' }] })
    expect(
      buildGridPastePlan([['a', 'b']], { row: 10, col: 10 }, 2, 2, () => true, () => undefined),
    ).toEqual({ ok: false, code: 'outside' })

    // Readonly column hit -> entire batch rejected even if other cells are editable.
    const readonlyPlan = buildGridPastePlan(
      [
        ['ok1', 'no', 'ok2'],
        ['ok3', 'no2', 'ok4'],
      ],
      { row: 0, col: 0 },
      5,
      5,
      editable,
      validate,
    )
    expect(readonlyPlan).toEqual({ ok: false, code: 'readonly' })

    // Invalid value in last cell still rejects whole batch with host message.
    const invalidPlan = buildGridPastePlan(
      [
        ['ok', 'x', 'fine'],
        ['ok', 'x', 'bad'],
      ],
      { row: 0, col: 0 },
      5,
      5,
      () => true,
      validate,
    )
    expect(invalidPlan).toEqual({ ok: false, code: 'invalid', message: '宿主校验失败' })
  })
})

describe('DataGrid component (R65)', () => {
  it('virtualizes 50,000 rows with bounded gridcell DOM count', () => {
    const bigRows = Array.from({ length: 50_000 }, (_, i) => ({
      id: `r-${i}`,
      name: `N${i}`,
      count: i,
    }))
    const bigCols: DataGridColumn[] = [
      { id: 'name', header: 'Name', editable: true },
      { id: 'count', header: 'Count', type: 'number', editable: true },
    ]
    const { container } = render(<GridHarness initial={bigRows} columns={bigCols} />)
    const grid = screen.getByRole('grid')
    expect(grid).toHaveAttribute('aria-rowcount', '50000')
    const cells = container.querySelectorAll('[role="gridcell"]')
    expect(cells.length).toBeGreaterThan(0)
    expect(cells.length).toBeLessThan(500)
  })

  it('selects by click and Shift+Arrow with matching aria-selected rectangle count', () => {
    const onSelectionChange = vi.fn()
    const { container } = render(<GridHarness onSelectionChange={onSelectionChange} />)
    const grid = screen.getByRole('grid')

    fireEvent.pointerDown(cellAt(container, 1, 0))
    expect(document.activeElement).toBe(grid)
    expect(container.querySelectorAll('[role="gridcell"][aria-selected="true"]').length).toBe(1)

    fireEvent.keyDown(grid, { key: 'ArrowDown', shiftKey: true })
    fireEvent.keyDown(grid, { key: 'ArrowDown', shiftKey: true })
    fireEvent.keyDown(grid, { key: 'ArrowRight', shiftKey: true })

    expect(container.querySelectorAll('[role="gridcell"][aria-selected="true"]').length).toBe(6)
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowStart: 1,
      rowEnd: 3,
      colStart: 0,
      colEnd: 1,
    })
    expect(screen.getByText('已选 6 个单元格')).toBeInTheDocument()

    fireEvent.keyDown(grid, { key: 'a', ctrlKey: true })
    // Only virtualized rows are mounted; every mounted cell belongs to the full-grid selection.
    const mountedCells = container.querySelectorAll('[role="gridcell"]').length
    expect(container.querySelectorAll('[role="gridcell"][aria-selected="true"]').length).toBe(mountedCells)
    expect(screen.getByText('已选 80 个单元格')).toBeInTheDocument()
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowStart: 0,
      rowEnd: 19,
      colStart: 0,
      colEnd: 3,
    })
  })

  it('commits valid edit once via onRowsChange and updates controlled rows', () => {
    const onSpy = vi.fn()
    const { container } = render(<GridHarness onSpy={onSpy} />)
    const grid = screen.getByRole('grid')

    fireEvent.pointerDown(cellAt(container, 0, 0))
    fireEvent.keyDown(grid, { key: 'F2' })
    const input = container.querySelector<HTMLInputElement>('.wii-data-grid-editor')
    expect(input).not.toBeNull()
    expect(input!.tagName).toBe('INPUT')
    expect(input!.getAttribute('aria-label')).toBe('编辑第 1 行 名称')

    fireEvent.change(input!, { target: { value: '新名字' } })
    fireEvent.keyDown(input!, { key: 'Enter' })

    expect(onSpy).toHaveBeenCalledTimes(1)
    const [nextRows, meta] = onSpy.mock.calls[0] as [DataGridRow[], DataGridChangeMeta]
    expect(meta.source).toBe('edit')
    expect(meta.cells).toEqual([
      { rowId: 'row-0', columnId: 'name', before: '项目 0', after: '新名字' },
    ])
    expect(nextRows[0]!.name).toBe('新名字')
    expect(nextRows[1]).toBe(initialRows[1])
    expect(snapshotRows()[0]!.name).toBe('新名字')
    expect(container.querySelector('.wii-data-grid-editor')).toBeNull()
  })

  it('rejects invalid number on Enter without writing, shows alert and stays editing', () => {
    const onSpy = vi.fn()
    const { container } = render(<GridHarness onSpy={onSpy} />)
    const grid = screen.getByRole('grid')

    fireEvent.pointerDown(cellAt(container, 0, 1))
    fireEvent.keyDown(grid, { key: 'Enter' })
    const input = container.querySelector<HTMLInputElement>('.wii-data-grid-editor')!
    expect(input.getAttribute('type')).toBe('number')

    fireEvent.change(input, { target: { value: 'not-a-number' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(onSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('请输入有效数字')
    const stillInput = container.querySelector<HTMLInputElement>('.wii-data-grid-editor')
    expect(stillInput).not.toBeNull()
    expect(stillInput!.getAttribute('aria-invalid')).toBe('true')
    expect(cellAt(container, 0, 1)).toHaveAttribute('data-invalid')
  })

  it('keeps editing when column validate returns an error message', () => {
    const validatingCols: DataGridColumn[] = [
      {
        id: 'name',
        header: '名称',
        editable: true,
        validate: value => (value === '禁止' ? '自定义错误：名称被占用' : undefined),
      },
    ]
    const onSpy = vi.fn()
    const { container } = render(
      <GridHarness initial={[{ id: 'r1', name: '原值' }]} columns={validatingCols} onSpy={onSpy} />,
    )
    const grid = screen.getByRole('grid')
    fireEvent.pointerDown(cellAt(container, 0, 0))
    fireEvent.keyDown(grid, { key: 'F2' })
    const input = container.querySelector<HTMLInputElement>('.wii-data-grid-editor')!
    fireEvent.change(input, { target: { value: '禁止' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(onSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('自定义错误：名称被占用')
    expect(container.querySelector('.wii-data-grid-editor')).not.toBeNull()

    // Fix draft and commit succeeds.
    fireEvent.change(input, { target: { value: '允许' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSpy).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('Escape cancels draft without calling onRowsChange and restores grid focus', () => {
    const onSpy = vi.fn()
    const { container } = render(<GridHarness onSpy={onSpy} />)
    const grid = screen.getByRole('grid')

    fireEvent.pointerDown(cellAt(container, 0, 0))
    fireEvent.keyDown(grid, { key: 'Enter' })
    const input = container.querySelector<HTMLInputElement>('.wii-data-grid-editor')!
    fireEvent.change(input, { target: { value: '草稿被丢弃' } })
    fireEvent.keyDown(input, { key: 'Escape' })

    expect(onSpy).not.toHaveBeenCalled()
    expect(snapshotRows()[0]!.name).toBe('项目 0')
    expect(container.querySelector('.wii-data-grid-editor')).toBeNull()
    expect(document.activeElement).toBe(grid)
  })

  it('applies multi-cell paste atomically once, then undoes and redoes the whole batch in one step', () => {
    const onSpy = vi.fn()
    const { container } = render(<GridHarness onSpy={onSpy} />)
    const grid = screen.getByRole('grid')
    const undoBtn = container.querySelector<HTMLButtonElement>('[data-grid-undo]')!
    const redoBtn = container.querySelector<HTMLButtonElement>('[data-grid-redo]')!

    expect(undoBtn.disabled).toBe(true)
    expect(redoBtn.disabled).toBe(true)

    fireEvent.pointerDown(cellAt(container, 0, 0))
    const tsv = '甲\t100\n乙\t200'
    fireEvent.paste(grid, {
      clipboardData: { getData: (kind: string) => (kind === 'text/plain' ? tsv : '') },
    })

    expect(onSpy).toHaveBeenCalledTimes(1)
    const [nextRows, meta] = onSpy.mock.calls[0] as [DataGridRow[], DataGridChangeMeta]
    expect(meta.source).toBe('paste')
    expect(meta.cells.length).toBe(4)
    expect(nextRows[0]!.name).toBe('甲')
    expect(nextRows[0]!.count).toBe(100)
    expect(nextRows[1]!.name).toBe('乙')
    expect(nextRows[1]!.count).toBe(200)
    expect(screen.getByRole('status')).toHaveTextContent('已粘贴 4 个单元格')
    expect(undoBtn.disabled).toBe(false)
    expect(redoBtn.disabled).toBe(true)

    // Single Ctrl+Z undoes the entire 2x2 paste.
    fireEvent.keyDown(grid, { key: 'z', ctrlKey: true })
    expect(onSpy).toHaveBeenCalledTimes(2)
    expect(snapshotRows()[0]!.name).toBe('项目 0')
    expect(snapshotRows()[0]!.count).toBe(0)
    expect(snapshotRows()[1]!.name).toBe('项目 1')
    expect(snapshotRows()[1]!.count).toBe(10)
    expect(undoBtn.disabled).toBe(true)
    expect(redoBtn.disabled).toBe(false)

    // Single Ctrl+Shift+Z redoes the entire 2x2 paste.
    fireEvent.keyDown(grid, { key: 'Z', ctrlKey: true, shiftKey: true })
    expect(onSpy).toHaveBeenCalledTimes(3)
    expect(snapshotRows()[0]!.name).toBe('甲')
    expect(snapshotRows()[0]!.count).toBe(100)
    expect(snapshotRows()[1]!.name).toBe('乙')
    expect(snapshotRows()[1]!.count).toBe(200)
    expect(redoBtn.disabled).toBe(true)
    expect(undoBtn.disabled).toBe(false)
  })

  it('rejects entire paste when matrix includes a readonly column and reports rejection status', () => {
    const onSpy = vi.fn()
    const { container } = render(<GridHarness onSpy={onSpy} />)
    const grid = screen.getByRole('grid')

    fireEvent.pointerDown(cellAt(container, 0, 0))
    // Spans col 0 (editable), col 1 (editable), col 2 (readonly).
    fireEvent.paste(grid, {
      clipboardData: { getData: () => '新1\t11\t只读1\n新2\t22\t只读2' },
    })

    expect(onSpy).not.toHaveBeenCalled()
    expect(snapshotRows()[0]!.name).toBe('项目 0')
    expect(snapshotRows()[0]!.count).toBe(0)
    expect(snapshotRows()[0]!.locked).toBe('L0')
    expect(screen.getByRole('status')).toHaveTextContent('粘贴未写入')
    expect(container.querySelector<HTMLButtonElement>('[data-grid-undo]')!.disabled).toBe(true)
  })

  it('rejects non-finite number paste and invalid boolean paste without partial writes', () => {
    const onSpy = vi.fn()
    const { container } = render(<GridHarness onSpy={onSpy} />)
    const grid = screen.getByRole('grid')

    fireEvent.pointerDown(cellAt(container, 0, 1))
    fireEvent.paste(grid, { clipboardData: { getData: () => '123\nxyz' } })
    expect(onSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('粘贴未写入')
    expect(screen.getByRole('status')).toHaveTextContent('请输入有效数字')

    fireEvent.pointerDown(cellAt(container, 0, 3))
    fireEvent.paste(grid, { clipboardData: { getData: () => 'true\nmaybe' } })
    expect(onSpy).not.toHaveBeenCalled()
    expect(snapshotRows()[0]!.flag).toBe(true)
    expect(snapshotRows()[1]!.flag).toBe(false)

    fireEvent.paste(grid, { clipboardData: { getData: () => '0\n1' } })
    expect(onSpy).toHaveBeenCalledTimes(1)
    expect(snapshotRows()[0]!.flag).toBe(false)
    expect(snapshotRows()[1]!.flag).toBe(true)
  })

  it('supports toolbar clear, undo/redo buttons, space boolean toggle, select editor and TSV copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    const selectCols: DataGridColumn[] = [
      {
        id: 'role',
        header: '角色',
        editable: true,
        type: 'select',
        options: [
          { value: 'admin', label: '管理员' },
          { value: 'user', label: '普通用户' },
        ],
      },
      { id: 'active', header: '启用', editable: true, type: 'boolean' },
    ]
    const { container } = render(
      <GridHarness
        initial={[
          { id: 'a', role: 'user', active: false },
          { id: 'b', role: 'admin', active: true },
        ]}
        columns={selectCols}
      />,
    )
    const grid = screen.getByRole('grid')

    // Boolean Space toggles once.
    fireEvent.pointerDown(cellAt(container, 0, 1))
    fireEvent.keyDown(grid, { key: ' ' })
    expect(snapshotRows()[0]!.active).toBe(true)

    // Toolbar undo/redo.
    const undoBtn = container.querySelector<HTMLButtonElement>('[data-grid-undo]')!
    const redoBtn = container.querySelector<HTMLButtonElement>('[data-grid-redo]')!
    fireEvent.click(undoBtn)
    expect(snapshotRows()[0]!.active).toBe(false)
    fireEvent.click(redoBtn)
    expect(snapshotRows()[0]!.active).toBe(true)

    // Select editor: draft changes then Enter commits and moves to next row.
    fireEvent.pointerDown(cellAt(container, 0, 0))
    fireEvent.keyDown(grid, { key: 'Enter' })
    const selectEl = container.querySelector<HTMLSelectElement>('select.wii-data-grid-editor')!
    expect(selectEl).not.toBeNull()
    fireEvent.change(selectEl, { target: { value: 'admin' } })
    fireEvent.keyDown(selectEl, { key: 'Enter' })
    expect(snapshotRows()[0]!.role).toBe('admin')

    // Copy 1x1 selection via toolbar copy button.
    fireEvent.click(container.querySelector('[data-grid-copy]')!)
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith('admin'))
    await vi.waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('已复制'))

    // Clear via toolbar clear button uses defaultValue ?? ''.
    fireEvent.pointerDown(cellAt(container, 0, 0))
    fireEvent.click(container.querySelector('[data-grid-clear]')!)
    expect(snapshotRows()[0]!.role).toBe('')
  })

  it('renders empty state with no gridcell rows when rows is empty', () => {
    const { container } = render(<GridHarness initial={[]} />)
    expect(container.querySelectorAll('[role="gridcell"]').length).toBe(0)
    expect(container.querySelector('.wii-data-grid-empty')).toHaveTextContent('暂无数据')
  })

  it('commits on Tab moving right and settles once on blur (no duplicate onRowsChange)', () => {
    const onSpy = vi.fn()
    const { container } = render(<GridHarness onSpy={onSpy} />)
    const grid = screen.getByRole('grid')

    fireEvent.pointerDown(cellAt(container, 0, 0))
    fireEvent.keyDown(grid, { key: 'F2' })
    let input = container.querySelector<HTMLInputElement>('.wii-data-grid-editor')!
    fireEvent.change(input, { target: { value: 'Tab改' } })
    fireEvent.keyDown(input, { key: 'Tab' })

    expect(onSpy).toHaveBeenCalledTimes(1)
    expect(input.isConnected).toBe(false)
    expect(cellAt(container, 0, 1)).toHaveAttribute('data-active')
    // Flush any trailing blur from unmounted editor via re-querying editor absence and active cell.
    expect(snapshotRows()[0]!.name).toBe('Tab改')

    // Blur with invalid validate draft rolls back without writing.
    fireEvent.pointerDown(cellAt(container, 0, 1))
    fireEvent.keyDown(grid, { key: 'Enter' })
    input = container.querySelector<HTMLInputElement>('.wii-data-grid-editor')!
    fireEvent.change(input, { target: { value: 'bad-num' } })
    fireEvent.blur(input)
    expect(onSpy).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.wii-data-grid-editor')).toBeNull()
    expect(snapshotRows()[0]!.count).toBe(0)
    expect(screen.getByRole('status').textContent).not.toBe('')
  })

  it('undo skips rows deleted externally and never resurrects them', () => {
    function ExternalDeleteHarness() {
      const [rows, setRows] = useState<DataGridRow[]>(initialRows)
      return (
        <UIProvider>
          <button type="button" data-testid="delete-row" onClick={() => setRows(prev => prev.filter(r => r.id !== 'row-0'))}>
            del
          </button>
          <DataGrid
            rows={rows}
            columns={cols}
            onRowsChange={next => setRows(next)}
          />
          <div data-testid="row-snapshot">{JSON.stringify(rows)}</div>
        </UIProvider>
      )
    }
    const { container } = render(<ExternalDeleteHarness />)
    const grid = screen.getByRole('grid')
    fireEvent.pointerDown(cellAt(container, 0, 0))
    fireEvent.paste(grid, { clipboardData: { getData: () => '粘贴值' } })
    expect(snapshotRows()[0]!.name).toBe('粘贴值')

    fireEvent.click(screen.getByTestId('delete-row'))
    expect(snapshotRows().some(r => r.id === 'row-0')).toBe(false)

    fireEvent.keyDown(grid, { key: 'z', ctrlKey: true })
    expect(snapshotRows().some(r => r.id === 'row-0')).toBe(false)
    expect(snapshotRows().length).toBe(initialRows.length - 1)
  })
})
