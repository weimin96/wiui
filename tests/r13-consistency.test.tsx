import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  ColorPicker,
  Dialog,
  FloatingWindow,
  HoverCard,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('R13/R14 consistency: scoped multi-workspace FloatingWindow, HoverCard overlay stack, ColorPicker validation', () => {
  it('isolates z-order between two Workspaces using identical FloatingWindow IDs', () => {
    render(
      <UIProvider>
        <div data-testid="ws-a">
          <FloatingWindow id="inspector" scope="ws-a" title="工作区 A 检查器">
            A1
          </FloatingWindow>
          <FloatingWindow id="layers" scope="ws-a" title="工作区 A 图层">
            A2
          </FloatingWindow>
        </div>
        <div data-testid="ws-b">
          <FloatingWindow id="inspector" scope="ws-b" title="工作区 B 检查器">
            B1
          </FloatingWindow>
        </div>
      </UIProvider>,
    )

    const aInspector = screen.getByRole('region', { name: '工作区 A 检查器' })
    const aLayers = screen.getByRole('region', { name: '工作区 A 图层' })
    const bInspector = screen.getByRole('region', { name: '工作区 B 检查器' })

    // B's single window is active in its own scope, unaffected by A's windows
    expect(bInspector).toHaveAttribute('data-active', 'true')
    expect(aLayers).toHaveAttribute('data-active', 'true')
    expect(aInspector).toHaveAttribute('data-active', 'false')

    // Activating A's inspector brings it above A's layers, while B stays active in its own scope
    fireEvent.pointerDown(aInspector)
    expect(aInspector).toHaveAttribute('data-active', 'true')
    expect(aLayers).toHaveAttribute('data-active', 'false')
    expect(bInspector).toHaveAttribute('data-active', 'true')
  })

  it('HoverCard inside Dialog closes only HoverCard on Escape', async () => {
    const user = userEvent.setup()
    render(
      <UIProvider>
        <Dialog.Root defaultOpen>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>父弹窗</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <button type="button">其他按钮</button>
              <HoverCard
                trigger={<button type="button">触发悬浮卡</button>}
                content={<div>悬浮详情</div>}
                openDelay={0}
              />
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Root>
      </UIProvider>,
    )

    await user.pointer({ target: screen.getByRole('button', { name: '触发悬浮卡' }) })
    expect(await screen.findByText('悬浮详情')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByText('悬浮详情')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: '父弹窗' })).toBeInTheDocument()
  })

  it('ColorPicker rejects malformed hex values and restores valid color on blur', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <UIProvider>
        <ColorPicker aria-label="强调色" defaultValue="#1d4ed8" onValueChange={onChange} />
      </UIProvider>,
    )

    const hexInput = screen.getByRole('textbox', { name: '强调色色值' })
    await user.clear(hexInput)
    await user.type(hexInput, 'not-a-color')
    expect(hexInput).toHaveAttribute('aria-invalid', 'true')
    expect(onChange).not.toHaveBeenCalled()

    // Blur restores committed valid hex
    await user.tab()
    expect(hexInput).toHaveValue('#1d4ed8')
    expect(hexInput).not.toHaveAttribute('aria-invalid')
  })
})
