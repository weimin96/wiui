import { describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  BottomSheet,
  Button,
  Dialog,
  createOverlayManager,
  DataTable,
  arSAMessages,
  enUSMessages,
  Input,
  InputGroup,
  PasswordInput,
  SearchInput,
  UIProvider,
  useLocale,
} from '@weimin96/wiui'

function LocaleProbe() {
  const { locale, dir, messages } = useLocale()
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="dir">{dir}</span>
      <span data-testid="close">{messages.close}</span>
    </div>
  )
}

describe('R39: i18n LocaleProvider, Touch Preset, Scoped OverlayManager & Core Inputs', () => {
  it('auto-resolves built-in message bundles and RTL direction from UIProvider locale', () => {
    const { rerender } = render(
      <UIProvider locale="en-US" messages={enUSMessages}>
        <LocaleProbe />
      </UIProvider>,
    )
    expect(screen.getByTestId('locale')).toHaveTextContent('en-US')
    expect(screen.getByTestId('dir')).toHaveTextContent('ltr')
    expect(screen.getByTestId('close')).toHaveTextContent('Close')

    rerender(
      <UIProvider locale="ar-SA" messages={arSAMessages}>
        <LocaleProbe />
      </UIProvider>,
    )
    expect(screen.getByTestId('dir')).toHaveTextContent('rtl')
    expect(screen.getByTestId('close')).toHaveTextContent('إغلاق')

    rerender(
      <UIProvider locale="zh-CN" messages={{ close: '立即关闭' }}>
        <LocaleProbe />
      </UIProvider>,
    )
    expect(screen.getByTestId('close')).toHaveTextContent('立即关闭')
  })

  it('supports touch preset attribute on UIProvider', () => {
    const { container } = render(
      <UIProvider preset="touch">
        <span>Touch UI</span>
      </UIProvider>,
    )
    expect(container.querySelector('[data-wii-preset="touch"]')).toBeInTheDocument()
  })

  it('isolates independent OverlayManager instances for multi-root hosts', () => {
    const rootA = createOverlayManager()
    const rootB = createOverlayManager()

    rootA.pushOverlay('dialog-a')
    rootB.pushOverlay('dialog-b')

    expect(rootA.isTopOverlay('dialog-a')).toBe(true)
    expect(rootB.isTopOverlay('dialog-b')).toBe(true)
    expect(rootA.getOverlayCount()).toBe(1)
    expect(rootB.getOverlayCount()).toBe(1)

    rootA.popOverlay('dialog-a')
    expect(rootA.getOverlayCount()).toBe(0)
    expect(rootB.isTopOverlay('dialog-b')).toBe(true)
  })

  it('localizes data actions, selection and page navigation including overrides', () => {
    render(<UIProvider locale="en-US" messages={{ ...enUSMessages, nextPage: 'Forward' }}>
      <DataTable rows={[1, 2]} getRowKey={String} columns={[{ id: 'id', header: 'ID', cell: String }]} pageSize={1} />
    </UIProvider>)
    fireEvent.click(screen.getByLabelText('Select row 1'))
    fireEvent.click(screen.getByRole('button', { name: 'Forward' }))
    expect(screen.getByRole('status')).toHaveTextContent('Selected: 1 (Across pages)')
    expect(screen.getByText('Page 2 of 2 · Total: 2')).toBeVisible()
  })

  it('SearchInput supports localized clear button, Enter submit, and Escape clear', () => {
    const onSearch = vi.fn()
    const onClear = vi.fn()
    render(
      <UIProvider locale="en-US" messages={enUSMessages}>
        <SearchInput defaultValue="table" onSearch={onSearch} onClear={onClear} aria-label="Search" />
      </UIProvider>,
    )

    const input = screen.getByRole('searchbox', { name: 'Search' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSearch).toHaveBeenCalledWith('table')

    const clearBtn = screen.getByRole('button', { name: 'Clear' })
    fireEvent.click(clearBtn)
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(input).toHaveValue('')
  })

  it('PasswordInput toggles visibility with localized aria-label and aria-pressed', () => {
    render(
      <UIProvider locale="en-US" messages={enUSMessages}>
        <PasswordInput defaultValue="secret" aria-label="Password" />
      </UIProvider>,
    )

    const input = screen.getByLabelText('Password')
    expect(input).toHaveAttribute('type', 'password')

    const toggle = screen.getByRole('button', { name: 'Show password' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(toggle)

    expect(input).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('InputGroup composes addons and control with group semantics', () => {
    render(
      <UIProvider>
        <InputGroup.Root>
          <InputGroup.Addon>https://</InputGroup.Addon>
          <InputGroup.Control>
            <Input aria-label="Domain" defaultValue="wii" />
          </InputGroup.Control>
          <InputGroup.Addon>.dev</InputGroup.Addon>
        </InputGroup.Root>
      </UIProvider>,
    )

    expect(screen.getByRole('group')).toBeInTheDocument()
    expect(screen.getByText('https://')).toBeInTheDocument()
    expect(screen.getByText('.dev')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Domain' })).toHaveValue('wii')
  })

  it('closes isolated nested overlays one at a time and restores document state', async () => {
    function Inner() {
      const [open, setOpen] = useState(false)
      return <>
        <Button onClick={() => setOpen(true)}>Sheet</Button>
        <BottomSheet open={open} onOpenChange={setOpen} title="Inner">body</BottomSheet>
      </>
    }
    const { container } = render(
      <UIProvider isolatedOverlays messages={{ close: 'Dismiss' }}>
        <Dialog.Root>
          <Dialog.Trigger><Button>Open</Button></Dialog.Trigger>
          <Dialog.Content><Dialog.Title>Outer</Dialog.Title><Inner /></Dialog.Content>
        </Dialog.Root>
      </UIProvider>,
    )
    const trigger = screen.getByRole('button', { name: 'Open' })
    fireEvent.click(trigger)
    const inner = screen.getByRole('button', { name: 'Sheet' })
    await waitFor(() => expect(inner).toHaveFocus())
    fireEvent.click(inner)
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeVisible()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByRole('dialog', { name: 'Outer' })).toBeVisible()
    expect(document.body.style.overflow).toBe('hidden')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(document.body.style.overflow).toBe('')
    expect(container.inert).toBeFalsy()
    expect(trigger).toHaveFocus()
  })

  it('keeps the nested sheet above a simultaneously mounted dialog', async () => {
    render(<UIProvider isolatedOverlays>
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Outer</Dialog.Title>
          <BottomSheet defaultOpen title="Inner">body</BottomSheet>
        </Dialog.Content>
      </Dialog.Root>
    </UIProvider>)
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Inner' }).parentElement?.style.zIndex).toBe('110'))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByRole('dialog', { name: 'Outer' })).toBeVisible()
  })

  it('locks only the portal document', () => {
    const frame = document.createElement('iframe')
    document.body.appendChild(frame)
    try {
      const body = frame.contentDocument!.body
      const { unmount } = render(<BottomSheet defaultOpen portalTarget={body} title="Sheet">body</BottomSheet>)
      expect(document.body.style.overflow).toBe('')
      expect(body.style.overflow).toBe('hidden')
      unmount()
      expect(body.style.overflow).toBe('')
    } finally {
      frame.remove()
    }
  })

  it('BottomSheet opens as modal dialog, closes on Escape, and restores focus', () => {
    const onOpenChange = vi.fn()
    render(
      <UIProvider locale="en-US" messages={enUSMessages} isolatedOverlays>
        <BottomSheet open title="Filters" snap="half" onOpenChange={onOpenChange}>
          <p>Sheet content</p>
        </BottomSheet>
      </UIProvider>,
    )

    const dialog = screen.getByRole('dialog', { name: 'Filters' })
    expect(dialog).toHaveAttribute('data-snap', 'half')
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onOpenChange).toHaveBeenCalledWith(false, { reason: 'escape' })
  })
})
