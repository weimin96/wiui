import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { AlertDialog, Button, Dialog, Input, UIProvider } from '@weimin96/wiui'

function DirtyRenameDialog() {
  const [open, setOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saved, setSaved] = useState('初始名称')
  const [draft, setDraft] = useState(saved)
  const [error, setError] = useState('')
  const dirty = draft !== saved

  return (
    <UIProvider>
      <Dialog.Root
        open={open}
        onOpenChange={(next, { reason }) => {
          if (!next && dirty && reason !== 'submit') {
            setConfirmOpen(true)
            return
          }
          setOpen(next)
          if (next) {
            setDraft(saved)
            setError('')
          }
        }}
      >
        <Dialog.Trigger>
          <Button>改名</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>重命名对象</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>
            <Input
              aria-label="新名称"
              value={draft}
              invalid={Boolean(error)}
              onChange={e => setDraft(e.target.value)}
            />
            {error && <p role="alert">{error}</p>}
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Close>
              <Button>取消</Button>
            </Dialog.Close>
            <Button
              variant="primary"
              onClick={() => {
                if (draft.includes('冲突')) {
                  setError('保存失败，修改已保留。请重试。')
                  return
                }
                setSaved(draft)
                setOpen(false)
              }}
            >
              保存修改
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>

      <AlertDialog.Root open={confirmOpen} onOpenChange={next => setConfirmOpen(next)}>
        <AlertDialog.Content>
          <AlertDialog.Header>
            <AlertDialog.Title>放弃未保存修改？</AlertDialog.Title>
          </AlertDialog.Header>
          <AlertDialog.Description>离开将丢失当前输入。</AlertDialog.Description>
          <AlertDialog.Footer>
            <AlertDialog.Cancel>
              <Button>继续编辑</Button>
            </AlertDialog.Cancel>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmOpen(false)
                setOpen(false)
              }}
            >
              放弃修改
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </UIProvider>
  )
}

describe('Dialog & AlertDialog', () => {
  it('opens confirmation on Escape with dirty draft, returns to editor on second Escape, and preserves draft on save failure', () => {
    render(<DirtyRenameDialog />)

    const trigger = screen.getByRole('button', { name: '改名' })
    fireEvent.click(trigger)

    const dialog = screen.getByRole('dialog', { name: '重命名对象' })
    expect(dialog).toBeInTheDocument()

    const input = screen.getByRole('textbox', { name: '新名称' })
    fireEvent.change(input, { target: { value: '版本冲突名称' } })

    // Save fails -> draft preserved, dialog remains open
    fireEvent.click(screen.getByRole('button', { name: '保存修改' }))
    expect(screen.getByRole('alert')).toHaveTextContent('保存失败，修改已保留。请重试。')
    expect(input).toHaveValue('版本冲突名称')

    // First Escape -> opens nested AlertDialog without closing parent Dialog
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByRole('alertdialog', { name: '放弃未保存修改？' })).toBeInTheDocument()
    expect(dialog).toBeInTheDocument()
    expect(dialog.closest('[inert]')).not.toBeNull()
    expect(screen.queryByRole('dialog', { name: '重命名对象' })).toBeNull()

    // Second Escape -> closes ONLY AlertDialog, parent Dialog & draft remain intact
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByRole('dialog', { name: '重命名对象' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '新名称' })).toHaveValue('版本冲突名称')

    // Save succeeds -> dialog closes and restores focus to trigger
    fireEvent.change(input, { target: { value: '已修复名称' } })
    fireEvent.click(screen.getByRole('button', { name: '保存修改' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('does not dismiss AlertDialog on outside backdrop click', () => {
    render(
      <UIProvider>
        <AlertDialog.Root defaultOpen>
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>确认删除</AlertDialog.Title>
            </AlertDialog.Header>
            <AlertDialog.Footer>
              <AlertDialog.Cancel>
                <Button>取消</Button>
              </AlertDialog.Cancel>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Root>
      </UIProvider>,
    )

    const backdrop = document.querySelector('[data-wii-dialog-backdrop]') as HTMLElement
    fireEvent.pointerDown(backdrop)
    fireEvent.pointerUp(backdrop)
    expect(screen.getByRole('alertdialog', { name: '确认删除' })).toBeInTheDocument()
  })
})

it('styles only its own backdrop and retains modal semantics with a size preset', () => {
  render(<UIProvider><Dialog.Root defaultOpen closeOnOutsideClick={false}>
    <Dialog.Content size="lg" backdropClassName="custom-scrim" initialFocus="[data-cancel]">
      <Dialog.Title>Confirm</Dialog.Title><button data-cancel="">Cancel</button>
    </Dialog.Content>
  </Dialog.Root></UIProvider>)
  const dialog = screen.getByRole('dialog', { name: 'Confirm' })
  expect(dialog).toHaveAttribute('data-size', 'lg')
  expect(dialog).toHaveAttribute('aria-modal', 'true')
  expect(dialog.parentElement).toHaveClass('wii-dialog-backdrop', 'custom-scrim')
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
})
