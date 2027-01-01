import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button, Card, UIProvider } from '@weimin96/wiui'

describe('Card panel surface contracts', () => {
  it('adds opt-in semantic surface, independent section padding and separators without nesting actions', () => {
    const action = vi.fn()
    render(<UIProvider><Card.Root variant="outline" padding="none" gap="none" aria-label="Records">
      <Card.Header appearance="subtle" divider title="Native attribute">
        <Card.Title>Today</Card.Title><Card.Actions><Button onClick={action}>Filter</Button></Card.Actions>
      </Card.Header>
      <Card.Content>Rows</Card.Content>
      <Card.Footer appearance="subtle" divider padding="sm"><Button>More</Button></Card.Footer>
    </Card.Root></UIProvider>)
    const panel = screen.getByRole('article', { name: 'Records' })
    expect(panel).toHaveAttribute('data-variant', 'outline')
    expect(panel).toHaveAttribute('data-padding','none')
    const header = panel.querySelector('[data-wii-card-header]')
    expect(header).toHaveAttribute('title','Native attribute')
    expect(header).toHaveAttribute('data-appearance','subtle')
    expect(header).toHaveAttribute('data-padding','md')
    expect(header).toHaveAttribute('data-divider')
    expect(panel.querySelector('[data-wii-card-footer]')).toHaveAttribute('data-padding','sm')
    fireEvent.click(screen.getByRole('button',{ name: 'Filter' }))
    expect(action).toHaveBeenCalledOnce()
  })
  it('leaves legacy card and sections unstyled unless opted in', () => {
    const { container } = render(<Card.Root><Card.Header>Title</Card.Header><Card.Footer>Actions</Card.Footer></Card.Root>)
    expect(screen.getByRole('article')).not.toHaveAttribute('data-variant')
    for (const section of container.querySelectorAll('[data-wii-card-header],[data-wii-card-footer]')) {
      expect(section).not.toHaveAttribute('data-appearance')
      expect(section).not.toHaveAttribute('data-padding')
      expect(section).not.toHaveAttribute('data-divider')
    }
  })
})
