import { createRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusIndicator, UIProvider } from '@weimin96/wiui'
import { StatusIndicator as StatusEntry } from '@weimin96/wiui/status-indicator'

describe('StatusIndicator public contract', () => {
  it('uses the same root and subpath export and one plain, non-live dot by default', () => {
    expect(StatusEntry).toBe(StatusIndicator)
    const ref = createRef<HTMLSpanElement>()
    render(<StatusEntry ref={ref} label="待确认" tone="warning" />)
    expect(ref.current).toHaveAttribute('data-variant', 'plain')
    expect(ref.current).toHaveAttribute('data-size', 'sm')
    expect(ref.current?.querySelector('[data-wii-status-label]')).toHaveTextContent('待确认')
    expect(ref.current).not.toHaveAttribute('tabindex')
    expect(ref.current?.querySelectorAll('.wii-badge-dot')).toHaveLength(1)
    expect(ref.current).not.toHaveAttribute('aria-live')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('replaces custom artwork and its animation while loading without nested announcements', () => {
    const icon = <svg data-testid="custom"><path data-wii-motion-segment="" /></svg>
    const { container, rerender } = render(<StatusIndicator label="同步中" icon={icon} loading motion="stagger" />)
    expect(container.querySelectorAll('[data-wii-spinner-standalone]')).toHaveLength(1)
    expect(container.querySelector('[data-pulse],.wii-badge-dot')).toBeNull()
    expect(screen.queryByTestId('custom')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
    rerender(<StatusIndicator label="已同步" icon={icon} motion="stagger" />)
    expect(container.querySelector('[data-pulse-pattern="stagger"]')).toBeTruthy()
    expect(screen.getByTestId('custom').parentElement).toHaveAttribute('aria-hidden', 'true')
    rerender(<StatusIndicator label="等待" motion="stagger" />)
    expect(container.querySelector('[data-pulse]')).toBeNull()
  })

  it('retains its name and reason even while the icon tooltip is closed', () => {
    render(<UIProvider><StatusIndicator tone="danger" label="失败" description="目标已存在" iconOnly /></UIProvider>)
    const icon = screen.getByRole('img', { name: '失败' })
    expect(icon).toHaveAttribute('tabindex', '0')
    expect(icon).toHaveAccessibleDescription('目标已存在')
    expect(screen.queryByText('失败')).toBeNull()
    fireEvent.focus(icon)
    expect(icon).toHaveAttribute('aria-describedby')
    expect(document.querySelector('[role=tooltip]')).toHaveTextContent('目标已存在')
    fireEvent.keyDown(icon, { key: 'Escape' })
    expect(document.querySelector('[role=tooltip]')).toBeNull()
    expect(icon).toHaveAccessibleDescription('目标已存在')
  })

  it('preserves an external description alongside the reason, without reading the tooltip twice', () => {
    render(<UIProvider><span hidden id="help">上传任务</span>
      <StatusIndicator aria-describedby="help" iconOnly label="失败" description="重试" />
    </UIProvider>)
    const icon = screen.getByRole('img', { name: '失败' })
    expect(icon).toHaveAccessibleDescription('上传任务 重试')
    fireEvent.focus(icon)
    expect(icon).toHaveAccessibleDescription('上传任务 重试')
    fireEvent.keyDown(icon, { key: 'Escape' })
    expect(icon).toHaveAccessibleDescription('上传任务 重试')
  })

  it('never hides the only label from a requested live region', () => {
    const { rerender } = render(<StatusIndicator iconOnly announce label="运行中" />)
    const live = screen.getByRole('status')
    expect(live).toHaveTextContent('运行中')
    rerender(<StatusIndicator iconOnly announce label="已完成" />)
    expect(screen.getByRole('status')).toBe(live)
    expect(live).toHaveTextContent('已完成')
    rerender(<StatusIndicator announce label="错误" description="目标已存在" />)
    expect(screen.getByRole('status')).toBe(live)
    rerender(<StatusIndicator announce label="已恢复" />)
    expect(screen.getByRole('status')).toBe(live)
  })
})
