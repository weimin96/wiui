import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createSharedValidationSchema,
  filterAdaptiveColumns,
  resolveWorkspaceContainerTier,
  UIProvider,
  VirtualList,
  type AdaptiveColumnPriority,
} from '@weimin96/wiui'

describe('Stage 45 — Workspace adaptive contract, VirtualList RTL/focus, and shared Form/Grid/PropertyGrid schema', () => {
  it('enforces identical validation rules across Form, DataGrid, and PropertyGrid via createSharedValidationSchema', () => {
    type AssetRecord = { name: string; latencyMs: number; code: string }
    const schema = createSharedValidationSchema<AssetRecord>({
      name: { required: 'Name is required', minLength: { value: 3, message: 'At least 3 chars' } },
      latencyMs: { required: true, min: { value: 1, message: 'Latency >= 1' }, max: 500 },
      code: { pattern: { value: /^[A-Z]+-\d+$/, message: 'Expected ABC-123' } },
    })

    // Form record validation
    const formErrors = schema.validateRecord({ name: 'ab', latencyMs: 0, code: 'bad' })
    expect(formErrors).toEqual({
      name: 'At least 3 chars',
      latencyMs: 'Latency >= 1',
      code: 'Expected ABC-123',
    })

    // DataGrid column validator adapter produces identical error message
    const gridLatencyValidator = schema.toGridColumnValidator('latencyMs')
    expect(gridLatencyValidator(0, { name: 'Valid', latencyMs: 0, code: 'A-1' })).toBe('Latency >= 1')
    expect(gridLatencyValidator(24, { name: 'Valid', latencyMs: 24, code: 'A-1' })).toBeUndefined()

    // PropertyGrid validator adapter produces identical error message
    const propCodeValidator = schema.toPropertyValidator('code')
    expect(propCodeValidator('bad')).toBe('Expected ABC-123')
    expect(propCodeValidator('WII-45')).toBeUndefined()
  })

  it('classifies workspace container tiers and filters columns by adaptive priority', () => {
    expect(resolveWorkspaceContainerTier(390)).toBe('compact')
    expect(resolveWorkspaceContainerTier(820)).toBe('medium')
    expect(resolveWorkspaceContainerTier(1280)).toBe('wide')

    const cols: Array<{ id: string; priority?: AdaptiveColumnPriority }> = [
      { id: 'sku', priority: 'essential' },
      { id: 'name', priority: 'essential' },
      { id: 'category', priority: 'standard' },
      { id: 'notes', priority: 'optional' },
    ]

    expect(filterAdaptiveColumns(cols, 'wide').map(c => c.id)).toEqual(['sku', 'name', 'category', 'notes'])
    expect(filterAdaptiveColumns(cols, 'medium').map(c => c.id)).toEqual(['sku', 'name', 'category'])
    expect(filterAdaptiveColumns(cols, 'compact').map(c => c.id)).toEqual(['sku', 'name'])
  })

  it('propagates RTL direction and preserves keyboard active-item navigation in VirtualList', () => {
    const items = Array.from({ length: 100 }, (_, i) => ({ id: `item-${i}`, label: `Item ${i}` }))
    render(
      <UIProvider dir="rtl">
        <VirtualList
          items={items}
          getItemKey={it => it.id}
          itemHeight={32}
          height={160}
          ariaLabel="RTL Virtual List"
          renderItem={it => <span>{it.label}</span>}
        />
      </UIProvider>,
    )

    const listbox = screen.getByRole('listbox', { name: 'RTL Virtual List' })
    expect(listbox.getAttribute('dir')).toBe('rtl')
    expect(listbox.getAttribute('data-dir')).toBe('rtl')

    listbox.focus()
    fireEvent.keyDown(listbox, { key: 'ArrowDown' })
    expect(listbox.getAttribute('aria-activedescendant')).toContain('item-1')

    fireEvent.keyDown(listbox, { key: 'End' })
    expect(listbox.getAttribute('aria-activedescendant')).toContain('item-99')

    fireEvent.keyDown(listbox, { key: 'Home' })
    expect(listbox.getAttribute('aria-activedescendant')).toContain('item-0')
  })
})
