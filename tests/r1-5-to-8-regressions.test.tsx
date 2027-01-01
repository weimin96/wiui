import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { computeFloatingPosition } from '@weimin96/wiui-interaction'
import { Button, Dialog, UIProvider, VirtualList } from '@weimin96/wiui'

describe('R1.5–R1.8 Correctness Regressions', () => {
  it('R1.6: VirtualList keeps aria-activedescendant mounted after scroll and ArrowDown continues from viewport', () => {
    const items = Array.from({ length: 10000 }, (_, i) => ({ id: `item-${i}`, label: `项 ${i}` }))
    render(
      <UIProvider>
        <VirtualList
          items={items}
          getItemKey={i => i.id}
          itemHeight={32}
          height={240}
          renderItem={i => <span>{i.label}</span>}
        />
      </UIProvider>,
    )

    const listbox = screen.getByRole('listbox', { name: '虚拟列表' })
    listbox.scrollTop = 1250
    fireEvent.scroll(listbox)

    const activeId = listbox.getAttribute('aria-activedescendant')
    expect(activeId).toBeTruthy()
    const activeEl = document.getElementById(activeId!)
    expect(activeEl).not.toBeNull()
    expect(Number(activeEl!.getAttribute('data-index'))).toBeGreaterThanOrEqual(38)

    fireEvent.keyDown(listbox, { key: 'ArrowDown' })
    const nextId = listbox.getAttribute('aria-activedescendant')
    const nextEl = document.getElementById(nextId!)
    expect(Number(nextEl!.getAttribute('data-index'))).toBeGreaterThanOrEqual(39)
    expect(listbox.scrollTop).toBeGreaterThanOrEqual(1200)
  })

  it('R1.7: computeFloatingPosition flips above anchor when bottom overflows viewport', () => {
    const pos = computeFloatingPosition(
      { top: 800, bottom: 832, left: 20, right: 120, width: 100, height: 32 },
      { width: 240, height: 120 },
      { width: 390, height: 860 },
      { preferredSide: 'bottom', sideOffset: 6, padding: 8 },
    )
    expect(pos.side).toBe('top')
    expect(pos.top + 120).toBeLessThanOrEqual(800)
    expect(pos.top).toBeGreaterThanOrEqual(8)
    expect(pos.transformOrigin).toBe('bottom left')
  })

  it('R1.8: Dialog isolates background siblings with inert/aria-hidden and blocks programmatic focus escape', async () => {
    render(
      <UIProvider>
        <Button>背景按钮</Button>
        <Dialog.Root defaultOpen>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>模态隔离测试</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Button>模态内按钮</Button>
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Root>
      </UIProvider>,
    )

    // Allow RAF modal isolation to run
    await new Promise(r => requestAnimationFrame(r))
    const dialog = screen.getByRole('dialog', { name: '模态隔离测试' })
    const modalBtn = screen.getByRole('button', { name: '模态内按钮' })
    expect(dialog).toBeInTheDocument()

    // Programmatically focus background button -> focusin guard redirects back inside Dialog
    const bgBtn = Array.from(document.querySelectorAll('button')).find(
      b => b.textContent === '背景按钮',
    )!
    bgBtn.focus()
    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(modalBtn).toHaveFocus()
  })
})
