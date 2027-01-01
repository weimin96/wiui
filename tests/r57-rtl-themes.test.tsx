import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { computeFloatingPosition } from '@weimin96/wiui-interaction'
import {
  OTPInput,
  SegmentedControl,
  Tabs,
  UIProvider,
} from '../packages/ui/src/index.js'

describe('R57: RTL interaction contracts and high-contrast theme support', () => {
  it('aligns floating panels to the inline-end edge in RTL and keeps LTR behavior unchanged', () => {
    const anchor = { left: 700, right: 800, top: 100, bottom: 136, width: 100, height: 36 }
    const floating = { width: 200, height: 120 }
    const viewport = { width: 1000, height: 800 }
    const ltr = computeFloatingPosition(anchor, floating, viewport, { align: 'start' })
    expect(ltr.left).toBe(700)
    expect(ltr.transformOrigin).toBe('top left')
    const rtl = computeFloatingPosition(anchor, floating, viewport, { align: 'start', direction: 'rtl' })
    expect(rtl.left).toBe(600)
    expect(rtl.transformOrigin).toBe('top right')
    expect(computeFloatingPosition(anchor, floating, viewport, { align: 'end' })).toMatchObject({ left: 600, transformOrigin: 'top right' })
    expect(computeFloatingPosition(anchor, floating, viewport, { align: 'end', direction: 'rtl' })).toMatchObject({ left: 700, transformOrigin: 'top left' })
  })

  it('exposes contrast, preset, locale and direction attributes on the provider root', () => {
    render(
      <UIProvider locale="ar-SA" preset="studio" contrast="more">
        <button type="button">ok</button>
      </UIProvider>,
    )
    const root = document.querySelector('[data-wii]')
    expect(root).toHaveAttribute('data-wii-contrast', 'more')
    expect(root).toHaveAttribute('data-wii-preset', 'studio')
    expect(root).toHaveAttribute('dir', 'rtl')
    expect(root).toHaveAttribute('lang', 'ar-SA')
  })

  it('flips horizontal keyboard navigation in Tabs, SegmentedControl and OTPInput under RTL', async () => {
    const { unmount } = render(
      <UIProvider dir="rtl">
        <Tabs.Root defaultValue="a">
          <Tabs.List aria-label="Views">
            <Tabs.Trigger value="a">A</Tabs.Trigger>
            <Tabs.Trigger value="b">B</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="a">Panel A</Tabs.Content>
          <Tabs.Content value="b">Panel B</Tabs.Content>
        </Tabs.Root>
      </UIProvider>,
    )
    const tabA = screen.getByRole('tab', { name: 'A' })
    const tabB = screen.getByRole('tab', { name: 'B' })
    tabA.focus()
    fireEvent.keyDown(tabA, { key: 'ArrowLeft' })
    expect(tabB).toHaveFocus()
    expect(tabB).toHaveAttribute('aria-selected', 'true')
    unmount()

    const { unmount: unmountSegmented } = render(
      <UIProvider dir="rtl">
        <SegmentedControl
          aria-label="Mode"
          defaultValue="list"
          options={[
            { value: 'list', label: 'List' },
            { value: 'grid', label: 'Grid' },
          ]}
        />
      </UIProvider>,
    )
    const list = screen.getByRole('radio', { name: 'List' })
    const grid = screen.getByRole('radio', { name: 'Grid' })
    list.focus()
    fireEvent.keyDown(list, { key: 'ArrowLeft' })
    expect(grid).toHaveFocus()
    expect(grid).toHaveAttribute('aria-checked', 'true')
    unmountSegmented()

    render(
      <UIProvider dir="rtl">
        <OTPInput length={3} label="Code" defaultValue="123" />
      </UIProvider>,
    )
    const first = screen.getByRole('textbox', { name: 'Code第 1 位' })
    const second = screen.getByRole('textbox', { name: 'Code第 2 位' })
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowLeft' })
    await waitFor(() => expect(second).toHaveFocus())
  })

  it('ships high-contrast token overrides, system preference support and logical RTL stylesheet', () => {
    const theme = readFileSync(resolve(process.cwd(), 'packages/tokens/theme.css'), 'utf8')
    expect(theme).toContain('[data-wii][data-wii-contrast="more"]')
    expect(theme).toContain('@media (prefers-contrast: more)')
    expect(theme).toContain('--wii-font-mono')
    expect(theme).toContain('--wii-chart-6')
    const rtl = readFileSync(resolve(process.cwd(), 'packages/ui/styles/rtl.css'), 'utf8')
    expect(rtl).toContain('[dir="rtl"] .wii-date-range-nav svg')
    expect(rtl).toContain('.wii-menu-sub-caret')
  })
})
