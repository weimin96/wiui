import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'

/**
 * Unified IME composition guard for all text-input keyboard handlers
 * (Combobox, TreeSelect, Input, CommandCenter, ChatComposer).
 */
export function isImeComposing(
  event: ReactKeyboardEvent<HTMLElement> | globalThis.KeyboardEvent,
): boolean {
  const native = 'nativeEvent' in event ? event.nativeEvent : event
  return Boolean(native.isComposing || event.keyCode === 229)
}

/**
 * Unified primary-pointer guard so right-click, middle-click, and secondary
 * touch fingers never hijack drag, resize, or swipe gestures.
 */
export function isPrimaryPointerDown(
  event: ReactPointerEvent<HTMLElement> | globalThis.PointerEvent,
): boolean {
  if (event.button !== undefined && event.button !== 0) return false
  if (event.pointerType === 'touch' && event.isPrimary === false) return false
  return true
}

/**
 * Ensures an aria-activedescendant option stays visible inside its scrollable listbox.
 */
export function scrollOptionIntoView(listEl: HTMLElement | null, optionEl: HTMLElement | null): void {
  if (!listEl || !optionEl) return
  const optTop = optionEl.offsetTop
  const optBottom = optTop + optionEl.offsetHeight
  if (optTop < listEl.scrollTop) {
    listEl.scrollTop = optTop
  } else if (optBottom > listEl.scrollTop + listEl.clientHeight) {
    listEl.scrollTop = optBottom - listEl.clientHeight
  }
  optionEl.scrollIntoView?.({ block: 'nearest' })
}
