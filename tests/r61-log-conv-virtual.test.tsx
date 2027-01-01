import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ConversationList,
  arSAMessages,
  enUSMessages,
  jaJPMessages,
  LogViewer,
  UIProvider,
  type ConversationItem,
  type LogEntry,
} from '../packages/ui/src/index.js'

class MockResizeObserver implements ResizeObserver {
  static instances: MockResizeObserver[] = []
  private readonly callback: ResizeObserverCallback
  private readonly targets = new Set<Element>()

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

  flush() {
    const targets = [...this.targets]
    if (targets.length === 0) return
    const entries = targets.map(target => ({ target }) as ResizeObserverEntry)
    this.callback(entries, this)
  }
}

function simulateRowHeight(el: HTMLElement): number {
  if (el.classList.contains('wii-log-line')) {
    const msg = el.querySelector('.wii-log-msg')?.textContent ?? ''
    // 模拟长文本按容器宽度换行：每 40 字一行，每行约 20px，再加行内基线余量。
    return Math.max(1, Math.ceil(msg.length / 40)) * 20 + 4
  }
  if (el.classList.contains('wii-conversation-row')) {
    const index = Number(el.dataset.index ?? '0')
    return index % 4 === 0 ? 72 : 48
  }
  return 0
}

function contentOuterHeight(el: HTMLElement): number {
  const body = el.querySelector<HTMLElement>('[data-virtual-window-body]')
  if (body) {
    const h = Number.parseFloat(body.style.height) || 0
    return el.classList.contains('wii-log-list') ? h + 16 : h
  }
  const rows = Array.from(
    el.querySelectorAll<HTMLElement>('.wii-log-line, .wii-conversation-row'),
  )
  const gap = el.classList.contains('wii-log-list') ? 4 : 2
  const sum = rows.reduce((acc, row) => acc + simulateRowHeight(row), 0)
  const total = sum + Math.max(0, rows.length - 1) * gap
  return el.classList.contains('wii-log-list') ? total + 16 : total
}

function containerClientHeight(el: HTMLElement): number {
  const maxH = Number.parseFloat(el.style.maxHeight) || (el.classList.contains('wii-log-list') ? 240 : 360)
  return Math.min(maxH, contentOuterHeight(el))
}

function makeDomRect(height: number, width = 600): DOMRect {
  return {
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    bottom: height,
    right: width,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect
}

function flushObservers() {
  act(() => {
    for (const ro of MockResizeObserver.instances) ro.flush()
  })
}

function logRowHeights(entries: LogEntry[]) {
  return entries.map(e => Math.max(1, Math.ceil(e.message.length / 40)) * 20 + 4)
}

function expectedOffsets(entries: LogEntry[], gap = 4) {
  const offsets = [0]
  const heights = logRowHeights(entries)
  heights.forEach((h, i) => {
    offsets.push(offsets[i]! + h + (i < heights.length - 1 ? gap : 0))
  })
  return offsets
}

const LONG_SUFFIX = '堆栈跟踪与上下文参数详情需要自动换行展示避免横向溢出 '.repeat(6)

function makeLogs(count: number): LogEntry[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `log-${i}`,
    timestamp: `2027-01-01 10:${String(Math.floor(i / 60) % 60).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`,
    level: i % 10 === 0 ? 'error' : i % 5 === 0 ? 'warn' : 'info',
    source: i % 2 === 0 ? 'gateway' : undefined,
    message: i % 3 === 0 ? `日志 ${i} ${LONG_SUFFIX}` : `普通日志消息 ${i}`,
  }))
}

function makeConversations(count: number): ConversationItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `conv-${i}`,
    title: `会话标题 ${i}`,
    preview: i % 2 === 0 ? `预览摘要 ${i}` : undefined,
    updatedAt: '10:00',
    unreadCount: i % 7 === 0 ? 3 : undefined,
  }))
}

