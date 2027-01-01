import { useState, type ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { UIProvider } from '@weimin96/wiui'
import {
  MultiObjectInspector,
  type MultiObjectChangeMeta,
  type MultiObjectTarget,
} from '../packages/ui/src/components/multi-object-inspector.js'
import {
  applyFieldValue,
  applyTargetValuesPatch,
  computeMixedFields,
  type InspectorFieldSchema,
} from '../packages/ui/src/components/inspector-transactions.js'

type ChangeCall = { next: MultiObjectTarget[]; meta: MultiObjectChangeMeta }

function ControlledHarness({
  initialTargets,
  fields,
  onCall,
  extraControls,
}: {
  initialTargets: MultiObjectTarget[]
  fields: InspectorFieldSchema[]
  onCall: (call: ChangeCall) => void
  extraControls?: (setTargets: (updater: (prev: MultiObjectTarget[]) => MultiObjectTarget[]) => void) => ReactNode
}) {
  const [targets, setTargets] = useState<MultiObjectTarget[]>(initialTargets)
  return (
    <UIProvider>
      {extraControls?.(updater => setTargets(updater))}
      <MultiObjectInspector
        targets={targets}
        fields={fields}
        onTargetsChange={(next, meta) => {
          onCall({ next, meta })
          setTargets(next)
        }}
      />
    </UIProvider>
  )
}

function undoButton(container: HTMLElement): HTMLButtonElement {
  return container.querySelector<HTMLButtonElement>('[data-inspector-undo]')!
}

function redoButton(container: HTMLElement): HTMLButtonElement {
  return container.querySelector<HTMLButtonElement>('[data-inspector-redo]')!
}

const opacityField: InspectorFieldSchema = {
  id: 'opacity',
  label: '不透明度',
  type: 'number',
  defaultValue: 1,
  min: 0,
  max: 1,
  step: 0.05,
}

describe('R66: MultiObjectInspector multi-target transactions and undo/redo', () => {
  it('shows mixed number state and applies one atomic edit to all targets', () => {
    const calls: ChangeCall[] = []
    const fields: InspectorFieldSchema[] = [opacityField]
    const { container } = render(
      <ControlledHarness
        initialTargets={[{ id: 'a', opacity: 0.5 }, { id: 'b', opacity: 0.8 }]}
        fields={fields}
        onCall={call => calls.push(call)}
      />,
    )

    const input = screen.getByRole('spinbutton', { name: /不透明度/ })
    expect(input).toHaveValue(null)
    expect(input).toHaveAttribute('placeholder', '多值')
    expect(screen.getByText('多值')).toBeInTheDocument()
    expect(container.querySelector('.wii-multi-inspector-count')).toHaveTextContent('已选 2 个对象')
    expect(undoButton(container)).toBeDisabled()

    fireEvent.change(input, { target: { value: '0.6' } })

    expect(calls).toHaveLength(1)
    expect(calls[0]!.meta).toEqual({ source: 'edit', fieldId: 'opacity', targetIds: ['a', 'b'] })
    expect(calls[0]!.next.map(t => t.opacity)).toEqual([0.6, 0.6])
    expect(screen.getByRole('spinbutton', { name: /不透明度/ })).toHaveValue(0.6)
    expect(screen.queryByText('多值')).not.toBeInTheDocument()
    expect(undoButton(container)).toBeEnabled()

    // 实时播报区域同步更新
    expect(container.querySelector('[role="status"]')).toHaveTextContent('已更新 2 个对象')
  })

  it('undo via button restores per-target mixed originals; redo button reapplies final value', () => {
    const calls: ChangeCall[] = []
    const { container } = render(
      <ControlledHarness
        initialTargets={[{ id: 'a', opacity: 0.5 }, { id: 'b', opacity: 0.8 }]}
        fields={[opacityField]}
        onCall={call => calls.push(call)}
      />,
    )

    fireEvent.change(screen.getByRole('spinbutton', { name: /不透明度/ }), { target: { value: '0.6' } })
    fireEvent.click(undoButton(container))

    expect(calls).toHaveLength(2)
    expect(calls[1]!.meta).toEqual({ source: 'undo', fieldId: 'opacity', targetIds: ['a', 'b'] })
    expect(calls[1]!.next.map(t => t.opacity)).toEqual([0.5, 0.8])
    expect(container.querySelector('[role="status"]')).toHaveTextContent('已撤销上次修改（2 个对象）')

    fireEvent.click(redoButton(container))
    expect(calls).toHaveLength(3)
    expect(calls[2]!.meta.source).toBe('redo')
    expect(calls[2]!.next.map(t => t.opacity)).toEqual([0.6, 0.6])
    expect(container.querySelector('[role="status"]')).toHaveTextContent('已重做修改（2 个对象）')
  })

  it('handles Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and Ctrl+Y atomically and stops outer propagation', () => {
    const calls: ChangeCall[] = []
    const outerKeyDown = vi.fn()
    const { container } = render(
      <div onKeyDown={outerKeyDown}>
        <ControlledHarness
          initialTargets={[{ id: 'a', opacity: 0.5 }, { id: 'b', opacity: 0.8 }]}
          fields={[opacityField]}
          onCall={call => calls.push(call)}
        />
      </div>,
    )

    const input = screen.getByRole('spinbutton', { name: /不透明度/ })
    fireEvent.change(input, { target: { value: '0.6' } })
    outerKeyDown.mockClear()

    const undoEvent = fireEvent.keyDown(input, { key: 'z', ctrlKey: true })
    expect(undoEvent).toBe(false) // defaultPrevented
    expect(calls.at(-1)!.next.map(t => t.opacity)).toEqual([0.5, 0.8])
    expect(calls.at(-1)!.meta.source).toBe('undo')

    fireEvent.keyDown(input, { key: 'z', metaKey: true, shiftKey: true })
    expect(calls.at(-1)!.next.map(t => t.opacity)).toEqual([0.6, 0.6])
    expect(calls.at(-1)!.meta.source).toBe('redo')

    fireEvent.keyDown(input, { key: 'z', metaKey: true })
    expect(calls.at(-1)!.next.map(t => t.opacity)).toEqual([0.5, 0.8])

    fireEvent.keyDown(input, { key: 'y', ctrlKey: true })
    expect(calls.at(-1)!.next.map(t => t.opacity)).toEqual([0.6, 0.6])

    expect(outerKeyDown).not.toHaveBeenCalled()
    expect(container.querySelectorAll('input[type="number"]')).toHaveLength(1)
  })

  it('renders select multipleValues option and mixed boolean indeterminate + aria-checked=mixed with exact undo', () => {
    const calls: ChangeCall[] = []
    const fields: InspectorFieldSchema[] = [
      {
        id: 'mode',
        label: '渲染模式',
        type: 'select',
        defaultValue: 'solid',
        options: [
          { value: 'solid', label: '实色' },
          { value: 'wire', label: '线框' },
        ],
      },
      { id: 'visible', label: '可见', type: 'boolean', defaultValue: true },
    ]
    const { container } = render(
      <ControlledHarness
        initialTargets={[
          { id: 'a', mode: 'solid', visible: true },
          { id: 'b', mode: 'wire', visible: false },
        ]}
        fields={fields}
        onCall={call => calls.push(call)}
      />,
    )

    const select = screen.getByRole('combobox', { name: /渲染模式/ }) as HTMLSelectElement
    expect(select.value).toBe('')
    expect(select.selectedOptions[0]).toHaveTextContent('（多个值）')

    fireEvent.change(select, { target: { value: 'wire' } })
    expect(calls).toHaveLength(1)
    expect(calls[0]!.next.map(t => t.mode)).toEqual(['wire', 'wire'])

    fireEvent.click(undoButton(container))
    expect(calls.at(-1)!.next.map(t => t.mode)).toEqual(['solid', 'wire'])

    const checkbox = screen.getByRole('checkbox', { name: /可见/ }) as HTMLInputElement
    expect(checkbox.indeterminate).toBe(true)
    expect(checkbox).toHaveAttribute('aria-checked', 'mixed')

    fireEvent.click(checkbox)
    // 首目标为 true -> false，第二目标原本已是 false：只有实际写入的目标 a 进入 meta.targetIds
    expect(calls.at(-1)!.meta).toEqual({ source: 'edit', fieldId: 'visible', targetIds: ['a'] })
    expect(calls.at(-1)!.next.map(t => t.visible)).toEqual([false, false])
    const updatedCheckbox = screen.getByRole('checkbox', { name: /可见/ }) as HTMLInputElement
    expect(updatedCheckbox.indeterminate).toBe(false)
    expect(updatedCheckbox).not.toHaveAttribute('aria-checked')

    fireEvent.click(undoButton(container))
    expect(calls.at(-1)!.next.map(t => t.visible)).toEqual([true, false])
    expect((screen.getByRole('checkbox', { name: /可见/ }) as HTMLInputElement).indeterminate).toBe(true)
  })

  it('coalesces 3 consecutive text edits into one undo entry but keeps discrete select edits separate', () => {
    const textCalls: ChangeCall[] = []
    const textFields: InspectorFieldSchema[] = [{ id: 'name', label: '名称', type: 'text' }]
    const first = render(
      <ControlledHarness
        initialTargets={[{ id: 'a', name: '初始' }, { id: 'b', name: '初始' }]}
        fields={textFields}
        onCall={call => textCalls.push(call)}
      />,
    )

    const input = screen.getByRole('textbox', { name: '名称' })
    fireEvent.change(input, { target: { value: 'h' } })
    fireEvent.change(input, { target: { value: 'he' } })
    fireEvent.change(input, { target: { value: 'hel' } })
    expect(textCalls).toHaveLength(3)

    fireEvent.click(undoButton(first.container))
    expect(textCalls).toHaveLength(4)
    expect(textCalls[3]!.meta.source).toBe('undo')
    expect(textCalls[3]!.next.map(t => t.name)).toEqual(['初始', '初始'])
    expect(undoButton(first.container)).toBeDisabled()

    fireEvent.click(redoButton(first.container))
    expect(textCalls[4]!.next.map(t => t.name)).toEqual(['hel', 'hel'])
    first.unmount()

    const selectCalls: ChangeCall[] = []
    const selectFields: InspectorFieldSchema[] = [
      {
        id: 'mode',
        label: '模式',
        type: 'select',
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
          { value: 'c', label: 'C' },
        ],
      },
    ]
    const second = render(
      <ControlledHarness
        initialTargets={[{ id: 'a', mode: 'a' }, { id: 'b', mode: 'a' }]}
        fields={selectFields}
        onCall={call => selectCalls.push(call)}
      />,
    )
    const select = screen.getByRole('combobox', { name: '模式' })
    fireEvent.change(select, { target: { value: 'b' } })
    fireEvent.change(select, { target: { value: 'c' } })

    fireEvent.click(undoButton(second.container))
    expect(selectCalls.at(-1)!.next.map(t => t.mode)).toEqual(['b', 'b'])
    expect(undoButton(second.container)).toBeEnabled()

    fireEvent.click(undoButton(second.container))
    expect(selectCalls.at(-1)!.next.map(t => t.mode)).toEqual(['a', 'a'])
    expect(undoButton(second.container)).toBeDisabled()
  })

  it('ignores no-op writes without clearing the redo branch', () => {
    const calls: ChangeCall[] = []
    const { container } = render(
      <ControlledHarness
        initialTargets={[{ id: 'a', opacity: 0.5 }, { id: 'b', opacity: 0.5 }]}
        fields={[opacityField]}
        onCall={call => calls.push(call)}
      />,
    )

    const input = screen.getByRole('spinbutton', { name: /不透明度/ })
    fireEvent.change(input, { target: { value: '0.8' } })
    fireEvent.click(undoButton(container))
    expect(calls).toHaveLength(2)
    expect(redoButton(container)).toBeEnabled()

    fireEvent.change(input, { target: { value: '0.5' } })
    expect(calls).toHaveLength(2) // 未产生新事务
    expect(redoButton(container)).toBeEnabled() // future 未被清空

    fireEvent.click(redoButton(container))
    expect(calls).toHaveLength(3)
    expect(calls[2]!.next.map(t => t.opacity)).toEqual([0.8, 0.8])
  })

  it('resets to defaultValue atomically and undo never resurrects externally deleted targets', () => {
    const resetCalls: ChangeCall[] = []
    const first = render(
      <ControlledHarness
        initialTargets={[{ id: 'a', opacity: 0.5 }, { id: 'b', opacity: 0.5 }]}
        fields={[opacityField]}
        onCall={call => resetCalls.push(call)}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '重置 不透明度' }))
    expect(resetCalls).toHaveLength(1)
    expect(resetCalls[0]!.meta).toEqual({ source: 'reset', fieldId: 'opacity', targetIds: ['a', 'b'] })
    expect(resetCalls[0]!.next.map(t => t.opacity)).toEqual([1, 1])

    fireEvent.click(undoButton(first.container))
    expect(resetCalls[1]!.meta.source).toBe('undo')
    expect(resetCalls[1]!.next.map(t => t.opacity)).toEqual([0.5, 0.5])
    first.unmount()

    const removeCalls: ChangeCall[] = []
    const { container } = render(
      <ControlledHarness
        initialTargets={[{ id: 'a', opacity: 0.5 }, { id: 'b', opacity: 0.8 }]}
        fields={[opacityField]}
        onCall={call => removeCalls.push(call)}
        extraControls={remove => (
          <button type="button" onClick={() => remove(prev => prev.filter(t => t.id !== 'b'))}>
            移除 b
          </button>
        )}
      />,
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: /不透明度/ }), { target: { value: '0.6' } })
    fireEvent.click(screen.getByRole('button', { name: '移除 b' }))
    fireEvent.click(undoButton(container))

    const afterUndo = removeCalls.at(-1)!.next
    expect(afterUndo.map(t => t.id)).toEqual(['a'])
    expect(afterUndo[0]!.opacity).toBe(0.5)
  })

  it('renders clean zero-target state and pure helpers preserve references and target isolation', () => {
    const { container } = render(
      <ControlledHarness initialTargets={[]} fields={[opacityField]} onCall={() => {}} />,
    )
    expect(screen.getByText('已选 0 个对象')).toBeInTheDocument()
    expect(container.querySelector('.wii-multi-inspector-empty')).toHaveTextContent('已选 0 个对象')
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    expect(undoButton(container)).toBeDisabled()
    expect(redoButton(container)).toBeDisabled()

    expect(computeMixedFields([opacityField], [])).toEqual([])
    // 缺失键与 undefined 视为同一值参与比较
    const missingVsUndefined = computeMixedFields([opacityField], [{}, { id: 'x', opacity: undefined }])
    expect(missingVsUndefined[0]).toMatchObject({ mixed: false, value: 0 })

    const targets = [{ id: 'a', opacity: 0.5 }, { id: 'b', opacity: 0.8 }]
    const oneChanged = applyFieldValue(targets, 'opacity', 0.5)
    expect(oneChanged.changedTargetIds).toEqual(['b'])
    expect(oneChanged.nextTargets[0]).toBe(targets[0]) // 未变对象保持原引用
    expect(oneChanged.nextTargets[1]).not.toBe(targets[1])

    const noChange = applyFieldValue(targets, 'other', undefined)
    expect(noChange.nextTargets).toBe(targets) // 全部无变化返回原数组引用
    expect(noChange.changedTargetIds).toEqual([])

    const currentB = { id: 'b', opacity: 0.6 }
    const currentC = { id: 'c', opacity: 0.9 }
    const patched = applyTargetValuesPatch([currentB, currentC], 'opacity', { a: 0.5, b: 0.5 })
    expect(patched.map(t => [t.id, t.opacity])).toEqual([['b', 0.5], ['c', 0.9]])
    expect(patched[1]).toBe(currentC) // 不在 map 中的对象不覆盖且保持引用
    expect(applyTargetValuesPatch(targets, 'opacity', { deleted: 1 })).toBe(targets)
  })
})
