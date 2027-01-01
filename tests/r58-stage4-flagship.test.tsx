import { createRef } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  ChatTranscript,
  CommandCenter,
  ConversationList,
  DataTable,
  DiffViewer,
  Dock,
  FloatingWindow,
  MessageBranch,
  PropertyGrid,
  StreamingMarkdown,
  Tree,
  UIProvider,
  VirtualList,
  type DataTableColumn,
  type PropertyGridField,
  type TreeNode,
  type VirtualListHandle,
} from '@weimin96/wiui'

type Row = { id: string; name: string; score: number }

const COLUMNS: DataTableColumn<Row>[] = [
  { id: 'name', header: '名称', sortable: true, cell: row => row.name },
  { id: 'score', header: '分值', cell: row => row.score },
]

describe('Stage 4: VirtualList virtualizer engine', () => {
  it.each([0, 3])('recovers after native scroll clamping to %i rows before the scroll event', count => {
    const items = Array.from({ length: 1000 }, (_, i) => i)
    const view = (rows: number[]) => <VirtualList items={rows} getItemKey={String}
      itemHeight={25} height={100} renderItem={String} />
    const { container, rerender } = render(view(items))
    const el = container.querySelector<HTMLElement>('[data-wii-virtual-list]')!
    el.scrollTop = 5000
    fireEvent.scroll(el)
    el.scrollTop = 0
    rerender(view(items.slice(0, count)))
    rerender(view(items))
    expect(el.scrollTop).toBe(0)
    expect(el.querySelector('[data-index="0"]')).not.toBeNull()
  })

  it('measures arbitrary string keys without inheriting object properties', () => {
    const { container } = render(<VirtualList items={['constructor', 'toString', '__proto__', '']}
      getItemKey={String} dynamicHeight itemHeight={30} height={120} renderItem={String} />)
    expect(container.querySelector('[data-index="3"]')).toHaveStyle({ top: '90px' })
  })

  it('virtualizes 10,000 rows, exposes scrollToIndex/range, and preserves scroll anchor on prepend', () => {
    const items = Array.from({ length: 10000 }, (_, i) => ({ id: `item-${i}`, label: `条目 ${i}` }))
    const ref = createRef<VirtualListHandle>()
    const onRangeChange = vi.fn()
    const { container, rerender } = render(
      <UIProvider>
        <VirtualList
          ref={ref}
          items={items}
          getItemKey={item => item.id}
          itemHeight={40}
          height={200}
          overscan={2}
          onRangeChange={onRangeChange}
          renderItem={item => <span>{item.label}</span>}
        />
      </UIProvider>,
    )

    const viewport = container.querySelector<HTMLDivElement>('[data-wii-virtual-list]')!
    expect(container.querySelectorAll('[data-wii-virtual-item]').length).toBeLessThan(15)
    expect(ref.current?.getVisibleRange().visibleStart).toBe(0)

    act(() => ref.current?.scrollToIndex(5000, { align: 'start' }))
    expect(viewport.scrollTop).toBe(200000)
    expect(ref.current?.getVisibleRange().visibleStart).toBe(5000)
    expect(container.querySelector('[data-index="5000"]')).not.toBeNull()
    expect(onRangeChange).toHaveBeenCalled()
    expect(ref.current?.scrollToKey('item-9000', { align: 'end' })).toBe(true)
    expect(ref.current?.scrollToKey('missing')).toBe(false)

    // Scroll back to a known offset, then prepend five rows: the first visible row must stay anchored.
    act(() => ref.current?.scrollToIndex(10, { align: 'start' }))
    expect(viewport.scrollTop).toBe(400)
    fireEvent.scroll(viewport)
    const nextItems = [
      ...Array.from({ length: 5 }, (_, i) => ({ id: `new-${i}`, label: `新 ${i}` })),
      ...items,
    ]
    rerender(
      <UIProvider>
        <VirtualList
          ref={ref}
          items={nextItems}
          getItemKey={item => item.id}
          itemHeight={40}
          height={200}
          overscan={2}
          onRangeChange={onRangeChange}
          renderItem={item => <span>{item.label}</span>}
        />
      </UIProvider>,
    )
    expect(viewport.scrollTop).toBe(600)
    expect(container.querySelector('[data-index="15"]')?.textContent).toContain('条目 10')
  })
})

