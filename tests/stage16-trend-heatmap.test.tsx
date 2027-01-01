import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Heatmap, Trend, UIProvider } from '../packages/ui/src/index.js'

describe('Stage 16: Trend & Heatmap data visualization', () => {
  it('renders Trend with inverted positive tone for latency drop and inline Sparkline', () => {
    const { container } = render(
      <UIProvider>
        <Trend label="P95" value="14ms" delta={-18} invertColors series={[20, 17, 14]} />
      </UIProvider>,
    )
    expect(container.querySelector('[data-wii-trend]')?.getAttribute('data-tone')).toBe('positive')
    expect(screen.getByText('14ms')).toBeInTheDocument()
    expect(container.querySelector('[data-wii-sparkline]')).not.toBeNull()
  })

  it('selects cells in Heatmap and renders empty state when data is empty', () => {
    const onCellSelect = vi.fn()
    const { rerender } = render(
      <UIProvider>
        <Heatmap
          title="Load"
          rows={['API', 'DB']}
          columns={['AM', 'PM']}
          values={[[10, 40], [20, 5]]}
          onCellSelect={onCellSelect}
        />
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('gridcell', { name: 'API PM: 40' }))
    expect(onCellSelect).toHaveBeenCalledWith({
      rowIndex: 0,
      colIndex: 1,
      rowLabel: 'API',
      colLabel: 'PM',
      value: 40,
    })
    expect(screen.getByRole('status')).toHaveTextContent('API / PM: 40')

    rerender(
      <UIProvider>
        <Heatmap title="Load" rows={[]} columns={[]} values={[]} emptyText="Empty matrix" />
      </UIProvider>,
    )
    expect(screen.getByText('Empty matrix')).toBeInTheDocument()
  })
})
