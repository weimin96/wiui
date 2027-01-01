import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import {
  CanvasToolbar,
  MiniChart,
  NodeEditor,
  Ruler,
  StreamingMarkdown,
  computeColumnAggregation,
  exportGridToCsv,
  parseGridCsv,
} from '@weimin96/wiui'

describe('Stage 26: Canvas Tools, MiniChart & Flagship Depth', () => {
  it('NodeEditor selects and moves nodes via keyboard', () => {
    const onSelectNode = vi.fn()
    const onMoveNode = vi.fn()
    render(
      <NodeEditor
        nodes={[
          { id: 'n1', title: 'Input', x: 20, y: 40 },
          { id: 'n2', title: 'Transform', x: 240, y: 40 },
        ]}
        edges={[{ id: 'e1', fromNode: 'n1', toNode: 'n2' }]}
        onSelectNode={onSelectNode}
        onMoveNode={onMoveNode}
      />,
    )
    const node = screen.getByRole('button', { name: 'Input' })
    fireEvent.click(node)
    expect(onSelectNode).toHaveBeenCalledWith('n1')
    fireEvent.keyDown(node, { key: 'ArrowRight' })
    expect(onMoveNode).toHaveBeenCalledWith('n1', { x: 36, y: 40 })
  })

  it('CanvasToolbar switches active tools, zoom, and snap state', () => {
    const onSelectTool = vi.fn()
    const onZoomIn = vi.fn()
    const onToggleSnap = vi.fn()
    render(
      <CanvasToolbar
        tools={[
          { id: 'select', label: 'Select' },
          { id: 'pan', label: 'Pan' },
        ]}
        activeToolId="select"
        zoomPercent={125}
        snapToGrid
        onSelectTool={onSelectTool}
        onZoomIn={onZoomIn}
        onToggleSnap={onToggleSnap}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Pan' }))
    expect(onSelectTool).toHaveBeenCalledWith('pan')
    fireEvent.click(screen.getByLabelText('Zoom in'))
    expect(onZoomIn).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Snap' }))
    expect(onToggleSnap).toHaveBeenCalledWith(false)
  })

  it('Ruler and MiniChart render calibrated ticks and interactive chart data', () => {
    render(
      <>
        <Ruler length={200} step={50} cursorPosition={80} />
        <MiniChart
          title="Latency"
          unit="ms"
          data={[
            { label: 'Mon', value: 42 },
            { label: 'Tue', value: 35 },
          ]}
        />
      </>,
    )
    expect(screen.getByRole('img', { name: 'horizontal ruler (px)' })).toBeTruthy()
    expect(screen.getByText('Latency')).toBeTruthy()
    expect(screen.getByText('2 pts')).toBeTruthy()
  })

  it('DataGrid aggregation & CSV export/import utilities work accurately', () => {
    const cols = [
      { id: 'name', header: 'Name' },
      { id: 'amount', header: 'Amount', type: 'number' as const },
    ]
    const rows = [
      { id: '1', name: 'Alpha', amount: 100 },
      { id: '2', name: 'Beta', amount: 250 },
    ]
    expect(computeColumnAggregation(rows, 'amount', 'sum')).toBe(350)
    expect(computeColumnAggregation(rows, 'amount', 'avg')).toBe(175)
    expect(computeColumnAggregation(rows, 'amount', 'max')).toBe(250)
    const csv = exportGridToCsv(rows, cols)
    expect(csv).toContain('Name,Amount')
    const parsed = parseGridCsv(csv, cols)
    expect(parsed).toHaveLength(2)
    expect(parsed[1]?.amount).toBe(250)
  })

  it('StreamingMarkdown supports custom renderBlock override', () => {
    render(
      <StreamingMarkdown
        content={'# Custom Title\n\nParagraph text'}
        renderBlock={(block, idx) =>
          block.type === 'heading' ? (
            <div key={idx} data-testid="custom-heading">
              CUSTOM: {block.text}
            </div>
          ) : undefined
        }
      />,
    )
    expect(screen.getByTestId('custom-heading').textContent).toContain('CUSTOM: Custom Title')
    expect(screen.getByText('Paragraph text')).toBeTruthy()
  })
})
