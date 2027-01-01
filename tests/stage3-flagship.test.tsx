import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createCommandRegistry } from '../packages/interaction/src/index.js'
import {
  DataGrid,
  StreamingMarkdown,
  UIProvider,
  type DataGridColumn,
  type DataGridRow,
} from '../packages/ui/src/index.js'

describe('Stage 3: DataGrid 2D column + row virtualization (P1)', () => {
  it('keeps rendered DOM gridcells bounded on a 500-column × 200-row dataset and scrolls to End', () => {
    const columns: DataGridColumn[] = Array.from({ length: 500 }, (_, i) => ({
      id: `c${i}`,
      header: `Col ${i}`,
      width: 120,
      editable: true,
    }))
    const rows: DataGridRow[] = Array.from({ length: 200 }, (_, r) => {
      const row: DataGridRow = { id: `r${r}` }
      row.c0 = `val-${r}-0`
      row.c499 = `val-${r}-499`
      return row
    })

    const { container } = render(
      <UIProvider>
        <DataGrid rows={rows} columns={columns} height={360} rowHeight={36} onRowsChange={() => {}} />
      </UIProvider>,
    )

    // Without column virtualization, ~15 visible rows × 500 cols = 7,500+ cells.
    // With 2D virtualization, rendered cells stay tightly bounded (< 450).
    const initialCells = container.querySelectorAll('[role="gridcell"]')
    expect(initialCells.length).toBeGreaterThan(0)
    expect(initialCells.length).toBeLessThan(450)

    // Press End -> jumps to last column (index 499) and renders it in DOM
    const grid = screen.getByRole('grid')
    fireEvent.keyDown(grid, { key: 'End' })
    expect(screen.getByText('val-0-499')).toBeInTheDocument()
  })
})

describe('Stage 3: StreamingMarkdown incremental block cache (P1)', () => {
  it('preserves completed block DOM identity while streaming new tokens at the tail', () => {
    const baseDoc = '# Title\n\nFirst completed paragraph.\n\n```ts\nconst x = 1\n```\n\nStreaming tail:'
    const { container, rerender } = render(
      <UIProvider>
        <StreamingMarkdown content={baseDoc} streaming />
      </UIProvider>,
    )

    const headingBefore = container.querySelector('.wii-md-heading')
    const codeBefore = container.querySelector('.wii-md-code-block')
    expect(headingBefore?.textContent).toBe('Title')
    expect(codeBefore?.textContent).toContain('const x = 1')

    rerender(
      <UIProvider>
        <StreamingMarkdown content={`${baseDoc} token-1 token-2`} streaming />
      </UIProvider>,
    )

    expect(container.querySelector('.wii-md-heading')).toBe(headingBefore)
    expect(container.querySelector('.wii-md-code-block')).toBe(codeBefore)
    expect(container.textContent).toContain('Streaming tail: token-1 token-2')
  })
})

describe('Stage 3: Unified CommandRegistry', () => {
  it('supports registration, context gating, shortcut matching, execution, and history', async () => {
    const registry = createCommandRegistry<{ hasSelection: boolean }>()
    const ran = vi.fn()

    const dispose = registry.register({
      id: 'workspace.format',
      title: 'Format Selection',
      shortcut: 'Mod+Shift+F',
      when: ctx => ctx.hasSelection,
      run: () => {
        ran()
      },
    })

    expect(registry.canExecute('workspace.format', { hasSelection: false })).toBe(false)
    expect(registry.canExecute('workspace.format', { hasSelection: true })).toBe(true)

    const noMatch = registry.matchShortcut(
      { key: 'f', metaKey: true, shiftKey: true },
      { hasSelection: false },
    )
    expect(noMatch).toBeUndefined()

    const matched = registry.matchShortcut(
      { key: 'f', metaKey: true, shiftKey: true },
      { hasSelection: true },
    )
    expect(matched?.id).toBe('workspace.format')

    const record = await registry.execute('workspace.format', { hasSelection: true })
    expect(record.status).toBe('completed')
    expect(ran).toHaveBeenCalledTimes(1)
    expect(registry.getHistory()).toHaveLength(1)

    dispose()
    expect(registry.get('workspace.format')).toBeUndefined()
  })
})
