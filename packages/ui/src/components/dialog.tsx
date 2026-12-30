import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { assignRef, cn } from './cn.js'
import { usePresence } from './presence.js'
import {
  getFocusableElements,
  getOverlayIndex,
  isTopOverlay,
  lockBodyScroll,
  popOverlay,
  pushOverlay,
  registerModalIsolation,
  trapFocusKeyDown,
  unlockBodyScroll,
  unregisterModalIsolation,
  type OpenChangeHandler,
  type OpenChangeReason,
} from './overlay-stack.js'
import { UIPortal } from './provider.js'

type DialogContextValue = {
  open: boolean
  role: 'dialog' | 'alertdialog'
  closeOnOutsideClick: boolean
  overlayId: string
  titleId: string
  descriptionId: string
  setTriggerEl: (el: HTMLElement | null) => void
  requestOpenChange: (next: boolean, reason: OpenChangeReason) => void
  triggerRef: React.RefObject<HTMLElement | null>
  cancelRef: React.RefObject<HTMLElement | null>
  setCancelEl: (el: HTMLElement | null) => void
}

const DialogContext = createContext<DialogContextValue | null>(null)

function useDialogContext(name: string) {
  const ctx = useContext(DialogContext)
  if (!ctx) throw new Error(`${name} must be used inside Dialog.Root or AlertDialog.Root`)
  return ctx
}

export type DialogRootProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: OpenChangeHandler
  children: ReactNode
}

export function BaseDialogRoot({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  role,
  closeOnOutsideClick,
  children,
}: DialogRootProps & { role: 'dialog' | 'alertdialog'; closeOnOutsideClick: boolean }) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const overlayId = useId()
  const titleId = useId()
  const descriptionId = useId()
  const triggerRef = useRef<HTMLElement | null>(null)
  const cancelRef = useRef<HTMLElement | null>(null)
  const openRef = useRef(open)
  const onOpenChangeRef = useRef(onOpenChange)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
  }, [onOpenChange])

  const setTriggerEl = useCallback((el: HTMLElement | null) => {
    triggerRef.current = el
  }, [])

  const setCancelEl = useCallback((el: HTMLElement | null) => {
    cancelRef.current = el
  }, [])

  const requestOpenChange = useCallback(
    (next: boolean, reason: OpenChangeReason) => {
      if (next === openRef.current) return
      if (!isControlled) {
        setUncontrolledOpen(next)
      }
      onOpenChangeRef.current?.(next, { reason })
    },
    [isControlled],
  )

  return (
    <DialogContext.Provider
      value={{
        open,
        role,
        closeOnOutsideClick,
        overlayId,
        titleId,
        descriptionId,
        setTriggerEl,
        requestOpenChange,
        triggerRef,
        cancelRef,
        setCancelEl,
      }}
    >
      {children}
    </DialogContext.Provider>
  )
}

function DialogRoot(props: DialogRootProps) {
  return <BaseDialogRoot {...props} role="dialog" closeOnOutsideClick={true} />
}

export type DialogTriggerProps = {
  children: ReactElement<Record<string, unknown>>
}

function DialogTrigger({ children }: DialogTriggerProps) {
  const ctx = useDialogContext('Dialog.Trigger')
  if (!isValidElement(children)) return children

  const childProps = children.props as Record<string, unknown>
  const existingRef = childProps.ref

  return cloneElement(children, {
    ref: (node: HTMLElement | null) => {
      ctx.setTriggerEl(node)
      assignRef(existingRef, node)
    },
    'aria-haspopup': 'dialog',
    'aria-expanded': ctx.open,
    onClick: (event: MouseEvent<HTMLElement>) => {
      ;(childProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented) {
        ctx.requestOpenChange(true, 'trigger')
      }
    },
  })
}

export type DialogContentProps = ComponentPropsWithRef<'div'> & {
  initialFocusRef?: React.RefObject<HTMLElement | null>
}

