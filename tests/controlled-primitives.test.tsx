import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode, useRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Button, DataTable, Dialog, Input, Popover, Tabs, Textarea, Toast, UIProvider, type DataTableColumn } from '@weimin96/wiui'

describe('application-controlled primitives', () => {
  it('preserves explicit native ARIA states while applying actual field validation', () => {
    render(<UIProvider>
      <Input aria-label="Input valid" aria-invalid={false} aria-required={false} />
      <Input aria-label="Input spelling" aria-invalid="spelling" />
      <Input aria-label="Input required" required aria-required={false} />
      <Textarea aria-label="Draft grammar" aria-invalid="grammar" aria-required={false} />
      <Textarea aria-label="Draft invalid" invalid aria-invalid={false} />
    </UIProvider>)
    expect(screen.getByLabelText('Input valid')).toHaveAttribute('aria-invalid', 'false')
    expect(screen.getByLabelText('Input valid')).toHaveAttribute('aria-required', 'false')
    expect(screen.getByLabelText('Input spelling')).toHaveAttribute('aria-invalid', 'spelling')
    expect(screen.getByLabelText('Input spelling')).toHaveAttribute('data-invalid')
    expect(screen.getByLabelText('Input required')).toHaveAttribute('aria-required', 'true')
    expect(screen.getByLabelText('Draft grammar')).toHaveAttribute('aria-invalid', 'grammar')
    expect(screen.getByLabelText('Draft grammar')).toHaveAttribute('aria-required', 'false')
    expect(screen.getByLabelText('Draft invalid')).toHaveAttribute('aria-invalid', 'true')
  })

  it('sets explicit shape for plain and affixed inputs without changing default presets', () => {
    render(<UIProvider preset="studio">
      <Input aria-label="Plain rounded" shape="rounded" />
      <Input aria-label="Pill with action" shape="pill" suffix={<Button>Action</Button>} />
      <Input aria-label="Preset default" />
    </UIProvider>)
    expect(screen.getByLabelText('Plain rounded')).toHaveAttribute('data-shape', 'rounded')
    const affixed = screen.getByLabelText('Pill with action')
    expect(affixed.closest('[data-wii-input-shell]')).toHaveAttribute('data-shape', 'pill')
    expect(affixed).toHaveClass('wii-input-bare')
    expect(screen.getByLabelText('Preset default')).not.toHaveAttribute('data-shape')
  })

  it('focuses the explicit dialog target synchronously, isolates dynamic background and ignores outside/busy escape', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      const [busy, setBusy] = useState(false)
      return <UIProvider>
        <Dialog.Root open={open} closeOnOutsideClick={false} onOpenChange={(next) => { if (!busy) setOpen(next) }}>
          <Dialog.Trigger><Button>Open request</Button></Dialog.Trigger>
          <Dialog.Content initialFocus="[data-default-deny]:not(:disabled)">
            <Dialog.Title>Confirm request</Dialog.Title>
            <button hidden>Hidden</button>
            <fieldset disabled><button>Disabled by fieldset</button></fieldset>
            <input type="hidden" />
            <div style={{ display: 'none' }}><button>Invisible ancestor</button></div>
            <details><summary>More</summary><button>Closed detail</button></details>
            <Popover.Root>
              <Popover.Trigger><button>Open details popover</button></Popover.Trigger>
              <Popover.Content><button>Popover action</button></Popover.Content>
            </Popover.Root>
            <Button data-default-deny disabled>Unavailable refusal</Button>
            <Button data-default-deny>Refuse request</Button>
            <Button onClick={() => setBusy(value => !value)}>{busy ? 'Finish' : 'Begin'}</Button>
          </Dialog.Content>
        </Dialog.Root>
      </UIProvider>
    }

    const { container } = render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open request' })
    trigger.focus()
    fireEvent.click(trigger)
    const dialog = screen.getByRole('dialog')
    expect(screen.getByRole('button', { name: 'Refuse request' })).toHaveFocus()
    expect(container).toHaveAttribute('inert')
    expect(container).toHaveAttribute('aria-hidden', 'true')
    const backdrop = dialog.parentElement!
    fireEvent.pointerDown(backdrop)
    fireEvent.pointerUp(backdrop)
    expect(dialog).toBeInTheDocument()

    const late = document.createElement('aside')
    late.setAttribute('aria-hidden', 'false')
    late.innerHTML = '<button>Background action</button>'
    document.body.append(late)
    try {
      await waitFor(() => expect(late).toHaveAttribute('inert'))
      expect(late).toHaveAttribute('aria-hidden', 'true')
      const summary = screen.getByText('More')
      const begin = screen.getByRole('button', { name: 'Begin' })
      // Existing focus order must exclude closed details, hidden input/ancestors and disabled fieldsets.
      begin.focus()
      fireEvent.keyDown(begin, { key: 'Tab' })
      expect(summary).toHaveFocus()
      fireEvent.keyDown(summary, { key: 'Tab', shiftKey: true })
      expect(begin).toHaveFocus()

      fireEvent.click(screen.getByRole('button', { name: 'Open details popover' }))
      const popoverAction = screen.getByRole('button', { name: 'Popover action' })
      await act(async () => {})
      expect(popoverAction.closest('[inert]')).toBeNull()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(dialog).toBeInTheDocument()
      fireEvent.click(begin)
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(dialog).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(trigger).toHaveFocus()
      expect(late).not.toHaveAttribute('inert')
      expect(late).toHaveAttribute('aria-hidden', 'false')
    } finally {
      late.remove()
    }
  })

  it('restores an external opener in StrictMode and falls back from non-focusable selectors', () => {
    const external = document.createElement('button')
    external.textContent = 'External trigger'
    document.body.append(external)
    external.focus()
    try {
      const { unmount } = render(<StrictMode><UIProvider>
        <Dialog.Root defaultOpen>
          <Dialog.Content initialFocus="h2">
            <Dialog.Title>Request</Dialog.Title>
            <Button>First action</Button>
          </Dialog.Content>
        </Dialog.Root>
      </UIProvider></StrictMode>)
      expect(screen.getByRole('button', { name: 'First action' })).toHaveFocus()
      unmount()
      expect(external).toHaveFocus()
      expect(external).not.toHaveAttribute('inert')
    } finally {
      external.remove()
    }
  })

  it('keeps notification content and visibility controlled by the caller, without timers', () => {
    function Harness() {
      const [visible, setVisible] = useState(true)
      const [expanded, setExpanded] = useState(false)
      return <UIProvider>
        <Toast.Viewport placement="bottom-end">
          {visible && <Toast.Notification
            title="A sync failed"
            tooltip="Connection status"
            variant="danger"
            onDismiss={() => setVisible(false)}
            actions={<Button size="xs" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>Details</Button>}
          >{expanded && <p>Try again</p>}</Toast.Notification>}
        </Toast.Viewport>
      </UIProvider>
    }
    vi.useFakeTimers()
    try {
      render(<Harness />)
      const toast = screen.getByRole('alert')
      expect(toast).toHaveAttribute('title', 'Connection status')
      expect(toast.closest('[data-wii-toast-viewport]')).toHaveAttribute('data-placement', 'bottom-end')
      fireEvent.click(within(toast).getByRole('button', { name: 'Details' }))
      expect(within(toast).getByText('Try again')).toBeVisible()
      act(() => vi.advanceTimersByTime(60_000))
      expect(toast).toBeInTheDocument()
      fireEvent.click(within(toast).getByRole('button', { name: '关闭通知' }))
      expect(screen.queryByRole('alert')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('names the built-in close per notification and lets the owner restore focus without changing default dismissal', () => {
    const dismissed = vi.fn()
    function Harness() {
      const origin = useRef<HTMLButtonElement>(null)
      const [visible, setVisible] = useState(['sync', 'stop', 'default'])
      const [expanded, setExpanded] = useState(true)
      const close = (id: string) => {
        dismissed(id)
        setVisible(keys => keys.filter(key => key !== id))
        origin.current?.focus()
      }
      return <UIProvider>
        <Button ref={origin}>原始操作</Button>
        <Toast.Viewport>
          {visible.includes('sync') && <Toast.Notification title="同步失败" variant="danger" dismissLabel="关闭同步失败通知" onDismiss={() => close('sync')} />}
          {visible.includes('stop') && <Toast.Notification title="停止结果" dismissLabel="关闭停止结果通知"
            onDismiss={() => close('stop')}
            onKeyDown={event => {
              if (expanded && event.key === 'Escape') { event.preventDefault(); setExpanded(false) }
            }} />}
          {visible.includes('default') && <Toast.Notification title="默认提示" dismissLabel=" " onDismiss={() => close('default')} />}
          <Toast.Notification title="无关闭操作" dismissLabel="不可用关闭" />
        </Toast.Viewport>
      </UIProvider>
    }
    render(<Harness />)
    const origin = screen.getByRole('button', { name: '原始操作' })
    const sync = screen.getByRole('button', { name: '关闭同步失败通知' })
    const stop = screen.getByRole('button', { name: '关闭停止结果通知' })
    const fallback = screen.getByRole('button', { name: '关闭通知' })
    for (const button of [sync, stop, fallback]) expect(button).toHaveAttribute('data-wii-toast-dismiss', '')
    expect(screen.queryByRole('button', { name: '不可用关闭' })).toBeNull()
    expect(sync.closest('[data-wii-toast]')).not.toHaveAttribute('dismisslabel')
    fireEvent.click(sync)
    expect(dismissed).toHaveBeenLastCalledWith('sync')
    expect(screen.queryByRole('button', { name: '关闭同步失败通知' })).toBeNull()
    expect(origin).toHaveFocus()
    act(() => stop.focus())
    fireEvent.keyDown(stop, { key: 'Escape' })
    expect(dismissed).toHaveBeenCalledTimes(1)
    expect(stop).toHaveFocus()
    fireEvent.keyDown(stop, { key: 'Escape' })
    expect(dismissed).toHaveBeenLastCalledWith('stop')
    expect(origin).toHaveFocus()
    expect(fallback).toBeInTheDocument()
  })

  it('preserves tab state and form drafts only when forced-mounted, with proper inactive semantics', () => {
    render(<UIProvider><Tabs.Root defaultValue="one">
      <Tabs.List><Tabs.Trigger value="one">One</Tabs.Trigger><Tabs.Trigger value="two">Two</Tabs.Trigger></Tabs.List>
      <Tabs.Content value="one" forceMount><input aria-label="Draft" defaultValue="original" /></Tabs.Content>
      <Tabs.Content value="two"><input aria-label="Temporary" /></Tabs.Content>
    </Tabs.Root></UIProvider>)
    const draft = screen.getByRole('textbox', { name: 'Draft' })
    fireEvent.change(draft, { target: { value: 'edited' } })
    fireEvent.click(screen.getByRole('tab', { name: 'Two' }))
    const hiddenPanel = draft.closest('[role="tabpanel"]')!
    expect(hiddenPanel).toHaveAttribute('hidden')
    expect(hiddenPanel).toHaveAttribute('inert')
    expect(hiddenPanel).toHaveAttribute('tabindex', '-1')
    expect(hiddenPanel).toHaveAttribute('data-state', 'inactive')
    expect(screen.queryByRole('textbox', { name: 'Draft' })).toBeNull()
    fireEvent.change(screen.getByRole('textbox', { name: 'Temporary' }), { target: { value: 'temporary' } })
    fireEvent.click(screen.getByRole('tab', { name: 'One' }))
    expect(screen.getByRole('textbox', { name: 'Draft' })).toBe(draft)
    expect(draft).toHaveValue('edited')
    expect(screen.queryByLabelText('Temporary')).toBeNull()
    render(<Tabs.Root defaultValue="hidden">
      <Tabs.Content value="hidden" forceMount hidden inert aria-hidden="true">
        <span>Caller-hidden panel</span>
      </Tabs.Content>
    </Tabs.Root>)
    const explicitlyHidden = screen.getByText('Caller-hidden panel').closest('[role="tabpanel"]')!
    expect(explicitlyHidden).toHaveAttribute('hidden')
    expect(explicitlyHidden).toHaveAttribute('inert')
    expect(explicitlyHidden).toHaveAttribute('aria-hidden', 'true')
  })

  it('removes built-in select/pagination layout while preserving sortable, expanded and custom cells', () => {
    const rows = Array.from({ length: 14 }, (_, i) => ({ key: String(i), name: 'row ' + i }))
    const columns: DataTableColumn<typeof rows[number]>[] = [
      { id: 'name', header: 'Name', pinned: 'left', cell: row => row.name },
      { id: 'action', header: 'Action', cell: row => <button>Open {row.key}</button> },
    ]
    const onSelectionChange = vi.fn()
    const onPageChange = vi.fn()
    const props = {
      rows, columns, getRowKey: (row: typeof rows[number]) => row.key,
      selection: { scope: 'all' as const, selectedKeys: rows.map(row => row.key) },
      page: 2, pageSize: 3, onSelectionChange, onPageChange,
      selectable: false, pagination: false, renderExpandedRow: (row: typeof rows[number]) => row.name + ' details',
      expandedRowKeys: ['1'],
    }
    const { rerender } = render(<DataTable {...props} />)
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader')).toHaveLength(3)
    expect(table.querySelectorAll('tr[data-row-key]')).toHaveLength(14)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(screen.queryByTestId('datatable-page-info')).toBeNull()
    expect(screen.queryByTestId('datatable-selection-summary')).toBeNull()
    expect(table.querySelector('[data-selected]')).toBeNull()
    expect(table.querySelector('tr[data-expanded-for="1"] td')).toHaveAttribute('colspan', '3')
    expect(table.querySelector('th[data-pinned="left"].wii-table-expand-col')).toHaveStyle({ insetInlineStart: '0' })
    expect(onSelectionChange).not.toHaveBeenCalled()
    expect(onPageChange).not.toHaveBeenCalled()
    rerender(<DataTable {...props} showExpandControl={false} />)
    expect(within(table).getAllByRole('columnheader')).toHaveLength(2)
    expect(table.querySelector('tr[data-expanded-for="1"] td')).toHaveAttribute('colspan', '2')
    expect(table.querySelector('.wii-table-expand-btn')).toBeNull()
    expect(table.querySelector('[data-pinned="left"]')).toHaveStyle({ insetInlineStart: '0px' })
    rerender(<DataTable {...props} rows={[]} error="No response" />)
    expect(table.querySelector('.wii-table-error-cell')).toHaveAttribute('colspan', '3')
    rerender(<DataTable {...props} selectable pagination />)
    expect(within(table).getAllByRole('columnheader')).toHaveLength(4)
    expect(table.querySelectorAll('tr[data-row-key]')).toHaveLength(3)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(4)
    expect(screen.getByTestId('datatable-page-info')).toBeInTheDocument()
  })
})
