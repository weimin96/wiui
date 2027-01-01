import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { Button, IconButton, UIProvider } from '@weimin96/wiui'

class MockAnimation extends EventTarget {
  cancel = vi.fn(() => { this.dispatchEvent(new Event('cancel')) })
  finish = () => this.dispatchEvent(new Event('finish'))
}
const runs: Array<{ target: Element; keyframes: Keyframe[]; options: KeyframeAnimationOptions; animation: MockAnimation }> = []
const animate = vi.fn(function (this: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
  const animation = new MockAnimation()
  runs.push({ target: this, keyframes, options, animation })
  return animation
})
let previousAnimate: PropertyDescriptor | undefined

beforeEach(() => {
  previousAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, writable: true, value: animate })
  runs.length = 0
  animate.mockClear()
})
afterEach(() => {
  if (previousAnimate) Object.defineProperty(Element.prototype, 'animate', previousAnimate)
  else Reflect.deleteProperty(Element.prototype, 'animate')
  vi.useRealTimers()
})

const Glyph = () => <svg data-wii-feedback-icon="" aria-hidden="true" />

describe('single action icon feedback', () => {
  it('uses only the explicitly marked glyph for real accepted activations, immediately runs the action, restarts and releases on unmount', () => {
    const action = vi.fn()
    const iconAction = vi.fn()
    const { unmount } = render(<UIProvider>
      <Button feedback="rotate" onClick={action}><Glyph />刷新记录</Button>
      <IconButton feedback="rotate" aria-label="刷新列表" badge={3} onClick={iconAction}><Glyph /></IconButton>
    </UIProvider>)
    const button = screen.getByRole('button', { name: '刷新记录' })
    const icon = screen.getByRole('button', { name: '刷新列表' })
    fireEvent.click(button)
    expect(action).toHaveBeenCalledTimes(1)
    expect(runs).toHaveLength(1)
    expect(runs[0]!.target).toBe(button.querySelector('[data-wii-feedback-icon]'))
    expect(runs[0]!.keyframes).toMatchObject([{ rotate: '0deg' }, { rotate: '360deg' }])
    expect(runs[0]!.options.duration).toBe(520)
    expect(button).not.toHaveAttribute('aria-busy', 'true')
    fireEvent.click(button)
    expect(action).toHaveBeenCalledTimes(2)
    expect(runs).toHaveLength(2)
    expect(runs[0]!.animation.cancel).toHaveBeenCalledOnce()
    fireEvent.click(icon)
    expect(iconAction).toHaveBeenCalledOnce()
    expect(runs[2]!.target).toBe(icon.querySelector('[data-wii-feedback-icon]'))
    expect(icon.querySelector('.wii-icon-button-badge')).not.toBe(runs[2]!.target)
    // Completion doesn't add busy/success state. Its listeners are now gone.
    runs[2]!.animation.finish()
    unmount()
    expect(runs[1]!.animation.cancel).toHaveBeenCalledOnce()
    expect(runs[2]!.animation.cancel).not.toHaveBeenCalled()
  })

  it('does not animate disabled, soft-disabled, loading, ambiguous, unmarked, or reduced-motion controls, while valid actions remain unchanged', () => {
    const action = vi.fn()
    render(<UIProvider>
      <Button feedback="rotate" disabled onClick={action}><Glyph />禁用</Button>
      <Button feedback="rotate" softDisabled onClick={action}><Glyph />软禁用</Button>
      <Button feedback="rotate" loading onClick={action}><Glyph />加载中</Button>
      <Button feedback="rotate" onClick={action}><Glyph /><Glyph />多个图标</Button>
      <Button feedback="rotate" onClick={action}>无图标</Button>
      <Button onClick={action}><Glyph />未开启</Button>
      <UIProvider motion="reduced"><Button feedback="rotate" onClick={action}><Glyph />减少动效</Button></UIProvider>
    </UIProvider>)
    for (const name of ['禁用', '软禁用', '加载中', '多个图标', '无图标', '未开启', '减少动效']) fireEvent.click(screen.getByRole('button', { name }))
    expect(runs).toHaveLength(0)
    expect(action).toHaveBeenCalledTimes(4)
  })

  it('real pending spinner waits for one complete rotation and does not extend the request or start a second rotation', async () => {
    vi.useFakeTimers()
    function Demo() {
      const [pending, setPending] = useState(false)
      return <Button feedback="rotate" loading={pending} disabled={pending} spinnerDelay={150} onClick={() => setPending(true)}><Glyph />刷新</Button>
    }
    render(<UIProvider><Demo /></UIProvider>)
    const button = screen.getByRole('button', { name: '刷新' })
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toBeDisabled()
    expect(runs).toHaveLength(1)
    expect(button.querySelector('[data-wii-spinner]')).toBeNull()
    act(() => { vi.advanceTimersByTime(150) })
    expect(button.querySelector('[data-wii-spinner]')).toBeNull()
    expect(runs[0]!.animation.cancel).not.toHaveBeenCalled()
    await act(async () => { runs[0]!.animation.finish() })
    expect(button.querySelector('[data-wii-spinner]')).not.toBeNull()
    expect(runs[0]!.animation.cancel).not.toHaveBeenCalled()
    fireEvent.click(button)
    expect(runs).toHaveLength(1)
  })

  it('a short real request clears busy immediately without truncating the active icon or displaying a stale spinner', async () => {
    vi.useFakeTimers()
    function Demo() {
      const [pending, setPending] = useState(false)
      return <Button feedback="rotate" loading={pending} disabled={pending} spinnerDelay={0} onClick={() => {
        setPending(true)
        setTimeout(() => setPending(false), 20)
      }}><Glyph />刷新</Button>
    }
    render(<UIProvider><Demo /></UIProvider>)
    const button = screen.getByRole('button', { name: '刷新' })
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toBeDisabled()
    act(() => { vi.advanceTimersByTime(20) })
    expect(button).not.toHaveAttribute('aria-busy', 'true')
    expect(button).toBeEnabled()
    expect(button.querySelector('[data-wii-spinner]')).toBeNull()
    expect(runs[0]!.animation.cancel).not.toHaveBeenCalled()
    await act(async () => { runs[0]!.animation.finish() })
    expect(button.querySelector('[data-wii-spinner]')).toBeNull()
    expect(runs[0]!.animation.cancel).not.toHaveBeenCalled()
  })

  it('an independent disablement still cancels an accepted feedback once genuine loading ends', () => {
    const action = vi.fn()
    const demo = (loading: boolean, disabled: boolean) => <UIProvider>
      <Button feedback="rotate" loading={loading} disabled={disabled} onClick={action}><Glyph />刷新</Button>
    </UIProvider>
    const { rerender } = render(demo(false, false))
    fireEvent.click(screen.getByRole('button', { name: '刷新' }))
    expect(runs).toHaveLength(1)
    rerender(demo(true, true))
    expect(runs[0]!.animation.cancel).not.toHaveBeenCalled()
    rerender(demo(false, true))
    expect(runs[0]!.animation.cancel).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: '刷新' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: '刷新' }))
    expect(action).toHaveBeenCalledOnce()
    expect(runs).toHaveLength(1)
  })

  it('visual animation failure never prevents the original activation', () => {
    const action = vi.fn()
    animate.mockImplementationOnce(() => { throw new Error('no animation API for this glyph') })
    render(<Button feedback="rotate" onClick={action}><Glyph />刷新</Button>)
    fireEvent.click(screen.getByRole('button', { name: '刷新' }))
    expect(action).toHaveBeenCalledOnce()
  })
})