describe('Stage 4: DataTable grid capabilities', () => {
  const rows: Row[] = Array.from({ length: 1000 }, (_, i) => ({
    id: `row-${i}`,
    name: `任务 ${i}`,
    score: i,
  }))

  it('windows large pages with sticky header metadata and only renders visible rows', () => {
    const { container } = render(
      <UIProvider>
        <DataTable
          rows={rows}
          columns={COLUMNS}
          getRowKey={row => row.id}
          pageSize={1000}
          virtualized
          maxHeight={220}
          rowHeight={40}
          overscan={2}
        />
      </UIProvider>,
    )

    const scroll = container.querySelector<HTMLDivElement>('.wii-datatable-scroll')!
    expect(scroll).toHaveAttribute('data-virtualized')
    expect(container.querySelector('table')).toHaveAttribute('aria-rowcount', '1001')
    const renderedRows = container.querySelectorAll('tbody tr[data-row-key]')
    expect(renderedRows.length).toBeGreaterThan(0)
    expect(renderedRows.length).toBeLessThan(15)
    expect(container.querySelector('[data-row-key="row-0"]')).not.toBeNull()

    scroll.scrollTop = 4000
    fireEvent.scroll(scroll)
    expect(container.querySelector('[data-row-key="row-100"]')).not.toBeNull()
    expect(container.querySelectorAll('tbody tr[data-row-key]').length).toBeLessThan(15)
    expect(container.querySelector('[data-spacer="top"]')).not.toBeNull()
    expect(container.querySelector('[data-spacer="bottom"]')).not.toBeNull()
  })

  it('supports Shift range selection and incremental load-more footer', () => {
    const onSelectionChange = vi.fn()
    const onLoadMore = vi.fn()
    const small = rows.slice(0, 3)
    const { container, rerender } = render(
      <UIProvider>
        <DataTable
          rows={small}
          columns={COLUMNS}
          getRowKey={row => row.id}
          onSelectionChange={onSelectionChange}
          onLoadMore={onLoadMore}
          hasMore
        />
      </UIProvider>,
    )

    fireEvent.click(screen.getByRole('checkbox', { name: '选择行 row-0' }))
    fireEvent.click(screen.getByRole('checkbox', { name: '选择行 row-2' }), { shiftKey: true })
    expect(container.querySelector('[data-testid="datatable-selection-summary"]')?.textContent).toContain('已选择 3 项')
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      scope: 'page',
      selectedKeys: ['row-0', 'row-1', 'row-2'],
    })
    fireEvent.click(screen.getByRole('button', { name: '加载更多' }))
    expect(onLoadMore).toHaveBeenCalledTimes(1)
    rerender(
      <UIProvider>
        <DataTable
          rows={small}
          columns={COLUMNS}
          getRowKey={row => row.id}
          onLoadMore={onLoadMore}
          hasMore
          loadingMore
        />
      </UIProvider>,
    )
    expect(screen.getByRole('button', { name: '加载中…' })).toBeDisabled()
  })
})

