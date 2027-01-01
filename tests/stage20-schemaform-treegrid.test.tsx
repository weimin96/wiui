import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SchemaForm, TreeGrid, UIProvider } from '../packages/ui/src/index.js'

describe('Stage 20: SchemaForm & TreeGrid', () => {
  it('validates required fields, handles conditional visibleWhen, and submits values in SchemaForm', () => {
    const onSubmit = vi.fn()
    render(
      <UIProvider>
        <SchemaForm
          onSubmit={onSubmit}
          fields={[
            { name: 'project', label: 'Project', type: 'text', required: true },
            { name: 'advanced', label: 'Advanced', type: 'boolean', defaultValue: false },
            { name: 'endpoint', label: 'Endpoint', type: 'text', visibleWhen: v => Boolean(v.advanced) },
          ]}
        />
      </UIProvider>,
    )

    expect(screen.queryByLabelText('Endpoint')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Project is required')
    expect(onSubmit).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/Project/), { target: { value: 'WiUI' } })
    fireEvent.click(screen.getByLabelText(/Advanced/))
    expect(screen.getByLabelText('Endpoint')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Endpoint'), { target: { value: 'https://api.wiui.dev' } })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onSubmit).toHaveBeenCalledWith({
      project: 'WiUI',
      advanced: true,
      endpoint: 'https://api.wiui.dev',
    })
  })

  it('expands/collapses nested rows and triggers lazy onLoadChildren in TreeGrid', () => {
    const onLoadChildren = vi.fn()
    render(
      <UIProvider>
        <TreeGrid
          title="Modules"
          onLoadChildren={onLoadChildren}
          columns={[
            { id: 'name', header: 'Name', cell: r => String(r.name ?? '') },
            { id: 'kind', header: 'Kind', cell: r => String(r.kind ?? '') },
          ]}
          rows={[
            {
              id: 'core',
              name: 'Core',
              kind: 'package',
              children: [{ id: 'btn', name: 'Button', kind: 'component' }],
            },
            { id: 'lazy', name: 'LazyPkg', kind: 'remote', hasChildren: true },
          ]}
        />
      </UIProvider>,
    )

    expect(screen.queryByText('Button')).toBeNull()
    fireEvent.click(screen.getByLabelText('Expand core'))
    expect(screen.getByText('Button')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Expand lazy'))
    expect(onLoadChildren).toHaveBeenCalledWith(expect.objectContaining({ id: 'lazy' }))
  })
})
