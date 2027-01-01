import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DataStudio } from '../registry/blocks/DataStudio'
import { ProfessionalWorkspace } from '../registry/blocks/ProfessionalWorkspace'
import { ChatWorkspace } from '../registry/blocks/ChatWorkspace'

describe('Stage 42 — Flagship Apps end-to-end workflows (DataStudio, ProfessionalWorkspace, ChatWorkspace)', () => {
  it('DataStudio supports TSV import, selective AI batch proposal approval, and unified batch undo', () => {
    render(<DataStudio />)

    // 1. Import a new row via TSV
    fireEvent.click(screen.getByRole('button', { name: '导入 TSV' }))
    fireEvent.change(screen.getByLabelText('粘贴 TSV 数据'), {
      target: { value: 'WII-999\tImported Feature\tAI\t5\ttrue' },
    })
    fireEvent.click(screen.getByRole('button', { name: '确认导入' }))
    expect(screen.getByText(/已导入 1 行数据/)).toBeTruthy()
    expect(screen.getByText(/显示 6 \/ 6 行/)).toBeTruthy()

    // 2. Generate AI batch proposals, uncheck the 2nd item, commit approved items
    fireEvent.click(screen.getByRole('button', { name: 'AI 批量建议' }))
    const checkboxes = screen.getAllByRole('checkbox') as HTMLInputElement[]
    expect(checkboxes.length).toBeGreaterThanOrEqual(3)
    fireEvent.click(checkboxes[1]!)
    fireEvent.click(screen.getByRole('button', { name: '提交已审批变更' }))
    expect(screen.getByText(/已提交 2 项审批变更，跳过 1 项/)).toBeTruthy()

    // 3. Undo the batch cleanly
    fireEvent.click(screen.getByRole('button', { name: '撤销批量变更' }))
    expect(screen.getByText(/已统一撤销 2 项批量变更/)).toBeTruthy()
  })

  it('ProfessionalWorkspace wires scoped CommandRegistry, DockLayout lifecycle, and versioned layout snapshot', () => {
    render(<ProfessionalWorkspace />)

    expect(screen.getByText(/作用域: workspace/)).toBeTruthy()
    expect(screen.getByText(/面板事件:/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '保存布局快照' }))
    expect(screen.getByText(/已保存布局快照 \(v1\)/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '应用 AI 建议' }))
    expect(screen.getByText(/事务历史: 1/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '撤销事务' }))
    expect(screen.getByText(/网格间距: 8px/)).toBeTruthy()
  })

  it('ChatWorkspace renders artifact preview and triggers history snapshot/restore callbacks', () => {
    const onExport = vi.fn()
    const onRestore = vi.fn()
    render(
      <ChatWorkspace
        messages={[
          {
            id: 'm1',
            sessionId: 's1',
            role: 'assistant',
            content: 'Done!',
            status: 'completed',
            lastSeq: 1,
            chunks: [],
            toolCalls: [],
            citations: [],
            approvals: [],
          },
        ]}
        onSend={() => {}}
        artifact={{ title: 'summary.ts', language: 'ts', content: 'export const ok = true' }}
        onExportHistory={onExport}
        onRestoreHistory={onRestore}
      />,
    )

    expect(screen.getByText('summary.ts')).toBeTruthy()
    expect(screen.getByText('export const ok = true')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '保存会话快照' }))
    fireEvent.click(screen.getByRole('button', { name: '恢复会话快照' }))
    expect(onExport).toHaveBeenCalledTimes(1)
    expect(onRestore).toHaveBeenCalledTimes(1)
  })
})
