import assert from 'node:assert/strict'
import React from 'react'
import { renderToString } from 'react-dom/server'
import * as UI from '../packages/ui/dist/index.js'
import { Terminal } from '../packages/ui/dist/entries/terminal.js'

// Guarantee a genuine browser-free Node.js SSR environment
assert.equal(typeof globalThis.window, 'undefined', 'SSR check must run without window global')
assert.equal(typeof globalThis.document, 'undefined', 'SSR check must run without document global')

const h = React.createElement

const tree = h(
  UI.UIProvider,
  { theme: 'light', preset: 'studio', locale: 'ar-SA' },
  h(
    'main',
    null,
    h(UI.Banner, { tone: 'info', title: 'SSR Ready', dismissible: true }, 'Zero browser globals'),
    h(UI.Button, { variant: 'primary' }, 'Submit'),
    h(UI.Card.Root, null, h(UI.Card.Title, null, 'Heading token'), h(UI.Card.Content, null, 'Body')),
    h(UI.Avatar, { alt: 'Device label', decorative: true, fallback: h('span', null, 'D') }),
    h(UI.CopyButton, { value: () => { throw new Error('Copy source executed during SSR') }, writer: () => { throw new Error('Clipboard writer executed during SSR') } }),
    h(UI.AsyncButton, { action: async () => undefined }, 'Save'),
    h(UI.SearchInput, { defaultValue: 'query', 'aria-label': 'Search' }),
    h(UI.PasswordInput, { defaultValue: 'secret', 'aria-label': 'Password' }),
    h(
      UI.InputGroup.Root,
      null,
      h(UI.InputGroup.Addon, null, 'https://'),
      h(UI.InputGroup.Control, null, h(UI.Input, { defaultValue: 'wii', 'aria-label': 'Host' })),
    ),
    h(UI.SegmentedControl, {
      'aria-label': 'View',
      defaultValue: 'grid',
      options: [
        { value: 'list', label: 'List' },
        { value: 'grid', label: 'Grid' },
      ],
    }),
    h(UI.TagsInput, { defaultValue: ['React', 'SSR'], 'aria-label': 'Tags' }),
    h(UI.NumberInput, { defaultValue: 42, 'aria-label': 'Count' }),
    h(UI.RangeSlider, { defaultValue: [20, 80], 'aria-label': 'Range' }),
    h(UI.MaskedInput, { mask: '999-9999', defaultValue: '1234567', 'aria-label': 'Code' }),
    h(UI.DatePicker, { defaultValue: '2026-06-15', 'aria-label': 'Date' }),
    h(UI.TimePicker, { defaultValue: '09:30', 'aria-label': 'Time' }),
    h(UI.ColorPicker, { defaultValue: '#0b7f63', 'aria-label': 'Color' }),
    h(
      UI.Accordion.Root,
      { defaultValue: 'a' },
      h(
        UI.Accordion.Item,
        { value: 'a' },
        h(UI.Accordion.Trigger, null, 'Section A'),
        h(UI.Accordion.Content, null, 'Section A body'),
      ),
    ),
    h(
      UI.Collapsible.Root,
      { defaultOpen: true },
      h(UI.Collapsible.Trigger, null, 'Toggle'),
      h(UI.Collapsible.Content, null, 'Collapsible body'),
    ),
    h(UI.KeyValue, {
      bordered: true,
      items: [{ key: 'env', label: 'Runtime', value: 'Node SSR', mono: true, copyText: 'raw-runtime' }],
    }),
    h(UI.DiffViewer, { fileName: 'ssr.ts', before: 'const a = 1', after: 'const a = 2' }),
    h(UI.StreamingMarkdown, { content: '## Heading\n\n- **Bold** `code` [Safe](https://example.com)', streaming: true }),
    h(UI.PropertyGrid, {
      fields: [{ id: 'w', label: 'Width', type: 'number', value: 120, unit: 'px' }],
    }),
    h(UI.ShortcutRecorder, { defaultValue: 'Meta+K' }),
    h(UI.MessageBranch, {
      branches: [
        { id: '1', label: 'v1', content: 'Branch 1' },
        { id: '2', label: 'v2', content: 'Branch 2' },
      ],
    }),
    h(UI.ExecutionPlan, {
      title: 'SSR Plan',
      steps: [{ id: '1', title: 'Render', status: 'completed', durationMs: 5 }],
    }),
    h(UI.DataTable, {
      columns: [{ id: 'name', header: 'Name', cell: row => row.name }],
      resizable: false,
      rows: [{ id: '1', name: 'Row One' }],
      getRowKey: row => row.id,
    }),
    h(UI.VirtualList, {
      items: [{ id: 'v1', text: 'Virtual 1' }],
      height: 200,
      itemHeight: 36,
      getItemKey: item => item.id,
      renderItem: item => h('div', null, item.text),
    }),
    h(UI.Pagination, { page: 1, totalPages: 3, onPageChange: () => undefined }),
    h(UI.CodeBlock, { code: 'export const ssr = true', language: 'ts' }),
    // Batch 1 + Batch 2 stability SSR coverage
    h(UI.ButtonGroup, null, h(UI.Button, null, 'Left'), h(UI.Button, null, 'Right')),
    h(UI.SplitButton, {
      onClick: () => undefined,
      items: [{ id: 'save', label: 'Save As', onSelect: () => undefined }],
    }, 'Save'),
    h(UI.Link, { href: 'https://example.com' }, 'Docs Link'),
    h(UI.Stack, { gap: 8 }, h('span', null, 'Stack Item')),
    h(UI.Grid, { columns: 2, gap: 8 }, h('span', null, 'Grid Cell')),
    h(UI.ScrollArea, { style: { height: 80 } }, h('div', null, 'Scroll Body')),
    h(UI.Separator, null),
    h(UI.StatusBar.Root, null, h(UI.StatusBar.Item, null, 'main')),
    h(UI.StatusIndicator, { state: 'running', label: 'Syncing' }),
    h(UI.Skeleton, { width: 120, height: 16 }),
    h(UI.Empty, { title: 'No data', description: 'Create an item to begin' }),
    h(UI.Result, { status: 'success', title: 'Published' }),
    h(UI.ProgressRing, { value: 64, label: 'Upload' }),
    h(UI.SetupChecklist, {
      title: 'Setup',
      items: [{ id: 's1', title: 'Install package', completed: true }],
    }),
    h(UI.Breadcrumb, { items: [{ id: 'home', label: 'Home', href: '/' }, { id: 'ui', label: 'UI' }] }),
    h(UI.Stepper, { current: 1, steps: [{ id: '1', title: 'Prepare' }, { id: '2', title: 'Publish' }] }),
    h(UI.Toolbar.Root, { 'aria-label': 'Editor toolbar' }, h(UI.Toolbar.Button, null, 'Bold')),
    h(UI.WorkspaceTabs, {
      tabs: [{ id: 't1', title: 'index.ts' }],
      activeId: 't1',
      onChange: () => undefined,
    }),
    h(UI.CheckboxGroup, {
      'aria-label': 'Features',
      value: ['a'],
      options: [{ value: 'a', label: 'Option A' }, { value: 'b', label: 'Option B' }],
      onValueChange: () => undefined,
    }),
    h(UI.MultiSelect, {
      'aria-label': 'Tags',
      value: ['react'],
      options: [{ value: 'react', label: 'React' }],
      onValueChange: () => undefined,
    }),
    h(UI.TreeSelect, {
      'aria-label': 'Folder',
      nodes: [{ id: 'src', label: 'src' }],
      onValueChange: () => undefined,
    }),
    h(UI.DateRangePicker, { 'aria-label': 'Range' }),
    h(UI.Dropzone, { onFiles: () => undefined }),
    h(UI.OTPInput, { length: 4, value: '12', onValueChange: () => undefined, 'aria-label': 'OTP' }),
    h(UI.InlineEdit, { value: 'Untitled', onSave: () => undefined, 'aria-label': 'Title' }),
    h(UI.FilterBar, {
      filters: [{ id: 'status', label: 'Status', value: 'stable' }],
      onRemove: () => undefined,
    }),
    h(
      UI.SettingsGroup,
      { title: 'General' },
      h(UI.SettingsRow, { title: 'Auto save', description: 'Save changes automatically' }),
    ),
    h(UI.ChatMessage, { role: 'assistant', content: 'SSR Chat Response' }),
    h(UI.ApprovalCard, {
      approval: {
        id: 'ap-1',
        target: 'Deploy release',
        impact: 'Publish packages to npm',
        status: 'pending',
        risk: 'medium',
      },
      onApprove: () => undefined,
      onDeny: () => undefined,
    }),
    h(UI.FileList, {
      rows: [{ key: 'f1', name: 'README.md', kind: 'file', meta: '4 KB' }],
    }),
    h(UI.QueryBuilder, {
      fields: [{ id: 'status', label: 'Status', type: 'text' }],
      value: UI.createFilterGroup(),
      onChange: () => undefined,
    }),
    h(UI.SchemaForm, {
      fields: [{ name: 'title', label: 'Title', type: 'text' }],
      defaultValues: { title: 'WiUI' },
      onSubmit: () => undefined,
    }),
    h(UI.TreeGrid, {
      columns: [{ id: 'name', header: 'Name', cell: row => row.name }],
      rows: [{ id: 'r1', name: 'Root Node' }],
    }),
    h(UI.EditableTable, {
      columns: [{ key: 'name', header: 'Name', editable: true }],
      rows: [{ id: 'e1', name: 'Editable Cell' }],
      onRowsChange: () => undefined,
    }),
    h(UI.Inspector.Root, { title: 'Properties' }, h(UI.Inspector.Section, { title: 'Info' }, h('div', null, 'Inspector Body'))),
    h(UI.Workspace, { header: h('div', null, 'Header') }, h('div', null, 'Workspace Main')),
  ),
)

