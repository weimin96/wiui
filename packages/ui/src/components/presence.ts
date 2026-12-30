import { useEffect, useState, type RefObject } from 'react'

function parseTimeListMs(raw: string): number[] {
  if (!raw) return [0]
  return raw.split(',').map(part => {
    const s = part.trim()
    if (s.endsWith('ms')) return parseFloat(s) || 0
    if (s.endsWith('s')) return (parseFloat(s) || 0) * 1000
    return 0
  })
}

function getTransitionDurationMs(el: HTMLElement | null): number {
  if (!el || typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return 0
  }
  const style = window.getComputedStyle(el)
  const durations = parseTimeListMs(style.transitionDuration)
  const delays = parseTimeListMs(style.transitionDelay)
  let maxMs = 0
  for (let i = 0; i < durations.length; i += 1) {
    const total = (durations[i] ?? 0) + (delays[i % delays.length] ?? 0)
    if (total > maxMs) maxMs = total
  }
  return Number.isFinite(maxMs) ? maxMs : 0
}

/**
 * Interruptible enter/exit presence lifecycle.
 * - Keeps DOM mounted during CSS exit transitions in real browsers.
 * - Unmounts immediately when transition-duration is 0ms (reduced motion or jsdom).
 * - Cancels exit immediately if `open` flips back to true mid-transition.
 */
export function usePresence(open: boolean, nodeRef: RefObject<HTMLElement | null>) {
  const [present, setPresent] = useState(open)
  const [entered, setEntered] = useState(open)

  // Synchronize presence on open without waiting for a frame so DOM mounts immediately
  if (open && !present) {
    setPresent(true)
  }

  useEffect(() => {
    if (open) {
      const raf = requestAnimationFrame(() => setEntered(true))
      return () => cancelAnimationFrame(raf)
    }

    if (!present) return

    const el = nodeRef.current
    const durationMs = getTransitionDurationMs(el)
    if (durationMs <= 0) {
      setEntered(false)
      setPresent(false)
      return
    }

    setEntered(false)
    // Wait for the longest transition (duration + delay) so multi-property transitions
    // (e.g. shorter opacity + longer transform) never unmount prematurely on the first transitionend.
    const timer = setTimeout(() => {
      setPresent(false)
    }, durationMs + 24)
    return () => {
      clearTimeout(timer)
    }
  }, [open, present, nodeRef])

  return {
    mounted: open || present,
    state: open && entered ? ('open' as const) : ('closed' as const),
  }
}
