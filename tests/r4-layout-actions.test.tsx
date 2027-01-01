import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  Button,
  ButtonGroup,
  Grid,
  Link,
  ScrollArea,
  Separator,
  SplitButton,
  Stack,
  UIProvider,
} from '@weimin96/wiui'

describe('R4 Layout & Action Primitives', () => {
  it('sets safe rel/target on external Link and activates primary & secondary SplitButton actions', () => {
    const onPrimary = vi.fn()
    const onSecondary = vi.fn()

    render(
      <UIProvider>
        <Stack gap="sm">
          <Link href="https://example.com" external>
            外部文档
          </Link>
          <Separator />
          <Grid columns={2} gap="sm">
            <ButtonGroup aria-label="对齐">
              <Button size="sm">左对齐</Button>
              <Button size="sm">右对齐</Button>
            </ButtonGroup>
            <SplitButton
              label="发布"
              onPrimaryClick={onPrimary}
              items={[{ id: 'draft', label: '存为草稿', onSelect: onSecondary }]}
            />
          </Grid>
          <ScrollArea maxHeight={120}>
            <div>滚动内容</div>
          </ScrollArea>
        </Stack>
      </UIProvider>,
    )

    const link = screen.getByRole('link', { name: '外部文档' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')

    fireEvent.click(screen.getByRole('button', { name: '发布' }))
    expect(onPrimary).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: '更多操作' }))
    fireEvent.click(screen.getByRole('menuitem', { name: '存为草稿' }))
    expect(onSecondary).toHaveBeenCalledTimes(1)
  })
})
