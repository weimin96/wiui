import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DataTable, UIProvider, type DataTableColumn } from '@weimin96/wiui'

type Row = { id: string; name: string }

const COLUMNS: DataTableColumn<Row>[] = [
  { id: 'name', header: '名称', cell: row => row.name },
]

function makeRows(count: number): Row[] {
  return Array.from({ length: count }, (_, i) => ({ id: `row-${i}`, name: `数据 ${i}` }))
}

describe('R60 DataTable virtual scroll shrink', () => {
  it('keeps the DOM bounded with non-finite viewport inputs', () => {
    const { container } = render(<DataTable rows={makeRows(1000)} columns={COLUMNS}
      getRowKey={row => row.id} pageSize={1000} virtualized
      rowHeight={NaN} maxHeight={NaN} overscan={Infinity} />)
    expect(container.querySelector('[data-row-key="row-0"]')).not.toBeNull()
    expect(container.querySelectorAll('[data-row-key]').length).toBeLessThan(20)
  })

  it('clamps stale virtual scroll when 10,000 rows refresh to 3 and recovers without jumping', async () => {
    const big = makeRows(10_000)
    const small = big.slice(0, 3)
    let rowCount = big.length
    const { container, rerender } = render(
      <UIProvider>
        <DataTable
          rows={big}
          columns={COLUMNS}
          getRowKey={row => row.id}
          pageSize={10_000}
          virtualized
          maxHeight={350}
          rowHeight={44}
          overscan={4}
        />
      </UIProvider>,
    )
    const scroll = container.querySelector<HTMLDivElement>('.wii-datatable-scroll')!
    Object.defineProperty(scroll, 'scrollHeight', {
      configurable: true,
      get: () => rowCount * 44 + 44,
    })
    Object.defineProperty(scroll, 'clientHeight', { configurable: true, value: 350 })

    scroll.scrollTop = 439_690
    fireEvent.scroll(scroll)
    expect(container.querySelector('[data-row-key="row-9999"]')).not.toBeNull()
    expect(container.querySelector('[data-spacer="top"]')).not.toBeNull()

    // Refresh with the same page and filter, but only 3 rows remain.
    rowCount = small.length
    rerender(
      <UIProvider>
        <DataTable
          rows={small}
          columns={COLUMNS}
          getRowKey={row => row.id}
          pageSize={10_000}
          virtualized
          maxHeight={350}
          rowHeight={44}
          overscan={4}
        />
      </UIProvider>,
    )

    await waitFor(() => {
      expect(container.querySelectorAll('tbody tr[data-row-key]')).toHaveLength(3)
      expect(container.querySelector('[data-row-key="row-0"]')).not.toBeNull()
      expect(container.querySelector('[data-spacer="top"]')).toBeNull()
      expect(scroll.scrollTop).toBe(0)
    })
    expect(screen.getByText('数据 2')).toBeInTheDocument()

    // Empty refresh shows the empty state and clears the scroll offset.
    rowCount = 0
    scroll.scrollTop = 300
    rerender(
      <UIProvider>
        <DataTable
          rows={[]}
          columns={COLUMNS}
          getRowKey={row => row.id}
          pageSize={10_000}
          virtualized
          maxHeight={350}
          rowHeight={44}
          overscan={4}
        />
      </UIProvider>,
    )
    await waitFor(() => expect(scroll.scrollTop).toBe(0))
    expect(screen.getByText('没有匹配的数据')).toBeInTheDocument()

    // Growing again starts from the clamped top, not the pre-shrink 439,690px.
    rowCount = 10_000
    rerender(
      <UIProvider>
        <DataTable
          rows={big}
          columns={COLUMNS}
          getRowKey={row => row.id}
          pageSize={10_000}
          virtualized
          maxHeight={350}
          rowHeight={44}
          overscan={4}
        />
      </UIProvider>,
    )
    await waitFor(() => expect(container.querySelector('[data-row-key="row-0"]')).not.toBeNull())
    expect(container.querySelector('[data-row-key="row-9999"]')).toBeNull()
  })
})

describe('R60 DataTable direct clear recovery', () => {
  it('does not restore a stale bottom offset after 10,000 rows become empty and grow again', async () => {
    const big = makeRows(10_000)
    let rowCount = big.length
    const { container, rerender } = render(
      <UIProvider>
        <DataTable
          rows={big}
          columns={COLUMNS}
          getRowKey={row => row.id}
          pageSize={10_000}
          virtualized
          maxHeight={350}
          rowHeight={44}
          overscan={4}
        />
      </UIProvider>,
    )
    const scroll = container.querySelector<HTMLDivElement>('.wii-datatable-scroll')!
    Object.defineProperty(scroll, 'scrollHeight', { configurable: true, get: () => rowCount * 44 + 44 })
    Object.defineProperty(scroll, 'clientHeight', { configurable: true, value: 350 })
    scroll.scrollTop = 439_690
    fireEvent.scroll(scroll)
    expect(container.querySelector('[data-row-key="row-9999"]')).not.toBeNull()

    rowCount = 0
    rerender(
      <UIProvider>
        <DataTable
          rows={[]}
          columns={COLUMNS}
          getRowKey={row => row.id}
          pageSize={10_000}
          virtualized
          maxHeight={350}
          rowHeight={44}
          overscan={4}
        />
      </UIProvider>,
    )
    await waitFor(() => expect(container.querySelector('[data-row-key]')).toBeNull())
    expect(screen.getByText('没有匹配的数据')).toBeInTheDocument()
    expect(scroll.scrollTop).toBe(0)

    rowCount = big.length
    rerender(
      <UIProvider>
        <DataTable
          rows={big}
          columns={COLUMNS}
          getRowKey={row => row.id}
          pageSize={10_000}
          virtualized
          maxHeight={350}
          rowHeight={44}
          overscan={4}
        />
      </UIProvider>,
    )
    expect(container.querySelector('[data-row-key="row-0"]')).not.toBeNull()
    expect(container.querySelector('[data-row-key="row-9999"]')).toBeNull()
  })
})
