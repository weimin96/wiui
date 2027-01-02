import { act, fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DockLayout, UIProvider } from '@weimin96/wiui'

function createFakePopoutWindow() {
  const popDoc = document.implementation.createHTMLDocument('Popout')
  Object.defineProperty(popDoc, 'defaultView', { value: window, configurable: true })
  const listeners: Record<string, Array<() => void>> = {}
  let isClosed = false
  const win = {
    document: popDoc,
    get closed() {
      return isClosed
    },
    addEventListener: (ev: string, fn: () => void) => {
      listeners[ev] = [...(listeners[ev] ?? []), fn]
    },
    close: vi.fn(() => {
      isClosed = true
    }),
  } as unknown as Window
  return { win, popDoc, listeners }
}

describe('Stage 51 — DockLayout Popout Window style sync & cross-window drag-and-drop', () => {
  it('syncs theme/preset/dir attributes and stylesheets into popout window and docks back via cross-window drop', () => {
    document.documentElement.setAttribute('data-theme', 'dark')
    document.documentElement.setAttribute('data-preset', 'studio')
    const styleEl = document.createElement('style')
    styleEl.textContent = '.wii-popout-marker { color: red; }'
    document.head.appendChild(styleEl)

    const { win, popDoc } = createFakePopoutWindow()
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(win)
    const onPanelPopout = vi.fn()

    const { container } = render(
      <UIProvider dir="rtl">
        <DockLayout
          onPanelPopout={onPanelPopout}
          panels={[
            { id: 'editor', title: 'Editor', content: <div>Editor Body</div> },
            { id: 'console', title: 'Console', content: <div>Console Body</div> },
          ]}
        />
      </UIProvider>,
    )

    // Pop out via group action menu
    const actionSelect = container.querySelector('.wii-dock-actions') as HTMLSelectElement
    fireEvent.change(actionSelect, { target: { value: 'popout' } })

    expect(openSpy).toHaveBeenCalledTimes(1)
    expect(onPanelPopout).toHaveBeenCalledWith('editor', true)
    expect(popDoc.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(popDoc.documentElement.getAttribute('data-preset')).toBe('studio')
    expect(popDoc.documentElement.getAttribute('dir')).toBe('rtl')
    expect(popDoc.head.textContent).toContain('.wii-popout-marker')
    expect(popDoc.body.textContent).toContain('Editor Body')

    // Cross-window drag from popout header back onto main dock group (right drop zone)
    const popHeader = popDoc.querySelector('[data-wii-popout-header]') as HTMLElement
    expect(popHeader).toBeTruthy()
    const payload: Record<string, string> = {}
    const dt = {
      setData: (k: string, v: string) => {
        payload[k] = v
      },
      getData: (k: string) => payload[k] ?? '',
      effectAllowed: 'move',
    }
    fireEvent.dragStart(popHeader, { dataTransfer: dt })
    expect(payload['application/x-wiui-dock-panel']).toContain('"editor"')

    const mainGroup = container.querySelector('.wii-dock-group') as HTMLElement
    vi.spyOn(mainGroup, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 400,
      bottom: 300,
      width: 400,
      height: 300,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })
    const dropEv = new MouseEvent('drop', { bubbles: true, cancelable: true, clientX: 380, clientY: 150 })
    Object.defineProperty(dropEv, 'dataTransfer', { value: dt })
    act(() => {
      mainGroup.dispatchEvent(dropEv)
    })

    expect(win.close).toHaveBeenCalled()
    expect(onPanelPopout).toHaveBeenLastCalledWith('editor', false)
    // Editor is docked back into the main dock layout (split into 2 groups on the right!)
    expect(container.querySelectorAll('.wii-dock-group').length).toBe(2)
    expect(container.querySelector('[role="tab"][data-panel-id="editor"]')).toBeTruthy()

    openSpy.mockRestore()
    styleEl.remove()
  })

  it('pops out a tab automatically when dragged outside the main viewport with popoutOnDragOut', () => {
    const { win, popDoc } = createFakePopoutWindow()
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(win)

    const { container } = render(
      <DockLayout
        popoutOnDragOut
        panels={[
          { id: 'main', title: 'Main', content: <div>Main</div> },
          { id: 'tools', title: 'Tools', content: <div>Tools Body</div> },
        ]}
      />,
    )

    const toolsTab = container.querySelector('[role="tab"][data-panel-id="tools"]') as HTMLElement
    act(() => {
      fireEvent.dragStart(toolsTab, { dataTransfer: { setData: () => {}, effectAllowed: 'move' } })
      toolsTab.dispatchEvent(new MouseEvent('dragend', { bubbles: true, clientX: -40, clientY: 120 }))
    })

    expect(openSpy).toHaveBeenCalledTimes(1)
    expect(popDoc.body.textContent).toContain('Tools Body')
    openSpy.mockRestore()
  })
})
