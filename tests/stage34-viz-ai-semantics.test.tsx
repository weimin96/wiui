import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import {
  ChartLegend,
  ChartTooltip,
  createComponentSemanticsRegistry,
  createWiUIEChartsTheme,
} from '@weimin96/wiui'

describe('Stage 34: Visualization Primitives, ECharts Theme & AI Component Semantics', () => {
  it('ChartLegend toggles series visibility and ChartTooltip renders formatted rows', () => {
    const onToggleSeries = vi.fn()
    render(
      <>
        <ChartLegend
          items={[
            { id: 'rev', label: 'Revenue', value: '$12k' },
            { id: 'cost', label: 'Cost', value: '$4k', hidden: true },
          ]}
          onToggleSeries={onToggleSeries}
        />
        <ChartTooltip
          title="2026-06"
          rows={[{ id: 'r1', label: 'Revenue', value: '$12,400' }]}
          footer="YoY +18%"
        />
      </>,
    )
    fireEvent.click(screen.getByRole('button', { name: /Revenue/ }))
    expect(onToggleSeries).toHaveBeenCalledWith('rev', true)
    expect(screen.getByText('$12,400')).toBeTruthy()
    expect(screen.getByText('YoY +18%')).toBeTruthy()
  })

  it('createWiUIEChartsTheme produces distinct light and dark ECharts theme palettes', () => {
    const light = createWiUIEChartsTheme('light')
    const dark = createWiUIEChartsTheme('dark')
    expect(light.color.length).toBeGreaterThanOrEqual(6)
    expect(dark.textStyle.color).not.toBe(light.textStyle.color)
  })

  it('createComponentSemanticsRegistry exposes structured state and enforces approval gates', async () => {
    const registry = createComponentSemanticsRegistry()
    let selected = ['row-1']
    const unregister = registry.register({
      instanceId: 'grid-main',
      component: 'DataGrid',
      label: 'Orders Grid',
      getState: () => ({ selectedIds: selected }),
      actions: [
        {
          id: 'delete_selected',
          label: 'Delete Selected Rows',
          requiresApproval: true,
          execute: () => {
            selected = []
            return { deleted: 1 }
          },
        },
      ],
    })

    const snap = registry.snapshot()
    expect(snap).toHaveLength(1)
    expect(snap[0]?.state).toEqual({ selectedIds: ['row-1'] })

    const blocked = await registry.invoke('grid-main', 'delete_selected')
    expect(blocked).toEqual({ ok: false, status: 'awaiting_approval' })

    const approved = await registry.invoke('grid-main', 'delete_selected', undefined, { approved: true })
    expect(approved).toEqual({ ok: true, status: 'executed', result: { deleted: 1 } })
    expect(selected).toEqual([])
    unregister()
    expect(registry.snapshot()).toHaveLength(0)
  })
})
