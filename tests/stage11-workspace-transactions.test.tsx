import { createRef } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createTransactionBus,
  DockLayout,
  UIProvider,
  type DockLayoutHandle,
} from '../packages/ui/src/index.js'
import { ProfessionalWorkspace } from '../registry/blocks/ProfessionalWorkspace.js'

describe('Stage 11: Unified TransactionBus (human + AI undo/redo)', () => {
  it('applies, undoes, and redoes mixed user and AI transactions in order', () => {
    const bus = createTransactionBus()
    let value = 8

    bus.execute({
      label: 'User set grid to 12',
      source: 'user',
      domain: 'inspector',
      apply: () => { value = 12 },
      revert: () => { value = 8 },
    })
    bus.execute({
      label: 'AI set grid to 16',
      source: 'ai',
      domain: 'inspector',
      apply: () => { value = 16 },
      revert: () => { value = 12 },
    })

    expect(value).toBe(16)
    expect(bus.canUndo()).toBe(true)
    expect(bus.canRedo()).toBe(false)

    const undoneAi = bus.undo()
    expect(undoneAi?.source).toBe('ai')
    expect(value).toBe(12)

    const undoneUser = bus.undo()
    expect(undoneUser?.source).toBe('user')
    expect(value).toBe(8)
    expect(bus.canUndo()).toBe(false)

    bus.redo()
    expect(value).toBe(12)
  })
})

describe('Stage 11: DockLayout layout undo/redo history', () => {
  it('undoes and redoes floating/docking layout mutations via ref handle', () => {
    const ref = createRef<DockLayoutHandle>()
    render(
      <UIProvider>
        <DockLayout
          ref={ref}
          panels={[
            { id: 'editor', title: 'Editor', content: <div>Editor Body</div> },
            { id: 'props', title: 'Props', content: <div>Props Body</div> },
          ]}
        />
      </UIProvider>,
    )

    expect(ref.current?.canUndoLayout()).toBe(false)

    act(() => {
      ref.current?.floatPanel('props')
    })
    expect(ref.current?.canUndoLayout()).toBe(true)

    act(() => {
      expect(ref.current?.undoLayout()).toBe(true)
    })
    expect(ref.current?.canRedoLayout()).toBe(true)

    act(() => {
      expect(ref.current?.redoLayout()).toBe(true)
    })
    expect(ref.current?.canUndoLayout()).toBe(true)
  })
})

describe('Stage 11: ProfessionalWorkspace flagship block', () => {
  it('applies AI suggestion and undoes/redoes it via the unified transaction toolbar', () => {
    render(
      <UIProvider>
        <ProfessionalWorkspace workspaceName="Pro Studio" />
      </UIProvider>,
    )

    expect(screen.getByText(/网格间距: 8px/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '应用 AI 建议' }))
    expect(screen.getByText(/网格间距: 16px/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '撤销事务' }))
    expect(screen.getByText(/网格间距: 8px/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '重做事务' }))
    expect(screen.getByText(/网格间距: 16px/)).toBeInTheDocument()
  })
})
