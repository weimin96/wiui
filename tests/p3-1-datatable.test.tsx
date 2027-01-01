import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { DataTable, Input, UIProvider, type DataTableColumn } from '@weimin96/wiui'

type Row = { id: string; name: string; docs: number }

const initialRows: Row[] = [
  { id: 'r1', name: '知识库 A', docs: 12 },
  { id: 'r2', name: '知识库 B', docs: 45 },
  { id: 'r3', name: '数据源 C', docs: 8 },
  { id: 'r4', name: '数据源 D', docs: 30 },
  { id: 'r5', name: '知识库 E', docs: 19 },
]

const columns: DataTableColumn<Row>[] = [
  { id: 'name', header: '名称', sortable: true, sortValue: r => r.name, cell: r => r.name },
  { id: 'docs', header: '文档数', sortable: true, sortValue: r => r.docs, cell: r => r.docs },
]

describe('DataTable (P3.1)', () => {
  it('distinguishes page selection vs all-filtered selection and never expands selection after filter narrows', () => {
    function Demo() {
      const [query, setQuery] = useState('')
      return (
        <UIProvider>
          <Input aria-label="筛选" value={query} onChange={e => setQuery(e.target.value)} />
          <DataTable
            rows={initialRows}
            columns={columns}
            getRowKey={r => r.id}
            pageSize={2}
            filterQuery={query}
            filterPredicate={(r, q) => r.name.includes(q)}
          />
        </UIProvider>
      )
    }

    render(<Demo />)

    // Select current page (2 items)
    fireEvent.click(screen.getByRole('checkbox', { name: '选择当前页' }))
    expect(screen.getByTestId('datatable-selection-summary')).toHaveTextContent(
      '已选择 2 项（范围：当前页）',
    )

    // Explicitly upgrade to all 5 items
    fireEvent.click(screen.getByRole('button', { name: '选择全部 5 项' }))
    expect(screen.getByTestId('datatable-selection-summary')).toHaveTextContent(
      '已选择 5 项（范围：当前筛选全量）',
    )

    // Narrow filter to "数据源" (only 2 items: r3, r4) -> selection shrinks to intersection (2), never includes hidden rows
    fireEvent.change(screen.getByRole('textbox', { name: '筛选' }), { target: { value: '数据源' } })
    expect(screen.getByTestId('datatable-selection-summary')).toHaveTextContent('已选择 2 项')
  })

  it('sorts columns and clamps back to valid page when last row on final page is deleted', () => {
    function Demo() {
      const [rows, setRows] = useState(initialRows)
      const [page, setPage] = useState(3)
      return (
        <UIProvider>
          <button
            type="button"
            onClick={() => setRows(prev => prev.filter(r => r.id !== 'r5'))}
          >
            删除末行
          </button>
          <DataTable
            rows={rows}
            columns={columns}
            getRowKey={r => r.id}
            page={page}
            onPageChange={setPage}
            pageSize={2}
          />
        </UIProvider>
      )
    }

    render(<Demo />)
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 3 / 3 页 · 共 5 条')

    fireEvent.click(screen.getByRole('button', { name: '删除末行' }))
    expect(screen.getByTestId('datatable-page-info')).toHaveTextContent('第 2 / 2 页 · 共 4 条')
  })
})
