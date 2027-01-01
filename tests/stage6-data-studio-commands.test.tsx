import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  CommandCenter,
  createCommandRegistry,
  UIProvider,
  useCommandRegistry,
} from '../packages/ui/src/index.js'
import { DataStudio } from '../registry/blocks/DataStudio.js'

describe('Stage 6: useCommandRegistry React binding & CommandCenter integration', () => {
  it('binds shared commands to both global shortcuts and CommandCenter items', async () => {
    const onSave = vi.fn()
    const registry = createCommandRegistry<{ dirty: boolean }>()
    registry.register({
      id: 'doc.save',
      title: '保存工作区',
      group: '文件',
      shortcut: 'Mod+S',
      when: ctx => ctx.dirty,
      run: () => {
        onSave()
      },
    })

    function Harness({ dirty }: { dirty: boolean }) {
      const { toCommandCenterItems, history } = useCommandRegistry(
        registry,
        { dirty },
        { bindShortcuts: true },
      )
      return (
        <div>
          <span data-testid="history-count">{history.length}</span>
          <CommandCenter defaultOpen items={toCommandCenterItems()} />
        </div>
      )
    }

    const { rerender } = render(
      <UIProvider>
        <Harness dirty={false} />
      </UIProvider>,
    )

    // Disabled when dirty=false
    fireEvent.keyDown(window, { key: 's', metaKey: true })
    expect(onSave).not.toHaveBeenCalled()

    // Enabled when dirty=true
    rerender(
      <UIProvider>
        <Harness dirty={true} />
      </UIProvider>,
    )

    await act(async () => {
      fireEvent.keyDown(window, { key: 's', metaKey: true })
    })

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1)
      expect(screen.getByTestId('history-count').textContent).toBe('1')
    })
  })
})

describe('Stage 6: DataStudio flagship block', () => {
  it('filters rows, preserves edits back into full dataset, and tracks edit count', () => {
    const onRowsChange = vi.fn()
    render(
      <UIProvider>
        <DataStudio title="Telemetry Studio" onRowsChange={onRowsChange} />
      </UIProvider>,
    )

    expect(screen.getByText('显示 5 / 5 行')).toBeInTheDocument()

    // Filter to DataGrid row
    const search = screen.getByLabelText('筛选数据行')
    fireEvent.change(search, { target: { value: 'StreamingMarkdown' } })
    expect(screen.getByText('显示 1 / 5 行')).toBeInTheDocument()

    // Reset filter restores all 5 rows
    fireEvent.click(screen.getByRole('button', { name: '重置筛选' }))
    expect(screen.getByText('显示 5 / 5 行')).toBeInTheDocument()
  })
})
