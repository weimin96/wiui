import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button, Input, NativeSelect } from '@weimin96/wiui'

describe('foundation field and action contracts', () => {
  it('preserves interactive semantics with the neutral tone, alignment and asChild', () => {
    const run = vi.fn()
    render(<><Button tone="neutral" variant="primary" align="start" onClick={run}>Apply</Button>
      <Button asChild align="end" tone="neutral" variant="primary"><a href="#docs">Docs</a></Button></>)
    const action = screen.getByRole('button', { name: 'Apply' })
    fireEvent.click(action)
    expect(run).toHaveBeenCalledOnce()
    expect(action).toHaveAttribute('data-tone', 'neutral')
    expect(screen.getByRole('link')).toHaveAttribute('data-align','end')
  })
  it('keeps native rows and the actual named control, not the shell, responsible for validation and form data', () => {
    render(<form aria-label="Settings"><Input name="filter" aria-label="Filter" suffix="…" invalid />
      <NativeSelect name="lang" aria-label="Language" shape="rounded" size={3} defaultValue="en">
        <option value="en">English</option><option value="zh">中文</option></NativeSelect></form>)
    const control = screen.getByRole('listbox')
    expect(control).toHaveAttribute('data-shape','rounded')
    expect(control).toHaveAttribute('size','3')
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid','true')
    fireEvent.change(control,{target:{value:'zh'}})
    expect(new FormData(screen.getByRole('form') as HTMLFormElement).get('lang')).toBe('zh')
  })
})
