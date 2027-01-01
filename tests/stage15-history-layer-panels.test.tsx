import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  createTransactionBus,
  HistoryPanel,
  LayerPanel,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('Stage 15: HistoryPanel & LayerPanel', () => {
  it('syncs live with TransactionBus for undo/redo and source badges', () => {
    const bus = createTransactionBus()
    let val = 0
    bus.execute({ label: 'Set width', source: 'user', domain: 'canvas', apply: () => { val = 10 }, revert: () => { val = 0 } })
    bus.execute({ label: 'AI align', source: 'ai', domain: 'canvas', apply: () => { val = 20 }, revert: () => { val = 10 } })

    render(
      <UIProvider>
        <HistoryPanel title="Edit History" bus={bus} />
      </UIProvider>,
    )

    expect(screen.getByText('2 / 2')).toBeInTheDocument()
    expect(screen.getByText('AI align')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(val).toBe(10)
    expect(screen.getByText('1 / 2')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    expect(val).toBe(20)
  })

  it('filters layers, toggles visibility/lock, and selects layer items', () => {
    const onSelect = vi.fn()
    const onToggleVisible = vi.fn()
    const onToggleLocked = vi.fn()

    render(
      <UIProvider>
        <LayerPanel
          layers={[
            {
              id: 'g1',
              name: 'Map Group',
              type: 'group',
              children: [
                { id: 'l1', name: 'Roads', visible: true, locked: false, opacity: 0.85 },
                { id: 'l2', name: 'Buildings', visible: false, locked: true },
              ],
            },
          ]}
          selectedId="l1"
          onSelect={onSelect}
          onToggleVisible={onToggleVisible}
          onToggleLocked={onToggleLocked}
        />
      </UIProvider>,
    )

    fireEvent.click(screen.getByLabelText('Hide Roads'))
    expect(onToggleVisible).toHaveBeenCalledWith('l1', false)

    fireEvent.click(screen.getByLabelText('Unlock Buildings'))
    expect(onToggleLocked).toHaveBeenCalledWith('l2', false)

    fireEvent.change(screen.getByLabelText('Filter layers'), { target: { value: 'Roads' } })
    expect(screen.getByText('Roads')).toBeInTheDocument()
    expect(screen.queryByText('Buildings')).toBeNull()
  })
})
