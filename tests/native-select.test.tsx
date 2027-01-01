import { createRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NativeSelect, UIProvider } from '@weimin96/wiui'
import { NativeSelect as IsolatedNativeSelect } from '@weimin96/wiui/native-select'

describe('NativeSelect', () => {
  it('renders the actual labelled select, propagates change/ref, participates in native form submission and reset', () => {
    const ref = createRef<HTMLSelectElement>()
    const onChange = vi.fn()
    render(
      <UIProvider>
        <form aria-label="网络">
          <label htmlFor="mode">网络模式</label>
          <NativeSelect ref={ref} id="mode" name="mode" size="sm" defaultValue="relay" required onChange={onChange}>
            <optgroup label="连接">
              <option value="relay">仅中继</option>
              <option value="direct">直连优先</option>
              <option value="auto" disabled>自动</option>
            </optgroup>
          </NativeSelect>
        </form>
      </UIProvider>,
    )
    const select = screen.getByRole('combobox', { name: '网络模式' }) as HTMLSelectElement
    const form = screen.getByRole('form', { name: '网络' }) as HTMLFormElement
    expect(ref.current).toBe(select)
    expect(select.tagName).toBe('SELECT')
    expect(select).toHaveClass('wii-input', 'wii-native-select')
    expect(select).toHaveAttribute('data-size', 'sm')
    expect(select.hasAttribute('size')).toBe(false)
    expect(select.required).toBe(true)
    expect(screen.getByRole('option', { name: '自动' })).toBeDisabled()
    fireEvent.change(select, { target: { value: 'direct' } })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]![0].target).toBe(select)
    expect(new FormData(form).get('mode')).toBe('direct')
    form.reset()
    expect(select.value).toBe('relay')
  })

  it('preserves numeric native size and multiple form values without emulated roles', () => {
    render(
      <UIProvider>
        <form aria-label="选择">
          <NativeSelect aria-label="可用网络" name="modes" multiple size={3} defaultValue={['relay', 'direct']}>
            <option value="relay">仅中继</option>
            <option value="direct">直连优先</option>
            <option value="auto">自动</option>
          </NativeSelect>
        </form>
      </UIProvider>,
    )
    const select = screen.getByRole('listbox', { name: '可用网络' }) as HTMLSelectElement
    expect(select.multiple).toBe(true)
    expect(select.size).toBe(3)
    expect(select.hasAttribute('role')).toBe(false)
    expect(new FormData(screen.getByRole('form', { name: '选择' }) as HTMLFormElement).getAll('modes')).toEqual(['relay', 'direct'])
  })

  it('preserves caller ARIA attributes, native disabled fieldset and isolated entry identity', () => {
    expect(IsolatedNativeSelect).toBe(NativeSelect)
    const { rerender } = render(
      <UIProvider>
        <fieldset disabled>
          <NativeSelect aria-label="模式" aria-describedby="error" aria-invalid="true" defaultValue="relay">
            <option value="relay">中继</option>
          </NativeSelect>
          <div id="error">需要联网</div>
        </fieldset>
      </UIProvider>,
    )
    let select = screen.getByRole('combobox', { name: '模式' })
    expect(select).toBeDisabled()
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAttribute('aria-describedby', 'error')
    expect(select).toHaveAttribute('data-invalid', '')
    rerender(<UIProvider><NativeSelect aria-label="模式" invalid aria-invalid="false"><option>中继</option></NativeSelect></UIProvider>)
    select = screen.getByRole('combobox', { name: '模式' })
    expect(select).toHaveAttribute('aria-invalid', 'true')
  })
})
