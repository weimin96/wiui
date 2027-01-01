import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Button, IconButton, Input, UIProvider } from '@weimin96/wiui'

describe('Button', () => {
  it('defaults type to button and exposes variant/size attributes', () => {
    render(
      <UIProvider>
        <Button variant="primary" size="sm">
          保存修改
        </Button>
      </UIProvider>,
    )

    const btn = screen.getByRole('button', { name: '保存修改' })
    expect(btn).toHaveAttribute('type', 'button')
    expect(btn).toHaveAttribute('data-variant', 'primary')
    expect(btn).toHaveAttribute('data-size', 'sm')
  })

  it('does not flash spinner for 80ms request and shows spinner after 150ms', () => {
    vi.useFakeTimers()
    try {
      const { rerender } = render(
        <Button loading={true}>保存修改</Button>,
      )

      const btn = screen.getByRole('button', { name: '保存修改' })
      expect(btn).toHaveAttribute('aria-busy', 'true')
      expect(btn.querySelector('[data-wii-spinner]')).toBeNull()

      act(() => {
        vi.advanceTimersByTime(80)
      })
      expect(btn.querySelector('[data-wii-spinner]')).toBeNull()

      act(() => {
        vi.advanceTimersByTime(70)
      })
      expect(btn.querySelector('[data-wii-spinner]')).not.toBeNull()

      rerender(<Button loading={false}>保存修改</Button>)
      expect(btn).not.toHaveAttribute('aria-busy')
      expect(btn.querySelector('[data-wii-spinner]')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('blocks duplicate clicks while loading and preserves focus for retry after failure', () => {
    vi.useFakeTimers()
    try {
      let submissions = 0
      function SaveForm() {
        const [loading, setLoading] = useState(false)
        const handleSave = () => {
          submissions += 1
          setLoading(true)
          setTimeout(() => setLoading(false), 500)
        }
        return (
          <Button variant="primary" loading={loading} onClick={handleSave}>
            保存修改
          </Button>
        )
      }

      render(<SaveForm />)
      const btn = screen.getByRole('button', { name: '保存修改' })
      btn.focus()
      expect(btn).toHaveFocus()

      for (let i = 0; i < 10; i += 1) {
        fireEvent.click(btn)
      }
      expect(submissions).toBe(1)
      expect(btn).toHaveFocus()

      act(() => {
        vi.advanceTimersByTime(500)
      })
      expect(btn).toHaveFocus()

      fireEvent.click(btn)
      expect(submissions).toBe(2)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('IconButton', () => {
  it('renders accessible name from aria-label', () => {
    const onClick = vi.fn()
    render(
      <IconButton aria-label="删除条目" onClick={onClick}>
        <svg aria-hidden="true" />
      </IconButton>,
    )

    const btn = screen.getByRole('button', { name: '删除条目' })
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe('Input', () => {
  it('ignores Enter during IME composition and triggers onEnter after composition ends', () => {
    const onEnter = vi.fn()
    const onSubmit = vi.fn(e => e.preventDefault())

    render(
      <form onSubmit={onSubmit}>
        <Input aria-label="对象名称" onEnter={onEnter} />
      </form>,
    )

    const input = screen.getByRole('textbox', { name: '对象名称' })

    fireEvent.compositionStart(input)
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onEnter).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()

    fireEvent.compositionEnd(input)
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onEnter).toHaveBeenCalledTimes(1)
  })

  it('sets aria-invalid when invalid is true', () => {
    render(<Input aria-label="名称" invalid />)
    expect(screen.getByRole('textbox', { name: '名称' })).toHaveAttribute('aria-invalid', 'true')
  })
})
