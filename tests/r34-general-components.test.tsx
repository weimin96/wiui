import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  AsyncButton,
  Button,
  ButtonGroup,
  CopyButton,
  IconButton,
  Link,
  SplitButton,
  Tooltip,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('R34 Foundational general components upgrade', () => {
  it('Button supports asChild polymorphism, softDisabled focusability, pressed toggle, icons, shape, fullWidth and loadingText', async () => {
    const user = userEvent.setup()
    const onSoftClick = vi.fn()
    const onToggle = vi.fn()

    render(
      <UIProvider>
        <Button asChild variant="primary">
          <a href="#docs">查看文档</a>
        </Button>

        <Tooltip.Root>
          <Tooltip.Trigger>
            <Button softDisabled onClick={onSoftClick}>
              受限操作
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>权限不足</Tooltip.Content>
        </Tooltip.Root>

        <Button
          variant="soft"
          shape="rounded"
          fullWidth
          pressed
          leftIcon={<span data-testid="l-icon">L</span>}
          rightIcon={<span data-testid="r-icon">R</span>}
          onClick={onToggle}
        >
          置顶
        </Button>

        <Button loading spinnerDelay={0} loadingText="保存中…">
          保存
        </Button>
      </UIProvider>,
    )

    // asChild renders an <a> with wii-button classes and attributes
    const linkBtn = screen.getByRole('link', { name: '查看文档' })
    expect(linkBtn).toHaveAttribute('data-wii-button', '')
    expect(linkBtn).toHaveAttribute('data-variant', 'primary')

    // softDisabled stays focusable (not natively disabled) but blocks clicks & keyboard Enter
    const softBtn = screen.getByRole('button', { name: '受限操作' })
    expect(softBtn).not.toBeDisabled()
    expect(softBtn).toHaveAttribute('aria-disabled', 'true')
    softBtn.focus()
    expect(softBtn).toHaveFocus()
    await user.click(softBtn)
    await user.keyboard('{Enter}')
    expect(onSoftClick).not.toHaveBeenCalled()

    // pressed, soft variant, shape, fullWidth, icons
    const toggleBtn = screen.getByRole('button', { name: /置顶/ })
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true')
    expect(toggleBtn).toHaveAttribute('data-variant', 'soft')
    expect(toggleBtn).toHaveAttribute('data-shape', 'rounded')
    expect(toggleBtn).toHaveAttribute('data-full-width', '')
    expect(screen.getByTestId('l-icon')).toBeInTheDocument()
    expect(screen.getByTestId('r-icon')).toBeInTheDocument()

    // loadingText appears once spinnerDelay elapses
    expect(await screen.findByText('保存中…')).toBeInTheDocument()
  })

  it('IconButton supports built-in tooltip + shortcut and notification badge', async () => {
    const user = userEvent.setup()
    render(
      <UIProvider>
        <IconButton aria-label="通知" tooltip="查看通知" shortcut="⌘N" badge={3}>
          <span>🔔</span>
        </IconButton>
      </UIProvider>,
    )
    const btn = screen.getByRole('button', { name: '通知' })
    expect(btn).toHaveTextContent('3')
    await user.hover(btn)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('查看通知')
    expect(screen.getByRole('tooltip')).toHaveTextContent('⌘N')
  })

  it('AsyncButton supports 2-step confirm, AbortSignal + idempotencyKey, and timeoutMs', async () => {
    const user = userEvent.setup()
    const keys: string[] = []
    const signals: AbortSignal[] = []
    const onError = vi.fn()

    render(
      <UIProvider>
        <AsyncButton
          confirmLabel="确认删除"
          timeoutMs={40}
          onError={onError}
          action={async ({ signal, idempotencyKey }) => {
            keys.push(idempotencyKey)
            signals.push(signal)
            await new Promise(resolve => setTimeout(resolve, 150))
          }}
        >
          删除项目
        </AsyncButton>
      </UIProvider>,
    )

    const btn = screen.getByRole('button')
    // First click enters confirm state without executing action
    await user.click(btn)
    expect(btn).toHaveAttribute('data-async-state', 'confirm')
    expect(keys).toHaveLength(0)

    // Escape cancels confirm state back to idle
    await user.keyboard('{Escape}')
    expect(btn).toHaveAttribute('data-async-state', 'idle')

    // Click twice -> executes action -> times out and aborts signal
    await user.click(btn)
    await user.click(btn)
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1))
    expect(signals[0]?.aborted).toBe(true)
    expect(keys).toHaveLength(1)
    expect(btn).toHaveAttribute('data-async-state', 'error')
  })

  it('ButtonGroup propagates variant/size, supports segmented value selection, and arrow-key navigation', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()

    render(
      <UIProvider>
        <ButtonGroup
          aria-label="视图切换"
          variant="outline"
          size="sm"
          defaultValue="list"
          onValueChange={onValueChange}
        >
          <Button groupValue="list">列表</Button>
          <Button groupValue="grid">网格</Button>
          <Button groupValue="board">看板</Button>
        </ButtonGroup>
      </UIProvider>,
    )

    const listBtn = screen.getByRole('button', { name: '列表' })
    const gridBtn = screen.getByRole('button', { name: '网格' })
    expect(listBtn).toHaveAttribute('data-variant', 'outline')
    expect(listBtn).toHaveAttribute('data-size', 'sm')
    expect(listBtn).toHaveAttribute('aria-pressed', 'true')
    expect(gridBtn).toHaveAttribute('aria-pressed', 'false')

    listBtn.focus()
    await user.keyboard('{ArrowRight}')
    expect(gridBtn).toHaveFocus()
    await user.click(gridBtn)
    expect(onValueChange).toHaveBeenCalledWith('grid')
    expect(gridBtn).toHaveAttribute('aria-pressed', 'true')
  })

  it('SplitButton supports selectable default-action mode with descriptions and shortcuts', async () => {
    const user = userEvent.setup()
    const onMerge = vi.fn()
    const onSquash = vi.fn()

    render(
      <UIProvider>
        <SplitButton
          selectable
          defaultSelectedId="merge"
          items={[
            { id: 'merge', label: '合并提交', description: '保留完整提交历史', shortcut: '⌘M', onSelect: onMerge },
            { id: 'squash', label: '压缩合并', description: '合并为单个提交', shortcut: '⌘S', onSelect: onSquash },
          ]}
        />
      </UIProvider>,
    )

    // Primary click invokes active item ('merge')
    await user.click(screen.getByRole('button', { name: '合并提交' }))
    expect(onMerge).toHaveBeenCalledTimes(1)

    // Open menu and select 'squash' -> switches primary button label & action
    await user.click(screen.getByRole('button', { name: '更多操作' }))
    await user.click(await screen.findByRole('menuitem', { name: /压缩合并/ }))
    await user.click(screen.getByRole('button', { name: '压缩合并' }))
    expect(onSquash).toHaveBeenCalledTimes(1)
  })

  it('Link supports external screen-reader notice, disabled state, tones, and asChild; CopyButton supports async value generator', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    const onDisabledClick = vi.fn()
    render(
      <UIProvider>
        <Link href="https://example.com" external showExternalIcon>
          官网
        </Link>
        <Link href="https://example.com" disabled tone="muted" onClick={onDisabledClick}>
          禁用链接
        </Link>
        <CopyButton value={async () => 'async-token-123'} showLabel={false} label="复制令牌" />
      </UIProvider>,
    )

    const extLink = screen.getByRole('link', { name: /官网/ })
    expect(extLink).toHaveAttribute('target', '_blank')
    expect(extLink).toHaveAttribute('rel', 'noopener noreferrer')
    expect(extLink).toHaveTextContent('（在新窗口打开）')

    const disabledLink = screen.getByText('禁用链接').closest('a')!
    expect(disabledLink).toHaveAttribute('aria-disabled', 'true')
    expect(disabledLink).not.toHaveAttribute('href')
    await user.click(disabledLink)
    expect(onDisabledClick).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: '复制令牌' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('async-token-123'))
  })
})
