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

  it('keeps the title, description and header action independently accessible', () => {
    const open = vi.fn()
    render(<Card.Root aria-labelledby="folder" aria-describedby="location">
      <Card.Header density="compact" align="start" appearance="subtle">
        <Card.Heading leading={<svg role="img" aria-label="folder icon" />}>
          <Card.Title id="folder" as="h2">Source files</Card.Title>
          <Card.Description id="location" truncate>/workspace/src</Card.Description>
        </Card.Heading>
        <Card.Actions><Button onClick={open}>Browse</Button></Card.Actions>
      </Card.Header>
    </Card.Root>)
    const panel = screen.getByRole('article', { name: 'Source files' })
    expect(panel).toHaveAccessibleDescription('/workspace/src')
    expect(screen.getByRole('heading', { level: 2, name: 'Source files' })).toBeVisible()
    expect(screen.queryByRole('img', { name: 'folder icon' })).toBeNull()
    expect(panel.querySelector('[data-wii-card-header]')).toHaveAttribute('data-padding','sm')
    const browse = screen.getByRole('button', { name: 'Browse' })
    browse.focus()
    expect(browse).toHaveFocus()
    fireEvent.click(browse)
    expect(open).toHaveBeenCalledOnce()
  })
})
