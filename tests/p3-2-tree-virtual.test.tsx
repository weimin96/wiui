import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FileTree, Tree, UIProvider, VirtualList, type TreeNode } from '@weimin96/wiui'

describe('VirtualList & Tree (P3.2)', () => {
  it('renders only visible window for 10,000 items and supports keyboard virtual focus', () => {
    const items = Array.from({ length: 10000 }, (_, i) => ({ id: `row-${i}`, label: `条目 ${i}` }))
    const onSelect = vi.fn()

    render(
      <UIProvider>
        <VirtualList
          items={items}
          getItemKey={i => i.id}
          itemHeight={32}
          height={240}
          onSelect={onSelect}
          renderItem={i => <span>{i.label}</span>}
        />
      </UIProvider>,
    )

    const renderedCount = document.querySelectorAll('[data-wii-virtual-item]').length
    expect(renderedCount).toBeGreaterThan(0)
    expect(renderedCount).toBeLessThan(30)

    const listbox = screen.getByRole('listbox', { name: '虚拟列表' })
    listbox.focus()
    fireEvent.keyDown(listbox, { key: 'ArrowDown' })
    fireEvent.keyDown(listbox, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith(items[1], 1)
  })

  it('expands nodes on demand and prevents stale async search results from overwriting newer queries', async () => {
    const nodes: TreeNode[] = [
      { id: 'kb', label: '企业知识库', kind: 'folder', hasChildren: true },
    ]
    const onLoadChildren = vi.fn(async () => [
      { id: 'kb-doc-1', label: '安全规范.md', kind: 'file' as const },
    ])

    let resolveSlow!: (v: TreeNode[]) => void
    let resolveFast!: (v: TreeNode[]) => void
    const onSearch = vi.fn((query: string) => {
      if (query === '旧查询') {
        return new Promise<TreeNode[]>(r => { resolveSlow = r })
      }
      return new Promise<TreeNode[]>(r => { resolveFast = r })
    })

    render(
      <UIProvider>
        <FileTree
          nodes={nodes}
          searchable
          onLoadChildren={onLoadChildren}
          onSearch={onSearch}
        />
      </UIProvider>,
    )

    // On-demand expand
    fireEvent.click(screen.getByRole('button', { name: '展开 企业知识库' }))
    expect(await screen.findByText('安全规范.md')).toBeInTheDocument()

    // Out-of-order search: slow query starts first, fast query finishes first, slow resolves later -> must NOT overwrite!
    const search = screen.getByRole('searchbox', { name: '搜索目录' })
    fireEvent.change(search, { target: { value: '旧查询' } })
    fireEvent.change(search, { target: { value: '新查询' } })

    await act(async () => {
      resolveFast([{ id: 'new-1', label: '最新匹配结果.md', kind: 'file' }])
    })
    expect(screen.getByText('最新匹配结果.md')).toBeInTheDocument()

    await act(async () => {
      resolveSlow([{ id: 'old-1', label: '过期结果.md', kind: 'file' }])
    })
    expect(screen.getByText('最新匹配结果.md')).toBeInTheDocument()
    expect(screen.queryByText('过期结果.md')).toBeNull()
  })

  it('supports Tree keyboard expand and collapse', () => {
    const nodes: TreeNode[] = [
      {
        id: 'root',
        label: '根目录',
        children: [{ id: 'child', label: '子节点' }],
      },
    ]
    render(
      <UIProvider>
        <Tree nodes={nodes} />
      </UIProvider>,
    )

    const tree = screen.getByRole('tree', { name: '目录树' })
    tree.focus()
    fireEvent.keyDown(tree, { key: 'ArrowRight' })
    expect(screen.getByText('子节点')).toBeInTheDocument()
    fireEvent.keyDown(tree, { key: 'ArrowLeft' })
    expect(screen.queryByText('子节点')).toBeNull()
  })
})