describe('Stage 4: PropertyGrid inspectors', () => {
  it('supports collapsible groups, range/textarea editors, hints, errors and number clamping', () => {
    const onChange = vi.fn()
    const fields: PropertyGridField[] = [
      {
        id: 'opacity',
        group: '外观',
        label: '不透明度',
        type: 'range',
        value: 50,
        min: 0,
        max: 100,
        unit: '%',
        description: '控制整体透明度',
      },
      {
        id: 'width',
        group: '外观',
        label: '宽度',
        type: 'number',
        value: 120,
        min: 0,
        max: 100,
        error: '数值超出范围',
      },
      { id: 'notes', group: '外观', label: '备注', type: 'textarea', value: '初始', placeholder: '输入备注' },
    ]
    render(
      <UIProvider>
        <PropertyGrid
          fields={fields}
          onFieldChange={onChange}
          collapsibleGroups
          defaultCollapsedGroups={['外观']}
        />
      </UIProvider>,
    )

    expect(screen.queryByText('不透明度')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '展开外观' }))
    expect(screen.getByText('不透明度')).toBeInTheDocument()
    expect(screen.getByText('控制整体透明度')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('数值超出范围')
    expect(screen.getByText('50%')).toBeInTheDocument()

    const range = screen.getByRole('slider', { name: '不透明度' })
    fireEvent.change(range, { target: { value: '80' } })
    expect(onChange).toHaveBeenCalledWith('opacity', 80)

    const number = screen.getByRole('spinbutton', { name: '宽度' })
    fireEvent.blur(number, { target: { value: '120' } })
    expect(onChange).toHaveBeenCalledWith('width', 100)

    const notes = screen.getByRole('textbox', { name: '备注' })
    fireEvent.change(notes, { target: { value: '更新' } })
    expect(onChange).toHaveBeenCalledWith('notes', '更新')

    fireEvent.click(screen.getByRole('button', { name: '收起外观' }))
    expect(screen.queryByText('不透明度')).toBeNull()
  })
})

describe('Stage 4: CommandCenter command palette', () => {
  it('ranks fuzzy matches, highlights labels, groups sections, skips disabled items and remembers recent commands', () => {
    const onSave = vi.fn()
    const onSearch = vi.fn()
    const onDisabled = vi.fn()
    render(
      <UIProvider>
        <CommandCenter
          defaultOpen
          items={[
            {
              id: 'save',
              label: '保存工作区',
              group: '文件',
              description: '将当前工作区写入本地',
              shortcut: '⌘S',
              onSelect: onSave,
            },
            {
              id: 'search',
              label: '搜索文件',
              group: '导航',
              keywords: ['缓存'],
              onSelect: onSearch,
            },
            {
              id: 'delete',
              label: '删除工作区',
              group: '文件',
              disabled: true,
              disabledReason: '只读模式',
              onSelect: onDisabled,
            },
          ]}
        />
      </UIProvider>,
    )

    const dialog = screen.getByRole('dialog', { name: '命令中心' })
    expect(within(dialog).getAllByRole('option').length).toBe(3)
    expect(within(dialog).getAllByText('文件').length).toBeGreaterThan(0)
    expect(within(dialog).getByText('将当前工作区写入本地')).toBeInTheDocument()
    const search = within(dialog).getByRole('combobox', { name: '搜索命令' })

    fireEvent.change(search, { target: { value: '保存' } })
    const options = within(dialog).getAllByRole('option')
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
    expect(options[0]!.querySelector('mark')?.textContent).toContain('保存')
    expect(options[0]!.querySelector('kbd')?.textContent).toBe('⌘S')

    fireEvent.change(search, { target: { value: '搜文' } })
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog', { name: '命令中心' })).toBeNull()

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    const reopened = screen.getByRole('dialog', { name: '命令中心' })
    expect(within(reopened).getByText('最近使用')).toBeInTheDocument()
    expect(within(reopened).getAllByRole('option')[0]).toHaveTextContent('搜索文件')

    const reopenSearch = within(reopened).getByRole('combobox', { name: '搜索命令' })
    fireEvent.change(reopenSearch, { target: { value: '删除' } })
    const disabledOption = within(reopened).getByRole('option', { name: /删除工作区/ })
    expect(disabledOption).toHaveAttribute('aria-disabled', 'true')
    expect(within(disabledOption).getByText('只读模式')).toBeInTheDocument()
    fireEvent.click(disabledOption)
    expect(onDisabled).not.toHaveBeenCalled()
  })
})

