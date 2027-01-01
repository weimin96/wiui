import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { AlertDialog, Button, Dialog, Input, UIProvider } from '@weimin96/wiui'

const meta = {
  title: 'P1/Dialog',
  component: Dialog.Root,
} satisfies Meta<typeof Dialog.Root>

export default meta
type Story = StoryObj<typeof meta>

export const DirtyDraftWithNestedConfirm: Story = {
  args: { children: null },
  render: () => {
    function Demo() {
      const [open, setOpen] = useState(false)
      const [confirmOpen, setConfirmOpen] = useState(false)
      const [name, setName] = useState('记忆条目 A')
      const [draft, setDraft] = useState(name)

      return (
        <UIProvider theme="light">
          <Dialog.Root
            open={open}
            onOpenChange={(next, { reason }) => {
              if (!next && draft !== name && reason !== 'submit') {
                setConfirmOpen(true)
                return
              }
              setOpen(next)
              if (next) setDraft(name)
            }}
          >
            <Dialog.Trigger>
              <Button variant="primary">打开编辑弹窗</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>重命名记忆</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Input aria-label="名称" value={draft} onChange={e => setDraft(e.target.value)} />
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.Close>
                  <Button>取消</Button>
                </Dialog.Close>
                <Button
                  variant="primary"
                  onClick={() => {
                    setName(draft)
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
                <AlertDialog.Title>放弃未保存的修改？</AlertDialog.Title>
              </AlertDialog.Header>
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
    return <Demo />
  },
}
