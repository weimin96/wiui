import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ContextInspector, CostBreakdown, MiniMap } from '@weimin96/wiui'

describe('Stage 21: ContextInspector, CostBreakdown & MiniMap', () => {
  it('ContextInspector filters by kind, tracks active token budget, and toggles/removes items', () => {
    const onToggleInclude = vi.fn()
    const onRemoveItem = vi.fn()
    render(
      <ContextInspector
        tokenLimit={10000}
        items={[
          { id: '1', label: 'data-grid.tsx', kind: 'file', tokens: 3200, included: true },
          { id: '2', label: 'Design Guidelines', kind: 'memory', tokens: 1800, included: true, pinned: true },
          { id: '3', label: 'search_docs', kind: 'tool', tokens: 900, included: false },
        ]}
        onToggleInclude={onToggleInclude}
        onRemoveItem={onRemoveItem}
      />,
    )

    expect(screen.getByText(/2\/3 active/)).toBeTruthy()
    expect(screen.getByText(/5,000 \/ 10,000 tok/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'file' }))
    expect(screen.getByText('data-grid.tsx')).toBeTruthy()
    expect(screen.queryByText('Design Guidelines')).toBeNull()

    fireEvent.click(screen.getByLabelText('Include data-grid.tsx'))
    expect(onToggleInclude).toHaveBeenCalledWith('1', false)

    fireEvent.click(screen.getByLabelText('Remove data-grid.tsx'))
    expect(onRemoveItem).toHaveBeenCalledWith('1')
  })

  it('CostBreakdown aggregates tokens, cache hit rate, latency, and USD cost', () => {
    render(
      <CostBreakdown
        items={[
          { id: 's1', label: 'Plan', model: 'wii-pro', promptTokens: 2000, completionTokens: 500, cachedTokens: 1000, latencyMs: 320, costUsd: 0.015 },
          { id: 's2', label: 'Synthesize', model: 'wii-flash', promptTokens: 1000, completionTokens: 500, cachedTokens: 500, latencyMs: 180, costUsd: 0.005 },
        ]}
      />,
    )

    expect(screen.getByText('$0.02')).toBeTruthy()
    expect(screen.getByText('4,000')).toBeTruthy()
    expect(screen.getByText('50%')).toBeTruthy()
    expect(screen.getByText('500 ms')).toBeTruthy()
    expect(screen.getByText('Plan')).toBeTruthy()
    expect(screen.getByText('Synthesize')).toBeTruthy()
  })

  it('MiniMap renders nodes + viewport rect and emits centered viewport on click', () => {
    const onViewportChange = vi.fn()
    render(
      <MiniMap
        bounds={{ x: 0, y: 0, width: 1000, height: 500 }}
        viewport={{ x: 0, y: 0, width: 200, height: 100 }}
        nodes={[
          { id: 'n1', x: 50, y: 50, width: 160, height: 80, tone: 'primary', selected: true },
          { id: 'n2', x: 400, y: 200, width: 180, height: 90 },
        ]}
        onViewportChange={onViewportChange}
      />,
    )

    const svg = screen.getByRole('img', { name: 'Workspace MiniMap' })
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 220,
      bottom: 140,
      width: 220,
      height: 140,
      toJSON: () => ({}),
    })

    fireEvent.click(svg, { clientX: 110, clientY: 70 })
    expect(onViewportChange).toHaveBeenCalledWith({
      x: 400,
      y: 200,
      width: 200,
      height: 100,
    })
  })
})
