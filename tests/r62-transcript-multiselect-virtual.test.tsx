import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatMessage, ChatTranscript, MultiSelect, UIProvider, type MultiSelectOption } from '@weimin96/wiui'

const ROW_PITCH = 92 // 80px measured row + 12px transcript gap

class MockResizeObserver {
  static instances: MockResizeObserver[] = []
  private readonly targets = new Set<Element>()
  private readonly callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    MockResizeObserver.instances.push(this)
  }

  observe(target: Element) {
    this.targets.add(target)
  }

  unobserve(target: Element) {
    this.targets.delete(target)
  }

  disconnect() {
    this.targets.clear()
  }

  emit() {
    if (this.targets.size === 0) return
    const entries = [...this.targets].map(target => ({
      target,
      contentRect: target.getBoundingClientRect(),
    })) as unknown as ResizeObserverEntry[]
    this.callback(entries, this as unknown as ResizeObserver)
  }

  static emitAll() {
    for (const instance of [...MockResizeObserver.instances]) instance.emit()
  }
}

describe('R62 ChatTranscript & MultiSelect unified virtualizer integration', () => {
  const scrollTopStore = new WeakMap<HTMLElement, number>()
  let transcriptClientHeight = 332
  let listViewportHeight = 232
  let rowHeight: (el: HTMLElement) => number = () => 80

  let originalRect: typeof HTMLElement.prototype.getBoundingClientRect
  let scrollHeightOwner: Element
  let clientHeightOwner: Element
  let scrollTopOwner: typeof Element.prototype
  let originalScrollHeight: PropertyDescriptor | undefined
  let originalClientHeight: PropertyDescriptor | undefined
  let originalScrollTop: PropertyDescriptor | undefined

  beforeEach(() => {
    MockResizeObserver.instances = []
    transcriptClientHeight = 332
    listViewportHeight = 232
    rowHeight = () => 80
    vi.stubGlobal('ResizeObserver', MockResizeObserver)

    originalRect = HTMLElement.prototype.getBoundingClientRect
    scrollHeightOwner = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight') ? HTMLElement.prototype : Element.prototype
    clientHeightOwner = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight') ? HTMLElement.prototype : Element.prototype
    scrollTopOwner = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop') ? Element.prototype : HTMLElement.prototype
    originalScrollHeight = Object.getOwnPropertyDescriptor(scrollHeightOwner, 'scrollHeight')
    originalClientHeight = Object.getOwnPropertyDescriptor(clientHeightOwner, 'clientHeight')
    originalScrollTop = Object.getOwnPropertyDescriptor(scrollTopOwner, 'scrollTop')

    HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect(this: HTMLElement) {
      const rect = originalRect.call(this)
      if (this.hasAttribute('data-wii-chat-transcript')) {
        return { ...rect, width: 480, height: transcriptClientHeight + 2 }
      }
      if (this.hasAttribute('data-virtual-transcript-item')) {
        return { ...rect, width: 448, height: rowHeight(this) }
      }
      if (this.getAttribute('role') === 'listbox' && this.classList.contains('wii-multi-select-list')) {
        return { ...rect, width: 260, height: listViewportHeight }
      }
      return rect
    }

    Object.defineProperty(clientHeightOwner, 'clientHeight', {
      configurable: true,
      get(this: HTMLElement) {
        if (this.hasAttribute('data-wii-chat-transcript')) return transcriptClientHeight
        if (this.getAttribute('role') === 'listbox' && this.classList.contains('wii-multi-select-list')) return listViewportHeight
        return 0
      },
    })
    Object.defineProperty(scrollHeightOwner, 'scrollHeight', {
      configurable: true,
      get(this: HTMLElement) {
        if (this.hasAttribute('data-wii-chat-transcript')) {
          const body = this.querySelector<HTMLElement>('[data-virtual-window-body]')
          if (body) return (Number.parseFloat(body.style.height) || 0) + 32
          return 600
        }
        if (this.getAttribute('role') === 'listbox' && this.classList.contains('wii-multi-select-list')) {
          const spacerPx = Array.from(this.querySelectorAll<HTMLElement>('[data-virtual-spacer]'))
            .reduce((sum, el) => sum + (Number.parseFloat(el.style.height) || 0), 0)
          return spacerPx + this.querySelectorAll('.wii-multi-select-option').length * 38 + 12
        }
        return 0
      },
    })
    Object.defineProperty(scrollTopOwner, 'scrollTop', {
      configurable: true,
      get(this: HTMLElement) {
        return scrollTopStore.get(this) ?? 0
      },
      set(this: HTMLElement, value: number) {
        const max = Math.max(0, this.scrollHeight - this.clientHeight)
        scrollTopStore.set(this, Math.max(0, Math.min(value, max)))
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    HTMLElement.prototype.getBoundingClientRect = originalRect
    if (originalScrollHeight) Object.defineProperty(scrollHeightOwner, 'scrollHeight', originalScrollHeight)
    if (originalClientHeight) Object.defineProperty(clientHeightOwner, 'clientHeight', originalClientHeight)
    if (originalScrollTop) Object.defineProperty(scrollTopOwner, 'scrollTop', originalScrollTop)
  })

  it('ChatTranscript keeps small/default and forced non-virtual paths non-virtual with polite aria-live', () => {
    const { rerender } = render(
      <UIProvider>
        <ChatTranscript dependency={1} height={200}>
          <div>第一条</div>
          <div>第二条</div>
          <div>第三条</div>
        </ChatTranscript>
      </UIProvider>,
    )
    const log = screen.getByRole('log')
    expect(log).not.toHaveAttribute('data-virtualized')
    expect(log.querySelector('[data-virtual-window-body]')).toBeNull()
    expect(log.querySelectorAll('[data-virtual-transcript-item]')).toHaveLength(0)
    expect(log.children).toHaveLength(3)
    expect(log).toHaveAttribute('aria-live', 'polite')

    log.scrollTop = 120
    fireEvent.scroll(log)
    expect(log).not.toHaveAttribute('data-following')
    expect(log).toHaveAttribute('aria-live', 'polite')

    rerender(
      <UIProvider>
        <ChatTranscript dependency={1} height={200} virtualized={false}>
          {Array.from({ length: 150 }, (_, i) => <div key={`f-${i}`}>强制非虚拟 {i}</div>)}
        </ChatTranscript>
      </UIProvider>,
    )
    expect(log).not.toHaveAttribute('data-virtualized')
    expect(screen.getByText('强制非虚拟 149')).toBeInTheDocument()

    rerender(
      <UIProvider>
        <ChatTranscript dependency={1} height={200}>
          {Array.from({ length: 60 }, (_, i) => <div key={`a-${i}`}>阈值 {i}</div>)}
        </ChatTranscript>
      </UIProvider>,
    )
    expect(log).not.toHaveAttribute('data-virtualized')

    rerender(
      <UIProvider>
        <ChatTranscript dependency={1} height={200}>
          {Array.from({ length: 61 }, (_, i) => <div key={`a-${i}`}>阈值 {i}</div>)}
        </ChatTranscript>
      </UIProvider>,
    )
    expect(log).toHaveAttribute('data-virtualized', '')
  })

  it('ChatTranscript virtualized 3,000 keyed messages bounds DOM, follows bottom, freezes on scroll-up and resumes on jump', () => {
    const renderBatch = (count: number, dependency: number) => (
      <UIProvider>
        <ChatTranscript dependency={dependency} height={300} itemHeight={80} overscan={5} virtualized>
          {Array.from({ length: count }, (_, i) => (
            <ChatMessage key={`msg-${i}`} role="assistant" content={`消息 ${i}`} />
          ))}
        </ChatTranscript>
      </UIProvider>
    )

    const { rerender } = render(renderBatch(3000, 1))
    const log = screen.getByRole('log')

    expect(log).toHaveAttribute('data-virtualized', '')
    expect(log).toHaveAttribute('data-following', '')
    expect(log).toHaveAttribute('aria-live', 'polite')
    const initialItems = log.querySelectorAll('[data-virtual-transcript-item]')
    expect(initialItems.length).toBeGreaterThan(0)
    expect(initialItems.length).toBeLessThan(40)
    expect(screen.getByText('消息 2999')).toBeInTheDocument()
    expect(screen.queryByText('消息 0')).toBeNull()
    expect(log.scrollTop).toBe(log.scrollHeight - log.clientHeight)

    // User scrolls up to read history -> follow freezes and aria-live turns off.
    const frozenTop = log.scrollHeight - log.clientHeight - 900
    log.scrollTop = frozenTop
    fireEvent.scroll(log)
    expect(log).not.toHaveAttribute('data-following')
    expect(log).toHaveAttribute('aria-live', 'off')
    const jumpButton = screen.getByRole('button', { name: '回到底部' })
    expect(jumpButton).toBeInTheDocument()

    // Streaming/dependency update while frozen must not pull scrollTop or change aria-live.
    rerender(renderBatch(3001, 2))
    expect(log.scrollTop).toBe(frozenTop)
    expect(log).not.toHaveAttribute('data-following')
    expect(log).toHaveAttribute('aria-live', 'off')

    // Jump back to bottom resumes follow and returns to real bottom offset.
    fireEvent.click(jumpButton)
    expect(log).toHaveAttribute('data-following', '')
    expect(log).toHaveAttribute('aria-live', 'polite')
    expect(log.scrollTop).toBe(log.scrollHeight - log.clientHeight)
    expect(screen.getByText('消息 3000')).toBeInTheDocument()
  })

  it('ChatTranscript virtual prepend restores explicit-key anchor across prepend and later row measurements', () => {
    const itemsFor = (start: number, end: number) =>
      Array.from({ length: end - start }, (_, offset) => {
        const index = start + offset
        return <ChatMessage key={`msg-${index}`} role="assistant" content={`消息 ${index}`} />
      })

    const onLoadEarlier = vi.fn()
    const renderWith = (items: React.ReactNode, dependency: number) => (
      <UIProvider>
        <ChatTranscript
          dependency={dependency}
          height={300}
          itemHeight={80}
          overscan={5}
          virtualized
          hasEarlier
          onLoadEarlier={onLoadEarlier}
        >
          {items}
        </ChatTranscript>
      </UIProvider>
    )

    const { rerender } = render(renderWith(itemsFor(0, 200), 1))
    const log = screen.getByRole('log')

    // Position viewport 20px into message 40.
    const initialScrollTop = 40 * ROW_PITCH + 20
    log.scrollTop = initialScrollTop
    fireEvent.scroll(log)
    expect(log).not.toHaveAttribute('data-following')

    const wrapperOf40 = screen.getByText('消息 40').closest<HTMLElement>('[data-virtual-transcript-item]')!
    expect(Number(wrapperOf40.dataset.index)).toBe(40)
    const relativeBefore = Number.parseFloat(wrapperOf40.style.top) - log.scrollTop
    expect(relativeBefore).toBeCloseTo(-20, 5)

    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }))
    expect(onLoadEarlier).toHaveBeenCalledTimes(1)

    // Prepend 60 older messages with explicit keys.
    rerender(renderWith([...itemsFor(-60, 0), ...itemsFor(0, 200)], 2))
    const moved40 = screen.getByText('消息 40').closest<HTMLElement>('[data-virtual-transcript-item]')!
    expect(Number(moved40.dataset.index)).toBe(100)
    expect(log.scrollTop).toBeCloseTo(initialScrollTop + 60 * ROW_PITCH, 5)
    expect(Number.parseFloat(moved40.style.top) - log.scrollTop).toBeCloseTo(relativeBefore, 5)

    // Later height measurements above the anchor must not shift its visual position.
    const topBeforeMeasure = Number.parseFloat(moved40.style.top)
    const scrollTopBeforeMeasure = log.scrollTop
    rowHeight = el => (Number(el.dataset.index) < 100 ? 140 : 80)
    act(() => MockResizeObserver.emitAll())
    const movedAgain = screen.getByText('消息 40').closest<HTMLElement>('[data-virtual-transcript-item]')!
    expect(Number.parseFloat(movedAgain.style.top)).not.toBe(topBeforeMeasure)
    expect(log.scrollTop).not.toBe(scrollTopBeforeMeasure)
    expect(Number.parseFloat(movedAgain.style.top) - log.scrollTop).toBeCloseTo(relativeBefore, 5)
  })

  it('ChatTranscript virtual prepend falls back to totalHeight delta compensation for positional/unkeyed items', () => {
    const makeBlocks = (prefix: string, count: number) =>
      Array.from({ length: count }, (_, i) => <div key={undefined}>{`${prefix} ${i}`}</div>)

    const onLoadEarlier = vi.fn()
    const renderWith = (children: React.ReactNode, dependency: number) => (
      <UIProvider>
        <ChatTranscript dependency={dependency} height={300} itemHeight={80} virtualized hasEarlier onLoadEarlier={onLoadEarlier}>
          {children}
        </ChatTranscript>
      </UIProvider>
    )

    const { rerender } = render(renderWith(makeBlocks('原块', 150), 1))
    const log = screen.getByRole('log')

    const initialScrollTop = 50 * ROW_PITCH + 15
    log.scrollTop = initialScrollTop
    fireEvent.scroll(log)
    const originalWrapper = screen.getByText('原块 50').closest<HTMLElement>('[data-virtual-transcript-item]')!
    const relativeBefore = Number.parseFloat(originalWrapper.style.top) - log.scrollTop
    expect(relativeBefore).toBeCloseTo(-15, 5)

    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }))
    rerender(renderWith([...makeBlocks('前插块', 30), ...makeBlocks('原块', 150)], 2))

    expect(log.scrollTop).toBeCloseTo(initialScrollTop + 30 * ROW_PITCH, 5)
    const movedWrapper = screen.getByText('原块 50').closest<HTMLElement>('[data-virtual-transcript-item]')!
    expect(Number(movedWrapper.dataset.index)).toBe(80)
    expect(Number.parseFloat(movedWrapper.style.top) - log.scrollTop).toBeCloseTo(relativeBefore, 5)
  })

  it('MultiSelect virtualizes 5,000 options and supports End, Home, ArrowDown across windows and Enter selection', () => {
    const options: MultiSelectOption[] = Array.from({ length: 5000 }, (_, i) => ({
      value: `opt-${i}`,
      label: `选项 ${i}`,
    }))
    const onValueChange = vi.fn()

    render(
      <UIProvider>
        <MultiSelect options={options} aria-label="五千选项" onValueChange={onValueChange} />
      </UIProvider>,
    )

    fireEvent.click(document.querySelector<HTMLButtonElement>('.wii-multi-select-trigger')!)
    const listbox = screen.getByRole('listbox')
    const combobox = screen.getByRole('combobox')

    const initialOptions = screen.getAllByRole('option')
    expect(initialOptions.length).toBeGreaterThan(0)
    expect(initialOptions.length).toBeLessThan(40)
    expect(screen.getByText('选项 0')).toBeInTheDocument()
    expect(screen.queryByText('选项 4999')).toBeNull()

    // End jumps to the last option and renders its DOM node immediately.
    fireEvent.keyDown(combobox, { key: 'End' })
    const activeAfterEnd = document.getElementById(combobox.getAttribute('aria-activedescendant')!)
    expect(activeAfterEnd).not.toBeNull()
    expect(activeAfterEnd).toHaveAttribute('data-active', '')
    expect(activeAfterEnd).toHaveTextContent('选项 4999')
    expect(screen.getByText('选项 4999')).toBeInTheDocument()
    expect(screen.getAllByRole('option').length).toBeLessThan(40)

    fireEvent.keyDown(combobox, { key: 'Enter' })
    expect(onValueChange).toHaveBeenLastCalledWith(['opt-4999'])
    expect(activeAfterEnd).toHaveAttribute('aria-selected', 'true')

    // Home jumps back to index 0.
    fireEvent.keyDown(combobox, { key: 'Home' })
    const activeAfterHome = document.getElementById(combobox.getAttribute('aria-activedescendant')!)
    expect(activeAfterHome).not.toBeNull()
    expect(activeAfterHome).toHaveTextContent('选项 0')
    expect(activeAfterHome).toHaveAttribute('data-active', '')
    expect(listbox.scrollTop).toBe(0)

    // Continuous ArrowDown crosses multiple virtual window boundaries.
    for (let i = 0; i < 137; i += 1) {
      fireEvent.keyDown(combobox, { key: 'ArrowDown' })
    }
    const activeDescendant = combobox.getAttribute('aria-activedescendant')
    const activeOption = activeDescendant ? document.getElementById(activeDescendant) : null
    expect(activeOption).not.toBeNull()
    expect(activeOption).toHaveAttribute('data-active', '')
    expect(activeOption).toHaveTextContent('选项 137')
    expect(activeOption!.getAttribute('id')).toContain('opt-137')

    fireEvent.keyDown(combobox, { key: 'Enter' })
    expect(onValueChange).toHaveBeenLastCalledWith(['opt-4999', 'opt-137'])
    expect(activeOption).toHaveAttribute('aria-selected', 'true')

    // Manual scroll re-windows the list and remains bounded.
    listbox.scrollTop = 2000 * 38
    fireEvent.scroll(listbox)
    expect(screen.getByText('选项 2000')).toBeInTheDocument()
    expect(screen.queryByText('选项 0')).toBeNull()
    expect(screen.getAllByRole('option').length).toBeLessThan(40)
  })

  it('MultiSelect updates its virtual window when the real listbox viewport height changes (zoom/resize)', () => {
    const options: MultiSelectOption[] = Array.from({ length: 500 }, (_, i) => ({
      value: `item-${i}`,
      label: `项目 ${i}`,
    }))

    render(
      <UIProvider>
        <MultiSelect options={options} aria-label="自适应选项" searchable={false} />
      </UIProvider>,
    )
    fireEvent.click(document.querySelector<HTMLButtonElement>('.wii-multi-select-trigger')!)

    // searchable=false fallback uses Math.max(80, Math.min(252, pos.maxHeight)); RO then reports the actual box height.
    listViewportHeight = 360
    act(() => MockResizeObserver.emitAll())
    const rendered = screen.getAllByRole('option')
    expect(rendered.length).toBeGreaterThan(5)
    expect(rendered.length).toBeLessThan(30)
  })
})