const html = renderToString(tree)

assert(html.includes('dir="rtl"'), 'Expected automatic RTL dir for ar-SA')
assert(html.includes('lang="ar-SA"'), 'Expected lang="ar-SA"')
assert(html.includes('data-wii-preset="studio"'), 'Expected studio preset attribute')
assert(html.includes('SSR Ready'), 'Expected Banner content')
assert(html.includes('Section A body'), 'Expected Accordion content')
assert(html.includes('Collapsible body'), 'Expected Collapsible content')
assert(html.includes('Row One'), 'Expected DataTable row')
assert(!html.includes('wii-table-resize-btn'), 'Fixed DataTable SSR must not include a resize control')
assert(html.includes('Virtual 1'), 'Expected VirtualList row')
assert(html.includes('export const ssr = true'), 'Expected CodeBlock content')
assert(html.includes('Branch 1'), 'Expected MessageBranch content')
assert(html.includes('Heading token'), 'Expected Card title markup')
assert(html.includes('data-wii-avatar=""'), 'Expected decorative Avatar markup')
assert(html.includes('data-wii-copy-button=""'), 'Expected lazy CopyButton markup without invoking source')
assert(!html.includes('raw-runtime'), 'Raw KeyValue copy text must not enter SSR markup')
assert(html.includes('SSR Chat Response'), 'Expected ChatMessage SSR content')
assert(html.includes('Deploy release'), 'Expected ApprovalCard SSR content')
assert(html.includes('README.md'), 'Expected FileList SSR content')
assert(html.includes('Root Node'), 'Expected TreeGrid SSR content')
assert(html.includes('Editable Cell'), 'Expected EditableTable SSR content')
assert(html.includes('Syncing'), 'Expected StatusIndicator SSR content')
assert(html.includes('Auto save'), 'Expected SettingsRow SSR content')

console.log(`OK: Pure-Node SSR rendered 67 core components cleanly (${html.length} bytes HTML, zero window/document globals).`)

// Terminal is optional: no xterm constructor or browser globals are touched
// by the root import, or during SSR of the standalone shell.
assert(!Object.hasOwn(UI, 'Terminal'), 'Terminal must not load through the core root')
const terminalHtml = renderToString(h(Terminal, { 'aria-label': 'Terminal SSR', onReady: () => { throw new Error('Terminal opened during SSR') } }))
assert(terminalHtml.includes('data-terminal-state="loading"'))
assert(!terminalHtml.includes('xterm-helper-textarea'))
console.log('OK: optional Terminal SSR renders a host only; core remains xterm-free.')
