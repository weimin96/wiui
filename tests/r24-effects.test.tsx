import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AnimatedNumber,
  CopyButton,
  GlassSurface,
  Magnetic,
  Sortable,
  Tabs,
  TextEffect,
  UIProvider,
} from '../packages/ui/src/index.js'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('R24 CopyButton, Magnetic, GlassSurface', () => {
  it('CopyButton copies through clipboard, morphs to copied, and resets', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const onCopy = vi.fn()
    render(
      <UIProvider>
        <CopyButton value="npm install @weimin96/wiui" onCopy={onCopy} resetAfterMs={500} />
      </UIProvider>,
    )
    const button = screen.getByRole('button', { name: '复制' })
    await act(async () => {
      fireEvent.click(button)
      await Promise.resolve()
    })
    expect(writeText).toHaveBeenCalledWith('npm install @weimin96/wiui')
    expect(onCopy).toHaveBeenCalledWith('npm install @weimin96/wiui')
    expect(button).toHaveAttribute('data-state', 'copied')
    expect(button).toHaveTextContent('已复制')
    act(() => {
      vi.advanceTimersByTime(520)
    })
    expect(button).toHaveAttribute('data-state', 'idle')
    expect(button).toHaveTextContent('复制')
  })

  it('CopyButton reports clipboard failure without throwing', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn(() => Promise.reject(new Error('denied'))) },
    })
    document.execCommand = vi.fn(() => false)
    const onError = vi.fn()
    render(
      <UIProvider>
        <CopyButton value="blocked" onError={onError} />
      </UIProvider>,
    )
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '复制' }))
      await Promise.resolve()
    })
    expect(onError).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: '复制失败' })).toBeInTheDocument()
  })

  it('Magnetic translates with pointer movement and resets on leave', async () => {
    const original = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = function () {
      if (this.hasAttribute('data-wii-magnetic')) {
        return { left: 0, top: 0, width: 200, height: 50, right: 200, bottom: 50, x: 0, y: 0, toJSON() {} }
      }
      return original.call(this)
    }
    try {
      render(
        <UIProvider>
          <Magnetic strength={0.5} maxDistance={24} data-testid="magnetic">
            <button type="button">吸附按钮</button>
          </Magnetic>
        </UIProvider>,
      )
      const host = screen.getByTestId('magnetic')
      fireEvent.pointerEnter(host, { pointerId: 1, pointerType: 'mouse', clientX: 100, clientY: 25 })
      await waitFor(() => expect(host.style.getPropertyValue('--wii-magnetic-scale')).toBe('1.02'))
      fireEvent.pointerMove(host, { pointerId: 1, pointerType: 'mouse', clientX: 200, clientY: 50 })
      await waitFor(() => expect(host.style.getPropertyValue('--wii-magnetic-x')).toBe('24.00px'))
      fireEvent.pointerLeave(host, { pointerId: 1, pointerType: 'mouse' })
      expect(host.style.getPropertyValue('--wii-magnetic-x')).toBe('0px')
      expect(host.style.getPropertyValue('--wii-magnetic-scale')).toBe('1')
    } finally {
      Element.prototype.getBoundingClientRect = original
    }
  })

  it('GlassSurface renders SVG displacement filter and pointer-following highlights', async () => {
    render(
      <UIProvider>
        <GlassSurface variant="prominent" refraction={32} blur={18} data-testid="glass">
          <button type="button">玻璃内容</button>
        </GlassSurface>
      </UIProvider>,
    )
    const glass = screen.getByTestId('glass')
    const filter = glass.querySelector('filter')
    expect(filter).toBeTruthy()
    expect(filter?.querySelector('feDisplacementMap')).toBeTruthy()
    expect(glass.querySelector('.wii-glass-warp')?.getAttribute('style')).toBeNull()
    expect(glass.style.getPropertyValue('--wii-glass-blur')).toBe('18px')
    expect(glass.style.getPropertyValue('--wii-glass-radius')).toBe('24px')
    expect(screen.getByRole('button', { name: '玻璃内容' })).toBeInTheDocument()
  })
})

