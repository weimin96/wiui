import { createRef, useRef, useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AlertDialog, Button, Dialog, UIProvider } from '@weimin96/wiui'

describe('dialog return-focus contract', () => {
  it('restores a controlled dialog without Trigger to a still-valid queue action after its row is removed', () => {
    function Queue() {
      const [open, setOpen] = useState(false)
      const [row, setRow] = useState(true)
      const queue = useRef<HTMLButtonElement>(null)
      return <UIProvider><Button ref={queue}>Queue filter</Button>
        {row && <Button onClick={() => setOpen(true)}>Delete row</Button>}
        <AlertDialog.Root open={open} onOpenChange={setOpen}>
          <AlertDialog.Content returnFocusRef={queue}>
            <AlertDialog.Title>Confirm</AlertDialog.Title>
            <AlertDialog.Cancel><Button>Cancel</Button></AlertDialog.Cancel>
            <Button onClick={() => { setRow(false); setOpen(false) }}>Remove</Button>
          </AlertDialog.Content>
        </AlertDialog.Root></UIProvider>
    }
    render(<Queue />)
    const original = screen.getByRole('button', { name: 'Delete row' })
    original.focus()
    fireEvent.click(original)
    const queue = screen.getByText('Queue filter').closest('button')!
    const focus = vi.spyOn(queue, 'focus')
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(original.isConnected).toBe(false)
    expect(queue).toHaveFocus()
    expect(focus).toHaveBeenCalledTimes(1)
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  })

  it('keeps focus in the open dialog on presentation changes and restores it once on unmount', () => {
    const target = createRef<HTMLButtonElement>()
    const view = (theme: 'light' | 'dark', mounted: boolean) => <UIProvider theme={theme}>
      <Button ref={target}>Session tools</Button>
      {mounted && <Dialog.Root open><Dialog.Content returnFocusRef={target}>
        <Dialog.Title>Preferences</Dialog.Title><input aria-label="Font" />
      </Dialog.Content></Dialog.Root>}
    </UIProvider>
    const ui = render(view('light', true))
    const input = screen.getByRole('textbox', { name: 'Font' })
    input.focus()
    const focus = vi.spyOn(target.current!, 'focus')
    ui.rerender(view('dark', true))
    expect(input).toHaveFocus()
    expect(focus).not.toHaveBeenCalled()
    ui.rerender(view('dark', false))
    expect(target.current).toHaveFocus()
    expect(focus).toHaveBeenCalledTimes(1)
  })

  it('does not take focus from the dialog replacing it', () => {
    const target = createRef<HTMLButtonElement>()
    function Scene({ next }: { next: boolean }) {
      return <UIProvider><Button ref={target}>Queue tools</Button>
        <Dialog.Root open={!next}><Dialog.Content returnFocusRef={target}>
          <Dialog.Title>First</Dialog.Title><Button>First action</Button>
        </Dialog.Content></Dialog.Root>
        <Dialog.Root open={next}><Dialog.Content>
          <Dialog.Title>Next</Dialog.Title><Button>Next action</Button>
        </Dialog.Content></Dialog.Root>
      </UIProvider>
    }
    const ui = render(<Scene next={false} />)
    expect(screen.getByRole('button', { name: 'First action' })).toHaveFocus()
    const focus = vi.spyOn(target.current!, 'focus')
    ui.rerender(<Scene next />)
    expect(screen.getByRole('button', { name: 'Next action' })).toHaveFocus()
    expect(focus).not.toHaveBeenCalled()
  })

  it.each(['hidden', 'disabled', 'inert', 'not-focusable'] as const)(
    'falls back to original trigger when the explicit target is %s', mode => {
      const target = createRef<HTMLElement>()
      render(<UIProvider>
        {mode === 'not-focusable' ? <span ref={target}>label</span> :
          <div inert={mode === 'inert'}><button ref={el => { target.current = el }} disabled={mode === 'disabled'} hidden={mode === 'hidden'}>unavailable</button></div>}
        <Dialog.Root><Dialog.Trigger><Button>Open</Button></Dialog.Trigger>
          <Dialog.Content returnFocusRef={target}><Dialog.Title>Details</Dialog.Title>
            <Dialog.Close><Button>Close</Button></Dialog.Close>
          </Dialog.Content></Dialog.Root>
      </UIProvider>)
      const opener = screen.getByRole('button', { name: 'Open' })
      fireEvent.click(opener)
      fireEvent.click(screen.getByRole('button', { name: 'Close' }))
      expect(opener).toHaveFocus()
    },
  )
})
