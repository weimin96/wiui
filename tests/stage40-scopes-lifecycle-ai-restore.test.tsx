import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  createAIStreamRuntime,
  createCommandRegistry,
  DockLayout,
  type DockPanelLifecycleEvent,
} from '@weimin96/wiui'

describe('Stage 40 — CommandRegistry scopes, DockLayout lifecycle, and AIStreamRuntime history restore', () => {
  it('resolves CommandRegistry shortcuts by active scope stack precedence and priority', () => {
    const registry = createCommandRegistry()
    const calls: string[] = []

    registry.register({
      id: 'global.save',
      title: 'Global Save',
      shortcut: 'Mod+S',
      scope: 'global',
      run: () => {
        calls.push('global')
      },
    })
    registry.register({
      id: 'editor.save',
      title: 'Editor Save',
      shortcut: 'Mod+S',
      scope: 'editor',
      run: () => {
        calls.push('editor')
      },
    })
    registry.register({
      id: 'grid.save',
      title: 'Grid Save',
      shortcut: 'Mod+S',
      scope: 'grid',
      run: () => {
        calls.push('grid')
      },
    })

    // No active scope -> global wins, scoped commands are disabled
    expect(registry.canExecute('global.save')).toBe(true)
    expect(registry.canExecute('editor.save')).toBe(false)
    expect(registry.matchShortcut({ key: 's', metaKey: true })?.id).toBe('global.save')

    // Push editor scope -> editor overrides global
    const popEditor = registry.pushScope('editor')
    expect(registry.getActiveScopes()).toEqual(['editor'])
    expect(registry.canExecute('editor.save')).toBe(true)
    expect(registry.matchShortcut({ key: 's', metaKey: true })?.id).toBe('editor.save')

    // Push grid scope on top -> grid overrides editor
    const popGrid = registry.pushScope('grid')
    expect(registry.getActiveScopes()).toEqual(['editor', 'grid'])
    expect(registry.matchShortcut({ key: 's', metaKey: true })?.id).toBe('grid.save')

    // Pop grid -> falls back to editor
    popGrid()
    expect(registry.matchShortcut({ key: 's', metaKey: true })?.id).toBe('editor.save')

    // Pop editor -> falls back to global
    popEditor()
    expect(registry.matchShortcut({ key: 's', metaKey: true })?.id).toBe('global.save')
  })

  it('emits DockLayout panel lifecycle events (activated/hidden/unmounted/restored) when keepAlive is false', () => {
    const events: DockPanelLifecycleEvent[] = []
    render(
      <DockLayout
        keepAlive={false}
        onPanelLifecycle={e => events.push(e)}
        panels={[
          { id: 'code', title: 'Code', content: <div data-testid="code-body">Code Body</div> },
          { id: 'preview', title: 'Preview', content: <div data-testid="preview-body">Preview Body</div> },
        ]}
      />,
    )

    expect(screen.getByTestId('code-body')).toBeTruthy()
    expect(screen.queryByTestId('preview-body')).toBeNull()
    expect(events.some(e => e.panelId === 'code' && e.phase === 'activated')).toBe(true)

    // Switch to Preview tab -> code hides + unmounts, preview activates
    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }))
    expect(screen.queryByTestId('code-body')).toBeNull()
    expect(screen.getByTestId('preview-body')).toBeTruthy()
    expect(events.some(e => e.panelId === 'code' && e.phase === 'hidden')).toBe(true)
    expect(events.some(e => e.panelId === 'code' && e.phase === 'unmounted')).toBe(true)
    expect(events.some(e => e.panelId === 'preview' && e.phase === 'activated')).toBe(true)

    // Switch back to Code tab -> code emits restored + activated
    fireEvent.click(screen.getByRole('tab', { name: 'Code' }))
    expect(screen.getByTestId('code-body')).toBeTruthy()
    expect(events.some(e => e.panelId === 'code' && e.phase === 'restored')).toBe(true)
  })

  it('exports and restores AIStreamRuntime execution history cleanly across instances', async () => {
    const transport = vi.fn().mockImplementation(async () =>
      new ReadableStream<Uint8Array>({
        start(controller) {
          const enc = new TextEncoder()
          controller.enqueue(
            enc.encode(
              'id: e1\ndata: {"type":"message.delta","sessionId":"s1","messageId":"m1","runId":"run-1","eventId":"e1","seq":1,"chunk":"Restored answer"}\n\nid: e2\ndata: {"type":"message.done","sessionId":"s1","messageId":"m1","runId":"run-1","eventId":"e2","seq":2}\n\n',
            ),
          )
          controller.close()
        },
      }),
    )

    const runtimeA = createAIStreamRuntime({ transport, batchIntervalMs: 0 })
    runtimeA.start({ sessionId: 's1', messageId: 'm1', runId: 'run-1' })
    await new Promise(r => setTimeout(r, 40))
    runtimeA.flush()

    const exported = runtimeA.exportHistory()
    expect(exported.version).toBe(1)
    expect(exported.state.sessions.s1?.messages[0]?.content).toBe('Restored answer')

    // Hydrate into a brand-new runtime instance
    const runtimeB = createAIStreamRuntime({ transport, batchIntervalMs: 0 })
    const listener = vi.fn()
    runtimeB.subscribe(listener)
    runtimeB.restoreHistory(exported)

    expect(listener).toHaveBeenCalled()
    expect(runtimeB.getState().sessions.s1?.messages[0]?.content).toBe('Restored answer')
    expect(runtimeB.getState().sessions.s1?.messages[0]?.status).toBe('completed')

    runtimeA.dispose()
    runtimeB.dispose()
  })
})
