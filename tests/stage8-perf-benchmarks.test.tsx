import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createCommandRegistry,
  DataGrid,
  StreamingMarkdown,
  UIProvider,
  type DataGridColumn,
  type DataGridRow,
} from '../packages/ui/src/index.js'

describe('Stage 8: Performance & scalability benchmarks', () => {
  it('renders a 10,000-row × 200-column DataGrid with strictly bounded DOM cells', () => {
    const columns: DataGridColumn[] = Array.from({ length: 200 }, (_, i) => ({
      id: `col_${i}`,
      header: `C${i}`,
      width: 120,
      editable: i % 2 === 0,
    }))
    const rows: DataGridRow[] = Array.from({ length: 10_000 }, (_, r) => ({
      id: `row_${r}`,
      col_0: `R${r}-0`,
      col_1: r,
    }))

    const start = performance.now()
    const { container } = render(
      <UIProvider>
        <DataGrid rows={rows} columns={columns} height={360} rowHeight={36} onRowsChange={() => {}} />
      </UIProvider>,
    )
    const elapsed = performance.now() - start

    const cells = container.querySelectorAll('[role="gridcell"]')
    expect(cells.length).toBeGreaterThan(0)
    expect(cells.length).toBeLessThan(450)
    expect(elapsed).toBeLessThan(2000)
  })

  it('streams 120 incremental tokens onto a 40-block Markdown document efficiently', () => {
    const prefix = Array.from(
      { length: 40 },
      (_, i) => `## Section ${i}\n\nParagraph ${i} with **bold** and \`code_${i}\`.\n`,
    ).join('\n')

    let content = `${prefix}\nTail:`
    const { container, rerender } = render(
      <UIProvider>
        <StreamingMarkdown content={content} streaming />
      </UIProvider>,
    )

    const firstHeading = container.querySelector('.wii-md-heading')
    const start = performance.now()
    for (let i = 0; i < 120; i += 1) {
      content += ` tok${i}`
      rerender(
        <UIProvider>
          <StreamingMarkdown content={content} streaming />
        </UIProvider>,
      )
    }
    const elapsed = performance.now() - start

    expect(container.querySelector('.wii-md-heading')).toBe(firstHeading)
    expect(container.textContent).toContain('tok119')
    expect(elapsed).toBeLessThan(3000)
  })

  it('resolves shortcuts across 1,000 registered commands within 15ms', () => {
    const registry = createCommandRegistry<{ active: boolean }>()
    for (let i = 0; i < 999; i += 1) {
      registry.register({
        id: `cmd.${i}`,
        title: `Command ${i}`,
        when: ctx => ctx.active,
        run: () => {},
      })
    }
    registry.register({
      id: 'cmd.target',
      title: 'Target Command',
      shortcut: 'Mod+Shift+K',
      when: ctx => ctx.active,
      run: () => {},
    })

    const start = performance.now()
    const matched = registry.matchShortcut(
      { key: 'k', metaKey: true, shiftKey: true },
      { active: true },
    )
    const elapsed = performance.now() - start

    expect(matched?.id).toBe('cmd.target')
    expect(elapsed).toBeLessThan(15)
  })
})
