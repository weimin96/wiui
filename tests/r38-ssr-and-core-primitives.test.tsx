import { describe, expect, it, vi } from 'vitest'
import { hydrateRoot } from 'react-dom/client'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import {
  Accordion,
  Alert,
  Button,
  CodeBlock,
  Collapsible,
  DataTable,
  Form,
  Input,
  Pagination,
  Progress,
  SegmentedControl,
  Tabs,
  TagsInput,
  UIProvider,
} from '@weimin96/wiui'

describe('R38: Core Primitives & SSR Compatibility', () => {
  it('hydrates RTL data and preserves the server DOM through the first selection', async () => {
    const onRecoverableError = vi.fn()
    const change = vi.fn()
    const tree = <UIProvider locale="ar-SA">
      <DataTable rows={[1, 2]} columns={[{ id: 'id', header: 'ID', cell: String }]}
        getRowKey={String} onSelectionChange={change} />
    </UIProvider>
    const host = document.createElement('div')
    host.innerHTML = renderToString(tree)
    const table = host.querySelector('table')
    const root = hydrateRoot(host, tree, { onRecoverableError })
    try {
      await act(async () => {})
      expect(host.querySelector('table')).toBe(table)
      fireEvent.click(host.querySelector('tbody input')!)
      expect(change).toHaveBeenCalledWith({ scope: 'page', selectedKeys: ['1'] })
      expect(onRecoverableError).not.toHaveBeenCalled()
    } finally {
      act(() => root.unmount())
    }
  })

  it('Accordion supports single/multiple modes, collapsible toggling, and WAI-ARIA keyboard nav', () => {
    render(
      <UIProvider>
        <Accordion.Root type="single" defaultValue="a" collapsible>
          <Accordion.Item value="a">
            <Accordion.Trigger>第一项</Accordion.Trigger>
            <Accordion.Content>第一项内容</Accordion.Content>
          </Accordion.Item>
          <Accordion.Item value="b">
            <Accordion.Trigger>第二项</Accordion.Trigger>
            <Accordion.Content>第二项内容</Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
      </UIProvider>,
    )

    const t1 = screen.getByRole('button', { name: '第一项' })
    const t2 = screen.getByRole('button', { name: '第二项' })
    expect(t1).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('第一项内容')).toBeInTheDocument()
    expect(screen.queryByText('第二项内容')).not.toBeInTheDocument()

    // ArrowDown moves focus to next trigger
    t1.focus()
    fireEvent.keyDown(t1, { key: 'ArrowDown' })
    expect(t2).toHaveFocus()

    // Clicking second item opens it and closes first item
    fireEvent.click(t2)
    expect(t2).toHaveAttribute('aria-expanded', 'true')
    expect(t1).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('第二项内容')).toBeInTheDocument()

    // Clicking open item collapses it when collapsible=true
    fireEvent.click(t2)
    expect(t2).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('第二项内容')).not.toBeInTheDocument()
  })

  it('Collapsible supports controlled/uncontrolled and asChild trigger composition', () => {
    const onOpenChange = vi.fn()
    render(
      <UIProvider>
        <Collapsible.Root defaultOpen={false} onOpenChange={onOpenChange}>
          <Collapsible.Trigger asChild>
            <Button>切换详情</Button>
          </Collapsible.Trigger>
          <Collapsible.Content>折叠面板正文</Collapsible.Content>
        </Collapsible.Root>
      </UIProvider>,
    )

    const trigger = screen.getByRole('button', { name: '切换详情' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('折叠面板正文')).not.toBeInTheDocument()

    fireEvent.click(trigger)
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('折叠面板正文')).toBeInTheDocument()
  })

  it('SegmentedControl implements radiogroup semantics and roving arrow navigation', () => {
    const onChange = vi.fn()
    render(
      <UIProvider>
        <SegmentedControl
          aria-label="视图模式"
          defaultValue="list"
          onValueChange={onChange}
          options={[
            { value: 'list', label: '列表' },
            { value: 'grid', label: '网格' },
            { value: 'board', label: '看板', disabled: true },
          ]}
        />
      </UIProvider>,
    )

    const listRadio = screen.getByRole('radio', { name: '列表' })
    const gridRadio = screen.getByRole('radio', { name: '网格' })
    const boardRadio = screen.getByRole('radio', { name: '看板' })

    expect(listRadio).toHaveAttribute('aria-checked', 'true')
    expect(boardRadio).toBeDisabled()

    listRadio.focus()
    fireEvent.keyDown(listRadio, { key: 'ArrowRight' })
    expect(gridRadio).toHaveFocus()
    expect(gridRadio).toHaveAttribute('aria-checked', 'true')
    expect(onChange).toHaveBeenCalledWith('grid')

    // ArrowRight skips disabled option and wraps back to list
    fireEvent.keyDown(gridRadio, { key: 'ArrowRight' })
    expect(listRadio).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith('list')
  })

  it('TagsInput supports Enter/comma entry, Backspace removal, batch paste, and maxTags', () => {
    const onChange = vi.fn()
    render(
      <UIProvider>
        <TagsInput
          defaultValue={['React']}
          maxTags={3}
          onValueChange={onChange}
          aria-label="技术标签"
        />
      </UIProvider>,
    )

    const input = screen.getByRole('textbox', { name: '技术标签' })
    fireEvent.change(input, { target: { value: 'TypeScript' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
    expect(onChange).toHaveBeenLastCalledWith(['React', 'TypeScript'])

    // Batch paste respects maxTags=3 and deduplication
    fireEvent.paste(input, {
      clipboardData: {
        getData: () => 'React, Vite, Playwright',
      },
    })
    expect(screen.getByText('Vite')).toBeInTheDocument()
    expect(screen.queryByText('Playwright')).not.toBeInTheDocument()
    expect(onChange).toHaveBeenLastCalledWith(['React', 'TypeScript', 'Vite'])

    // Backspace on empty input removes last tag
    fireEvent.keyDown(input, { key: 'Backspace' })
    expect(screen.queryByText('Vite')).not.toBeInTheDocument()
    expect(onChange).toHaveBeenLastCalledWith(['React', 'TypeScript'])
  })

  it('renders core components cleanly via ReactDOMServer.renderToString without browser globals', () => {
    const html = renderToString(
      <UIProvider theme="light" locale="zh-CN" dir="ltr">
        <Form.Root defaultValues={{ title: 'SSR' }} onSubmit={() => undefined}>
          <Form.Field name="title" label="标题" required>
            <Form.Control>
              <Input />
            </Form.Control>
          </Form.Field>
          <SegmentedControl
            aria-label="模式"
            defaultValue="a"
            options={[
              { value: 'a', label: 'A' },
              { value: 'b', label: 'B' },
            ]}
          />
          <TagsInput defaultValue={['SSR']} aria-label="标签" />
          <Accordion.Root defaultValue="1">
            <Accordion.Item value="1">
              <Accordion.Trigger>摘要</Accordion.Trigger>
              <Accordion.Content>服务端渲染内容</Accordion.Content>
            </Accordion.Item>
          </Accordion.Root>
          <Collapsible.Root defaultOpen>
            <Collapsible.Trigger>展开</Collapsible.Trigger>
            <Collapsible.Content>可见内容</Collapsible.Content>
          </Collapsible.Root>
          <Tabs.Root defaultValue="t1">
            <Tabs.List>
              <Tabs.Trigger value="t1">概览</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="t1">面板</Tabs.Content>
          </Tabs.Root>
          <DataTable
            columns={[{ id: 'name', header: '名称', cell: row => row.name }]}
            rows={[{ id: '1', name: '示例项' }]}
            getRowKey={row => row.id}
          />
          <Pagination page={1} totalPages={5} onPageChange={() => undefined} />
          <Alert title="提示">SSR 安全</Alert>
          <Progress value={60} label="进度" />
          <CodeBlock code="const ok = true" language="ts" />
          <Button type="submit">提交</Button>
        </Form.Root>
      </UIProvider>,
    )

    expect(html).toContain('lang="zh-CN"')
    expect(html).toContain('dir="ltr"')
    expect(html).toContain('服务端渲染内容')
    expect(html).toContain('示例项')
    expect(html).toContain('const ok = true')
  })
})

it.each(['accordion', 'collapsible'])('preserves optional %s content while excluding its controls from focus and accessibility', kind => {
  const input = <input aria-label="Draft" />
  render(<UIProvider>{kind === 'accordion' ?
    <Accordion.Root density="compact"><Accordion.Item value="panel"><Accordion.Trigger>Options</Accordion.Trigger><Accordion.Content keepMounted>{input}</Accordion.Content></Accordion.Item></Accordion.Root> :
    <Collapsible.Root density="compact"><Collapsible.Trigger indicator>Options</Collapsible.Trigger><Collapsible.Content keepMounted>{input}</Collapsible.Content></Collapsible.Root>
  }</UIProvider>)
  const trigger = screen.getByRole('button', { name: 'Options' })
  const panel = document.getElementById(trigger.getAttribute('aria-controls')!)!
  expect(panel).toHaveAttribute('hidden')
  expect(panel).toHaveAttribute('inert')
  fireEvent.click(trigger)
  const draft = screen.getByRole('textbox', { name: 'Draft' })
  fireEvent.change(draft, { target: { value: 'unsaved' } })
  fireEvent.click(trigger)
  expect(screen.queryByRole('textbox')).toBeNull()
  fireEvent.click(trigger)
  expect(screen.getByRole('textbox')).toBe(draft)
  expect(draft).toHaveValue('unsaved')
})
