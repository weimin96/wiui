import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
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
import { getFocusableElements, trapFocusKeyDown, type OpenChangeHandler, type OpenChangeReason } from './overlay-stack.js'
import { useOverlayManager, ModalPortal, useUIOptions } from './provider.js'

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
  /** Smoothly animate height when body content changes while open. */
  animateSize?: boolean
}

function useAnimatedDialogHeight(
  contentRef: React.RefObject<HTMLDivElement | null>,
  open: boolean,
  animateSize: boolean,
) {
  const { motion } = useUIOptions()
  const generationRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastOpenRef = useRef(false)

  const clearScheduled = useCallback(() => {
    generationRef.current += 1
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  useLayoutEffect(() => {
    const el = contentRef.current
    if (!el) return
    if (!open) {
      lastOpenRef.current = false
      clearScheduled()
      el.style.height = ''
      return
    }
    const firstOpen = !lastOpenRef.current
    lastOpenRef.current = true
    if (firstOpen) {
      el.style.height = ''
    }
    if (!animateSize) return

    const reduce =
      motion === 'reduced' ||
      (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    let raf = 0
    let disposed = false

    const animateToNaturalHeight = () => {
      if (disposed) return
      const current = el.getBoundingClientRect().height
      if (current <= 0) return

      // Snapshot the true content height synchronously without animating the measurement
      // (setting height:auto also lets the dialog shrink when content is removed).
      const previousTransition = el.style.transition
      el.style.transition = 'none'
      el.style.height = 'auto'
      const natural = el.getBoundingClientRect().height
      el.style.height = `${current}px`
      void el.offsetHeight
      el.style.transition = previousTransition

      if (Math.abs(natural - current) < 0.5) {
        el.style.height = ''
        return
      }
      if (reduce) {
        clearScheduled()
        el.style.height = ''
        return
      }
      clearScheduled()
      const generation = generationRef.current
      el.style.height = `${natural}px`
      const settle = () => {
        if (disposed || generation !== generationRef.current) return
        clearScheduled()
        el.style.height = ''
      }
      const onEnd = (event: TransitionEvent) => {
        if (event.target !== el || event.propertyName !== 'height') return
        el.removeEventListener('transitionend', onEnd)
        settle()
      }
      el.addEventListener('transitionend', onEnd)
      timerRef.current = setTimeout(() => {
        el.removeEventListener('transitionend', onEnd)
        settle()
      }, 320)
    }

    const scheduleMeasure = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(animateToNaturalHeight)
    }

    const mutationObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(records => {
            const relevant = records.some(record => {
              const target = record.target as Element | null
              if (record.type === 'attributes' && target === el) return false
              return true
            })
            if (relevant) {
              observeIntrinsicChildren()
              scheduleMeasure()
            }
          })
        : null
    mutationObserver?.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['open', 'hidden', 'style', 'class'],
    })

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleMeasure)
        : null
    const observeIntrinsicChildren = () => {
      if (!resizeObserver) return
      resizeObserver.disconnect()
      for (const child of Array.from(el.children) as HTMLElement[]) {
        if (child.classList.contains('wii-dialog-body')) {
          for (const inner of Array.from(child.children) as HTMLElement[]) {
            resizeObserver.observe(inner)
          }
        } else {
          resizeObserver.observe(child)
        }
      }
    }
    observeIntrinsicChildren()

    const windowResize = () => scheduleMeasure()
    window.addEventListener('resize', windowResize)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      mutationObserver?.disconnect()
      resizeObserver?.disconnect()
      window.removeEventListener('resize', windowResize)
    }
  }, [open, animateSize, motion, contentRef, clearScheduled])

  useEffect(() => clearScheduled, [clearScheduled])
}

function DialogContent({
  initialFocusRef,
  animateSize = true,
  className,
  style,
  children,
  ...props
}: DialogContentProps) {
  const overlayManager = useOverlayManager()
  const ctx = useDialogContext('Dialog.Content')
  const { open, overlayId, role, triggerRef, cancelRef, requestOpenChange } = ctx
  const contentRef = useRef<HTMLDivElement | null>(null)
  const presence = usePresence(open, contentRef)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const backdropDownRef = useRef(false)
  const [layerIndex, setLayerIndex] = useState(0)
  useAnimatedDialogHeight(contentRef, open, animateSize)

  useEffect(() => {
    if (!open) return
    const doc = contentRef.current?.ownerDocument ?? document
    previousFocusRef.current =
      triggerRef.current ?? (doc.activeElement as HTMLElement | null)

    overlayManager.pushOverlay(overlayId)
    overlayManager.lockBodyScroll(overlayId)
    const raf = requestAnimationFrame(() => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const container = contentRef.current
      if (!container) return
      overlayManager.registerModalIsolation(overlayId, container)
      if (!overlayManager.isTopOverlay(overlayId)) return
      // Do not steal focus if the user or autoFocus already focused an element inside the dialog
      if (
        doc.activeElement &&
        container.contains(doc.activeElement) &&
        doc.activeElement !== container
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
      if (!overlayManager.isTopOverlay(overlayId)) return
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
      if (!overlayManager.isTopOverlay(overlayId)) return
      const container = contentRef.current
      const target = event.target as Node | null
      if (!container || !target || container.contains(target)) return
      const fallback = getFocusableElements(container)[0] ?? container
      fallback.focus()
    }

    doc.addEventListener('keydown', onKeyDown, true)
    doc.addEventListener('focusin', onFocusIn, true)
    return () => {
      cancelAnimationFrame(raf)
      doc.removeEventListener('keydown', onKeyDown, true)
      doc.removeEventListener('focusin', onFocusIn, true)
      overlayManager.unregisterModalIsolation(overlayId)
      overlayManager.popOverlay(overlayId)
      overlayManager.unlockBodyScroll(overlayId)
      const restore = previousFocusRef.current
      if (restore && restore.isConnected) {
        restore.focus()
      }
    }
  }, [overlayManager, open, overlayId, role, triggerRef, cancelRef, requestOpenChange, initialFocusRef])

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
      overlayManager.isTopOverlay(ctx.overlayId)
    ) {
      ctx.requestOpenChange(false, 'outside')
    }
  }

  const zIndex = 100 + layerIndex * 10

  return (
    <ModalPortal id={overlayId}>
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
          data-size-animation={animateSize ? 'auto' : undefined}
          className={cn('wii-dialog', className)}
          style={style}
        >
          {children}
        </div>
      </div>
    </ModalPortal>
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
