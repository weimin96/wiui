export type OpenChangeReason = 'trigger' | 'escape' | 'outside' | 'close' | 'submit'

export type OpenChangeDetail = {
  reason: OpenChangeReason
}

export type OpenChangeHandler = (next: boolean, detail: OpenChangeDetail) => void

const overlayStack: string[] = []
const scrollLockOwners = new Set<string>()
let savedBodyOverflow: string | null = null

export function pushOverlay(id: string): number {
  const idx = overlayStack.indexOf(id)
  if (idx !== -1) overlayStack.splice(idx, 1)
  overlayStack.push(id)
  return overlayStack.length
}

export function popOverlay(id: string): void {
  const idx = overlayStack.indexOf(id)
  if (idx !== -1) overlayStack.splice(idx, 1)
}

export function isTopOverlay(id: string): boolean {
  return overlayStack.length > 0 && overlayStack[overlayStack.length - 1] === id
}

export function getOverlayIndex(id: string): number {
  const idx = overlayStack.indexOf(id)
  return idx === -1 ? 0 : idx
}

export function lockBodyScroll(ownerId: string): void {
  if (typeof document === 'undefined') return
  if (scrollLockOwners.size === 0) {
    savedBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  scrollLockOwners.add(ownerId)
}

export function unlockBodyScroll(ownerId: string): void {
  if (typeof document === 'undefined') return
  scrollLockOwners.delete(ownerId)
  if (scrollLockOwners.size === 0 && savedBodyOverflow !== null) {
    document.body.style.overflow = savedBodyOverflow
    savedBodyOverflow = null
  }
}

type ModalHostEntry = {
  id: string
  portalEl: HTMLElement
}

const modalStack: ModalHostEntry[] = []
const savedInertState = new Map<HTMLElement, { inert: boolean; ariaHidden: string | null }>()

function syncModalInert(): void {
  if (typeof document === 'undefined') return
  const bodyChildren = Array.from(document.body.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement,
  )

  if (modalStack.length === 0) {
    for (const [el, prev] of savedInertState.entries()) {
      el.inert = prev.inert
      if (prev.ariaHidden === null) el.removeAttribute('aria-hidden')
      else el.setAttribute('aria-hidden', prev.ariaHidden)
    }
    savedInertState.clear()
    return
  }

  const topPortal = modalStack[modalStack.length - 1]!.portalEl
  for (const child of bodyChildren) {
    if (child === topPortal || child.contains(topPortal)) {
      const prev = savedInertState.get(child)
      if (prev) {
        child.inert = prev.inert
        if (prev.ariaHidden === null) child.removeAttribute('aria-hidden')
        else child.setAttribute('aria-hidden', prev.ariaHidden)
      }
      continue
    }
    if (!savedInertState.has(child)) {
      savedInertState.set(child, {
        inert: Boolean(child.inert),
        ariaHidden: child.getAttribute('aria-hidden'),
      })
    }
    child.inert = true
    child.setAttribute('aria-hidden', 'true')
  }
}

export function registerModalIsolation(id: string, modalEl: HTMLElement): void {
  if (typeof document === 'undefined') return
  let portalEl: HTMLElement = modalEl
  while (portalEl.parentElement && portalEl.parentElement !== document.body) {
    portalEl = portalEl.parentElement
  }
  const idx = modalStack.findIndex(m => m.id === id)
  if (idx !== -1) modalStack.splice(idx, 1)
  modalStack.push({ id, portalEl })
  syncModalInert()
}

export function unregisterModalIsolation(id: string): void {
  const idx = modalStack.findIndex(m => m.id === id)
  if (idx !== -1) modalStack.splice(idx, 1)
  syncModalInert()
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    el => !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true',
  )
}

export function trapFocusKeyDown(event: KeyboardEvent, container: HTMLElement): void {
  if (event.key !== 'Tab') return
  const focusables = getFocusableElements(container)
  if (focusables.length === 0) {
    event.preventDefault()
    container.focus()
    return
  }
  const first = focusables[0]!
  const last = focusables[focusables.length - 1]!
  const active = document.activeElement as HTMLElement | null

  if (event.shiftKey) {
    if (!active || active === first || !container.contains(active)) {
      event.preventDefault()
      last.focus()
    }
  } else if (!active || active === last || !container.contains(active)) {
    event.preventDefault()
    first.focus()
  }
}
