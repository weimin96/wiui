import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Cascader, JSONEditor, UIProvider } from '../packages/ui/src/index.js'

describe('Stage 19: Cascader & JSONEditor', () => {
  it('navigates multi-level paths and searches leaf paths in Cascader', () => {
    const onValueChange = vi.fn()
    render(
      <UIProvider>
        <Cascader
          ariaLabel="Region"
          onValueChange={onValueChange}
          options={[
            {
              value: 'cn',
              label: 'China',
              children: [
                { value: 'sh', label: 'Shanghai' },
                { value: 'bj', label: 'Beijing' },
              ],
            },
          ]}
        />
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Region' }))
    fireEvent.click(screen.getByRole('option', { name: /China/ }))
    fireEvent.click(screen.getByRole('option', { name: 'Shanghai' }))

    expect(onValueChange).toHaveBeenCalledWith(
      ['cn', 'sh'],
      expect.arrayContaining([expect.objectContaining({ value: 'sh' })]),
    )
    expect(screen.getByText('China / Shanghai')).toBeInTheDocument()
  })

  it('validates JSON syntax, formats, and emits parsed object in JSONEditor', () => {
    const onValidJsonChange = vi.fn()
    render(
      <UIProvider>
        <JSONEditor
          title="Config JSON"
          defaultValue='{"a":1,"b":true}'
          onValidJsonChange={onValidJsonChange}
        />
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Format' }))
    const textarea = screen.getByRole('textbox', { name: 'Config JSON' }) as HTMLTextAreaElement
    expect(textarea.value).toContain('\n  "a": 1')
    expect(onValidJsonChange).toHaveBeenCalledWith({ a: 1, b: true })

    fireEvent.change(textarea, { target: { value: '{broken' } })
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})
