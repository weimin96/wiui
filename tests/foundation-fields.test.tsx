import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Avatar, Button, Card, Checkbox, CopyButton, Empty, Input, NativeSelect, Progress } from '@weimin96/wiui'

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

describe('composable compact surfaces', () => {
  it('keeps card regions and native label activation without additional buttons', () => {
    const changed=vi.fn()
    render(<Card.Root variant="plain" padding="none" gap="sm">
      <Checkbox block size="sm" label={<span>Archive</span>} onCheckedChange={changed}/>
    </Card.Root>)
    expect(screen.getByRole('article')).toHaveAttribute('data-gap','sm')
    fireEvent.click(screen.getByText('Archive'))
    expect(screen.getByRole('checkbox',{name:'Archive'})).toBeChecked()
    expect(changed).toHaveBeenCalledWith(true)
  })
  it('keeps one named status and decorative visuals, including fallback sizes', () => {
    const view=render(<><Avatar sizePx={34} alt="Laptop"/><Empty title="No records" icon={<svg aria-label="Decoration"/>}/>
      <Progress label="Upload" value={45} thickness={4} radius={0}/></>)
    expect(screen.getByRole('img',{name:'Laptop'})).toHaveStyle({width:'34px',height:'34px'})
    expect(screen.getByLabelText('Decoration').parentElement).toHaveAttribute('aria-hidden','true')
    expect(screen.getByRole('status')).toHaveTextContent('No records')
    const track=screen.getByRole('progressbar',{name:'Upload'})
    expect(track).toHaveAttribute('aria-valuenow','45')
    expect(track).toHaveStyle({ height:'4px', borderRadius:'0px' })
    view.rerender(<Progress label="Upload" radius={Infinity} thickness={-1}/>)
    const indeterminate=screen.getByRole('progressbar',{name:'Upload'})
    expect(indeterminate.style.height).toBe('')
    expect(indeterminate.style.borderRadius).toBe('')
    expect(indeterminate).not.toHaveAttribute('aria-valuenow')
  })
  it('names a CSS-concealed copy label through its actual asynchronous copy outcome', async () => {
    const writer=vi.fn(async()=>{})
    render(<CopyButton value="text" label="Copy ID" copiedLabel="Copied ID" writer={writer}/>)
    fireEvent.click(screen.getByRole('button',{name:'Copy ID'}))
    expect(await screen.findByRole('button',{name:'Copied ID'})).toHaveAttribute('aria-label','Copied ID')
    expect(writer).toHaveBeenCalledOnce()
  })
})