describe('R24 number flow & expressive text', () => {
  it('AnimatedNumber rolls changed digits, formats with Intl, and settles to plain text', async () => {
    const { rerender } = render(
      <UIProvider>
        <AnimatedNumber value={1000} durationMs={120} data-testid="num" />
      </UIProvider>,
    )
    expect(screen.getByTestId('num')).toHaveTextContent('1,000')
    rerender(
      <UIProvider>
        <AnimatedNumber value={1280} durationMs={120} data-testid="num" />
      </UIProvider>,
    )
    await waitFor(() => expect(document.querySelectorAll('.wii-num-cell').length).toBeGreaterThan(0))
    const rolling = document.querySelectorAll('.wii-num-cell')
    expect(rolling[0]).toHaveAttribute('data-dir', 'up')
    await waitFor(
      () => expect(document.querySelectorAll('.wii-num-cell').length).toBe(0),
      { timeout: 1200 },
    )
    expect(screen.getByTestId('num')).toHaveTextContent('1,280')

    rerender(
      <UIProvider>
        <AnimatedNumber
          value={1234.5}
          durationMs={80}
          locale="zh-CN"
          options={{ style: 'currency', currency: 'CNY' }}
          prefix="约 "
          suffix="/月"
          data-testid="num"
        />
      </UIProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('num').textContent).toContain('¥1,234.50'))
    expect(screen.getByTestId('num').textContent).toContain('约 ')
    expect(screen.getByTestId('num').textContent).toContain('/月')
  })

  it('TextEffect supports staggered split, gradient, and rotating words', async () => {
    vi.useFakeTimers()
    const { rerender } = render(
      <UIProvider>
        <TextEffect variant="split">发布检查</TextEffect>
        <TextEffect variant="gradient">渐变标题</TextEffect>
        <TextEffect variant="rotating" words={['更快', '更稳', '更清晰']} intervalMs={400} />
      </UIProvider>,
    )
    expect(document.querySelectorAll('.wii-text-split-char')).toHaveLength(4)
    expect(document.querySelector('.wii-text-effect[data-variant="gradient"]')).toHaveTextContent('渐变标题')
    const items = document.querySelectorAll('.wii-text-rotate-item')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveAttribute('data-active')
    act(() => {
      vi.advanceTimersByTime(410)
    })
    expect(document.querySelectorAll('.wii-text-rotate-item')[1]).toHaveAttribute('data-active')

    rerender(
      <UIProvider motion="reduced">
        <TextEffect variant="rotating" words={['快速', '稳定']} intervalMs={200} />
      </UIProvider>,
    )
    expect(screen.getByText('快速')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByText('快速')).toBeInTheDocument()
  })

  it('Tabs exposes indicator motion and defaults to spring', () => {
    render(
      <UIProvider>
        <Tabs.Root defaultValue="a">
          <Tabs.List aria-label="标签">
            <Tabs.Trigger value="a">甲</Tabs.Trigger>
            <Tabs.Trigger value="b">乙</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="a">内容甲</Tabs.Content>
        </Tabs.Root>
      </UIProvider>,
    )
    expect(document.querySelector('[data-wii-tabs-list]')).toHaveAttribute('data-indicator-motion', 'spring')
  })
})

describe('R24 Sortable pointer sensor', () => {
  it('reorders via pointer drag with overlay and cancels with Escape', async () => {
    const original = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = function () {
      if (this.hasAttribute('data-wii-sortable-item')) {
        const id = this.getAttribute('data-item-id')
        const top = id === 'a' ? 0 : id === 'b' ? 50 : 100
        return { left: 0, top, width: 320, height: 48, right: 320, bottom: top + 48, x: 0, y: top, toJSON() {} }
      }
      return original.call(this)
    }
    function Demo() {
      const [items, setItems] = useState([
        { id: 'a', name: '步骤 A' },
        { id: 'b', name: '步骤 B' },
        { id: 'c', name: '步骤 C' },
      ])
      return (
        <UIProvider>
          <Sortable items={items} onReorder={setItems} getLabel={item => item.name} renderItem={item => <span>{item.name}</span>} />
        </UIProvider>
      )
    }
    try {
      render(<Demo />)
      const getOrder = () =>
        Array.from(document.querySelectorAll('[data-wii-sortable-item]')).map(el => el.getAttribute('data-item-id'))
      const handle = screen.getByRole('button', { name: '排序 步骤 A' })
      fireEvent.pointerDown(handle, { pointerId: 1, button: 0, pointerType: 'mouse', clientX: 20, clientY: 20 })
      fireEvent.pointerMove(handle, { pointerId: 1, button: 0, pointerType: 'mouse', clientX: 20, clientY: 70 })
      expect(getOrder()).toEqual(['a', 'b', 'c'])
      expect(document.querySelector('.wii-sortable-overlay')).toBeTruthy()
      expect(document.querySelector('[data-item-id="a"]')).toHaveStyle({ transform: 'translateY(50px)' })
      expect(document.querySelector('[data-item-id="b"]')).toHaveStyle({ transform: 'translateY(-50px)' })
      fireEvent.pointerUp(handle, { pointerId: 1, button: 0, pointerType: 'mouse', clientX: 20, clientY: 70 })
      expect(getOrder()).toEqual(['b', 'a', 'c'])
      expect(document.querySelector('.wii-sortable-overlay')).toBeNull()
      expect(screen.getByTestId('sortable-live')).toHaveTextContent('已将「步骤 A」移动到第 2 位')

      const undo = screen.getByRole('button', { name: '撤销排序' })
      await userEvent.setup().click(undo)
      expect(getOrder()).toEqual(['a', 'b', 'c'])

      const handleA = screen.getByRole('button', { name: '排序 步骤 A' })
      fireEvent.pointerDown(handleA, { pointerId: 2, button: 0, pointerType: 'mouse', clientX: 20, clientY: 20 })
      fireEvent.pointerMove(handleA, { pointerId: 2, button: 0, pointerType: 'mouse', clientX: 20, clientY: 130 })
      fireEvent.keyDown(window, { key: 'Escape' })
      expect(document.querySelector('.wii-sortable-overlay')).toBeNull()
      expect(getOrder()).toEqual(['a', 'b', 'c'])
    } finally {
      Element.prototype.getBoundingClientRect = original
    }
  })
})
