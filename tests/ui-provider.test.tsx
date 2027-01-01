import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { UIPortal, UIProvider } from '@weimin96/wiui'

describe('UIProvider & UIPortal', () => {
  it('applies default scope attributes when options are omitted', () => {
    render(
      <UIProvider>
        <span>内容</span>
      </UIProvider>,
    )

    const scope = screen.getByText('内容').closest('[data-wii]')
    expect(scope).toHaveAttribute('data-wii', '')
    expect(scope).toHaveAttribute('data-wii-theme', 'system')
    expect(scope).toHaveAttribute('data-wii-density', 'default')
    expect(scope).toHaveAttribute('data-wii-motion', 'system')
  })

  it('inherits parent options and supports partial nested overrides', () => {
    render(
      <UIProvider theme="dark" density="compact" motion="reduced">
        <UIProvider theme="light">
          <span>局部浅色</span>
        </UIProvider>
      </UIProvider>,
    )

    const inner = screen.getByText('局部浅色').closest('[data-wii]')
    expect(inner).toHaveAttribute('data-wii-theme', 'light')
    expect(inner).toHaveAttribute('data-wii-density', 'compact')
    expect(inner).toHaveAttribute('data-wii-motion', 'reduced')
  })

  it('keeps sibling providers isolated', () => {
    render(
      <>
        <UIProvider theme="light" density="compact">
          <span>区域 A</span>
        </UIProvider>
        <UIProvider theme="dark" density="comfortable">
          <span>区域 B</span>
        </UIProvider>
      </>,
    )

    const scopeA = screen.getByText('区域 A').closest('[data-wii]')
    const scopeB = screen.getByText('区域 B').closest('[data-wii]')
    expect(scopeA).toHaveAttribute('data-wii-theme', 'light')
    expect(scopeA).toHaveAttribute('data-wii-density', 'compact')
    expect(scopeB).toHaveAttribute('data-wii-theme', 'dark')
    expect(scopeB).toHaveAttribute('data-wii-density', 'comfortable')
  })

  it('propagates nearest provider options through UIPortal', () => {
    const portalHost = document.createElement('div')
    document.body.appendChild(portalHost)

    try {
      render(
        <UIProvider theme="dark" density="comfortable" motion="reduced">
          <UIPortal target={portalHost}>
            <div role="dialog" aria-label="浮层">
              跨 DOM 内容
            </div>
          </UIPortal>
        </UIProvider>,
      )

      const dialog = screen.getByRole('dialog', { name: '浮层' })
      expect(portalHost.contains(dialog)).toBe(true)

      const portalScope = dialog.closest('[data-wii]')
      expect(portalScope).toHaveAttribute('data-wii-theme', 'dark')
      expect(portalScope).toHaveAttribute('data-wii-density', 'comfortable')
      expect(portalScope).toHaveAttribute('data-wii-motion', 'reduced')
    } finally {
      portalHost.remove()
    }
  })
})
