import { createRef } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { List, NativeSelect, SettingsGroup, SettingsRow, UIProvider } from '@weimin96/wiui'

it('renders native independent row actions with correct accessible name, refs, disabled state and static rows', () => {
  const choose = vi.fn()
  const separate = vi.fn()
  const buttonRef = createRef<HTMLButtonElement>()
  const itemRef = createRef<HTMLDivElement>()
  render(<UIProvider><List.Root aria-label="Tasks" density="compact" dividers orientation="horizontal">
    <List.Item selected onClick={choose} ref={buttonRef} itemRef={itemRef}
      actions={<List.Actions><button onClick={separate}>Copy</button></List.Actions>}>
      <List.Leading><svg aria-hidden="true" /></List.Leading>
      <List.Content><List.Title>Build</List.Title><List.Meta>Workspace</List.Meta><List.Meta>10:42</List.Meta></List.Content>
      <List.Trailing>Ready</List.Trailing>
    </List.Item>
    <List.Item disabled onClick={choose} actions={<button onClick={separate}>Inspect</button>}>Locked</List.Item>
    <List.Item><List.Title>Informational</List.Title></List.Item>
  </List.Root></UIProvider>)
  const list = screen.getByRole('list', { name: 'Tasks' })
  const [first, second, third] = within(list).getAllByRole('listitem')
  const primary = within(first!).getByRole('button', { name: /Build/ })
  expect(primary).toBe(buttonRef.current)
  expect(first).toBe(itemRef.current)
  expect(primary).toHaveAttribute('aria-pressed', 'true')
  expect(primary).toHaveAccessibleDescription('Workspace 10:42 Ready')
  expect(list).toHaveAttribute('data-orientation', 'horizontal')
  expect(new Set(primary.getAttribute('aria-describedby')!.split(' ')).size).toBe(3)
  expect(list.querySelector('button button')).toBeNull()
  primary.focus(); expect(primary).toHaveFocus()
  fireEvent.click(primary); expect(choose).toHaveBeenCalledTimes(1)
  fireEvent.click(within(first!).getByRole('button', { name: 'Copy' }))
  expect(separate).toHaveBeenCalledTimes(1); expect(choose).toHaveBeenCalledTimes(1)
  const blocked = within(second!).getByRole('button', { name: 'Locked' })
  expect(blocked).toBeDisabled()
  fireEvent.click(blocked); expect(choose).toHaveBeenCalledTimes(1)
  fireEvent.click(within(second!).getByRole('button', { name: 'Inspect' }))
  expect(separate).toHaveBeenCalledTimes(2)
  expect(within(third!).queryByRole('button')).toBeNull()
})

it('labels settings controls, preserves error/description IDs and disables native controls through fieldset', () => {
  const help = vi.fn()
  render(<UIProvider><SettingsGroup title="Network" description="Preferences">
    <SettingsRow label="Mode" htmlFor="mode" description="Mode note" descriptionId="mode-note" error="Mode error" errorId="mode-error"
      aria-describedby="custom-help" labelAdornment={<button onClick={help}>Help</button>} controlWidth={220}>
      <NativeSelect id="mode" aria-describedby="mode-note mode-error"><option>Auto</option></NativeSelect>
    </SettingsRow>
    <SettingsRow label="Locked" htmlFor="locked" disabled>
      <NativeSelect id="locked"><option>Policy</option></NativeSelect>
    </SettingsRow>
  </SettingsGroup></UIProvider>)
  const group = screen.getByRole('region', { name: 'Network' })
  expect(group).toBeInTheDocument()
  const mode = screen.getByRole('combobox', { name: 'Mode' })
  expect(mode).toHaveAccessibleDescription('Mode note Mode error')
  expect(mode.closest('fieldset')).toHaveAttribute('aria-describedby', 'custom-help mode-note mode-error')
  expect(mode.closest('fieldset')).toHaveAttribute('data-invalid')
  expect(screen.getByRole('button', { name: 'Help' }).closest('label')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Help' })); expect(help).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('combobox', { name: 'Locked' })).toBeDisabled()
})
