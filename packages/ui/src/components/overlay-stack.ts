export type OpenChangeReason = 'trigger' | 'escape' | 'outside' | 'close' | 'submit'

export type OpenChangeDetail = {
  reason: OpenChangeReason
}

export type OpenChangeHandler = (next: boolean, detail: OpenChangeDetail) => void

type ModalHostEntry = {
  id: string
  portalEl: HTMLElement
}

export type OverlayManager = {
  pushOverlay: (id: string, ancestors?: readonly string[]) => number
  popOverlay: (id: string) => void
  isTopOverlay: (id: string) => boolean
  getOverlayIndex: (id: string) => number
  getOverlayCount: () => number
  lockBodyScroll: (ownerId: string, doc?: Document) => void
  unlockBodyScroll: (ownerId: string, doc?: Document) => void
  registerModalIsolation: (id: string, modalEl: HTMLElement) => void
  unregisterModalIsolation: (id: string, doc?: Document) => void
}

/**
 * Create an isolated overlay & scroll-lock manager for multi-root, iframe, or Shadow DOM hosts.
 */
export function createOverlayManager(defaultDoc?: Document): OverlayManager {
  const overlayStack: string[] = []
  const parents = new Map<string, readonly string[]>()
  const scrollLockOwners = new Set<string>()
  let savedBodyOverflow: string | null = null
  const modalStack: ModalHostEntry[] = []
  const savedInertState = new Map<HTMLElement, { inert: boolean; ariaHidden: string | null }>()

  const getDoc = (override?: Document): Document | undefined =>
    override ?? defaultDoc ?? (typeof document !== 'undefined' ? document : undefined)

  const syncModalInert = (docOverride?: Document): void => {
    const doc = getDoc(docOverride)
    if (!doc?.body) return
    const bodyChildren = Array.from(doc.body.children).filter(
      (el): el is HTMLElement => el instanceof (doc.defaultView?.HTMLElement ?? HTMLElement),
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

  return {
    pushOverlay(id: string, ancestors: readonly string[] = []): number {
      const idx = overlayStack.indexOf(id)
      if (idx !== -1) overlayStack.splice(idx, 1)
      parents.set(id, ancestors)
      // When several portals mount together React runs child effects first.
      const child = overlayStack.findIndex(key => parents.get(key)?.includes(id))
      overlayStack.splice(child < 0 ? overlayStack.length : child, 0, id)
      return overlayStack.length
    },
    popOverlay(id: string): void {
      parents.delete(id)
      const idx = overlayStack.indexOf(id)
      if (idx !== -1) overlayStack.splice(idx, 1)
    },
    isTopOverlay(id: string): boolean {
      return overlayStack.length > 0 && overlayStack[overlayStack.length - 1] === id
    },
    getOverlayIndex(id: string): number {
      const idx = overlayStack.indexOf(id)
      return idx === -1 ? 0 : idx
    },
    getOverlayCount(): number {
      return overlayStack.length
    },
    lockBodyScroll(ownerId: string, docOverride?: Document): void {
      const doc = getDoc(docOverride)
      if (!doc?.body) return
      if (scrollLockOwners.size === 0) {
        savedBodyOverflow = doc.body.style.overflow
        doc.body.style.overflow = 'hidden'
      }
      scrollLockOwners.add(ownerId)
    },
    unlockBodyScroll(ownerId: string, docOverride?: Document): void {
      const doc = getDoc(docOverride)
      if (!doc?.body) return
      scrollLockOwners.delete(ownerId)
      if (scrollLockOwners.size === 0 && savedBodyOverflow !== null) {
        doc.body.style.overflow = savedBodyOverflow
        savedBodyOverflow = null
      }
    },
    registerModalIsolation(id: string, modalEl: HTMLElement): void {
      const doc = modalEl.ownerDocument ?? getDoc()
      if (!doc?.body) return
      let portalEl: HTMLElement = modalEl
      while (portalEl.parentElement && portalEl.parentElement !== doc.body) {
        portalEl = portalEl.parentElement
      }
      const idx = modalStack.findIndex(m => m.id === id)
      if (idx !== -1) modalStack.splice(idx, 1)
      modalStack.push({ id, portalEl })
      modalStack.sort((a, b) => overlayStack.indexOf(a.id) - overlayStack.indexOf(b.id))
      syncModalInert(doc)
    },
    unregisterModalIsolation(id: string, docOverride?: Document): void {
      const idx = modalStack.findIndex(m => m.id === id)
      if (idx !== -1) modalStack.splice(idx, 1)
      syncModalInert(docOverride)
    },
  }
}

export const defaultOverlayManager = createOverlayManager()

const managers = new WeakMap<Document, OverlayManager>()

export function documentOverlays(doc: Document): OverlayManager {
  if (typeof document !== 'undefined' && doc === document) return defaultOverlayManager
  let manager = managers.get(doc)
  if (!manager) {
    manager = createOverlayManager(doc)
    managers.set(doc, manager)
  }
  return manager
}

// Scope membership is local. Escape order, inert and scrolling belong to the document.
export function scopedOverlays(manager: OverlayManager): OverlayManager {
  const ids = new Set<string>()
  return {
    ...manager,
    pushOverlay(id, ancestors) {
      ids.add(id)
      return manager.pushOverlay(id, ancestors)
    },
    popOverlay(id) {
      ids.delete(id)
      manager.popOverlay(id)
    },
    getOverlayCount: () => ids.size,
    isTopOverlay: id => ids.has(id) && manager.isTopOverlay(id),
  }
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
  const doc = container.ownerDocument ?? document
  const active = doc.activeElement as HTMLElement | null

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
