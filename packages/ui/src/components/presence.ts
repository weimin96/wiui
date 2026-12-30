import { useEffect, useState, type RefObject } from 'react'

function getTransitionDurationMs(el: HTMLElement | null): number {
  if (!el || typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return 0
  }
  const raw = window.getComputedStyle(el).transitionDuration
  if (!raw) return 0
  let maxMs = 0
  for (const part of raw.split(',')) {
    const s = part.trim()
    if (s.endsWith('ms')) {
      maxMs = Math.max(maxMs, parseFloat(s) || 0)
    } else if (s.endsWith('s')) {
      maxMs = Math.max(maxMs, (parseFloat(s) || 0) * 1000)
    }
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
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      setPresent(false)
    }

    const onEnd = (event: TransitionEvent) => {
      if (event.target === el) finish()
    }
    el?.addEventListener('transitionend', onEnd)
    const timer = setTimeout(finish, durationMs + 48)
    return () => {
      el?.removeEventListener('transitionend', onEnd)
      clearTimeout(timer)
    }
  }, [open, present, nodeRef])

  return {
    mounted: open || present,
    state: open && entered ? ('open' as const) : ('closed' as const),
  }
}
