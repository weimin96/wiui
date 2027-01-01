import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Combobox, Slider, UIProvider } from '@weimin96/wiui'

describe('R5.1 Combobox & Slider', () => {
  it('filters Combobox options, guards IME Enter, and selects via keyboard', () => {
    const onChange = vi.fn()
    render(
      <UIProvider>
        <Combobox
          aria-label="选择模型"
          onValueChange={onChange}
          options={[
            { value: 'fast', label: '快速模型', keywords: ['flash'] },
            { value: 'pro', label: '深度推理模型', keywords: ['pro'] },
            { value: 'local', label: '本地轻量模型', keywords: ['edge'] },
          ]}
        />
      </UIProvider>,
    )

    const input = screen.getByRole('combobox', { name: '选择模型' })
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '推理' } })
    expect(screen.getByRole('option', { name: '深度推理模型' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '快速模型' })).toBeNull()

    // IME Enter must not select
    fireEvent.compositionStart(input)
    fireEvent.keyDown(input, { key: 'Enter' })
    fireEvent.compositionEnd(input)
    expect(onChange).not.toHaveBeenCalled()

    // Regular Enter selects active option
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('pro')
    expect(input).toHaveValue('深度推理模型')
  })

  it('updates Slider value and displays unit', () => {
    const onChange = vi.fn()
    render(
      <UIProvider>
        <Slider label="吸附阈值" min={4} max={24} defaultValue={8} unit="px" onValueChange={onChange} />
      </UIProvider>,
    )

    const slider = screen.getByRole('slider', { name: '吸附阈值' })
    expect(screen.getByTestId('slider-value')).toHaveTextContent('8px')
    fireEvent.change(slider, { target: { value: '16' } })
    expect(onChange).toHaveBeenCalledWith(16)
    expect(screen.getByTestId('slider-value')).toHaveTextContent('16px')
  })
})
