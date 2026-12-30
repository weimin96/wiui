import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ClickSpark,
  GlareHover,
  HoldButton,
  LogoLoop,
  MagnifyDock,
  ScrollReveal,
  Stepper,
  TiltCard,
  TextEffect,
  UIProvider,
  type MagnifyDockItem,
  type StepperStep,
} from '../packages/ui/src/index.js'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.matchMedia = undefined as unknown as typeof window.matchMedia
})

describe('R27 React Bits inspired components', () => {
  it('ClickSpark spawns sparks on primary pointer down and skips when disabled', () => {
    const { rerender } = render(
      <UIProvider>
        <ClickSpark sparkCount={6}>
          <button type="button">发布</button>
        </ClickSpark>
      </UIProvider>,
    )
    const host = document.querySelector<HTMLElement>('[data-wii-click-spark]')!
    fireEvent.pointerDown(host, { clientX: 24, clientY: 18, button: 0, pointerType: 'mouse' })
    expect(document.querySelectorAll('.wii-click-spark')).toHaveLength(6)
    fireEvent.pointerDown(host, { clientX: 24, clientY: 18, button: 2, pointerType: 'mouse' })
    expect(document.querySelectorAll('.wii-click-spark')).toHaveLength(6)

    rerender(
      <UIProvider>
        <ClickSpark key="disabled" disabled>
          <button type="button">发布</button>
        </ClickSpark>
      </UIProvider>,
    )
    const disabledHost = document.querySelector<HTMLElement>('[data-wii-click-spark]')!
    fireEvent.pointerDown(disabledHost, { clientX: 24, clientY: 18, button: 0 })
    expect(document.querySelectorAll('.wii-click-spark')).toHaveLength(0)
  })

  it('GlareHover tracks pointer position as percentage CSS variables', async () => {
    render(
      <GlareHover glareOpacity={35} glareSize={60}>
        <span>发布说明</span>
      </GlareHover>,
    )
    const host = document.querySelector<HTMLElement>('.wii-glare-hover')!
    vi.spyOn(host, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
      right: 200,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON() {},
    })
    fireEvent.pointerMove(host, { clientX: 50, clientY: 25, pointerType: 'mouse' })
    await waitFor(() => expect(host.style.getPropertyValue('--wii-glare-x')).toBe('25.0%'))
    expect(host.style.getPropertyValue('--wii-glare-y')).toBe('25.0%')
    expect(host.style.getPropertyValue('--wii-glare-opacity')).toBe('35%')
  })

  it('TiltCard tilts toward pointer edge and returns to rest on leave', async () => {
    render(
      <TiltCard maxTilt={10} scaleOnHover={1.04}>
        <article>项目卡片</article>
      </TiltCard>,
    )
    const host = document.querySelector<HTMLElement>('.wii-tilt-card')!
    vi.spyOn(host, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
      right: 200,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON() {},
    })
    fireEvent.pointerMove(host, { clientX: 200, clientY: 0, pointerType: 'mouse' })
    await waitFor(() => expect(host.style.getPropertyValue('--wii-tilt-rx')).toBe('10.00deg'))
    expect(host.style.getPropertyValue('--wii-tilt-ry')).toBe('10.00deg')
    expect(host.style.getPropertyValue('--wii-tilt-scale')).toBe('1.040')
    expect(host.querySelector('.wii-tilt-card-glare')).toBeTruthy()

    fireEvent.pointerLeave(host)
    await waitFor(() => expect(host.style.getPropertyValue('--wii-tilt-rx')).toBe('0.00deg'))
    expect(host.style.getPropertyValue('--wii-tilt-ry')).toBe('0.00deg')
    expect(host.style.getPropertyValue('--wii-tilt-scale')).toBe('1.000')
  })

  it('ScrollReveal observes intersection and immediately reveals under reduced motion', () => {
    let trigger: ((entries: IntersectionObserverEntry[]) => void) | null = null
    const observe = vi.fn()
    const disconnect = vi.fn()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        root = null
        rootMargin = ''
        thresholds = []
        constructor(callback: IntersectionObserverCallback) {
          trigger = entries => callback(entries, this as unknown as IntersectionObserver)
        }
        observe = observe
        unobserve = vi.fn()
        disconnect = disconnect
        takeRecords = () => []
      },
    )
    render(
      <ScrollReveal direction="up" distance={24} delayMs={90} blur>
        <article>发布步骤</article>
      </ScrollReveal>,
    )
    const host = document.querySelector<HTMLElement>('[data-wii-scroll-reveal]')!
    expect(observe).toHaveBeenCalledWith(host)
    expect(host).toHaveAttribute('data-revealed', 'false')
    expect(host).toHaveAttribute('data-direction', 'up')
    expect(host).toHaveAttribute('data-blur')
    expect(host.style.getPropertyValue('--wii-reveal-distance')).toBe('24px')
    expect(host.style.getPropertyValue('--wii-reveal-delay')).toBe('90ms')

    act(() => {
      trigger?.([{ isIntersecting: true } as IntersectionObserverEntry])
    })
    expect(host).toHaveAttribute('data-revealed', 'true')
    expect(disconnect).toHaveBeenCalled()
  })

  it('ScrollReveal reveals without IntersectionObserver when reduced motion is requested', () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }) as unknown as typeof window.matchMedia
    render(
      <ScrollReveal>
        <span>内容</span>
      </ScrollReveal>,
    )
    expect(document.querySelector('[data-wii-scroll-reveal]')).toHaveAttribute('data-revealed', 'true')
  })

  it('LogoLoop renders a decorative clone that cannot receive focus or duplicate announcements', () => {
    render(
      <LogoLoop items={[<span key="a">Nimbus</span>, <span key="b">Atlas</span>]} label="合作方列表" loopDuration={22} gap={32} reverse />,
    )
    const host = document.querySelector<HTMLElement>('[data-wii-logo-loop]')!
    const groups = host.querySelectorAll('.wii-logo-loop-group')
    expect(groups).toHaveLength(2)
    expect(groups[0]).toHaveAttribute('aria-label', '合作方列表')
    expect(groups[1]).toHaveAttribute('aria-hidden', 'true')
    expect(groups[1]).toHaveAttribute('inert')
    expect(screen.getAllByText('Nimbus')).toHaveLength(2)
    expect(host.style.getPropertyValue('--wii-logo-loop-duration')).toBe('22s')
    expect(host).toHaveAttribute('data-reverse')
  })

  it('Stepper derives statuses from currentStepId, supports interactive jumps and explicit error/optional states', async () => {
    function Demo() {
      const [current, setCurrent] = useState('build')
      const steps: StepperStep[] = [
        { id: 'config', title: '确认配置' },
        { id: 'build', title: '构建产物', description: '生成发布包' },
        { id: 'deploy', title: '部署生产', description: '逐步放量', optional: true },
      ]
      return (
        <UIProvider>
          <Stepper steps={steps} currentStepId={current} onStepClick={setCurrent} aria-label="发布流程" />
        </UIProvider>
      )
    }
    const { unmount } = render(<Demo />)
    const list = screen.getByRole('list', { name: '发布流程' })
    const items = list.querySelectorAll('li')
    expect(items[0]).toHaveAttribute('data-status', 'complete')
    expect(items[1]).toHaveAttribute('data-status', 'current')
    expect(items[1]).toHaveAttribute('aria-current', 'step')
    expect(items[2]).toHaveAttribute('data-status', 'upcoming')
    expect(screen.getByText('可选')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /部署生产/ }))
    expect(items[1]).toHaveAttribute('data-status', 'complete')
    expect(items[2]).toHaveAttribute('data-status', 'current')

    unmount()
    render(
      <UIProvider>
        <Stepper
          steps={[
            { id: 'a', title: '已完成', status: 'complete' },
            { id: 'b', title: '校验失败', status: 'error' },
            { id: 'c', title: '禁用步骤', status: 'disabled' },
          ]}
          onStepClick={vi.fn()}
        />
      </UIProvider>,
    )
    expect(document.querySelectorAll('[data-status="error"]')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /禁用步骤/ })).toBeNull()
  })

  it('MagnifyDock magnifies by pointer proximity, resets on leave and supports selection + arrow keys', async () => {
    const onSelect = vi.fn()
    function Demo() {
      const [active, setActive] = useState('files')
      const items: MagnifyDockItem[] = [
        { id: 'search', label: '搜索', icon: <span>S</span> },
        { id: 'files', label: '文件', icon: <span>F</span> },
        { id: 'alerts', label: '通知', icon: <span>B</span>, badge: 4 },
      ]
      return (
        <UIProvider>
          <MagnifyDock
            items={items.map(item => ({
              ...item,
              active: item.id === active,
              onSelect: () => {
                setActive(item.id)
                onSelect(item.id)
              },
            }))}
            range={110}
            label="快捷工具栏"
          />
        </UIProvider>
      )
    }
    render(<Demo />)
    const toolbar = screen.getByRole('toolbar', { name: '快捷工具栏' })
    const buttons = Array.from(toolbar.querySelectorAll<HTMLButtonElement>('.wii-magnify-dock-item'))
    expect(buttons[2]).toHaveAccessibleName('通知，4')
    expect(buttons[1]).toHaveAttribute('aria-pressed', 'true')

    vi.spyOn(toolbar, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 220, height: 60, right: 220, bottom: 60, x: 0, y: 0, toJSON() {},
    })
    buttons.forEach((button, index) => {
      vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
        left: index * 54, top: 8, width: 46, height: 46, right: index * 54 + 46, bottom: 54, x: index * 54, y: 8, toJSON() {},
      })
    })
    fireEvent.pointerMove(toolbar, { clientX: 23, clientY: 30, pointerType: 'mouse' })
    await waitFor(() => {
      expect(parseFloat(buttons[0]!.style.getPropertyValue('--wii-dock-scale'))).toBeGreaterThan(1.3)
    })
    expect(parseFloat(buttons[2]!.style.getPropertyValue('--wii-dock-scale'))).toBeLessThan(1.3)

    fireEvent.pointerLeave(toolbar)
    expect(buttons[0]!.style.getPropertyValue('--wii-dock-scale')).toBe('1.000')

    buttons[0]!.focus()
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' })
    expect(buttons[1]).toHaveFocus()
    fireEvent.keyDown(buttons[1]!, { key: 'End' })
    expect(buttons[2]).toHaveFocus()
    fireEvent.click(buttons[2]!)
    expect(onSelect).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(buttons[2]).toHaveAttribute('aria-pressed', 'true'))
    expect(buttons[1]).toHaveAttribute('aria-pressed', 'false')
  })

  it('HoldButton confirms only after the hold duration and cancels early release', async () => {
    const onConfirm = vi.fn()
    const { rerender } = render(
      <UIProvider>
        <HoldButton holdDurationMs={90} onConfirm={onConfirm}>
          按住删除
        </HoldButton>
      </UIProvider>,
    )
    const button = screen.getByRole('button', { name: '按住删除' })
    expect(button).toHaveAccessibleDescription(/按住确认/)
    fireEvent.pointerDown(button, { button: 0, pointerId: 1, pointerType: 'mouse' })
    expect(button).toHaveAttribute('data-holding')
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1), { timeout: 1200 })
    expect(button).not.toHaveAttribute('data-holding')
    expect(button.style.getPropertyValue('--wii-hold-progress')).toBe('0')

    onConfirm.mockClear()
    rerender(
      <UIProvider>
        <HoldButton key="cancel" holdDurationMs={90} onConfirm={onConfirm}>
          按住删除
        </HoldButton>
      </UIProvider>,
    )
    const second = screen.getByRole('button', { name: '按住删除' })
    fireEvent.pointerDown(second, { button: 0, pointerId: 2, pointerType: 'mouse' })
    fireEvent.pointerUp(second, { button: 0, pointerId: 2, pointerType: 'mouse' })
    await new Promise(resolve => setTimeout(resolve, 150))
    expect(onConfirm).not.toHaveBeenCalled()

    fireEvent.keyDown(second, { key: ' ' })
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1), { timeout: 1200 })
    fireEvent.keyUp(second, { key: ' ' })
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('TextEffect adds blur and deterministic scramble variants ending on the final text', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    render(
      <UIProvider>
        <TextEffect variant="blur">新版本已就绪</TextEffect>
        <TextEffect variant="scramble" durationMs={160}>
          发布完成
        </TextEffect>
      </UIProvider>,
    )
    const blur = document.querySelector('[data-variant="blur"]')!
    expect(blur).toHaveTextContent('新版本已就绪')
    const scramble = screen.getByLabelText('发布完成')
    expect(scramble).toHaveAttribute('data-variant', 'scramble')
    await waitFor(() => expect(scramble.textContent).toContain('!'), { timeout: 600 })
    await waitFor(() => expect(scramble.textContent).toBe('发布完成'), { timeout: 1200 })
  })
})
