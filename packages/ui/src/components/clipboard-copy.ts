import { useLayoutEffect, useRef, useState } from 'react'

export type ClipboardCopyState = 'idle' | 'copied' | 'error'
export type ClipboardWriter = (value: string, html?: string) => void | Promise<void>
type ClipboardSource = string | (() => string | Promise<string>)

type CopyOptions = {
  value: ClipboardSource
  html?: ClipboardSource
  writer?: ClipboardWriter
  onCopy?: (value: string) => void
  onError?: (error: unknown) => void
}

export async function writeClipboardText(value: string, html?: string): Promise<void> {
  let clipboardError: unknown = null
  if (
    html &&
    typeof navigator !== 'undefined' &&
    navigator.clipboard?.write &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const item = new ClipboardItem({
        'text/plain': new Blob([value], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' }),
      })
      await navigator.clipboard.write([item])
      return
    } catch (error) {
      clipboardError = error
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value)
      return
    } catch (error) {
      clipboardError = error
    }
  }
  if (typeof document !== 'undefined') {
    const previousFocus = document.activeElement as HTMLElement | null
    const textarea = document.createElement('textarea')
    textarea.value = value
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    let ok = false
    try {
      document.body.appendChild(textarea)
      textarea.select()
      ok = Boolean(document.execCommand?.('copy'))
    } catch (error) {
      clipboardError ??= error
    } finally {
      // Never leave a raw clipboard source in the DOM after a failed fallback.
      textarea.remove()
      try { if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true }) } catch { /* focus restoration is best effort */ }
    }
    if (ok) return
  }
  throw clipboardError ?? new Error('Clipboard API unavailable')
}


/** Single-flight, explicit copy action shared by CopyButton and KeyValue. */
export function useClipboardCopy(resetAfterMs = 1600) {
  const [state, setState] = useState<ClipboardCopyState>('idle')
  const [pending, setPending] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)
  const generationRef = useRef(0)
  const inflightRef = useRef(false)

  useLayoutEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      generationRef.current += 1
      inflightRef.current = false
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const scheduleReset = (delay: number) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (resetAfterMs <= 0) return
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      if (mountedRef.current) setState('idle')
    }, Math.max(0, delay))
  }

  const copy = async ({ value, html, writer = writeClipboardText, onCopy, onError }: CopyOptions): Promise<boolean> => {
    if (!mountedRef.current || inflightRef.current) return false
    inflightRef.current = true
    const generation = ++generationRef.current
    const active = () => mountedRef.current && generationRef.current === generation
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    setState('idle')
    setPending(true)
    let raw: string
    try {
      raw = typeof value === 'function' ? await value() : value
      if (!active()) return false
      const rich = typeof html === 'function' ? await html() : html
      // Never initiate a clipboard write after an async source owner unmounts.
      if (!active()) return false
      await writer(raw, rich)
    } catch (error) {
      if (!active()) return false
      setState('error')
      scheduleReset(Math.max(resetAfterMs, 2200))
      // Owner callbacks do not alter the actual clipboard receipt.
      try { onError?.(error) } catch { /* caller presentation callback */ }
      return false
    } finally {
      if (active()) {
        inflightRef.current = false
        setPending(false)
      }
    }
    if (!active()) return false
    setState('copied')
    scheduleReset(resetAfterMs)
    try { onCopy?.(raw) } catch { /* caller presentation callback */ }
    return true
  }

  return { state, pending, copy }
}
