import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createRef } from 'react'
import { Toolbar, UIProvider, Input } from '../packages/ui/src/index.js'

const glyph = <svg viewBox="0 0 16 16" aria-hidden="true" />

describe('Toolbar composition', () => {
  it('shares action size, preserves external ref, and leaves one action tab stop', async () => {
    const user = userEvent.setup()
    const ref = createRef<HTMLDivElement>()
    const run = vi.fn()
    render(<UIProvider>
      <button>Before</button>
      <Toolbar.Root aria-label="Tools" size="md" variant="plain" ref={ref}>
        <Toolbar.Group aria-label="Actions">
          <Toolbar.Button>First</Toolbar.Button>
          <Toolbar.Button disabled>Disabled</Toolbar.Button>
          <Toolbar.IconButton aria-label="Refresh" tooltip="Refresh" onClick={run}>{glyph}</Toolbar.IconButton>
          <Toolbar.Button loading>Loading</Toolbar.Button>
          <Toolbar.Button size="xs">Last</Toolbar.Button>
        </Toolbar.Group>
        <Toolbar.Spacer />
        <Toolbar.Group align="end" navigation="native">
          <Input aria-label="Filter" />
          <button>Filter options</button>
        </Toolbar.Group>
      </Toolbar.Root>
      <button>After</button>
    </UIProvider>)
    const root = screen.getByRole('toolbar')
    const first = screen.getByRole('button', { name: 'First' })
    const refresh = screen.getByRole('button', { name: 'Refresh' })
    const last = screen.getByRole('button', { name: 'Last' })
    const input = screen.getByRole('textbox', { name: 'Filter' })
    expect(root).toBe(ref.current)
    expect(root).toHaveAttribute('data-variant', 'plain')
    expect(first).toHaveAttribute('data-size', 'md')
    expect(refresh).toHaveAttribute('data-size', 'md')
    expect(last).toHaveAttribute('data-size', 'xs')
    expect(first.tabIndex).toBe(0)
    expect(refresh.tabIndex).toBe(-1)
    expect(last.tabIndex).toBe(-1)
    screen.getByRole('button', { name: 'Before' }).focus()
    await user.tab()
    expect(first).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(refresh).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(run).toHaveBeenCalledOnce()
    await user.keyboard('{End}')
    expect(last).toHaveFocus()
    await user.tab()
    expect(input).toHaveFocus()
    await user.type(input, 'abc')
    await user.keyboard('{Home}')
    await user.keyboard('{ArrowRight}')
    expect(input).toHaveFocus()
    expect(input).toHaveValue('abc')
    await user.tab()
    const native = screen.getByRole('button', { name: 'Filter options' })
    expect(native).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(native).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus()
  })

  it('navigates RTL, skips hidden/disabled controls, and restores focus when the active action disappears', async () => {
    const fixture = (show: boolean, disabled = false) => <UIProvider dir="rtl">
      <Toolbar.Root aria-label="Tools" style={{ direction: 'rtl' }}>
        <Toolbar.Button>A</Toolbar.Button>
        {show && <Toolbar.Button disabled={disabled}>B</Toolbar.Button>}
        <Toolbar.Button hidden>C</Toolbar.Button>
        <Toolbar.Button aria-disabled="true">D</Toolbar.Button>
        <Toolbar.Button>E</Toolbar.Button>
      </Toolbar.Root>
      <button>Outside</button>
    </UIProvider>
    const { rerender } = render(fixture(true))
    const a = screen.getByRole('button', { name: 'A' })
    a.focus()
    fireEvent.keyDown(a, { key: 'ArrowLeft' })
    const b = screen.getByRole('button', { name: 'B' })
    expect(b).toHaveFocus()
    fireEvent.keyDown(b, { key: 'ArrowRight' })
    expect(a).toHaveFocus()
    fireEvent.keyDown(a, { key: 'End' })
    expect(screen.getByRole('button', { name: 'E' })).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('button', { name: 'E' }), { key: 'ArrowRight' })
    expect(b).toHaveFocus()
    rerender(fixture(false))
    await waitFor(() => expect(a).toHaveFocus())
    rerender(fixture(true))
    screen.getByRole('button', { name: 'Outside' }).focus()
    rerender(fixture(false))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus())
  })
})
