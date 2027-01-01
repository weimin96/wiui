import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StreamingMarkdown } from '@weimin96/wiui'
import { advanceMarkdownStreamState } from '../packages/ui/src/components/streaming-markdown'
import { DataStudio } from '../registry/blocks/DataStudio'
import { WorkbenchIDE } from '../registry/blocks/WorkbenchIDE'

describe('Stage 38 — True O(delta) StreamingMarkdown + DataStudio TSV + WorkbenchIDE lifecycle', () => {
  it('scans only newly appended lines in O(delta) and preserves completedBlocks identity', () => {
    const p1 = '# Title\n\nFirst paragraph.\n\n'
    const s1 = advanceMarkdownStreamState(null, p1)
    expect(s1.completedBlocks.length).toBe(2)
    expect(s1.lastScannedChars).toBe(p1.length)

    // Append a fenced code block containing a blank line inside — must NOT split mid-fence
    const chunk2 = '```ts\nconst a = 1\n\nconst b = 2\n'
    const s2 = advanceMarkdownStreamState(s1, p1 + chunk2)
    expect(s2.lastScannedChars).toBe(chunk2.length)
    expect(s2.fence).toEqual({ char: '`', len: 3 })
    expect(s2.completedBlocks).toBe(s1.completedBlocks)
    expect(s2.tailBlocks[0]).toMatchObject({ type: 'code', lang: 'ts', closed: false })

    // Close the fence + blank line -> commits the code block once
    const chunk3 = '```\n\nTrailing'
    const s3 = advanceMarkdownStreamState(s2, p1 + chunk2 + chunk3)
    expect(s3.lastScannedChars).toBe('```\n\n'.length)
    expect(s3.fence).toBeNull()
    expect(s3.completedBlocks.length).toBe(3)
    expect(s3.completedBlocks[0]).toBe(s1.completedBlocks[0])
    expect(s3.completedBlocks[1]).toBe(s1.completedBlocks[1])
    expect(s3.completedBlocks[2]).toMatchObject({ type: 'code', lang: 'ts', closed: true })
    expect(s3.tailBlocks).toEqual([{ type: 'paragraph', text: 'Trailing' }])

    // Non-append replacement cleanly resets state
    const replaced = advanceMarkdownStreamState(s3, 'Fresh reply')
    expect(replaced.completedBlocks.length).toBe(0)
    expect(replaced.blocks).toEqual([{ type: 'paragraph', text: 'Fresh reply' }])
  })

  it('renders StreamingMarkdown incrementally across appends and non-append replacements', () => {
    const { rerender, container } = render(<StreamingMarkdown content={'# Hi\n\nHello'} streaming />)
    expect(container.textContent).toContain('Hi')
    expect(container.textContent).toContain('Hello')

    rerender(<StreamingMarkdown content={'# Hi\n\nHello world\n\nSecond'} streaming />)
    expect(container.textContent).toContain('Hello world')
    expect(container.textContent).toContain('Second')

    rerender(<StreamingMarkdown content={'Regenerated'} streaming={false} />)
    expect(container.textContent).toBe('Regenerated')
  })

  it('escapes tabs, newlines, and quotes in DataStudio TSV export via formatGridTSV (R8)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    render(
      <DataStudio
        columns={[
          { id: 'sku', header: '编号', width: 100 },
          { id: 'note', header: '备注', width: 200 },
        ]}
        initialRows={[
          { id: '1', sku: 'A1', note: 'line1\nline2\twith "quote"' },
        ]}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: '复制 TSV' }))
    expect(writeText).toHaveBeenCalledTimes(1)
    const tsv = writeText.mock.calls[0]![0] as string
    expect(tsv).toBe('编号\t备注\nA1\t"line1\nline2\twith ""quote"""')
  })

  it('supports real interactive task lifecycle transitions in WorkbenchIDE', () => {
    render(<WorkbenchIDE />)
    fireEvent.click(screen.getByRole('tab', { name: /agent-plan\.json/i }))

    expect(screen.getByText(/待运行（覆盖 205 项组件与模板）/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '开始执行' }))
    expect(screen.getByText(/执行中：验证 205 项组件与模板/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '模拟失败' }))
    expect(screen.getByText(/检测到 1 项回归失败/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '取消任务' }))
    expect(screen.getByText(/用户已取消当前回归任务/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '重试重置' }))
    expect(screen.getByText(/待运行（覆盖 205 项组件与模板）/)).toBeTruthy()
  })
})
