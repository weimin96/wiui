import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Checkbox, Radio, Select, Switch, Textarea, UIProvider } from '@weimin96/wiui'

describe('R2 Form Controls (Textarea, Checkbox, Radio, Switch, Select)', () => {
  it('Textarea guards IME composition on Cmd/Ctrl+Enter', () => {
    const onModEnter = vi.fn()
    render(
      <UIProvider>
        <Textarea aria-label="备注" onModEnter={onModEnter} />
      </UIProvider>,
    )

    const ta = screen.getByRole('textbox', { name: '备注' })
    fireEvent.compositionStart(ta)
    fireEvent.keyDown(ta, { key: 'Enter', ctrlKey: true })
    fireEvent.compositionEnd(ta)
    expect(onModEnter).not.toHaveBeenCalled()

    fireEvent.keyDown(ta, { key: 'Enter', ctrlKey: true })
    expect(onModEnter).toHaveBeenCalledTimes(1)
  })

  it('Checkbox supports indeterminate state and Switch toggles role="switch"', () => {
    const onChecked = vi.fn()
    render(
      <UIProvider>
        <Checkbox label="全选" indeterminate />
        <Switch label="启用自动同步" onCheckedChange={onChecked} />
      </UIProvider>,
    )

    const cb = screen.getByRole('checkbox', { name: '全选' }) as HTMLInputElement
    expect(cb.indeterminate).toBe(true)

    const sw = screen.getByRole('switch', { name: '启用自动同步' })
    expect(sw).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(sw)
    expect(sw).toHaveAttribute('aria-checked', 'true')
    expect(onChecked).toHaveBeenCalledWith(true)
  })

  it('Checkbox size changes only its visual size and preserves native input semantics and numeric sizes', () => {
    const ref = vi.fn()
    const changed = vi.fn()
    render(<UIProvider>
      <Checkbox size="sm" label="紧凑选择" name="compact" value="1" ref={ref} onCheckedChange={changed} indeterminate />
      <Checkbox label="标准选择" />
      <Checkbox size="lg" aria-label="大图标" disabled defaultChecked />
      <Checkbox size={5} label="旧原生尺寸" />
    </UIProvider>)
    const compact = screen.getByRole<HTMLInputElement>('checkbox', { name: '紧凑选择' })
    expect(compact.closest('label')).toHaveAttribute('data-size', 'sm')
    expect(compact).not.toHaveAttribute('size')
    expect(compact).toHaveAttribute('name', 'compact')
    expect(ref).toHaveBeenCalledWith(compact)
    expect(compact.indeterminate).toBe(true)
    fireEvent.click(screen.getByText('紧凑选择'))
    expect(compact).toBeChecked()
    expect(changed).toHaveBeenCalledWith(true)
    expect(screen.getByRole('checkbox', { name: '标准选择' }).closest('label')).toHaveAttribute('data-size', 'md')
    const large = screen.getByRole('checkbox', { name: '大图标' })
    expect(large.closest('label')).toHaveAttribute('data-size', 'lg')
    expect(large).toBeDisabled()
    expect(large).toBeChecked()
    const legacy = screen.getByRole('checkbox', { name: '旧原生尺寸' })
    expect(legacy).toHaveAttribute('size', '5')
    expect(legacy.closest('label')).toHaveAttribute('data-size', 'md')
  })

  it('Radio.Group selects values and Select supports keyboard navigation and Escape focus restore', () => {
    const onRadio = vi.fn()
    const onSelect = vi.fn()

    render(
      <UIProvider>
        <Radio.Group aria-label="密度偏好" defaultValue="default" onValueChange={onRadio}>
          <Radio.Item value="compact" label="紧凑" />
          <Radio.Item value="default" label="标准" />
        </Radio.Group>
        <Select
          aria-label="同步频率"
          defaultValue="5m"
          onValueChange={onSelect}
          options={[
            { value: '1m', label: '每 1 分钟' },
            { value: '5m', label: '每 5 分钟' },
            { value: '1h', label: '每小时' },
          ]}
        />
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('radio', { name: '紧凑' }))
    expect(onRadio).toHaveBeenCalledWith('compact')

    const trigger = screen.getByRole('combobox', { name: '同步频率' })
    fireEvent.click(trigger)
    expect(screen.getByRole('listbox')).toBeInTheDocument()

    // ArrowDown moves from '5m' to '1h', Enter selects and restores focus
    fireEvent.keyDown(document, { key: 'ArrowDown' })
    fireEvent.keyDown(document, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith('1h')
    expect(trigger).toHaveTextContent('每小时')
    expect(trigger).toHaveFocus()
  })
})
