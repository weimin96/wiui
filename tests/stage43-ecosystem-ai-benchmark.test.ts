import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(import.meta.dirname, '..')

type ManifestProp = { name: string }
type ManifestEntry = { name: string; props?: ManifestProp[] }

/**
 * Canonical AI-generated app blueprints (Audit Section 10.1):
 * Each blueprint lists components + prop names an AI agent would emit for real products.
 * 100% of component names and prop names must resolve cleanly against `api-manifest.json`.
 */
const AI_CODEGEN_BENCHMARK_BLUEPRINTS: Array<{
  task: string
  nodes: Array<{ component: string; props: string[] }>
}> = [
  {
    task: 'Admin Dashboard',
    nodes: [
      { component: 'Button', props: ['variant', 'size', 'fullWidth'] },
      { component: 'DataTable', props: ['columns', 'rows', 'multiSort', 'pagination'] },
      { component: 'StatusBar', props: [] },
    ],
  },
  {
    task: 'Complex Form with Validation',
    nodes: [
      { component: 'Form', props: ['defaultValues', 'validate', 'schema'] },
      { component: 'Input', props: ['size', 'invalid', 'onValueChange'] },
      { component: 'Select', props: ['value', 'onValueChange', 'options'] },
      { component: 'DatePicker', props: ['value', 'onValueChange', 'presets'] },
    ],
  },
  {
    task: 'Editable DataGrid with Virtualization & Conflict Handling',
    nodes: [
      {
        component: 'DataGrid',
        props: ['rows', 'columns', 'height', 'columnOverscan', 'onRowsChange', 'onEditConflict'],
      },
      { component: 'CopyButton', props: ['value', 'label', 'copiedLabel'] },
    ],
  },
  {
    task: 'AI Agent Studio Workspace',
    nodes: [
      { component: 'StreamingMarkdown', props: ['streaming', 'renderCodeBlock', 'renderBlock'] },
      { component: 'ExecutionPlan', props: ['steps', 'onRetryStep'] },
      { component: 'ApprovalCard', props: ['approval', 'onApprove', 'onDeny'] },
      { component: 'DiffViewer', props: ['fileName', 'before', 'after'] },
      { component: 'ChatComposer', props: ['onSend', 'onStop', 'streaming'] },
    ],
  },
  {
    task: 'Professional Docked Workbench',
    nodes: [
      { component: 'DockLayout', props: ['panels', 'keepAlive', 'onPanelLifecycle', 'height'] },
      { component: 'PropertyGrid', props: ['fields', 'onFieldChange'] },
      { component: 'CommandCenter', props: ['open', 'onOpenChange', 'items'] },
      { component: 'ShortcutRecorder', props: ['value', 'onValueChange'] },
    ],
  },
]

describe('Stage 43 — Ecosystem Docs/MCP Sync Gate & AI Codegen Semantic Benchmark', () => {
  it('passes scripts/check-docs-sync.mjs with 0 mismatches across README, catalog, and package versions', () => {
    const out = execFileSync(process.execPath, [path.join(ROOT, 'scripts/check-docs-sync.mjs')], {
      encoding: 'utf8',
    })
    expect(out).toContain('Docs/MCP sync check PASSED')
  })

  it('validates 100% component & prop accuracy across 5 canonical AI-generated app blueprints', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'apps/playground/src/api-manifest.json'), 'utf8'),
    ) as { components: ManifestEntry[] }
    const byName = new Map(manifest.components.map(c => [c.name, c]))

    let totalComponentsChecked = 0
    let totalPropsChecked = 0

    for (const blueprint of AI_CODEGEN_BENCHMARK_BLUEPRINTS) {
      for (const node of blueprint.nodes) {
        const entry = byName.get(node.component)
        expect(entry, `Missing component "${node.component}" in api-manifest for ${blueprint.task}`).toBeDefined()
        totalComponentsChecked += 1

        const knownProps = new Set((entry?.props ?? []).map(p => p.name))
        for (const propName of node.props) {
          expect(
            knownProps.has(propName),
            `Unknown prop "${propName}" on ${node.component} in ${blueprint.task}`,
          ).toBe(true)
          totalPropsChecked += 1
        }
      }
    }

    expect(totalComponentsChecked).toBeGreaterThanOrEqual(18)
    expect(totalPropsChecked).toBeGreaterThanOrEqual(40)
  })
})