describe('Stage 4: StreamingMarkdown GFM renderer', () => {
  it('renders tables, nested task lists, ordered lists, strikethrough, images and custom code blocks', () => {
    const renderCodeBlock = vi.fn(({ closed }: { closed: boolean }) => (
      <div data-custom-code={closed ? 'closed' : 'open'}>custom</div>
    ))
    const { container } = render(
      <UIProvider>
        <StreamingMarkdown
          streaming
          renderCodeBlock={renderCodeBlock}
          content={[
            '# 标题',
            '',
            '| 名称 | 分值 | 状态 |',
            '| :--- | ---: | :---: |',
            '| 甲 | 10 | 完成 |',
            '',
            '- [x] 已完成 ~~旧项~~ **加粗** *斜体*',
            '  - 子项',
            '',
            '3. 第三项',
            '4. 第四项',
            '',
            '> 第一行',
            '> 第二行',
            '',
            '---',
            '',
            '[安全](https://example.com) [危险](javascript:alert(1)) ![图](https://example.com/a.png)',
            '',
            '```js',
            'let a = 1',
          ].join('\n')}
        />
      </UIProvider>,
    )

    expect(container.querySelector('h3')?.textContent).toBe('标题')
    expect(container.querySelector('.wii-md-table')).not.toBeNull()
    expect(container.querySelectorAll('.wii-md-table th')[1]).toHaveStyle({ textAlign: 'right' })
    expect(container.querySelectorAll('.wii-md-table td')[2]).toHaveStyle({ textAlign: 'center' })
    expect(container.querySelector('.wii-md-task input')).toBeChecked()
    expect(container.querySelector('.wii-md-list .wii-md-list')?.textContent).toContain('子项')
    expect(container.querySelector('del')?.textContent).toBe('旧项')
    expect(container.querySelector('ol')).toHaveAttribute('start', '3')
    expect(container.querySelector('.wii-md-quote br')).not.toBeNull()
    expect(container.querySelector('.wii-md-hr')).not.toBeNull()
    expect(container.querySelector('a[href="https://example.com"]')).not.toBeNull()
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull()
    expect(container.querySelector('img')?.getAttribute('src')).toBe('https://example.com/a.png')
    expect(container.querySelector('[data-custom-code="open"]')).not.toBeNull()
    expect(renderCodeBlock).toHaveBeenCalledWith(expect.objectContaining({ lang: 'js', closed: false }))
    expect(container.querySelector('.wii-md-cursor')).not.toBeNull()
  })
})

describe('Stage 4: DiffViewer review modes', () => {
  const before = 'const value = 1\nconst same = true'
  const after = 'const value = 2\nconst same = true'

  it('renders split view with paired cells and inline token highlights', () => {
    const { container } = render(
      <UIProvider>
        <DiffViewer before={before} after={after} fileName="a.ts" view="split" />
      </UIProvider>,
    )
    expect(container.querySelector('[data-wii-diff-viewer]')).toHaveAttribute('data-view', 'split')
    expect(container.querySelectorAll('.wii-diff-split-row')).toHaveLength(2)
    expect(container.querySelectorAll('.wii-diff-split-cell[data-side="left"]')).toHaveLength(2)
    expect(container.querySelectorAll('.wii-diff-split-cell[data-side="right"]')).toHaveLength(2)
    expect(container.querySelector('.wii-diff-word-add')?.textContent).toContain('2')
    expect(container.querySelector('.wii-diff-word-remove')?.textContent).toContain('1')
  })

  it('allows disabling inline token highlights while keeping unified diff stats', () => {
    const { container } = render(
      <UIProvider>
        <DiffViewer before={before} after={after} inlineDiff={false} />
      </UIProvider>,
    )
    expect(container.querySelectorAll('.wii-diff-line')).toHaveLength(3)
    expect(container.querySelector('.wii-diff-word')).toBeNull()
    expect(container.querySelectorAll('[data-diff="add"]')).toHaveLength(1)
    expect(container.querySelectorAll('[data-diff="remove"]')).toHaveLength(1)
  })
})

