import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ExecutionPlan, MessageBranch, PropertyGrid, ShortcutRecorder, UIProvider } from '@weimin96/wiui'

describe('R43: Workbench & AI Flagship Components', () => {
  it('PropertyGrid renders grouped editors, mixed badge, search filtering, and reset callback', () => {
    const onChange = vi.fn()
    const onReset = vi.fn()
    render(
      <UIProvider>
        <PropertyGrid
          fields={[
            { id: 'name', group: '基础', label: '名称', type: 'text', value: '图层 A', defaultValue: '默认' },
            { id: 'opacity', group: '外观', label: '不透明度', type: 'number', value: 80, mixed: true },
          ]}
          onFieldChange={onChange}
          onFieldReset={onReset}
        />
      </UIProvider>,
    )

    expect(screen.getByText('多值')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重置 名称' }))
    expect(onReset).toHaveBeenCalledWith('name')

    fireEvent.change(screen.getByRole('searchbox', { name: '筛选属性' }), { target: { value: '不透明' } })
    expect(screen.queryByLabelText('名称')).not.toBeInTheDocument()
    expect(screen.getByText('不透明度')).toBeInTheDocument()
  })

  it('ShortcutRecorder captures key combos and reports conflicts', () => {
    const onChange = vi.fn()
    render(
      <UIProvider>
        <ShortcutRecorder
          defaultValue="Meta+K"
          onValueChange={onChange}
          checkConflict={k => (k === 'Ctrl+S' ? '快捷键冲突' : null)}
        />
      </UIProvider>,
    )

    const btn = screen.getByRole('button', { name: /快捷键录入/ })
    fireEvent.click(btn)
    fireEvent.keyDown(btn, { key: 's', ctrlKey: true })
    expect(screen.getByRole('alert')).toHaveTextContent('快捷键冲突')
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.keyDown(btn, { key: 'p', ctrlKey: true, shiftKey: true })
    expect(onChange).toHaveBeenCalledWith('Ctrl+Shift+P')
  })

  it('MessageBranch navigates across multiple AI response versions', () => {
    render(
      <UIProvider>
        <MessageBranch
          branches={[
            { id: '1', label: '初稿', content: '回复一' },
            { id: '2', label: '修订', content: '回复二' },
          ]}
        />
      </UIProvider>,
    )

    expect(screen.getByText('回复一')).toBeInTheDocument()
    expect(screen.getByText(/1 \/ 2/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '下一个版本' }))
    expect(screen.getByText('回复二')).toBeInTheDocument()
    expect(screen.getByText(/2 \/ 2/)).toBeInTheDocument()
  })

  it('ExecutionPlan displays progress count and triggers retry on failed step', () => {
    const onRetry = vi.fn()
    render(
      <UIProvider>
        <ExecutionPlan
          title="执行计划"
          steps={[
            { id: 'a', title: '步骤 A', status: 'completed', durationMs: 42 },
            { id: 'b', title: '步骤 B', status: 'failed', detail: '超时' },
          ]}
          onRetryStep={onRetry}
        />
      </UIProvider>,
    )

    expect(screen.getByText('1 / 2')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '重试' }))
    expect(onRetry).toHaveBeenCalledWith('b')
  })
})