describe('R61 LogViewer and ConversationList shared virtual window', () => {
  let originalGetBCR: typeof HTMLElement.prototype.getBoundingClientRect
  let originalClientHeight: PropertyDescriptor | undefined
  let originalScrollHeight: PropertyDescriptor | undefined

  beforeEach(() => {
    MockResizeObserver.instances = []
    vi.stubGlobal('ResizeObserver', MockResizeObserver)
    originalGetBCR = HTMLElement.prototype.getBoundingClientRect
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (this.classList.contains('wii-log-line') || this.classList.contains('wii-conversation-row')) {
        return makeDomRect(simulateRowHeight(this))
      }
      if (this.classList.contains('wii-log-list') || this.classList.contains('wii-conversation-rows')) {
        return makeDomRect(containerClientHeight(this))
      }
      return originalGetBCR.call(this)
    }

    originalClientHeight = Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight')
    originalScrollHeight = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollHeight')
    Object.defineProperty(Element.prototype, 'clientHeight', {
      configurable: true,
      get(this: HTMLElement) {
        if (this.classList.contains('wii-log-list') || this.classList.contains('wii-conversation-rows')) {
          return containerClientHeight(this)
        }
        return originalClientHeight?.get?.call(this) ?? 0
      },
    })
    Object.defineProperty(Element.prototype, 'scrollHeight', {
      configurable: true,
      get(this: HTMLElement) {
        if (this.classList.contains('wii-log-list') || this.classList.contains('wii-conversation-rows')) {
          return Math.max(containerClientHeight(this), contentOuterHeight(this))
        }
        return originalScrollHeight?.get?.call(this) ?? 0
      },
    })
  })

  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = originalGetBCR
    if (originalClientHeight) {
      Object.defineProperty(Element.prototype, 'clientHeight', originalClientHeight)
    }
    if (originalScrollHeight) {
      Object.defineProperty(Element.prototype, 'scrollHeight', originalScrollHeight)
    }
    vi.unstubAllGlobals()
  })

  describe('LogViewer virtualization', () => {
    it('keeps 5,000-row DOM bounded, aligns spacer geometry with offsets and supports filter/scroll/aria-live', () => {
      const logs = makeLogs(5_000)
      const { container, rerender } = render(
        <UIProvider>
          <LogViewer entries={logs} height={240} virtualized={true} />
        </UIProvider>,
      )
      flushObservers()

      const list = container.querySelector<HTMLDivElement>('.wii-log-list')!
      expect(list.getAttribute('role')).toBe('log')
      expect(list.getAttribute('data-virtualized')).toBe('')
      expect(list.getAttribute('tabindex')).toBe('0')
      expect(list.getAttribute('aria-live')).toBe('polite')
      expect(list.style.display).toBe('block')
      expect(list.style.maxHeight).toBe('240px')

      // 初始在底部跟随最新日志，aria-live 为 polite；渲染行数远小于 5,000。
      let rendered = Array.from(container.querySelectorAll<HTMLElement>('.wii-log-line'))
      expect(rendered.length).toBeGreaterThan(0)
      expect(rendered.length).toBeLessThan(60)
      const body = list.querySelector<HTMLElement>('[data-virtual-window-body]')!
      expect(body.style.position).toBe('relative')
      expect(rendered[rendered.length - 1]!.dataset.logId).toBe('log-4999')
      expect(Number.parseFloat(rendered[rendered.length - 1]!.style.top) + simulateRowHeight(rendered[rendered.length - 1]!)).toBeLessThanOrEqual(
        Number.parseFloat(body.style.height),
      )

      // 向上滚回顶部：窗口重算，首行 data-index=0、top=0，aria-live 切换为 off。
      list.scrollTop = 0
      fireEvent.scroll(list)
      rendered = Array.from(container.querySelectorAll<HTMLElement>('.wii-log-line'))
      expect(list.getAttribute('aria-live')).toBe('off')
      expect(rendered.length).toBeLessThan(60)
      expect(rendered[0]!.dataset.index).toBe('0')
      expect(rendered[0]!.dataset.logId).toBe('log-0')
      expect(rendered[0]!.style.position).toBe('absolute')
      expect(Number.parseFloat(rendered[0]!.style.top)).toBe(0)
      expect(rendered[0]!.querySelector('.wii-log-ts')).not.toBeNull()
      expect(rendered[0]!.querySelector('.wii-log-msg')).not.toBeNull()

      // 检查绝对定位相邻行的间距与测量高度 + gap(4px) 一致（顶部/底部 spacer 与窗口索引一致）。
      flushObservers()
      rendered = Array.from(container.querySelectorAll<HTMLElement>('.wii-log-line'))
      const indices = rendered.map(row => Number(row.dataset.index))
      for (let k = 1; k < indices.length; k += 1) {
        expect(indices[k]).toBe(indices[k - 1]! + 1)
      }
      for (let k = 1; k < rendered.length; k += 1) {
        const prevId = rendered[k - 1]!.dataset.logId!
        const prevOriginalIndex = logs.findIndex(l => l.id === prevId)
        const expectedStep = logRowHeights([logs[prevOriginalIndex]!])[0]! + 4
        expect(Number.parseFloat(rendered[k]!.style.top) - Number.parseFloat(rendered[k - 1]!.style.top)).toBe(
          expectedStep,
        )
      }

      // 用户在顶部时追加日志不强制拉到底部，aria-live 保持 off。
      const extraLog: LogEntry = { id: 'log-extra-1', timestamp: '12:00:00', level: 'info', message: '追加的新日志' }
      rerender(
        <UIProvider>
          <LogViewer entries={[...logs, extraLog]} height={240} virtualized={true} />
        </UIProvider>,
      )
      expect(list.scrollTop).toBe(0)
      expect(list.getAttribute('aria-live')).toBe('off')

      // 回滚到底部恢复 polite，随后追加日志保持吸底并渲染最新条目。
      list.scrollTop = list.scrollHeight - list.clientHeight
      fireEvent.scroll(list)
      expect(list.getAttribute('aria-live')).toBe('polite')
      const extraLog2: LogEntry = { id: 'log-extra-2', timestamp: '12:00:01', level: 'warn', message: '底部追加的第二条日志' }
      rerender(
        <UIProvider>
          <LogViewer entries={[...logs, extraLog, extraLog2]} height={240} virtualized={true} />
        </UIProvider>,
      )
      flushObservers()
      rendered = Array.from(container.querySelectorAll<HTMLElement>('.wii-log-line'))
      expect(rendered[rendered.length - 1]!.dataset.logId).toBe('log-extra-2')
      expect(list.scrollTop).toBe(list.scrollHeight - list.clientHeight)

      // 筛选 ERROR：滚动重置到顶部、窗口按筛选结果重算且命中项可见、全部行均为 error。
      fireEvent.click(screen.getByRole('button', { name: 'ERROR' }))
      expect(list.scrollTop).toBe(0)
      const errorEntries = [...logs, extraLog, extraLog2].filter(e => e.level === 'error')
      const errorOffsets = expectedOffsets(errorEntries)
      rendered = Array.from(container.querySelectorAll<HTMLElement>('.wii-log-line'))
      expect(rendered.length).toBeGreaterThan(0)
      expect(rendered.length).toBeLessThan(60)
      expect(rendered.every(row => row.dataset.level === 'error')).toBe(true)
      expect(rendered[0]!.dataset.logId).toBe(errorEntries[0]!.id)
      expect(Number.parseFloat(rendered[0]!.style.top)).toBe(errorOffsets[0])

      // 关键词筛选与空态。
      const search = screen.getByRole('searchbox', { name: '搜索日志' })
      fireEvent.change(search, { target: { value: '绝不存在的日志内容-xyz' } })
      expect(list.scrollTop).toBe(0)
      expect(container.querySelector('.wii-log-empty')?.textContent).toBe('无匹配日志')
      fireEvent.click(screen.getByRole('button', { name: 'ALL' }))
      fireEvent.change(search, { target: { value: '普通日志消息 7' } })
      expect(screen.getByText('普通日志消息 7')).toBeInTheDocument()
    })

    it('supports custom aria-label and localized default logList label', () => {
      const logs = makeLogs(5)
      const { container, rerender } = render(
        <UIProvider>
          <LogViewer entries={logs} virtualized />
        </UIProvider>,
      )
      expect(screen.getByRole('log', { name: '日志列表' })).toBeInTheDocument()

      rerender(
        <UIProvider>
          <LogViewer entries={logs} virtualized aria-label="自定义日志区" />
        </UIProvider>,
      )
      expect(screen.getByRole('log', { name: '自定义日志区' })).toBeInTheDocument()

      rerender(
        <UIProvider locale="en-US" messages={enUSMessages}>
          <LogViewer entries={logs} virtualized />
        </UIProvider>,
      )
      expect(screen.getByRole('log', { name: 'Log list' })).toBeInTheDocument()

      rerender(
        <UIProvider locale="ja-JP" messages={jaJPMessages}>
          <LogViewer entries={logs} virtualized />
        </UIProvider>,
      )
      expect(screen.getByRole('log', { name: 'ログ一覧' })).toBeInTheDocument()

      rerender(
        <UIProvider locale="ar-SA" messages={arSAMessages}>
          <LogViewer entries={logs} virtualized />
        </UIProvider>,
      )
      expect(screen.getByRole('log', { name: 'قائمة السجلات' })).toBeInTheDocument()
      expect(container.querySelector('.wii-log-list')).not.toBeNull()
    })

    it('keeps non-virtual DOM intact for small data and respects virtualized auto threshold (>80)', () => {
      const small = makeLogs(3)
      const { container, rerender } = render(
        <UIProvider>
          <LogViewer entries={small} />
        </UIProvider>,
      )
      let list = container.querySelector<HTMLDivElement>('.wii-log-list')!
      expect(list.hasAttribute('data-virtualized')).toBe(false)
      expect(list.hasAttribute('tabindex')).toBe(false)
      expect(list.getAttribute('aria-live')).toBe('polite')
      expect(list.style.display).not.toBe('block')
      expect(list.style.maxHeight).toBe('240px')
      expect(container.querySelector('[data-virtual-window-body]')).toBeNull()
      expect(container.querySelectorAll('.wii-log-line')).toHaveLength(3)
      expect(container.querySelectorAll('.wii-log-line')[0]!.hasAttribute('data-index')).toBe(false)

      // 默认 auto 阈值为 visible.length > 80：80 条不启用，81 条启用。
      rerender(
        <UIProvider>
          <LogViewer entries={makeLogs(80)} />
        </UIProvider>,
      )
      expect(container.querySelector('.wii-log-list')!.hasAttribute('data-virtualized')).toBe(false)
      expect(container.querySelectorAll('.wii-log-line')).toHaveLength(80)

      rerender(
        <UIProvider>
          <LogViewer entries={makeLogs(81)} />
        </UIProvider>,
      )
      expect(container.querySelector('.wii-log-list')!.hasAttribute('data-virtualized')).toBe(true)
      expect(container.querySelectorAll('.wii-log-line').length).toBeLessThan(81)

      // virtualized={false} 强制关闭虚拟化。
      rerender(
        <UIProvider>
          <LogViewer entries={makeLogs(200)} virtualized={false} />
        </UIProvider>,
      )
      list = container.querySelector<HTMLDivElement>('.wii-log-list')!
      expect(list.hasAttribute('data-virtualized')).toBe(false)
      expect(container.querySelectorAll('.wii-log-line')).toHaveLength(200)
    })
  })

  describe('ConversationList virtualization', () => {
    it('keeps 2,000 conversations bounded and moves focus by index across windows, End/Home, search and callbacks', () => {
      const items = makeConversations(2_000)
      const onSelect = vi.fn()
      const onDelete = vi.fn()
      const { container } = render(
        <UIProvider>
          <ConversationList
            items={items}
            activeId="conv-0"
            onSelect={onSelect}
            onDelete={onDelete}
            virtualized={true}
            maxHeight={360}
          />
        </UIProvider>,
      )
      flushObservers()

      const rowsContainer = container.querySelector<HTMLDivElement>('.wii-conversation-rows')!
      expect(rowsContainer.getAttribute('data-virtualized')).toBe('')
      expect(rowsContainer.style.overflowY).toBe('auto')
      expect(rowsContainer.style.display).toBe('block')
      expect(rowsContainer.style.maxHeight).toBe('360px')
      const body = rowsContainer.querySelector<HTMLElement>('[data-virtual-window-body]')!
      expect(body.style.position).toBe('relative')

      const initialButtons = Array.from(
        container.querySelectorAll<HTMLButtonElement>('.wii-conversation-btn'),
      )
      expect(initialButtons.length).toBeGreaterThan(0)
      expect(initialButtons.length).toBeLessThan(40)
      expect(container.querySelector('[data-conv-id="conv-20"]')).toBeNull()

      // 点击当前渲染的会话项与删除按钮仍回传正确的 id。
      fireEvent.click(initialButtons[0]!)
      expect(onSelect).toHaveBeenCalledWith('conv-0')
      const firstDelete = container.querySelector<HTMLButtonElement>(
        'button[aria-label="删除会话 会话标题 0"]',
      )!
      fireEvent.click(firstDelete)
      expect(onDelete).toHaveBeenCalledWith('conv-0')

      // 从第一项连续 ArrowDown 跨出初始窗口：每一步焦点都落在正确的下一项。
      initialButtons[0]!.focus()
      expect(document.activeElement).toBe(initialButtons[0])
      for (let step = 1; step <= 20; step += 1) {
        fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
        const active = document.activeElement as HTMLButtonElement
        expect(active).not.toBeNull()
        expect(active.dataset.convId).toBe(`conv-${step}`)
        expect(active.textContent).toContain(`会话标题 ${step}`)
      }
      expect(rowsContainer.scrollTop).toBeGreaterThan(0)
      expect(container.querySelector('[data-conv-id="conv-0"]')).toBeNull()

      // ArrowUp 向上回移也按索引生效。
      fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
      expect((document.activeElement as HTMLButtonElement).dataset.convId).toBe('conv-19')

      // End 跳到最后一项并正确 focus，Home 回到第一项并正确 focus。
      fireEvent.keyDown(document.activeElement!, { key: 'End' })
      const lastActive = document.activeElement as HTMLButtonElement
      expect(lastActive.dataset.convId).toBe('conv-1999')
      expect(lastActive.textContent).toContain('会话标题 1999')
      expect(container.querySelector('[data-index="1999"]')).not.toBeNull()

      fireEvent.keyDown(document.activeElement!, { key: 'Home' })
      const homeActive = document.activeElement as HTMLButtonElement
      expect(homeActive.dataset.convId).toBe('conv-0')
      expect(homeActive.textContent).toContain('会话标题 0')
      expect(rowsContainer.scrollTop).toBe(0)

      // 点击跳转后的离屏项（先 End 再点击），回调参数仍准确。
      fireEvent.keyDown(document.activeElement!, { key: 'End' })
      const lastBtn = document.activeElement as HTMLButtonElement
      fireEvent.click(lastBtn)
      expect(onSelect).toHaveBeenCalledWith('conv-1999')

      // 搜索过滤后滚回顶部、键盘按 filtered 顺序移动。
      const search = screen.getByRole('searchbox', { name: '搜索会话' })
      rowsContainer.scrollTop = 5000
      fireEvent.scroll(rowsContainer)
      fireEvent.change(search, { target: { value: '会话标题 199' } })
      expect(rowsContainer.scrollTop).toBe(0)
      const filteredButtons = Array.from(
        container.querySelectorAll<HTMLButtonElement>('.wii-conversation-btn'),
      )
      expect(filteredButtons.length).toBeLessThan(20)
      expect(filteredButtons.length).toBeGreaterThan(0)
      filteredButtons[0]!.focus()
      fireEvent.keyDown(filteredButtons[0]!, { key: 'ArrowDown' })
      const afterSearchDown = document.activeElement as HTMLButtonElement
      expect(afterSearchDown.dataset.convId).not.toBe(filteredButtons[0]!.dataset.convId)
      expect(afterSearchDown.textContent).toContain('会话标题 199')

      // 筛选为 0 条时正常渲染空态。
      fireEvent.change(search, { target: { value: '完全不存在的会话xyz' } })
      expect(container.querySelector('.wii-log-empty')?.textContent).toBe('没有匹配的会话')
      expect(container.querySelectorAll('.wii-conversation-btn')).toHaveLength(0)
    })

    it('keeps non-virtual DOM and auto threshold (>60) behavior unchanged', () => {
      const { container, rerender } = render(
        <UIProvider>
          <ConversationList items={makeConversations(60)} onSelect={vi.fn()} />
        </UIProvider>,
      )
      let rows = container.querySelector<HTMLDivElement>('.wii-conversation-rows')!
      expect(rows.hasAttribute('data-virtualized')).toBe(false)
      expect(rows.getAttribute('style')).toBeNull()
      expect(container.querySelectorAll('.wii-conversation-btn')).toHaveLength(60)
      expect(container.querySelector('[data-conv-id]')).toBeNull()

      rerender(
        <UIProvider>
          <ConversationList items={makeConversations(61)} onSelect={vi.fn()} />
        </UIProvider>,
      )
      rows = container.querySelector<HTMLDivElement>('.wii-conversation-rows')!
      expect(rows.hasAttribute('data-virtualized')).toBe(true)
      expect(container.querySelectorAll('.wii-conversation-btn').length).toBeLessThan(61)

      rerender(
        <UIProvider>
          <ConversationList items={makeConversations(200)} virtualized={false} onSelect={vi.fn()} />
        </UIProvider>,
      )
      rows = container.querySelector<HTMLDivElement>('.wii-conversation-rows')!
      expect(rows.hasAttribute('data-virtualized')).toBe(false)
      expect(container.querySelectorAll('.wii-conversation-btn')).toHaveLength(200)
    })
  })
})
