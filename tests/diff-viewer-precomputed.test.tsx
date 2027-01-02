import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DiffViewer, UIProvider, type DiffLine, type DiffViewerProps } from '@weimin96/wiui'

const change = [
  {type:'remove', oldLine:8102, newLine:null, text:'const a = 1\r\n'},
  {type:'add', oldLine:null, newLine:8214, text:'const a = 2\n'},
  {type:'context', oldLine:8103, newLine:8215, text:'shared\n'},
  {type:'context', oldLine:8104, newLine:8216, text:'not shown when filtering\n'},
  {type:'remove', oldLine:8105, text:'same'},
  {type:'add', newLine:8217, text:'same'},
] as const satisfies readonly DiffLine[]

describe('DiffViewer precomputed contract', () => {
  it('preserves caller ordering, line numbers, exact change kinds and line endings', () => {
    const lines = Object.freeze(change.map(line => Object.freeze(line)))
    const {container} = render(<UIProvider><DiffViewer lines={lines} /></UIProvider>)
    expect(screen.getByText('+2')).toBeVisible()
    expect(screen.getByText('-2')).toBeVisible()
    expect([...container.querySelectorAll('.wii-diff-line')].map(row => row.getAttribute('data-diff')))
      .toEqual(change.map(line => line.type))
    expect(screen.getByRole('group', {name:'删除行 · 原文第 8102 行'})).toHaveTextContent('CRLF')
    expect(screen.getByRole('group', {name:'新增行 · 新内容第 8214 行'})).not.toHaveTextContent('无行尾换行')
    expect(container.querySelectorAll('[data-line-ending="none"]')).toHaveLength(2)
    expect(container.querySelector('.wii-diff-word-remove')).toHaveTextContent('1')
    expect(lines[0]!.text).toBe('const a = 1\r\n')
  })

  it('filters original context after pairing, keeping distinct change groups across hidden context and pages', () => {
    const {container} = render(<UIProvider><DiffViewer lines={change} navigation pageSize={1}
      defaultChangesOnly contextLines={0} /></UIProvider>)
    expect(container.querySelectorAll('.wii-diff-line')).toHaveLength(1)
    expect(screen.getByText('1 / 4')).toBeVisible()
    expect(screen.getByText('共 2 处')).toBeVisible()
    fireEvent.click(screen.getByRole('button', {name:'下一处变更'}))
    expect(screen.getByText('第 1 / 2 处')).toBeVisible()
    expect(container.querySelector('[data-diff-highlight]')).toHaveTextContent('const a = 1')
    fireEvent.click(screen.getByRole('button', {name:'下一处变更'}))
    expect(screen.getByText('3 / 4')).toBeVisible()
    expect(container.querySelector('[data-diff-highlight]')).toHaveTextContent('8105')
    expect(screen.getByRole('button', {name:'下一处变更'})).toBeDisabled()
    fireEvent.click(screen.getByRole('button', {name:'下一页'}))
    expect(screen.getByText('4 / 4')).toBeVisible()
    expect(container.querySelector('[data-diff-highlight]')).toBeNull()
    expect(screen.getByText('共 2 处')).toBeVisible()
    fireEvent.click(screen.getByRole('button', {name:'仅变更'}))
    expect(screen.getByText('1 / 6')).toBeVisible()
    expect(screen.getByRole('button', {name:'仅变更'})).toHaveAttribute('aria-pressed','false')
  })

  it('does not fabricate alignment for sparse hunks, or lose a paired replacement in split pages', () => {
    const sparse: readonly DiffLine[] = [
      {type:'remove', oldLine:1, text:'left 1\n'},
      {type:'remove', oldLine:100, text:'left 100\n'},
      {type:'add', newLine:1, text:'right 1\n'},
      {type:'add', newLine:100, text:'right 100\n'},
    ]
    const {container, rerender} = render(<UIProvider><DiffViewer lines={sparse} view="split" /></UIProvider>)
    expect(container.querySelectorAll('.wii-diff-split-row')).toHaveLength(4)
    expect(container.querySelectorAll('.wii-diff-word')).toHaveLength(0)
    rerender(<UIProvider><DiffViewer lines={change} view="split" navigation pageSize={1} /></UIProvider>)
    expect(container.querySelectorAll('.wii-diff-split-row')).toHaveLength(1)
    expect(container.querySelector('.wii-diff-word-add')).toHaveTextContent('2')
    expect(container.querySelector('.wii-diff-word-remove')).toHaveTextContent('1')
    expect(screen.getByText('1 / 4')).toBeVisible()
  })

  it('does not retain stale navigation on source changes and supports externally controlled filtering', () => {
    const onChangesOnlyChange = vi.fn()
    const props = {navigation:true, pageSize:1, changesOnly:false, onChangesOnlyChange}
    const {rerender, container} = render(<UIProvider><DiffViewer fileName="a" lines={change} {...props} /></UIProvider>)
    fireEvent.click(screen.getByRole('button', {name:'下一处变更'}))
    fireEvent.click(screen.getByRole('button', {name:'下一处变更'}))
    expect(screen.getByText('5 / 6')).toBeVisible()
    fireEvent.click(screen.getByRole('button', {name:'仅变更'}))
    expect(onChangesOnlyChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('button', {name:'仅变更'})).toHaveAttribute('aria-pressed','false')
    rerender(<UIProvider><DiffViewer fileName="b" lines={change.slice(0, 2)} {...props} /></UIProvider>)
    expect(screen.getByText('1 / 2')).toBeVisible()
    expect(container.querySelector('[data-diff-highlight]')).toBeNull()
    expect(screen.getByRole('button', {name:'上一处变更'})).toBeDisabled()
  })

  it('renders empty data or context-only data without inventing changes and supports stripped line endings', () => {
    const original: readonly DiffLine[] = [{type:'context',oldLine:1,newLine:1,text:'unchanged'}]
    const {container, rerender} = render(<UIProvider><DiffViewer lines={original} lineEndings="stripped" navigation /></UIProvider>)
    expect(container.querySelector('[data-line-ending]')).toBeNull()
    expect(screen.getByRole('button', {name:'下一处变更'})).toBeDisabled()
    fireEvent.click(screen.getByRole('button', {name:'仅变更'}))
    expect(screen.getByText('没有变更行')).toBeVisible()
    rerender(<UIProvider><DiffViewer lines={[]} navigation changesOnly={false} /></UIProvider>)
    expect(screen.getByText('没有文本行')).toBeVisible()
  })

  it('exposes a controlled page and change index, and the actual scroll viewport for restoration', () => {
    const viewport = createRef<HTMLDivElement>()
    const onViewportScroll = vi.fn()
    const onPositionChange = vi.fn()
    const props = {lines:change, navigation:true, pageSize:2, viewportRef:viewport, onViewportScroll, onPositionChange}
    const {rerender, container} = render(<UIProvider>
      <DiffViewer {...props} position={{page:0,changeIndex:null}} />
    </UIProvider>)
    expect(viewport.current).toBe(screen.getByRole('region', {name:'代码变更内容'}))
    fireEvent.scroll(viewport.current!)
    expect(onViewportScroll).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', {name:'下一页'}))
    expect(onPositionChange).toHaveBeenCalledWith({page:1,changeIndex:null})
    expect(screen.getByText('1 / 3')).toBeVisible()
    rerender(<UIProvider><DiffViewer {...props} position={{page:2,changeIndex:1}} /></UIProvider>)
    expect(container.querySelector('[data-diff-highlight]')).toHaveTextContent('8105')
    expect(screen.getByRole('button', {name:'下一处变更'})).toBeDisabled()
    fireEvent.click(screen.getByRole('button', {name:'上一处变更'}))
    expect(onPositionChange).toHaveBeenLastCalledWith({page:0,changeIndex:0})
    rerender(<UIProvider><DiffViewer {...props} position={{page:80,changeIndex:80}} /></UIProvider>)
    expect(screen.getByText('3 / 3')).toBeVisible()
    expect(container.querySelector('[data-diff-highlight]')).toBeNull()
  })

  it('allows host chrome while retaining the first-change action and named viewport', () => {
    render(<UIProvider><DiffViewer lines={change} fileName="hidden title" navigation
      showHeader={false} showChangesToggle={false} viewportLabel="review contents" /></UIProvider>)
    expect(screen.queryByText('hidden title')).toBeNull()
    expect(screen.queryByRole('button',{name:'仅变更'})).toBeNull()
    expect(screen.getByRole('region',{name:'review contents'})).toBeVisible()
    fireEvent.click(screen.getByRole('button',{name:'首处变更'}))
    expect(screen.getByText('第 1 / 2 处')).toBeVisible()
  })

  it('keeps raw-text and precomputed input mutually exclusive in TypeScript', () => {
    const a: DiffViewerProps = {before:'a', after:'b'}
    const b: DiffViewerProps = {lines:change}
    // @ts-expect-error clients must choose one data source
    const invalid: DiffViewerProps = {before:'a',after:'b',lines:change}
    // @ts-expect-error raw input needs both sources
    const missing: DiffViewerProps = {before:'a'}
    expect(a.before).toBe('a')
    expect(b.lines).toBe(change)
    expect(invalid.lines).toBe(change)
    expect(missing.before).toBe('a')
  })
})
