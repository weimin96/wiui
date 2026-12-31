import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useLocale } from './locale.js'
import {
  trapFocusKeyDown,
  type OpenChangeHandler,
  type OpenChangeReason,
} from './overlay-stack.js'
import { ModalPortal, useOverlayManager } from './provider.js'

export type BottomSheetSnap = 'auto' | 'half' | 'full'

export type BottomSheetProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: OpenChangeHandler
  title?: ReactNode
  description?: ReactNode
  snap?: BottomSheetSnap
  dismissable?: boolean
  showHandle?: boolean
  children?: ReactNode
  footer?: ReactNode
  className?: string
  portalTarget?: Element | null
}

export function BottomSheet({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  title,
  description,
  snap = 'auto',
  dismissable = true,
  showHandle = true,
  children,
  footer,
  className,
  portalTarget,
}: BottomSheetProps) {
  const id = useId()
  const titleId = `${id}-title`
  const descId = `${id}-desc`
  const { messages } = useLocale()
  const overlayManager = useOverlayManager(portalTarget)
  const [uncontrolled, setUncontrolled] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolled
  const panelRef = useRef<HTMLDivElement | null>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const setOpen = useCallback(
    (next: boolean, reason: OpenChangeReason) => {
      if (!isControlled) setUncontrolled(next)
      onOpenChange?.(next, { reason })
    },
    [isControlled, onOpenChange],
  )

  useEffect(() => {
    if (!open) return
    const doc = panelRef.current?.ownerDocument ?? document
    const view = doc.defaultView ?? window
    returnFocusRef.current = doc.activeElement as HTMLElement | null
    overlayManager.pushOverlay(id)
    overlayManager.lockBodyScroll(id)

    const panel = panelRef.current
    if (panel) {
      overlayManager.registerModalIsolation(id, panel)
      panel.focus()
    }

    const frame = view.requestAnimationFrame(() => {
      if (panel?.parentElement) {
        panel.parentElement.style.zIndex = String(100 + overlayManager.getOverlayIndex(id) * 10)
      }
    })
    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(id)) return
      if (event.key === 'Escape' && dismissable && !event.isComposing && !event.defaultPrevented) {
        event.preventDefault()
        setOpen(false, 'escape')
        return
      }
      if (panelRef.current) {
        trapFocusKeyDown(event, panelRef.current)
      }
    }

    view.addEventListener('keydown', onKeyDown)
    return () => {
      view.cancelAnimationFrame(frame)
      view.removeEventListener('keydown', onKeyDown)
      overlayManager.unregisterModalIsolation(id)
      overlayManager.unlockBodyScroll(id)
      overlayManager.popOverlay(id)
      returnFocusRef.current?.focus?.()
    }
  }, [open, id, dismissable, overlayManager, setOpen])

  if (!open) return null

  return (
    <ModalPortal id={id} target={portalTarget}>
      <div
        className="wii-bottom-sheet-backdrop"
        data-wii-bottom-sheet-backdrop=""
        onMouseDown={e => {
          if (e.target === e.currentTarget && dismissable) {
            setOpen(false, 'outside')
          }
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-describedby={description ? descId : undefined}
          tabIndex={-1}
          data-wii-bottom-sheet=""
          data-snap={snap}
          className={cn('wii-bottom-sheet', className)}
        >
          {showHandle && <div className="wii-bottom-sheet-handle" aria-hidden="true" />}
          {(title || dismissable) && (
            <div className="wii-bottom-sheet-header">
              <div className="wii-bottom-sheet-heading">
                {title && <h2 id={titleId} className="wii-bottom-sheet-title">{title}</h2>}
                {description && <p id={descId} className="wii-bottom-sheet-desc">{description}</p>}
              </div>
              {dismissable && (
                <button
                  type="button"
                  className="wii-bottom-sheet-close"
                  aria-label={messages.close}
                  onClick={() => setOpen(false, 'close')}
                >
                  ×
                </button>
              )}
            </div>
          )}
          <div className="wii-bottom-sheet-body">{children}</div>
          {footer && <div className="wii-bottom-sheet-footer">{footer}</div>}
        </div>
      </div>
    </ModalPortal>
  )
}
