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
  const savedInertState = new Map<HTMLElement, { inert: boolean; inertAttribute: string | null; ariaHidden: string | null }>()
  let observer: MutationObserver | undefined

  const restoreElement = (el: HTMLElement, previous: { inert: boolean; inertAttribute: string | null; ariaHidden: string | null }) => {
    el.inert = previous.inert
    if (previous.inertAttribute === null) el.removeAttribute('inert')
    else el.setAttribute('inert', previous.inertAttribute)
    if (previous.ariaHidden === null) el.removeAttribute('aria-hidden')
    else el.setAttribute('aria-hidden', previous.ariaHidden)
    savedInertState.delete(el)
  }

  const getDoc = (override?: Document): Document | undefined =>
    override ?? defaultDoc ?? (typeof document !== 'undefined' ? document : undefined)

  const syncModalInert = (docOverride?: Document): void => {
    const doc = getDoc(docOverride)
    if (!doc?.body) return
    const top = modalStack[modalStack.length - 1]
    if (!top) {
      observer?.disconnect()
      observer = undefined
      for (const [el, previous] of savedInertState) restoreElement(el, previous)
      return
    }

    // Include independently portaled menus/selects/toasts owned by the active
    // modal, but not ambient portals or another modal. Traverse the path from
    // each allowed portal to body so custom nested portal hosts are isolated too.
    const allowed = new Set<HTMLElement>([top.portalEl])
    for (const owned of doc.querySelectorAll<HTMLElement>('[data-wii-modal-owner]')) {
      if (owned.dataset.wiiModalOwner === top.id) allowed.add(owned)
    }
    const branches = new Set<HTMLElement>()
    for (const node of allowed) {
      for (let cursor: HTMLElement | null = node; cursor && cursor !== doc.body; cursor = cursor.parentElement) {
        branches.add(cursor)
      }
    }
    const background = new Set<HTMLElement>()
    const walk = (parent: HTMLElement) => {
      for (const child of Array.from(parent.children)) {
        if (!(child instanceof (doc.defaultView?.HTMLElement ?? HTMLElement))) continue
        if (allowed.has(child)) continue
        if (branches.has(child)) walk(child)
        else background.add(child)
      }
    }
    walk(doc.body)
    for (const [el, previous] of savedInertState) {
      if (!background.has(el)) restoreElement(el, previous)
    }
    for (const el of background) {
      if (!savedInertState.has(el)) {
        savedInertState.set(el, {
          inert: Boolean(el.inert),
          inertAttribute: el.getAttribute('inert'),
          ariaHidden: el.getAttribute('aria-hidden'),
        })
      }
      el.inert = true
      el.setAttribute('inert', '')
      el.setAttribute('aria-hidden', 'true')
    }
    // Inert is inherited, so ordinary additions under an isolated branch need
    // no work. Only observe additions/removals while a modal is registered.
    const MutationObserverClass = doc.defaultView?.MutationObserver
    if (!observer && MutationObserverClass) {
      observer = new MutationObserverClass(records => {
        if (records.some(record => {
          const target = record.target as HTMLElement
          const active = modalStack[modalStack.length - 1]
          if (!active) return false
          const owner = target.closest<HTMLElement>('[data-wii-modal-owner]')
          if (owner?.dataset.wiiModalOwner === active.id || active.portalEl.contains(target)) return false
          if (target === doc.body || !target.closest('[inert]')) return true
          // An owned portal may appear in a previously inert custom host.
          return [...record.addedNodes, ...record.removedNodes].some(node =>
            node instanceof (doc.defaultView?.HTMLElement ?? HTMLElement) &&
            Boolean(node.matches('[data-wii-modal-owner]') || node.querySelector('[data-wii-modal-owner]')))
        })) syncModalInert(doc)
      })
      observer.observe(doc.body, { childList: true, subtree: true })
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
      let portalEl = modalEl.closest<HTMLElement>('[data-wii-modal-owner]')
      if (!portalEl) {
        portalEl = modalEl
        while (portalEl.parentElement && portalEl.parentElement !== doc.body) portalEl = portalEl.parentElement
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
  'a[href]', 'area[href]', 'button', 'input', 'select', 'textarea', 'summary',
  'iframe', 'audio[controls]', 'video[controls]', '[contenteditable]:not([contenteditable="false"])', '[tabindex]',
].join(',')

export function isFocusVisible(el: HTMLElement): boolean {
  if (!el.isConnected || el.matches(':disabled,input[type="hidden"]')) return false
  const view = el.ownerDocument.defaultView
  const visibility = view?.getComputedStyle(el).visibility
  if (visibility === 'hidden' || visibility === 'collapse') return false
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    if (node.hidden || node.inert || node.hasAttribute('inert') || node.getAttribute('aria-hidden') === 'true') return false
    if (view?.getComputedStyle(node).display === 'none') return false
    if (node.tagName === 'DETAILS' && !node.hasAttribute('open') && node !== el) {
      const summary = Array.from(node.children).find(child => child.tagName === 'SUMMARY')
      if (!summary?.contains(el)) return false
    }
  }
  return true
}

/** Returning focus is not keyboard traversal: never scroll the host to a
 * stale trigger. Return false so a dialog may try its original opener. */
export function returnOverlayFocus(target: HTMLElement | null | undefined): boolean {
  if (!target || !target.matches(FOCUSABLE_SELECTOR) || !isFocusVisible(target)) return false
  const root = target.getRootNode() as Document | ShadowRoot
  if (root.activeElement !== target) target.focus({ preventScroll: true })
  return root.activeElement === target
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    .filter(el => {
      if (!isFocusVisible(el) || (el.hasAttribute('tabindex') && el.tabIndex < 0)) return false
      if (el.tagName === 'SUMMARY' && !el.hasAttribute('tabindex')) {
        return el.parentElement?.tagName === 'DETAILS' &&
          Array.from(el.parentElement.children).find(child => child.tagName === 'SUMMARY') === el
      }
      return true
    })
    .sort((a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity))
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
    if (!active || active === first || !focusables.includes(active)) {
      event.preventDefault()
      last.focus()
    }
  } else if (!active || active === last || !focusables.includes(active)) {
    event.preventDefault()
    first.focus()
  }
}
