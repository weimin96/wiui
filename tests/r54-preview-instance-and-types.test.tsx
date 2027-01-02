import { StrictMode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ts from 'typescript'
import { describe, expect, it, vi } from 'vitest'
import {
  __wrapPreview,
  findPropConflict,
  parseEditableProp,
  PreviewInstanceStore,
  PreviewPropsContext,
} from '../apps/playground/src/browser/preview-props-context'
import { PreviewPropsPanel, type EditableInspectorItem } from '../apps/playground/src/browser/preview-props-panel'
import { applyPropOverridesToCode } from '../apps/playground/src/browser/preview-code'

function MiniButton(props: Record<string, unknown> & { children?: React.ReactNode }) {
  return (
    <button type="button" data-variant={props.variant as string} onClick={props.onClick as () => void}>
      {props.children}
    </button>
  )
}
const WrappedMini = __wrapPreview(MiniButton, 'MiniButton')

describe('multi-instance targeting', () => {
  it('store assigns stable ordinal indices across unregister/re-register cycles', () => {
    const store = new PreviewInstanceStore()
    store.register('C', 'a')
    store.register('C', 'b')
    store.register('C', 'c')
    expect(store.getInstances('C').map(i => i.index)).toEqual([0, 1, 2])
    store.unregister('C', 'b')
    store.register('C', 'b')
    expect(store.getInstances('C').map(i => i.index)).toEqual([0, 1, 2])
    expect(store.getInstanceIndex('C', 'b')).toBe(1)
  })

  it('injects overrides to all instances or only the selected instance under StrictMode', () => {
    const store = new PreviewInstanceStore()
    const renderWithTarget = (targetInstance: string) => (
      <StrictMode>
        <PreviewPropsContext.Provider
          value={{
            componentName: 'MiniButton',
            overrides: { variant: 'secondary' },
            hasOverrides: true,
            rootPropKeys: ['variant'],
            targetInstance,
            instanceStore: store,
          }}
        >
          <div>
            <WrappedMini variant="primary">第一</WrappedMini>
            <WrappedMini variant="outline">第二</WrappedMini>
          </div>
        </PreviewPropsContext.Provider>
      </StrictMode>
    )
    const { rerender } = render(renderWithTarget('all'))
    const buttons = () => screen.getAllByRole('button').map(b => b.getAttribute('data-variant'))
    expect(buttons()).toEqual(['secondary', 'secondary'])

    rerender(renderWithTarget('1'))
    expect(buttons()).toEqual(['primary', 'secondary'])
  })
})

describe('json prop editor and controlled pair constraints', () => {
  it('detects controlled/uncontrolled conflicts and parses json editor kinds', () => {
    expect(findPropConflict('defaultOpen', { open: true, defaultOpen: false })).toContain('不能同时覆盖')
    expect(findPropConflict('value', { value: 'a' })).toBeNull()
    expect(findPropConflict('min', { min: 10, max: 5 })).toContain('min')
    expect(parseEditableProp('activeModes', 'string[]')).toEqual({ kind: 'json', expected: 'array', stringArray: true })
    expect(parseEditableProp('config', 'Record<string, string>')).toEqual({ kind: 'json', expected: 'object' })
    expect(parseEditableProp('items', 'Array<() => void>')).toBeNull()
  })

  it('validates JSON input before applying and blocks mutually exclusive overrides', async () => {
    const user = userEvent.setup()
    const onSetProp = vi.fn()
    const onClearProp = vi.fn()
    const items: EditableInspectorItem[] = [
      { prop: { name: 'activeModes', type: 'string[]', required: false }, editable: { kind: 'json', expected: 'array', stringArray: true } },
      { prop: { name: 'open', type: 'boolean', required: false }, editable: { kind: 'boolean' } },
      { prop: { name: 'defaultOpen', type: 'boolean', required: false }, editable: { kind: 'boolean' } },
    ]
    render(
      <PreviewPropsPanel
        items={items}
        overrides={{ open: true }}
        onSetProp={onSetProp}
        onClearProp={onClearProp}
        onReset={() => undefined}
        canUndo={false}
        onUndo={() => undefined}
        onShare={() => undefined}
        events={[]}
        onClearEvents={() => undefined}
        instanceCount={0}
        targetInstance="all"
        onTargetInstanceChange={() => undefined}
      />,
    )

    const arr = screen.getByLabelText('调试 activeModes')
    await user.click(arr)
    await user.type(arr, 'not-json')
    expect(screen.getByText(/JSON 格式无效/)).toBeInTheDocument()
    expect(onSetProp).not.toHaveBeenCalled()
    await user.clear(arr)
    fireEvent.change(arr, { target: { value: '["a","b"]' } })
    expect(onSetProp).toHaveBeenCalledWith('activeModes', ['a', 'b'])
    onSetProp.mockClear()

    // Attempt to set defaultOpen while open override is present -> blocked with message
    await user.click(screen.getByLabelText('调试 defaultOpen'))
    await user.click(screen.getByRole('option', { name: 'true' }))
    expect(screen.getByText(/open 与 defaultOpen 不能同时覆盖/)).toBeInTheDocument()
    expect(onSetProp).not.toHaveBeenCalled()

    // Clear open override, then setting defaultOpen is allowed
    await user.click(screen.getByRole('button', { name: '重置 open' }))
    expect(onClearProp).toHaveBeenCalledWith('open')
  })

  it('shows instance selector only when multiple instances exist', async () => {
    const user = userEvent.setup()
    const onTarget = vi.fn()
    const { rerender } = render(
      <PreviewPropsPanel
        items={[]}
        overrides={{}}
        onSetProp={() => undefined}
        onClearProp={() => undefined}
        onReset={() => undefined}
        canUndo={false}
        onUndo={() => undefined}
        onShare={() => undefined}
        events={[]}
        onClearEvents={() => undefined}
        instanceCount={1}
        targetInstance="all"
        onTargetInstanceChange={onTarget}
      />,
    )
    expect(screen.queryByLabelText('目标实例')).toBeNull()
    rerender(
      <PreviewPropsPanel
        items={[]}
        overrides={{}}
        onSetProp={() => undefined}
        onClearProp={() => undefined}
        onReset={() => undefined}
        canUndo={false}
        onUndo={() => undefined}
        onShare={() => undefined}
        events={[]}
        onClearEvents={() => undefined}
        instanceCount={3}
        targetInstance="all"
        onTargetInstanceChange={onTarget}
      />,
    )
    await user.click(screen.getByLabelText('目标实例'))
    await user.click(screen.getByRole('option', { name: '实例 3' }))
    expect(onTarget).toHaveBeenCalledWith('2')
  })
})

describe('code patch targeting by instance index', () => {
  it('patches all tags by default and only Nth tag for specific instanceIndex', () => {
    const code = '<div>\n  <Button variant="primary">一</Button>\n  <Button variant="primary">二</Button>\n</div>'
    const all = applyPropOverridesToCode(code, { variant: 'soft' }, ['Button'], 'all')
    expect(all.match(/variant="soft"/g)).toHaveLength(2)

    const secondOnly = applyPropOverridesToCode(code, { variant: 'soft' }, ['Button'], 1)
    expect(secondOnly.match(/variant="soft"/g)).toHaveLength(1)
    expect(secondOnly).toContain('<Button variant="primary">一</Button>')
    expect(secondOnly).toContain('<Button variant="soft">二</Button>')

    const fallbackSingle = applyPropOverridesToCode('<Button>单个</Button>', { variant: 'soft' }, ['Button'], 2)
    expect(fallbackSingle).toContain('variant="soft"')

    const out = ts.transpileModule(secondOnly, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX }, reportDiagnostics: true })
    expect((out.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error)).toHaveLength(0)
  })
})
