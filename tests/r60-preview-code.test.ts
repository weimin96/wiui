import { describe, expect, it } from 'vitest'
import { applyPropOverridesToCode, serializePropAttribute } from '../apps/playground/src/browser/preview-code'

describe('R60 preview code serialization for complex props', () => {
  it('serializes string/number arrays, objects, nested values and null', () => {
    expect(serializePropAttribute('activeModes', ['web-search'])).toBe('activeModes={["web-search"]}')
    expect(serializePropAttribute('hiddenColumnIds', ['owner', 'status'])).toBe(
      'hiddenColumnIds={["owner", "status"]}',
    )
    expect(serializePropAttribute('levels', [1, 2, 3])).toBe('levels={[1, 2, 3]}')
    expect(serializePropAttribute('columnWidths', { name: 220, owner: 120 })).toBe(
      'columnWidths={{ name: 220, owner: 120 }}',
    )
    expect(
      serializePropAttribute('config', {
        nested: { enabled: true, labels: ['A', 'B'] },
        ratio: 0.5,
        'kebab-key': null,
      }),
    ).toBe('config={{ nested: { enabled: true, labels: ["A", "B"] }, ratio: 0.5, "kebab-key": null }}')
    expect(serializePropAttribute('empty', {})).toBe('empty={{}}')
    expect(serializePropAttribute('items', [])).toBe('items={[]}')
    expect(serializePropAttribute('count', 0)).toBe('count={0}')
    expect(serializePropAttribute('enabled', false)).toBe('enabled={false}')
    expect(serializePropAttribute('label', 'web-search')).toBe('label="web-search"')
  })

  it('skips values that cannot be represented as data-safe JSX expressions', () => {
    const circular: Record<string, unknown> = {}
    circular.self = circular
    expect(serializePropAttribute('onClick', () => undefined)).toBeNull()
    expect(serializePropAttribute('node', document.createElement('div'))).toBeNull()
    expect(serializePropAttribute('bad', Number.NaN)).toBeNull()
    expect(serializePropAttribute('nested', { fn: () => undefined })).toBeNull()
    expect(serializePropAttribute('circular', circular)).toBeNull()
    expect(serializePropAttribute('children', ['x'])).toBeNull()
    // Debug overrides only target component props (identifier names), not arbitrary DOM attributes.
    expect(serializePropAttribute('data-x', 'ok')).toBeNull()
    expect(serializePropAttribute('aria-label', 'ok')).toBeNull()
  })

  it('patches existing and missing array/object props into the primary JSX element', () => {
    const source = `<ChatComposer
  value={value}
  defaultActiveModes={['deep-think']}
  onSend={onSend}
/>`
    const patched = applyPropOverridesToCode(
      source,
      { activeModes: ['web-search'], quotedText: '引用 "内容"' },
      ['ChatComposer'],
    )
    expect(patched).toContain('activeModes={["web-search"]}')
    expect(patched).toContain('quotedText={"引用 \\"内容\\""}')
    expect(patched).toContain("defaultActiveModes={['deep-think']}")
    expect(patched).not.toContain('onClick')

    const tableSource = `<DataTable
  rows={rows}
  columns={columns}
  pageSize={3}
/>`
    const tablePatched = applyPropOverridesToCode(
      tableSource,
      { columnWidths: { name: 220 }, hiddenColumnIds: ['status'] },
      ['DataTable'],
    )
    expect(tablePatched).toContain('columnWidths={{ name: 220 }}')
    expect(tablePatched).toContain('hiddenColumnIds={["status"]}')
  })
})
