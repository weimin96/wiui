import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { CodeEditor, MultiWindow, RichTextEditor, Scheduler } from '@weimin96/wiui'

describe('Stage 33: Scheduler, RichTextEditor, CodeEditor & MultiWindow', () => {
  it('Scheduler renders resource slots, detects events, and triggers callbacks', () => {
    const onSelectEvent = vi.fn()
    render(
      <Scheduler
        startHour={9}
        endHour={12}
        resources={[{ id: 'r1', label: 'Team A' }]}
        events={[{ id: 'e1', resourceId: 'r1', title: 'Standup', startHour: 9, endHour: 10 }]}
        onSelectEvent={onSelectEvent}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Standup (1h)' }))
    expect(onSelectEvent).toHaveBeenCalledWith(expect.objectContaining({ id: 'e1' }))
  })

  it('RichTextEditor applies markdown formatting and switches to Preview', () => {
    const onChange = vi.fn()
    render(<RichTextEditor defaultValue="Hello" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'B' }))
    expect(onChange).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))
    expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy()
  })

  it('CodeEditor displays line numbers, diagnostics, and indents on Tab', () => {
    const onChange = vi.fn()
    render(
      <CodeEditor
        filename="index.ts"
        value="const x = 1"
        diagnostics={[{ line: 1, severity: 'warning', message: 'Unused var' }]}
        onChange={onChange}
      />,
    )
    expect(screen.getByText('1 issue(s)')).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'index.ts' }), { key: 'Tab' })
    expect(onChange).toHaveBeenCalledWith('  const x = 1')
  })

  it('MultiWindow switches Tile/Cascade layout, minimizes, and triggers popout/close', () => {
    const onPopoutWindow = vi.fn()
    const onCloseWindow = vi.fn()
    render(
      <MultiWindow
        windows={[
          { id: 'w1', title: 'Editor', content: <div>Code body</div> },
          { id: 'w2', title: 'Console', content: <div>Logs body</div> },
        ]}
        onPopoutWindow={onPopoutWindow}
        onCloseWindow={onCloseWindow}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cascade' }))
    fireEvent.click(screen.getByLabelText('Popout Editor'))
    expect(onPopoutWindow).toHaveBeenCalledWith('w1')
    fireEvent.click(screen.getByLabelText('Minimize Console'))
    expect(screen.queryByText('Logs body')).toBeNull()
    fireEvent.click(screen.getByLabelText('Close Console'))
    expect(onCloseWindow).toHaveBeenCalledWith('w2')
  })
})
