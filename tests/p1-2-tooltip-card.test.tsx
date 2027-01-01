import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button, Card, IconButton, OverflowTooltip, Tooltip, UIProvider } from '@weimin96/wiui'

describe('Tooltip', () => {
  it('opens after 400ms on hover, immediately on focus, and stays closed after Escape until leave', () => {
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
        vi.advanceTimersByTime(300)
      })
      expect(screen.queryByRole('tooltip')).toBeNull()

      act(() => {
        vi.advanceTimersByTime(100)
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
        vi.advanceTimersByTime(120)
      })
      fireEvent.pointerLeave(trigger)
      act(() => {
        vi.advanceTimersByTime(500)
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
