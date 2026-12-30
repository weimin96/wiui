import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  AnimatedNumber,
  MorphCard,
  Spotlight,
  TextEffect,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('R11 motion & showcase components (4 components)', () => {
  it('expands MorphCard, closes on Escape with focus return, and renders reduced-motion AnimatedNumber/Spotlight/TextEffect', async () => {
    const user = userEvent.setup()

    render(
      <UIProvider motion="reduced">
        <MorphCard
          title="空间卡片"
          summary="点击展开详情"
          detail={
            <div>
              <span>完整配置详情</span>
              <button type="button">内部操作</button>
            </div>
          }
        />
        <AnimatedNumber value={1280} />
        <Spotlight>
          <span>聚光灯内容</span>
        </Spotlight>
        <TextEffect variant="highlight">高亮文案</TextEffect>
      </UIProvider>,
    )

    const trigger = screen.getByRole('button', { name: /空间卡片/ })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('完整配置详情')).toBeVisible()

    screen.getByRole('button', { name: '内部操作' }).focus()
    await user.keyboard('{Escape}')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()

    expect(screen.getByText('1,280')).toBeInTheDocument()
    expect(screen.getByText('聚光灯内容')).toBeInTheDocument()
    expect(screen.getByText('高亮文案')).toBeInTheDocument()
  })
})
