import { useRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FloatingWindow, UIProvider } from '@weimin96/wiui'

describe('R59: real-project integration regressions', () => {
  it('maximizes FloatingWindow inside a bordered bounds stage without overflowing its border box', () => {
    function Harness() {
      const stageRef = useRef<HTMLDivElement | null>(null)
      return (
        <div
          ref={node => {
            stageRef.current = node
            if (node) {
              node.getBoundingClientRect = () =>
                ({ x: 0, y: 0, top: 0, left: 0, right: 500, bottom: 300, width: 500, height: 300, toJSON: () => ({}) }) as DOMRect
            }
          }}
          style={{ position: 'relative', width: 500, height: 300, border: '1px solid #000' }}
        >
          <FloatingWindow
            id="bordered"
            title="带边框舞台浮窗"
            boundsRef={stageRef}
            defaultRect={{ x: 10, y: 10, width: 220, height: 140 }}
            maximizable
          >
            正文
          </FloatingWindow>
        </div>
      )
    }
    render(
      <UIProvider>
        <Harness />
      </UIProvider>,
    )
    const win = screen.getByRole('region', { name: '带边框舞台浮窗' })
    fireEvent.click(screen.getByRole('button', { name: '最大化 带边框舞台浮窗' }))
    expect(win.style.width).toBe('498px')
    expect(win.style.height).toBe('298px')
    fireEvent.click(screen.getByRole('button', { name: '还原 带边框舞台浮窗' }))
    expect(win.style.width).toBe('220px')
  })
})
