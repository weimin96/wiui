import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Button, Card, DropdownMenu, IconButton, OverflowTooltip, Tooltip, UIProvider, type IconButtonProps } from '@weimin96/wiui'

import { resetTooltipGroupTimingForTest } from '../packages/ui/src/components/tooltip.js'

describe('Tooltip', () => {
  beforeEach(resetTooltipGroupTimingForTest)

  it('opens after 650ms on hover, immediately on focus, and stays closed after Escape until leave', () => {
    vi.useFakeTimers()
    try {
      render(
        <UIProvider>
          <Tooltip.Root>
            <Tooltip.Trigger>
              <Button>操作</Button>
            </Tooltip.Trigger>
            <Tooltip.Content>提示说明</Tooltip.Content>
          </Tooltip.Root>
        </UIProvider>,
      )

      const trigger = screen.getByRole('button', { name: '操作' })

      fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
      act(() => {
        vi.advanceTimersByTime(649)
      })
      expect(screen.queryByRole('tooltip')).toBeNull()

      act(() => {
        vi.advanceTimersByTime(1)
      })
      expect(screen.getByRole('tooltip')).toHaveTextContent('提示说明')

      fireEvent.keyDown(window, { key: 'Escape' })
      expect(screen.queryByRole('tooltip')).toBeNull()

      // Moving pointer without leaving does not reopen after Escape
      fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
      act(() => {
        vi.advanceTimersByTime(500)
      })
      expect(screen.queryByRole('tooltip')).toBeNull()

      // Leaving resets Escape suppression; focus opens immediately
      fireEvent.pointerLeave(trigger)
      fireEvent.focus(trigger)
      expect(screen.getByRole('tooltip')).toHaveTextContent('提示说明')
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    { delayDuration: undefined, skipDelayDuration: undefined, firstDelay: 650, nextDelay: 250 },
    { delayDuration: 400, skipDelayDuration: 80, firstDelay: 400, nextDelay: 80 },
  ])('uses $firstDelay ms initially and after the warm window, $nextDelay ms during it', ({ delayDuration, skipDelayDuration, firstDelay, nextDelay }) => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date('2027-01-01T00:00:00Z'))
      render(<UIProvider>
        {['第一项', '第二项'].map(label => <Tooltip.Root key={label} delayDuration={delayDuration} skipDelayDuration={skipDelayDuration}>
          <Tooltip.Trigger><Button>{label}</Button></Tooltip.Trigger>
          <Tooltip.Content>{label}说明</Tooltip.Content>
        </Tooltip.Root>)}
      </UIProvider>)
      const first = screen.getByRole('button', { name: '第一项' })
      const second = screen.getByRole('button', { name: '第二项' })
      const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })
      fireEvent.pointerEnter(first, { pointerType: 'mouse' })
      advance(firstDelay - 1)
      expect(screen.queryByRole('tooltip')).toBeNull()
      advance(1)
      expect(screen.getByRole('tooltip')).toHaveTextContent('第一项说明')
      fireEvent.pointerLeave(first)
      advance(79)
      expect(screen.getByRole('tooltip')).toHaveTextContent('第一项说明')
      advance(1)
      expect(screen.queryByRole('tooltip')).toBeNull()
      // A hover that begins inside the 600ms warm window uses the shorter delay.
      advance(599)
      fireEvent.pointerEnter(second, { pointerType: 'mouse' })
      advance(nextDelay - 1)
      expect(screen.queryByRole('tooltip')).toBeNull()
      advance(1)
      expect(screen.getByRole('tooltip')).toHaveTextContent('第二项说明')
      fireEvent.pointerLeave(second)
      advance(80)
      expect(screen.queryByRole('tooltip')).toBeNull()
      // At exactly 600ms the original, longer delay applies again.
      advance(600)
      fireEvent.pointerEnter(first, { pointerType: 'mouse' })
      advance(firstDelay - 1)
      expect(screen.queryByRole('tooltip')).toBeNull()
      advance(1)
      expect(screen.getByRole('tooltip')).toHaveTextContent('第一项说明')
      fireEvent.keyDown(window, { key: 'Escape' })
      expect(screen.queryByRole('tooltip')).toBeNull()
      // During the warm window, an almost-completed hover is still cancellable.
      fireEvent.pointerEnter(second, { pointerType: 'mouse' })
      advance(nextDelay - 1)
      fireEvent.pointerLeave(second)
      advance(firstDelay + 80)
      expect(screen.queryByRole('tooltip')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('merges and deduplicates permanent description IDs, tracks updates while open, and restores the exact caller value', () => {
    vi.useFakeTimers()
    try {
      const original = 'scope-note   retention-note scope-note'
      function Demo({ description }: { description: string }) {
        return <UIProvider>
          <p id="scope-note">仅授权指定目录。</p>
          <p id="retention-note">记录保留七天。</p>
          <p id="new-note">新权限说明。</p>
          <Tooltip.Root delayDuration={0} skipDelayDuration={0}>
            <Tooltip.Trigger><Button aria-describedby={description}>查看授权</Button></Tooltip.Trigger>
            <Tooltip.Content>补充快捷提示</Tooltip.Content>
          </Tooltip.Root>
        </UIProvider>
      }
      const { rerender } = render(<Demo description={original} />)
      const trigger = screen.getByRole('button', { name: '查看授权' })
      expect(trigger).toHaveAttribute('aria-describedby', original)
      fireEvent.focus(trigger)
      const tooltipId = screen.getByRole('tooltip').id
      expect(trigger).toHaveAttribute('aria-describedby', 'scope-note retention-note ' + tooltipId)
      const updated = 'scope-note new-note'
      rerender(<Demo description={updated} />)
      expect(trigger).toHaveAttribute('aria-describedby', updated + ' ' + tooltipId)
      fireEvent.keyDown(window, { key: 'Escape' })
      expect(screen.queryByRole('tooltip')).toBeNull()
      expect(trigger).toHaveAttribute('aria-describedby', updated)
      fireEvent.blur(trigger)
      fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
      act(() => vi.advanceTimersByTime(0))
      expect(trigger).toHaveAttribute('aria-describedby', updated + ' ' + tooltipId)
      fireEvent.pointerLeave(trigger)
      act(() => vi.advanceTimersByTime(80))
      expect(screen.queryByRole('tooltip')).toBeNull()
      expect(trigger).toHaveAttribute('aria-describedby', updated)
      rerender(<Demo description={original} />)
      expect(trigger).toHaveAttribute('aria-describedby', original)
    } finally {
      vi.useRealTimers()
    }
  })

  it('a prop-forwarding tooltip icon adapter remains a functional DropdownMenu trigger with permanent descriptions and restored focus', async () => {
    const adapterRef = vi.fn()
    const onSelect = vi.fn()
    function TippedIconButton({ tooltip, ...props }: IconButtonProps) {
      return <Tooltip.Root><Tooltip.Trigger><IconButton {...props} /></Tooltip.Trigger><Tooltip.Content>{tooltip}</Tooltip.Content></Tooltip.Root>
    }
    render(<UIProvider>
      <p id="scope-limit">仅查看授权范围。</p>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          <TippedIconButton ref={adapterRef} aria-label="更多说明" aria-describedby="scope-limit" tooltip="查看说明菜单">⋯</TippedIconButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={onSelect}>查看列表</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </UIProvider>)
    const trigger = screen.getByRole('button', { name: '更多说明' })
    expect(adapterRef).toHaveBeenCalledWith(trigger)
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    act(() => trigger.focus())
    expect(trigger).toHaveAttribute('aria-describedby', 'scope-limit ' + screen.getByRole('tooltip').id)
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const menuItem = await screen.findByRole('menuitem', { name: '查看列表' })
    await waitFor(() => expect(menuItem).toHaveFocus())
    fireEvent.keyDown(menuItem, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(trigger).toHaveAttribute('aria-describedby', 'scope-limit')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('dismisses the tooltip when a live trigger is removed from its owner', async () => {
    function Demo({ show }: { show: boolean }) {
      return <UIProvider><Tooltip.Root>
        {show && <Tooltip.Trigger><Button>临时设备</Button></Tooltip.Trigger>}
        <Tooltip.Content>连接状态</Tooltip.Content>
      </Tooltip.Root></UIProvider>
    }
    const { rerender } = render(<Demo show />)
    const trigger = screen.getByRole('button', { name: '临时设备' })
    act(() => trigger.focus())
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
    rerender(<Demo show={false} />)
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
  })

  it('does not open on quick hover pass-through', () => {
    vi.useFakeTimers()
    try {
      render(
        <Tooltip.Root>
          <Tooltip.Trigger>
            <Button>快划</Button>
          </Tooltip.Trigger>
          <Tooltip.Content>不应弹出</Tooltip.Content>
        </Tooltip.Root>,
      )

      const trigger = screen.getByRole('button', { name: '快划' })
      fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
      act(() => {
        vi.advanceTimersByTime(649)
      })
      fireEvent.pointerLeave(trigger)
      act(() => {
        vi.advanceTimersByTime(650)
      })
      expect(screen.queryByRole('tooltip')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Card', () => {
  it('keeps secondary action buttons independent from primary card activation', () => {
    const onOpen = vi.fn()
    const onMenu = vi.fn()

    render(
      <UIProvider>
        <Card.Root interactive>
          <Card.Header>
            <Card.Title>
              <Card.PrimaryAction onClick={onOpen}>
                <OverflowTooltip text="超长路径 /workspace/projects/wii-ui/docs/pilots.md" />
              </Card.PrimaryAction>
            </Card.Title>
            <Card.Actions>
              <IconButton aria-label="更多操作" onClick={onMenu}>
                ⋮
              </IconButton>
            </Card.Actions>
          </Card.Header>
          <Card.Content>卡片摘要</Card.Content>
        </Card.Root>
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: '更多操作' }))
    expect(onMenu).toHaveBeenCalledTimes(1)
    expect(onOpen).not.toHaveBeenCalled()

    fireEvent.click(screen.getByText('超长路径 /workspace/projects/wii-ui/docs/pilots.md'))
    expect(onOpen).toHaveBeenCalledTimes(1)
  })
})