describe('Stage 4: AI conversation workspace blocks', () => {
  it('filters conversations, displays previews and supports arrow-key focus movement', () => {
    render(
      <UIProvider>
        <ConversationList
          items={[
            { id: 'c1', title: '组件库评审', preview: '检查键盘导航', updatedAt: '14:20' },
            { id: 'c2', title: '发布计划', preview: '周五上线', updatedAt: '昨天' },
          ]}
          activeId="c1"
          onSelect={vi.fn()}
        />
      </UIProvider>,
    )
    const first = screen.getByRole('button', { name: /组件库评审/ })
    const second = screen.getByRole('button', { name: /发布计划/ })
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(second).toHaveFocus()
    fireEvent.keyDown(second, { key: 'Home' })
    expect(first).toHaveFocus()

    fireEvent.change(screen.getByRole('searchbox', { name: '搜索会话' }), { target: { value: '发布' } })
    expect(screen.queryByRole('button', { name: /组件库评审/ })).toBeNull()
    expect(screen.getByRole('button', { name: /发布计划/ })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox', { name: '搜索会话' }), { target: { value: '不存在' } })
    expect(screen.getByText('没有匹配的会话')).toBeInTheDocument()
  })

  it('navigates MessageBranch with RTL-aware arrow keys', () => {
    const { container } = render(
      <UIProvider locale="en-US">
        <MessageBranch
          branches={[
            { id: '1', content: 'Reply one' },
            { id: '2', content: 'Reply two' },
          ]}
        />
      </UIProvider>,
    )
    const next = container.querySelectorAll<HTMLButtonElement>('.wii-message-branch-btn')[1]!
    next.focus()
    fireEvent.keyDown(next, { key: 'ArrowLeft' })
    expect(container.textContent).toContain('Reply one')
    fireEvent.keyDown(next, { key: 'ArrowRight' })
    expect(container.textContent).toContain('Reply two')
  })

  it('navigates MessageBranch with reversed arrows in RTL', () => {
    const { container } = render(
      <UIProvider locale="ar-SA">
        <MessageBranch
          branches={[
            { id: '1', content: 'الرد الأول' },
            { id: '2', content: 'الرد الثاني' },
          ]}
        />
      </UIProvider>,
    )
    const prev = container.querySelectorAll<HTMLButtonElement>('.wii-message-branch-btn')[0]!
    prev.focus()
    fireEvent.keyDown(prev, { key: 'ArrowLeft' })
    expect(container.textContent).toContain('الرد الثاني')
  })

  it('loads earlier messages while preserving the scroll anchor', () => {
    let scrollHeightValue = 100
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight')
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
      configurable: true,
      get() {
        return scrollHeightValue
      },
    })
    try {
      const onLoadEarlier = vi.fn()
      const { container, rerender } = render(
        <UIProvider>
          <ChatTranscript dependency={1} height={200} hasEarlier onLoadEarlier={onLoadEarlier}>
            <div>最新消息</div>
          </ChatTranscript>
        </UIProvider>,
      )
      const transcript = container.querySelector<HTMLDivElement>('.wii-chat-transcript')!
      transcript.scrollTop = 20
      fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }))
      expect(onLoadEarlier).toHaveBeenCalledTimes(1)

      scrollHeightValue = 160
      rerender(
        <UIProvider>
          <ChatTranscript dependency={2} height={200} hasEarlier onLoadEarlier={onLoadEarlier}>
            <div>更早消息</div>
            <div>最新消息</div>
          </ChatTranscript>
        </UIProvider>,
      )
      expect(transcript.scrollTop).toBe(80)
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', original)
    }
  })
})

describe('Stage 4: Tree accessibility and resilience', () => {
  const nodes: TreeNode[] = [
    {
      id: 'root',
      label: '项目根目录',
      kind: 'folder',
      children: [
        { id: 'a', label: '安全规范.md', kind: 'file' },
        { id: 'b', label: '设计指南.md', kind: 'file' },
      ],
    },
    { id: 'other', label: '其他目录', kind: 'folder', hasChildren: true },
  ]

  it('filters locally without onSearch, auto-expands matches and exposes active descendant', () => {
    const { container } = render(
      <UIProvider>
        <Tree nodes={nodes} searchable />
      </UIProvider>,
    )
    const tree = screen.getByRole('tree', { name: '目录树' })
    fireEvent.change(screen.getByRole('searchbox', { name: '搜索目录' }), { target: { value: '安全' } })
    expect(screen.getByText('安全规范.md')).toBeInTheDocument()
    expect(screen.queryByText('设计指南.md')).toBeNull()
    expect(screen.queryByText('其他目录')).toBeNull()
    const items = container.querySelectorAll('[data-wii-tree-item]')
    expect(items[0]).toHaveAttribute('aria-posinset', '1')
    expect(items[0]).toHaveAttribute('aria-setsize', '1')
    expect(items[1]).toHaveAttribute('aria-level', '2')
    expect(tree).toHaveAttribute('aria-activedescendant', items[0]!.id)

    fireEvent.keyDown(tree, { key: 'ArrowDown' })
    expect(tree).toHaveAttribute('aria-activedescendant', items[1]!.id)

    fireEvent.change(screen.getByRole('searchbox', { name: '搜索目录' }), { target: { value: 'zzz' } })
    expect(screen.getByText('无匹配节点')).toBeInTheDocument()
  })

  it('reports child-load failures and offers a retry control without unhandled rejections', async () => {
    const onLoadError = vi.fn()
    render(
      <UIProvider>
        <Tree
          nodes={[{ id: 'lazy', label: '远程目录', kind: 'folder', hasChildren: true }]}
          onLoadChildren={() => Promise.reject(new Error('offline'))}
          onLoadError={onLoadError}
        />
      </UIProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: '展开 远程目录' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '重试加载' })).toBeInTheDocument())
    expect(onLoadError).toHaveBeenCalledWith('lazy', expect.any(Error))
  })
})

