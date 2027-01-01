import { AlertDialogCancel, BaseDialogRoot, Dialog, type DialogRootProps } from './dialog.js'

export type AlertDialogRootProps = Omit<DialogRootProps, 'closeOnOutsideClick'>

function AlertDialogRoot(props: AlertDialogRootProps) {
  return <BaseDialogRoot {...props} role="alertdialog" closeOnOutsideClick={false} />
}

export const AlertDialog = {
  Root: AlertDialogRoot,
  Trigger: Dialog.Trigger,
  Content: Dialog.Content,
  Header: Dialog.Header,
  Title: Dialog.Title,
  Description: Dialog.Description,
  Body: Dialog.Body,
  Footer: Dialog.Footer,
  Cancel: AlertDialogCancel,
  Action: Dialog.Close,
}
