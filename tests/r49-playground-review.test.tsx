import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import {
  AlertDialog,
  Dialog,
  Drawer,
  FlipCard,
  Radio,
  SplitPanel,
  UIProvider,
} from '@weimin96/wiui'
import { transformDemoPreviewSource } from '../apps/playground/preview-wrap-plugin'
import {
  __wrapPreview,
  parseEditableProp,
  PreviewPropsContext,
} from '../apps/playground/src/browser/preview-props-context'
import { applyPropOverridesToCode } from '../apps/playground/src/browser/preview-code'
import { prepareDemoCode } from '../apps/playground/src/browser/demo-code'

const DEMO_FILE = '/repo/apps/playground/src/browser/demos-sample.tsx'

function syntaxOk(code: string): boolean {
  const out = ts.transpileModule(code, {
    fileName: 'example.tsx',
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  })
  return (out.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error).length === 0
}

describe('P0-01 AST preview import wrapping', () => {
  it('wraps only real @weimin96/wiui ImportDeclarations and never touches string/template literals', () => {
    const source = [
      "import { Button, Tooltip as Tip, type ButtonProps } from '@weimin96/wiui'",
      "import type { DialogProps } from '@weimin96/wiui'",
      'const tpl = `import { Tooltip } from "@weimin96/wiui"`',
      "const str = \"import { Card } from '@weimin96/wiui'\"",
      '// import { Badge } from \'@weimin96/wiui\'',
      'export const view = <><Button /><Tip /><span>{tpl}{str}</span></>',
    ].join('\n')

    const result = transformDemoPreviewSource(source, DEMO_FILE)
    expect(result).not.toBeNull()
    expect(result).toContain("import { __wrapPreview } from './preview-props-context.js'")
    expect(result).toContain('Button as __wii_raw_Button')
    expect(result).toContain('Tooltip as __wii_raw_Tip')
    expect(result).toContain('type ButtonProps')
    expect(result).toContain("import type { DialogProps } from '@weimin96/wiui'")
    expect(result).toContain('const tpl = `import { Tooltip } from "@weimin96/wiui"`')
    expect(result).toContain('const str = "import { Card } from \'@weimin96/wiui\'"')
    expect(result).not.toContain("__wrapPreview(__wii_raw_Tooltip")
    expect(syntaxOk(result!)).toBe(true)
  })

  it('ignores non-demo files and handles forwardRef/memo-like components and target member', () => {
    expect(transformDemoPreviewSource("import { Button } from '@weimin96/wiui'", '/repo/packages/ui/src/x.ts')).toBeNull()

    const compound = {
      Group: (props: Record<string, unknown> & { children?: React.ReactNode }) => (
        <div {...props} data-orientation={props.orientation as string} />
      ),
      Pane: (props: { children?: React.ReactNode }) => <section>{props.children}</section>,
    }
    const wrapped = __wrapPreview(compound, 'SampleSplit', 'Group')
    expect(wrapped.Group).not.toBe(compound.Group)
    expect(wrapped.Pane).toBe(compound.Pane)

    const events: string[] = []
    const WrappedGroup = wrapped.Group as (p: Record<string, unknown>) => React.ReactElement
    render(
      <PreviewPropsContext.Provider
        value={{
          componentName: 'SampleSplit',
          overrides: { orientation: 'vertical', wrongPropForGroup: 1 },
          hasOverrides: true,
          rootPropKeys: ['orientation'],
          memberPropKeys: { Group: ['orientation'] },
          propTargetMember: 'Group',
          onEvent: (name, summary) => events.push(`${name}:${summary}`),
        }}
      >
        <WrappedGroup onClick={(e: unknown) => (e as MouseEvent).preventDefault()}>
          item
        </WrappedGroup>
      </PreviewPropsContext.Provider>,
    )
    // onClick was provided by harness and wrapped for observation
    expect(events).toEqual([])
    fireEvent.click(screen.getByText('item'))
    expect(events).toHaveLength(1)
  })

  it('injects Radio.Group and SplitPanel.Group overrides and filters props per member', () => {
    const WrappedRadio = __wrapPreview(Radio, 'Radio', 'Group')
    const WrappedSplit = __wrapPreview(SplitPanel, 'SplitPanel', 'Group')
    expect(WrappedRadio.Item).toBe(Radio.Item)
    expect(WrappedSplit.Pane).toBe(SplitPanel.Pane)

    const { rerender } = render(
      <UIProvider>
        <PreviewPropsContext.Provider
          value={{
            componentName: 'Radio',
            overrides: { disabled: true },
            hasOverrides: true,
            propTargetMember: 'Group',
            memberPropKeys: { Group: ['disabled', 'orientation'] },
          }}
        >
          <WrappedRadio.Group defaultValue="md" aria-label="格式">
            <Radio.Item value="md" label="Markdown" />
            <Radio.Item value="html" label="HTML" />
          </WrappedRadio.Group>
        </PreviewPropsContext.Provider>
      </UIProvider>,
    )
    expect(screen.getByRole('radio', { name: /Markdown/ })).toBeDisabled()
    expect(screen.getByRole('radio', { name: /HTML/ })).toBeDisabled()

    rerender(
      <UIProvider>
        <PreviewPropsContext.Provider
          value={{
            componentName: 'SplitPanel',
            overrides: { orientation: 'vertical' },
            hasOverrides: true,
            propTargetMember: 'Group',
            memberPropKeys: { Group: ['orientation'] },
          }}
        >
          <WrappedSplit.Group>
            <SplitPanel.Pane id="left" defaultSize={50}>左</SplitPanel.Pane>
            <SplitPanel.Handle before="左" after="右" />
            <SplitPanel.Pane id="right" defaultSize={50}>右</SplitPanel.Pane>
          </WrappedSplit.Group>
        </PreviewPropsContext.Provider>
      </UIProvider>,
    )
    expect(document.querySelector('[data-orientation="vertical"]')).not.toBeNull()
  })

  it('syncs open override when FlipCard/Dialog/AlertDialog/Drawer close via Escape or Cancel', async () => {
    const user = userEvent.setup()

    function FlipHarness() {
      const [overrides, setOverrides] = useState<Record<string, unknown>>({ flipped: true })
      const Wrapped = __wrapPreview(FlipCard, 'FlipCard')
      return (
        <PreviewPropsContext.Provider
          value={{
            componentName: 'FlipCard',
            overrides,
            hasOverrides: true,
            onControlledChange: (key, val) => setOverrides(prev => ({ ...prev, [key]: val })),
          }}
        >
          <Wrapped front={<span>正面</span>} back={<span>背面</span>} label="知识卡" />
          <output data-testid="flip-override">{String(overrides.flipped)}</output>
        </PreviewPropsContext.Provider>
      )
    }
    const { unmount: unmountFlip } = render(<FlipHarness />)
    const flipBtn = screen.getByRole('button')
    expect(flipBtn).toHaveAttribute('aria-pressed', 'true')
    await user.click(flipBtn)
    expect(screen.getByTestId('flip-override')).toHaveTextContent('false')
    unmountFlip()

    const cases: Array<{
      name: string
      Comp: unknown
      role: 'dialog' | 'alertdialog'
      closeLabel?: string
      titleEl: string
    }> = [
      { name: 'Dialog', Comp: Dialog, role: 'dialog', closeLabel: '取消', titleEl: '标题一' },
      { name: 'AlertDialog', Comp: AlertDialog, role: 'alertdialog', closeLabel: '取消', titleEl: '标题二' },
      { name: 'Drawer', Comp: Drawer, role: 'dialog', closeLabel: '取消', titleEl: '标题三' },
    ]

    for (const item of cases) {
      const Comp = item.Comp as Record<string, unknown>
      const Wrapped = __wrapPreview(Comp, item.name) as Record<string, React.ComponentType<Record<string, unknown>>>
      function Harness() {
        const [overrides, setOverrides] = useState<Record<string, unknown>>({ open: true })
        const Root = Wrapped.Root!
        const Content = Wrapped.Content!
        const Title = Wrapped.Title!
        const Cancel = (Wrapped.Cancel ?? Wrapped.Close)!
        return (
          <UIProvider>
            <output data-testid={`${item.name}-state`}>{String(overrides.open)}</output>
            <button type="button" onClick={() => setOverrides({ open: true })}>重新打开</button>
            <PreviewPropsContext.Provider
              value={{
                componentName: item.name,
                overrides,
                hasOverrides: true,
                propTargetMember: 'Root',
                memberPropKeys: { Root: ['open', 'onOpenChange'] },
                onControlledChange: (key, val) => setOverrides(prev => ({ ...prev, [key]: val })),
              }}
            >
              <Root>
                <Content>
                  <Title>{item.titleEl}</Title>
                  <Cancel><button type="button">{item.closeLabel}</button></Cancel>
                </Content>
              </Root>
            </PreviewPropsContext.Provider>
          </UIProvider>
        )
      }

      const view = render(<Harness />)
      expect(screen.getByRole(item.role)).toBeInTheDocument()
      fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' })
      await screen.findByTestId(`${item.name}-state`)
      expect(screen.queryByRole(item.role)).toBeNull()
      expect(screen.getByTestId(`${item.name}-state`)).toHaveTextContent('false')

      // Re-open via open=true override and close via Cancel button
      await user.click(screen.getByRole('button', { name: '重新打开' }))
      expect(screen.getByRole(item.role)).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: item.closeLabel! }))
      expect(screen.queryByRole(item.role)).toBeNull()
      expect(screen.getByTestId(`${item.name}-state`)).toHaveTextContent('false')
      view.unmount()
    }
  })

  it('keeps legacy callback working when controlled open override is synced', () => {
    const seen: boolean[] = []
    const Wrapped = __wrapPreview(Dialog, 'Dialog')
    render(
      <UIProvider>
        <PreviewPropsContext.Provider
          value={{
            componentName: 'Dialog',
            overrides: { open: true },
            hasOverrides: true,
            propTargetMember: 'Root',
            onControlledChange: (_k, v) => seen.push(Boolean(v)),
          }}
        >
          <Wrapped.Root onOpenChange={(next: boolean) => seen.push(next)}>
            <Wrapped.Content>
              <Wrapped.Title>同步标题</Wrapped.Title>
            </Wrapped.Content>
          </Wrapped.Root>
        </PreviewPropsContext.Provider>
      </UIProvider>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(seen).toContain(false)
  })
})

