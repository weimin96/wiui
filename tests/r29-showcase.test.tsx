import { useRef } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  AnimatedBeam,
  AuroraBackground,
  BentoGrid,
  BorderBeam,
  FlipCard,
  LampEffect,
  OrbitingCircles,
  TextureCard,
  UIProvider,
} from '../packages/ui/src/index.js'

function rect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left, top, width, height, right: left + width, bottom: top + height, x: left, y: top,
    toJSON() { return {} },
  } as DOMRect
}

describe('R29 showcase layout and motion primitives', () => {
  it('BentoGrid exposes column, gap, row height and item span metadata', () => {
    render(
      <UIProvider>
        <BentoGrid.Root columns={4} gap={12} rowHeight={120} dense aria-label="能力网格">
          <BentoGrid.Item span={2} rowSpan={2} featured>
            主卡片
          </BentoGrid.Item>
          <BentoGrid.Item span="full">通栏</BentoGrid.Item>
          <BentoGrid.Item span={4} rowSpan={3}>
            大格
          </BentoGrid.Item>
        </BentoGrid.Root>
      </UIProvider>,
    )
    const grid = screen.getByLabelText('能力网格')
    expect(grid).toHaveAttribute('data-wii-bento-grid', '')
    expect(grid).toHaveAttribute('data-dense', '')
    expect(grid.style.getPropertyValue('--wii-bento-columns')).toBe('4')
    expect(grid.style.getPropertyValue('--wii-bento-gap')).toBe('12px')
    expect(grid.style.getPropertyValue('--wii-bento-row-height')).toBe('120px')
    const items = grid.querySelectorAll('.wii-bento-item')
    expect(items[0]).toHaveAttribute('data-span', '2')
    expect(items[0]).toHaveAttribute('data-row-span', '2')
    expect(items[0]).toHaveAttribute('data-featured', '')
    expect(items[1]).toHaveAttribute('data-span', 'full')
    expect(items[2]).toHaveAttribute('data-span', '4')
    expect(items[2]).toHaveAttribute('data-row-span', '3')
  })

  it('BorderBeam configures arc, duration, delay, direction and pause state', () => {
    const { rerender } = render(
      <BorderBeam size={0.25} durationMs={5000} delayMs={300} reverse colorFrom="#aaa" colorTo="#bbb" className="demo-beam">
        <article>内容</article>
      </BorderBeam>,
    )
    const root = document.querySelector<HTMLElement>('.demo-beam')!
    expect(root).toHaveAttribute('data-reverse', '')
    expect(root.style.getPropertyValue('--wii-beam-arc')).toBe('90deg')
    expect(root.style.getPropertyValue('--wii-beam-duration')).toBe('5000ms')
    expect(root.style.getPropertyValue('--wii-beam-delay')).toBe('-300ms')
    expect(root.style.getPropertyValue('--wii-beam-from')).toBe('#aaa')
    const ring = root.querySelector('.wii-border-beam-ring')!
    expect(ring).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('内容')).toBeInTheDocument()

    rerender(
      <BorderBeam paused>
        <article>内容</article>
      </BorderBeam>,
    )
    expect(document.querySelector('.wii-border-beam')).toHaveAttribute('data-paused', '')
  })

  it('OrbitingCircles sets radius, path visibility and per-item orbit variables', () => {
    const { unmount } = render(
      <UIProvider>
        <OrbitingCircles.Root radius={90} aria-label="环绕轨道">
          <span>中心</span>
          <OrbitingCircles.Item durationMs={14000} delayMs={600} reverse startAngle={45}>
            <span role="img" aria-label="搜索">S</span>
          </OrbitingCircles.Item>
        </OrbitingCircles.Root>
      </UIProvider>,
    )
    const root = screen.getByRole('group', { name: '环绕轨道' })
    expect(root.style.getPropertyValue('--wii-orbit-radius')).toBe('90px')
    expect(root.querySelector('.wii-orbiting-path')).toBeInTheDocument()
    expect(screen.getByText('中心')).toBeInTheDocument()
    const item = root.querySelector<HTMLElement>('.wii-orbit-item')!
    expect(item).toHaveAttribute('data-reverse', '')
    expect(item.style.getPropertyValue('--wii-orbit-start')).toBe('45deg')
    expect(item.style.getPropertyValue('--wii-orbit-duration')).toBe('14000ms')
    expect(item.style.getPropertyValue('--wii-orbit-delay')).toBe('-600ms')
    expect(screen.getByRole('img', { name: '搜索' })).toBeInTheDocument()
    unmount()

    const { rerender } = render(
      <OrbitingCircles.Root radius={50} showPath={false}>
        <span>无路径</span>
      </OrbitingCircles.Root>,
    )
    expect(document.querySelectorAll('.wii-orbiting-path')).toHaveLength(0)
    rerender(
      <OrbitingCircles.Root radius={50} showPath>
        <span>有路径</span>
      </OrbitingCircles.Root>,
    )
    expect(document.querySelectorAll('.wii-orbiting-path')).toHaveLength(1)
  })

  it('AnimatedBeam measures endpoints, builds a curved path and applies dash animation variables', () => {
    function Harness() {
      const container = useRef<HTMLDivElement | null>(null)
      const from = useRef<HTMLDivElement | null>(null)
      const to = useRef<HTMLDivElement | null>(null)
      return (
        <UIProvider>
          <div ref={container} className="beam-wrap">
            <div ref={from} className="beam-from">A</div>
            <div ref={to} className="beam-to">B</div>
            <AnimatedBeam
              containerRef={container}
              fromRef={from}
              toRef={to}
              curvature={0.2}
              durationMs={3000}
              delayMs={400}
              reverse
              gradientFrom="#111"
              gradientTo="#222"
            />
          </div>
        </UIProvider>
      )
    }
    render(<Harness />)
    const wrap = document.querySelector<HTMLElement>('.beam-wrap')!
    const from = document.querySelector<HTMLElement>('.beam-from')!
    const to = document.querySelector<HTMLElement>('.beam-to')!
    vi.spyOn(wrap, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 200))
    vi.spyOn(from, 'getBoundingClientRect').mockReturnValue(rect(20, 80, 60, 40))
    vi.spyOn(to, 'getBoundingClientRect').mockReturnValue(rect(320, 70, 60, 40))
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    const svg = wrap.querySelector<SVGSVGElement>('.wii-animated-beam')!
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('data-reverse', '')
    expect(svg.style.getPropertyValue('--wii-beam-duration')).toBe('3000ms')
    expect(svg.style.getPropertyValue('--wii-beam-delay')).toBe('-400ms')
    expect(svg.style.getPropertyValue('--wii-beam-length')).not.toBe('')
    expect(svg.style.getPropertyValue('--wii-beam-segment')).not.toBe('')
    const base = svg.querySelector('.wii-animated-beam-base')!
    const animated = svg.querySelector<SVGPathElement>('.wii-animated-beam-path')!
    expect(base.getAttribute('d')).toMatch(/^M 50\.00 100\.00 Q .+ 350\.00 90\.00$/)
    expect(animated.getAttribute('d')).toBe(base.getAttribute('d'))
    expect(animated.style.strokeDasharray).not.toBe('')
    expect(animated.getAttribute('stroke')).toMatch(/^url\(#wii-beam-/)
    expect(svg.querySelectorAll('stop').length).toBe(2)
  })

  it('AuroraBackground renders decorative layers and intensity without hiding content', () => {
    render(
      <UIProvider>
        <AuroraBackground intensity="vivid" aria-label="极光区域">
          <h2>为本地模型打造的轻盈工作台</h2>
        </AuroraBackground>
      </UIProvider>,
    )
    const root = screen.getByLabelText('极光区域')
    expect(root).toHaveAttribute('data-wii-aurora', '')
    expect(root).toHaveAttribute('data-intensity', 'vivid')
    const layers = root.querySelectorAll('.wii-aurora-layer')
    expect(layers).toHaveLength(2)
    layers.forEach(layer => expect(layer).toHaveAttribute('aria-hidden', 'true'))
    expect(screen.getByRole('heading', { name: '为本地模型打造的轻盈工作台' })).toBeInTheDocument()
  })

  it('LampEffect sets tone, duration and active state', () => {
    const { rerender } = render(
      <LampEffect tone="warm" durationMs={800} active data-testid="lamp">
        <h2>把想法变成可发布的产品</h2>
      </LampEffect>,
    )
    const lamp = screen.getByTestId('lamp')
    expect(lamp).toHaveAttribute('data-active', '')
    expect(lamp).toHaveAttribute('data-tone', 'warm')
    expect(lamp.style.getPropertyValue('--wii-lamp-duration')).toBe('800ms')
    expect(lamp.querySelector('.wii-lamp-stage')).toHaveAttribute('aria-hidden', 'true')
    expect(lamp.querySelector('.wii-lamp-cone')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '把想法变成可发布的产品' })).toBeInTheDocument()

    rerender(
      <LampEffect tone="primary" active={false} data-testid="lamp">
        <h2>把想法变成可发布的产品</h2>
      </LampEffect>,
    )
    expect(screen.getByTestId('lamp')).not.toHaveAttribute('data-active')
    expect(screen.getByTestId('lamp')).toHaveAttribute('data-tone', 'primary')
  })

  it('TextureCard exposes grain and interactive slot', () => {
    render(
      <TextureCard interactive grain={0.72} data-testid="texture">
        <h3>发布体验摘要</h3>
      </TextureCard>,
    )
    const card = screen.getByTestId('texture')
    expect(card).toHaveAttribute('data-wii-texture-card', '')
    expect(card).toHaveAttribute('data-interactive', '')
    expect(card.style.getPropertyValue('--wii-texture-opacity')).toBe('0.72')
    expect(card.querySelector('.wii-texture-card-content')).toContainElement(screen.getByRole('heading'))
  })

  it('FlipCard toggles on click, supports hover trigger and respects controlled state', async () => {
    const user = userEvent.setup()
    const onFlip = vi.fn()
    const { rerender } = render(
      <FlipCard
        front={<span>正面内容</span>}
        back={<span>背面答案</span>}
        label="知识卡"
        height={200}
        onFlippedChange={onFlip}
      />,
    )
    const card = screen.getByRole('button', { name: '知识卡' })
    expect(card).toHaveAttribute('aria-pressed', 'false')
    expect(card.style.getPropertyValue('--wii-flip-height')).toBe('200px')
    expect(card.querySelector('.wii-flip-card-back')).toHaveAttribute('aria-hidden', 'true')
    await user.click(card)
    expect(card).toHaveAttribute('aria-pressed', 'true')
    expect(onFlip).toHaveBeenCalledWith(true)
    expect(card.querySelector('.wii-flip-card-front')).toHaveAttribute('aria-hidden', 'true')
    expect(card.querySelector('.wii-flip-card-back')).not.toHaveAttribute('aria-hidden')

    rerender(
      <FlipCard key="hover" front={<span>正面</span>} back={<span>背面</span>} label="悬停卡片" trigger="hover" />,
    )
    const hoverCard = screen.getByRole('button', { name: '悬停卡片' })
    fireEvent.pointerEnter(hoverCard)
    expect(hoverCard).toHaveAttribute('aria-pressed', 'true')
    fireEvent.pointerLeave(hoverCard)
    expect(hoverCard).toHaveAttribute('aria-pressed', 'false')

    rerender(
      <FlipCard key="controlled" front={<span>正面</span>} back={<span>背面</span>} label="受控卡片" flipped />,
    )
    const controlled = screen.getByRole('button', { name: '受控卡片' })
    expect(controlled).toHaveAttribute('aria-pressed', 'true')
    await user.click(controlled)
    expect(controlled).toHaveAttribute('aria-pressed', 'true')
  })
})
