import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Banner, DiffViewer, KeyValue, StreamingMarkdown, UIProvider, enUSMessages } from '@weimin96/wiui'

describe('R42: Banner, KeyValue, DiffViewer & StreamingMarkdown', () => {
  it('Banner renders status/alert role and supports localized dismiss', () => {
    const onDismiss = vi.fn()
    render(
      <UIProvider locale="en-US" messages={enUSMessages}>
        <Banner tone="warning" title="Quota low" dismissible onDismiss={onDismiss}>
          92% used
        </Banner>
      </UIProvider>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Quota low')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('KeyValue renders structured definition list with copy button', () => {
    render(
      <UIProvider>
        <KeyValue
          bordered
          items={[
            { key: 'id', label: '任务 ID', value: 'job-99', mono: true, copyText: 'job-99' },
          ]}
        />
      </UIProvider>,
    )

    expect(screen.getByText('任务 ID')).toBeInTheDocument()
    expect(screen.getByText('job-99')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '复制 id' })).toBeInTheDocument()
  })

  it('DiffViewer computes line-level additions and removals accurately', () => {
    const { container } = render(
      <UIProvider>
        <DiffViewer
          fileName="app.ts"
          before={'const a = 1\nconst b = 2'}
          after={'const a = 1\nconst b = 3\nconst c = 4'}
        />
      </UIProvider>,
    )

    expect(screen.getByText('app.ts')).toBeInTheDocument()
    expect(screen.getByText('+2')).toBeInTheDocument()
    expect(screen.getByText('-1')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-diff="add"]')).toHaveLength(2)
    expect(container.querySelectorAll('[data-diff="remove"]')).toHaveLength(1)
  })

  it('StreamingMarkdown safely parses headings, lists, incomplete code fences, and blocks javascript: URLs', () => {
    const { container } = render(
      <UIProvider>
        <StreamingMarkdown
          streaming
          content={'## 标题\n\n点击 [安全链接](https://example.com) 或 [危险](javascript:alert(1))\n\n- 列表项 **加粗**\n\n```ts\nconst x = 1'}
        />
      </UIProvider>,
    )

    expect(screen.getByText('标题')).toBeInTheDocument()
    expect(screen.getByText('加粗').tagName).toBe('STRONG')
    const link = screen.getByRole('link', { name: '安全链接' })
    expect(link).toHaveAttribute('href', 'https://example.com')
    // javascript: link is rendered as inert plain text, not an <a>
    expect(screen.queryByRole('link', { name: '危险' })).not.toBeInTheDocument()
    expect(container.textContent).toContain('危险')
    expect(container.querySelector('.wii-md-code-block')).toHaveTextContent('const x = 1')
    expect(container.querySelector('.wii-md-cursor')).toBeInTheDocument()
  })
})
