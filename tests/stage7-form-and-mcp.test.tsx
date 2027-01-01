import { execFileSync } from 'node:child_process'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button, Form, Input, UIProvider, useFormState } from '../packages/ui/src/index.js'

describe('Stage 7: Form dirty-field refresh protection & async validation race safety', () => {
  it('preserves dirty fields on external refresh when reset(..., { keepDirtyValues: true }) is called', () => {
    function Harness() {
      const form = useFormState<{ title: string; owner: string }>()
      return (
        <div>
          <Form.Field name="title" label="标题">
            {field => (
              <Input
                id={field.id}
                value={String(field.value ?? '')}
                onChange={e => field.onChange(e.target.value)}
              />
            )}
          </Form.Field>
          <Form.Field name="owner" label="负责人">
            {field => (
              <Input
                id={field.id}
                value={String(field.value ?? '')}
                onChange={e => field.onChange(e.target.value)}
              />
            )}
          </Form.Field>
          <Button
            type="button"
            onClick={() =>
              form.reset(
                { title: 'Server Title', owner: 'Server Owner' },
                { keepDirtyValues: true },
              )
            }
          >
            刷新远端数据
          </Button>
        </div>
      )
    }

    render(
      <UIProvider>
        <Form.Root defaultValues={{ title: 'Initial Title', owner: 'Initial Owner' }}>
          <Harness />
        </Form.Root>
      </UIProvider>,
    )

    const titleInput = screen.getByLabelText('标题') as HTMLInputElement
    const ownerInput = screen.getByLabelText('负责人') as HTMLInputElement

    // User edits only title (dirty), leaves owner clean
    fireEvent.change(titleInput, { target: { value: 'User Draft Title' } })
    expect(titleInput.value).toBe('User Draft Title')

    // External data refresh arrives
    fireEvent.click(screen.getByRole('button', { name: '刷新远端数据' }))

    // Dirty field preserved, clean field refreshed!
    expect(titleInput.value).toBe('User Draft Title')
    expect(ownerInput.value).toBe('Server Owner')
  })

  it('discards stale in-flight async field validation resolved after form.reset()', async () => {
    let resolveSlowValidation: ((err?: string) => void) | null = null

    function Harness() {
      const form = useFormState<{ email: string }>()
      return (
        <div>
          <Form.Field
            name="email"
            label="邮箱"
            validate={() =>
              new Promise<string | undefined>(resolve => {
                resolveSlowValidation = resolve
              })
            }
          >
            {field => (
              <Input
                id={field.id}
                value={String(field.value ?? '')}
                onChange={e => field.onChange(e.target.value)}
                onBlur={field.onBlur}
              />
            )}
          </Form.Field>
          <Button type="button" onClick={() => form.reset({ email: 'clean@example.com' })}>
            重置表单
          </Button>
        </div>
      )
    }

    render(
      <UIProvider>
        <Form.Root defaultValues={{ email: 'bad' }} validateOn="change">
          <Harness />
        </Form.Root>
      </UIProvider>,
    )

    const emailInput = screen.getByLabelText('邮箱')
    fireEvent.change(emailInput, { target: { value: 'bad-2' } })
    expect(resolveSlowValidation).not.toBeNull()

    // Reset form before slow async validation finishes
    fireEvent.click(screen.getByRole('button', { name: '重置表单' }))

    // Stale async validation resolves with an error -> must be ignored!
    await act(async () => {
      resolveSlowValidation?.('旧校验失败')
      await Promise.resolve()
    })

    await waitFor(() => {
      expect(screen.queryByText('旧校验失败')).toBeNull()
    })
  })
})

describe('Stage 7: MCP get_component AI guidance', () => {
  it('returns structured aiGuidance with maturity and performanceNotes for DataGrid', () => {
    const req = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'get_component', arguments: { name: 'DataGrid' } },
    })
    const raw = execFileSync('node', ['scripts/wii-mcp-server.mjs'], {
      input: `${req}\n`,
      encoding: 'utf8',
    })
    const rpc = JSON.parse(raw.trim().split('\n')[0] ?? '{}') as {
      result?: { content?: Array<{ text?: string }> }
    }
    const res = JSON.parse(rpc.result?.content?.[0]?.text ?? '{}') as {
      found: boolean
      aiGuidance?: {
        maturity: string
        whenToUse: string | null
        performanceNotes: string | null
      }
    }
    expect(res.found).toBe(true)
    expect(res.aiGuidance?.maturity).toBe('stable')
    expect(res.aiGuidance?.performanceNotes).toContain('2D row + column virtualization')
  })
})
