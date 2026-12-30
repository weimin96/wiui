import { useRef } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  Button,
  RevealValue,
  ScrollMinimap,
  ShortcutHints,
  Table,
  UIProvider,
  type ScrollMinimapSection,
} from '../packages/ui/src/index.js'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('R26 Detail-inspired micro-interactions', () => {
  it('RevealValue reveals raw detail while Alt is held, restores on release, and pins on click', () => {
    render(
      <UIProvider>
        <RevealValue label="本月支出" value="¥1,284.50" detail="1284.50 CNY · 汇率 7.12" />
      </UIProvider>,
    )
    const trigger = screen.getByRole('button', { name: /本月支出/ })
    expect(trigger).toHaveTextContent('¥1,284.50')
    expect(trigger).toHaveAttribute('data-revealed', 'false')

    fireEvent.keyDown(window, { key: 'Alt', altKey: true })
    expect(trigger).toHaveTextContent('1284.50 CNY · 汇率 7.12')
    expect(trigger).toHaveAttribute('data-revealed', 'true')
    fireEvent.keyUp(window, { key: 'Alt', altKey: false })
    expect(trigger).toHaveTextContent('¥1,284.50')
    expect(trigger).toHaveAttribute('data-revealed', 'false')

    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('data-revealed', 'true')
    expect(trigger).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('data-revealed', 'false')
  })

  it('ShortcutHints shows badge and inline hints only while Meta/Control is held', () => {
    render(
      <UIProvider>
        <ShortcutHints.Provider>
          <Button>
            保存
            <ShortcutHints.Hint keys="⌘S" />
          </Button>
          <button type="button" role="menuitem">
            重命名
            <ShortcutHints.Hint variant="inline" keys={['F2']} />
          </button>
        </ShortcutHints.Provider>
      </UIProvider>,
    )
    const hints = document.querySelectorAll('.wii-shortcut-hint')
    expect(hints).toHaveLength(2)
    expect(hints[0]).not.toHaveAttribute('data-active')
    expect(hints[0]).toHaveAttribute('aria-hidden', 'true')

    fireEvent.keyDown(window, { key: 'Meta', metaKey: true })
    expect(hints[0]).toHaveAttribute('data-active')
    expect(hints[0]).not.toHaveAttribute('aria-hidden')
    expect(hints[1]).toHaveTextContent('F2')
    fireEvent.keyUp(window, { key: 'Meta', metaKey: false })
    expect(hints[0]).not.toHaveAttribute('data-active')

    fireEvent.keyDown(window, { key: 'Control', ctrlKey: true })
    expect(hints[0]).toHaveAttribute('data-active')
    fireEvent.keyUp(window, { key: 'Control', ctrlKey: false })
    expect(hints[0]).not.toHaveAttribute('data-active')
  })

  it('ScrollMinimap measures sections, highlights the active marker and jumps with focus ring', async () => {
    const sections: ScrollMinimapSection[] = [
      { id: 'a', label: '摘要' },
      { id: 'b', label: '方案' },
      { id: 'c', label: '决定' },
    ]
    const originalRect = Element.prototype.getBoundingClientRect
    const scrollToMock = vi.fn()
    const originalScrollTo = Element.prototype.scrollTo
    Element.prototype.getBoundingClientRect = function () {
      if (this.classList?.contains('scroll-container')) {
        return { left: 0, top: 0, width: 320, height: 200, right: 320, bottom: 200, x: 0, y: 0, toJSON() {} }
      }
      const section = this.getAttribute?.('data-minimap-section')
      if (section && this.closest?.('.scroll-container')) {
        const top = section === 'a' ? 0 : section === 'b' ? 200 : 400
        return { left: 0, top, width: 300, height: 80, right: 300, bottom: top + 80, x: 0, y: top, toJSON() {} }
      }
      return originalRect.call(this)
    }
    Element.prototype.scrollTo = scrollToMock as unknown as typeof Element.prototype.scrollTo

    function Harness() {
      const ref = useRef<HTMLDivElement | null>(null)
      return (
        <UIProvider>
          <div
            ref={node => {
              ref.current = node
              if (node) {
                Object.defineProperty(node, 'scrollHeight', { configurable: true, value: 600 })
              }
            }}
            className="scroll-container"
          >
            <div data-minimap-section="a">A</div>
            <div data-minimap-section="b">B</div>
            <div data-minimap-section="c">C</div>
          </div>
          <ScrollMinimap containerRef={ref} sections={sections} label="文档导航" height={200} />
        </UIProvider>
      )
    }
    try {
      render(<Harness />)
      const nav = screen.getByRole('navigation', { name: '文档导航' })
      await waitFor(() => expect(nav.querySelectorAll('.wii-minimap-marker')).toHaveLength(3))
      const markers = nav.querySelectorAll<HTMLButtonElement>('.wii-minimap-marker')
      expect(markers[0]).toHaveAttribute('aria-current', 'true')
      expect(markers[1]).toHaveAccessibleName('跳转到：方案')

      fireEvent.click(markers[1]!)
      expect(scrollToMock).toHaveBeenCalledWith(expect.objectContaining({ top: 176 }))
      expect(document.querySelector('[data-minimap-section="b"]')).toHaveClass('wii-minimap-focus-ring')
      expect(markers[1]).toHaveAttribute('aria-current', 'true')
    } finally {
      Element.prototype.getBoundingClientRect = originalRect
      Element.prototype.scrollTo = originalScrollTo
    }
  })

  it('Table renders a synchronized top mirror scrollbar only when horizontally overflowing', async () => {
    const scrollWidthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth')
    const clientWidthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get() {
        return this.classList?.contains('wii-table-wrap') ? 900 : 300
      },
    })
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() {
        return this.classList?.contains('wii-table-wrap') ? 400 : 300
      },
    })
    try {
      render(
        <UIProvider>
          <Table.Root aria-label="宽表">
            <Table.Header>
              <Table.Row>
                <Table.Head>名称</Table.Head>
                <Table.Head>负责人</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              <Table.Row>
                <Table.Cell>索引任务</Table.Cell>
                <Table.Cell>林溪</Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Root>
        </UIProvider>,
      )
      expect(screen.getByRole('table', { name: '宽表' })).toBeInTheDocument()
      const topScroll = await waitFor(() => {
        const node = document.querySelector<HTMLElement>('[data-wii-table-top-scroll]')
        expect(node).toBeTruthy()
        return node!
      })
      const wrap = document.querySelector<HTMLElement>('.wii-table-wrap')!
      wrap.scrollLeft = 140
      fireEvent.scroll(wrap)
      expect(topScroll.scrollLeft).toBe(140)
      topScroll.scrollLeft = 80
      fireEvent.scroll(topScroll)
      expect(wrap.scrollLeft).toBe(80)
      expect(topScroll).toHaveAttribute('aria-hidden', 'true')
    } finally {
      if (scrollWidthDescriptor) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', scrollWidthDescriptor)
      if (clientWidthDescriptor) Object.defineProperty(HTMLElement.prototype, 'clientWidth', clientWidthDescriptor)
    }
  })

  it('Table can opt out of the top mirror scrollbar', async () => {
    const scrollWidthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth')
    const clientWidthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get() {
        return this.classList?.contains('wii-table-wrap') ? 900 : 300
      },
    })
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() {
        return this.classList?.contains('wii-table-wrap') ? 400 : 300
      },
    })
    try {
      render(
        <UIProvider>
          <Table.Root topScrollbar={false} aria-label="无顶部滚动">
            <Table.Body>
              <Table.Row>
                <Table.Cell>内容</Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Root>
        </UIProvider>,
      )
      await new Promise(resolve => setTimeout(resolve, 30))
      expect(document.querySelector('[data-wii-table-top-scroll]')).toBeNull()
    } finally {
      if (scrollWidthDescriptor) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', scrollWidthDescriptor)
      if (clientWidthDescriptor) Object.defineProperty(HTMLElement.prototype, 'clientWidth', clientWidthDescriptor)
    }
  })
})