describe('preview prop controls and code sync', () => {
  it('resolves alias enumOptions and controlled state sync callback metadata', () => {
    expect(parseEditableProp('variant', 'ButtonVariant', ['primary', 'secondary', 'danger'])).toEqual({
      kind: 'enum',
      options: ['primary', 'secondary', 'danger'],
    })
    expect(parseEditableProp('open', 'boolean')).toEqual({ kind: 'boolean' })
    expect(parseEditableProp('children', 'ReactNode')).toBeNull()
    expect(parseEditableProp('label', 'ReactNode')).toEqual({ kind: 'string' })
  })

  it('classifies snippets, runnable examples and registry templates', () => {
    const snippet = prepareDemoCode('<Button variant="primary">保存</Button>', 'Button')
    expect(snippet.kind).toBe('snippet')

    const example = prepareDemoCode(
      "import { useState } from 'react'\nimport { Button } from '@weimin96/wiui'\nconst [on, setOn] = useState(false)\n<Button onClick={() => setOn(!on)}>{on ? '开' : '关'}</Button>",
      'Button',
    )
    expect(example.kind).toBe('example')
    expect(example.code).toContain('export function ButtonExample()')
    expect(syntaxOk(example.code)).toBe(true)

    const registry = prepareDemoCode(
      "// 安装：pnpm wii add dashboard\nimport { Dashboard } from './blocks/Dashboard'\nconst data = [{ id: '1' }]\n<Dashboard items={data} />",
      'Dashboard',
    )
    expect(registry.kind).toBe('registry')
    expect(registry.code).toContain("from './blocks/Dashboard'")
    expect(syntaxOk(registry.code)).toBe(true)
  })

  it('patches JSX attributes without touching strings or duplicating props', () => {
    const code = [
      'const label = "<FlipCard flipped={false} />";',
      '<FlipCard flipped={false} title="hi">卡片</FlipCard>',
    ].join('\n')
    const patched = applyPropOverridesToCode(code, { flipped: true, disabled: false, label: '新 "标题"' }, ['FlipCard'])
    expect(patched).toContain('const label = "<FlipCard flipped={false} />"')
    expect(patched).toContain('flipped={true}')
    expect(patched).not.toContain('flipped={false}">')
    expect(patched).toContain('disabled={false}')
    expect(patched).toContain('label={"新 \\"标题\\""}')
    expect(syntaxOk(patched)).toBe(true)
    expect(patched).not.toContain('__wrapPreview')
  })

  it('prefers SplitPanel.Group tag for compound overrides and falls back to direct tags', () => {
    const code = '<SplitPanel.Group orientation="horizontal"><Pane /></SplitPanel.Group>'
    const out = applyPropOverridesToCode(code, { orientation: 'vertical' }, ['SplitPanel.Group', 'SplitPanel'])
    expect(out).toContain('<SplitPanel.Group orientation="vertical"')
    expect(syntaxOk(out)).toBe(true)
  })
})
