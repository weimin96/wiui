import { useCallback, useSyncExternalStore } from 'react'

export type ModifierKey = 'alt' | 'meta' | 'control' | 'shift'

const modifierState: Record<ModifierKey, boolean> = {
  alt: false,
  meta: false,
  control: false,
  shift: false,
}

const listeners = new Set<() => void>()
let installed = false

function emit() {
  for (const listener of listeners) listener()
}

function setModifiers(next: Partial<Record<ModifierKey, boolean>>) {
  let changed = false
  for (const key of Object.keys(next) as ModifierKey[]) {
    const value = Boolean(next[key])
    if (modifierState[key] !== value) {
      modifierState[key] = value
      changed = true
    }
  }
  if (changed) emit()
}

function updateFromEvent(event: KeyboardEvent | MouseEvent) {
  setModifiers({
    alt: event.altKey,
    meta: event.metaKey,
    control: event.ctrlKey,
    shift: event.shiftKey,
  })
}

function resetModifiers() {
  setModifiers({ alt: false, meta: false, control: false, shift: false })
}

function onKeyDown(event: KeyboardEvent) {
  updateFromEvent(event)
}

function onKeyUp(event: KeyboardEvent) {
  updateFromEvent(event)
}

function onPointerKey(event: MouseEvent) {
  updateFromEvent(event)
}

function onVisibilityChange() {
  if (document.visibilityState === 'hidden') resetModifiers()
}

function ensureModifierTracking() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('keydown', onKeyDown, true)
  window.addEventListener('keyup', onKeyUp, true)
  window.addEventListener('mousedown', onPointerKey, true)
  window.addEventListener('pointerdown', onPointerKey, true)
  window.addEventListener('blur', resetModifiers)
  document.addEventListener('visibilitychange', onVisibilityChange)
}

// Install once when the module is evaluated in a browser so a modifier press
// that races with the first component's subscription is still observed.
ensureModifierTracking()

const getServerSnapshot = () => false

export function useModifierKey(modifier: ModifierKey): boolean {
  const subscribe = useCallback((listener: () => void) => {
    ensureModifierTracking()
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [])
  const getSnapshot = useCallback(() => modifierState[modifier], [modifier])
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