describe('Stage 4: Dock and FloatingWindow window management', () => {
  it('resizes Dock with keyboard and pointer, clamps to bounds and resets on double click', () => {
    const onSizeChange = vi.fn()
    render(
      <UIProvider>
        <Dock title="属性面板" side="right" defaultSize={260} minSize={180} maxSize={480} onSizeChange={onSizeChange}>
          属性内容
        </Dock>
      </UIProvider>,
    )
    const dock = screen.getByRole('complementary', { name: '属性面板' })
    const separator = screen.getByRole('separator', { name: '调整 属性面板 尺寸' })
    fireEvent.keyDown(separator, { key: 'ArrowLeft' })
    expect((dock as HTMLElement).style.width).toBe('min(276px, 100%)')
    fireEvent.keyDown(separator, { key: 'ArrowRight', shiftKey: true })
    expect((dock as HTMLElement).style.width).toBe('min(228px, 100%)')
    fireEvent.keyDown(separator, { key: 'Home' })
    expect((dock as HTMLElement).style.width).toBe('min(180px, 100%)')
    fireEvent.keyDown(separator, { key: 'End' })
    expect((dock as HTMLElement).style.width).toBe('min(480px, 100%)')
    fireEvent.doubleClick(separator)
    expect((dock as HTMLElement).style.width).toBe('min(260px, 100%)')

    fireEvent.pointerDown(separator, { pointerId: 7, button: 0, clientX: 500, clientY: 0 })
    fireEvent.pointerMove(separator, { pointerId: 7, clientX: 460, clientY: 0 })
    expect((dock as HTMLElement).style.width).toBe('min(300px, 100%)')
    fireEvent.pointerUp(separator, { pointerId: 7, clientX: 460, clientY: 0 })
    expect(onSizeChange).toHaveBeenLastCalledWith(300)
  })

  it('minimizes and maximizes FloatingWindow while restoring the previous rect', () => {
    render(
      <UIProvider>
        <FloatingWindow
          id="inspector"
          title="检查器"
          defaultRect={{ x: 24, y: 24, width: 300, height: 200 }}
          minimizable
          maximizable
        >
          检查器正文
        </FloatingWindow>
      </UIProvider>,
    )
    const win = screen.getByRole('region', { name: '检查器' })
    expect(screen.getByText('检查器正文')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '最小化 检查器' }))
    expect(screen.queryByText('检查器正文')).toBeNull()
    expect(win).toHaveAttribute('data-minimized')
    fireEvent.click(screen.getByRole('button', { name: '还原 检查器' }))
    expect(screen.getByText('检查器正文')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '最大化 检查器' }))
    expect(win).toHaveAttribute('data-maximized')
    expect(win.style.width).toBe(`${Math.max(220, window.innerWidth)}px`)
    expect(win.style.height).toBe(`${Math.max(140, window.innerHeight)}px`)
    fireEvent.click(screen.getByRole('button', { name: '还原 检查器' }))
    expect(win.style.width).toBe('300px')
    expect(win.style.height).toBe('200px')
  })
})