function DialogContent({
  initialFocusRef,
  className,
  style,
  children,
  ...props
}: DialogContentProps) {
  const ctx = useDialogContext('Dialog.Content')
  const { open, overlayId, role, triggerRef, cancelRef, requestOpenChange } = ctx
  const contentRef = useRef<HTMLDivElement | null>(null)
  const presence = usePresence(open, contentRef)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const backdropDownRef = useRef(false)
  const [layerIndex, setLayerIndex] = useState(0)

  useEffect(() => {
    if (!open) return
    previousFocusRef.current =
      triggerRef.current ?? (document.activeElement as HTMLElement | null)

    pushOverlay(overlayId)
    lockBodyScroll(overlayId)
    const raf = requestAnimationFrame(() => {
      setLayerIndex(getOverlayIndex(overlayId))
      const container = contentRef.current
      if (!container) return
      registerModalIsolation(overlayId, container)
      // Do not steal focus if the user or autoFocus already focused an element inside the dialog
      if (
        document.activeElement &&
        container.contains(document.activeElement) &&
        document.activeElement !== container
      ) {
        return
      }
      const target =
        initialFocusRef?.current ??
        (role === 'alertdialog' ? cancelRef.current : null) ??
        getFocusableElements(container)[0] ??
        container
      target.focus()
    })

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTopOverlay(overlayId)) return
      if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault()
        event.stopPropagation()
        requestOpenChange(false, 'escape')
        return
      }
      if (contentRef.current) {
        trapFocusKeyDown(event, contentRef.current)
      }
    }

    const onFocusIn = (event: FocusEvent) => {
      if (!isTopOverlay(overlayId)) return
      const container = contentRef.current
      const target = event.target as Node | null
      if (!container || !target || container.contains(target)) return
      const fallback = getFocusableElements(container)[0] ?? container
      fallback.focus()
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('focusin', onFocusIn, true)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('focusin', onFocusIn, true)
      unregisterModalIsolation(overlayId)
      popOverlay(overlayId)
      unlockBodyScroll(overlayId)
      const restore = previousFocusRef.current
      if (restore && restore.isConnected) {
        restore.focus()
      }
    }
  }, [open, overlayId, role, triggerRef, cancelRef, requestOpenChange, initialFocusRef])

  if (!presence.mounted) return null

  const handleBackdropPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    backdropDownRef.current = event.target === event.currentTarget
  }

  const handleBackdropPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const startedOutside = backdropDownRef.current
    backdropDownRef.current = false
    if (
      ctx.closeOnOutsideClick &&
      startedOutside &&
      event.target === event.currentTarget &&
      isTopOverlay(ctx.overlayId)
    ) {
      ctx.requestOpenChange(false, 'outside')
    }
  }

  const zIndex = 100 + layerIndex * 10

  return (
    <UIPortal>
      <div
        className="wii-dialog-backdrop"
        data-wii-dialog-backdrop=""
        data-state={presence.state}
        style={{ zIndex }}
        onPointerDown={handleBackdropPointerDown}
        onPointerUp={handleBackdropPointerUp}
      >
        <div
          {...props}
          ref={contentRef}
          role={ctx.role}
          aria-modal="true"
          aria-labelledby={ctx.titleId}
          aria-describedby={ctx.descriptionId}
          tabIndex={-1}
          data-wii-dialog=""
          data-state={presence.state}
          className={cn('wii-dialog', className)}
          style={style}
        >
          {children}
        </div>
      </div>
    </UIPortal>
  )
}

function DialogHeader({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} data-wii-dialog-header="" className={cn('wii-dialog-header', className)} />
}

function DialogTitle({ className, ...props }: ComponentPropsWithRef<'h2'>) {
  const ctx = useDialogContext('Dialog.Title')
  return <h2 {...props} id={ctx.titleId} data-wii-dialog-title="" className={cn('wii-dialog-title', className)} />
}

function DialogDescription({ className, ...props }: ComponentPropsWithRef<'p'>) {
  const ctx = useDialogContext('Dialog.Description')
  return (
    <p
      {...props}
      id={ctx.descriptionId}
      data-wii-dialog-description=""
      className={cn('wii-dialog-description', className)}
    />
  )
}

function DialogBody({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} data-wii-dialog-body="" className={cn('wii-dialog-body', className)} />
}

function DialogFooter({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} data-wii-dialog-footer="" className={cn('wii-dialog-footer', className)} />
}

export type DialogCloseProps = {
  children: ReactElement<Record<string, unknown>>
}

function DialogClose({ children }: DialogCloseProps) {
  const ctx = useDialogContext('Dialog.Close')
  if (!isValidElement(children)) return children
  const childProps = children.props as Record<string, unknown>
  return cloneElement(children, {
    onClick: (event: MouseEvent<HTMLElement>) => {
      ;(childProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented) {
        ctx.requestOpenChange(false, 'close')
      }
    },
  })
}

export function AlertDialogCancel({ children }: { children: ReactElement<Record<string, unknown>> }) {
  const ctx = useDialogContext('AlertDialog.Cancel')
  if (!isValidElement(children)) return children
  const childProps = children.props as Record<string, unknown>
  const existingRef = childProps.ref
  return cloneElement(children, {
    ref: (node: HTMLElement | null) => {
      ctx.setCancelEl(node)
      assignRef(existingRef, node)
    },
    onClick: (event: MouseEvent<HTMLElement>) => {
      ;(childProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
      if (!event.defaultPrevented) {
        ctx.requestOpenChange(false, 'close')
      }
    },
  })
}

export const Dialog = {
  Root: DialogRoot,
  Trigger: DialogTrigger,
  Content: DialogContent,
  Header: DialogHeader,
  Title: DialogTitle,
  Description: DialogDescription,
  Body: DialogBody,
  Footer: DialogFooter,
  Close: DialogClose,
}
