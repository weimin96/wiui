import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { Button } from './button.js'
import { IconButton } from './icon-button.js'
import { cn } from './cn.js'
import { isPrimaryPointerDown } from './interaction-helpers.js'
import { useText } from './locale.js'
import { UIPortal, useUIOptions } from './provider.js'

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger' | 'loading'

export type ToastAction = {
  label: string
  onClick: () => void
}

export type ToastOptions = {
  id?: string
  taskId?: string
  dedupeKey?: string
  title: string
  description?: string
  variant?: ToastVariant
  duration?: number
  persistent?: boolean
  action?: ToastAction
}

export type ToastItem = {
  id: string
  taskId?: string
  dedupeKey?: string
  title: string
  description?: string
  variant: ToastVariant
  duration: number
  remainingMs: number
  persistent: boolean
  count: number
  createdAt: number
  updatedAt: number
  action?: ToastAction
}

export type ToastController = {
  show: (options: ToastOptions) => string
  update: (idOrTaskId: string, patch: Partial<Omit<ToastOptions, 'id'>>) => boolean
  dismiss: (idOrTaskId: string) => void
  dismissAll: () => void
}

function ToastIcon({ variant }: { variant: ToastVariant }) {
  const line = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  return (
    <span className="wii-toast-icon" aria-hidden="true">
      {variant === 'success' && (
        <svg viewBox="0 0 16 16" {...line}><path d="m3.6 8.3 2.9 2.9 5.9-6.2" /></svg>
      )}
      {variant === 'danger' && (
        <svg viewBox="0 0 16 16" {...line}><path d="M8 4.1v4.5" /><path d="M8 11.3h.01" /></svg>
      )}
      {variant === 'warning' && (
        <svg viewBox="0 0 16 16" {...line}><path d="M8 2.9 14 12.6H2L8 2.9Z" /><path d="M8 6.5v2.8" /><path d="M8 11.3h.01" /></svg>
      )}
      {variant === 'loading' && (
        <svg viewBox="0 0 16 16" {...line} className="wii-toast-icon-spin">
          <circle cx="8" cy="8" r="5" strokeOpacity="0.25" /><path d="M13 8a5 5 0 0 0-5-5" />
        </svg>
      )}
      {variant === 'info' && (
        <svg viewBox="0 0 16 16" {...line}><circle cx="8" cy="8" r="5.4" /><path d="M8 7.4v3.3" /><path d="M8 4.9h.01" /></svg>
      )}
    </span>
  )
}

const ToastContext = createContext<ToastController | null>(null)

export function useToast(): ToastController {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used inside Toast.Provider')
  }
  return ctx
}

export type ToastProviderProps = {
  children: ReactNode
  maxVisible?: number
  defaultDuration?: number
  dedupeWindowMs?: number
  stacked?: boolean
}

export type ToastViewportProps = ComponentPropsWithRef<'div'> & {
  /** Responsive preserves the default mobile top placement; bottom-end stays at the bottom. */
  placement?: 'responsive' | 'bottom-end'
}

/** Floating viewport for an application-managed notification queue. */
function ToastViewport({ children, className, placement = 'responsive', ...props }: ToastViewportProps) {
  const text = useText()
  return (
    <UIPortal>
      <div
        aria-label={text('notificationList')}
        {...props}
        data-wii-toast-viewport=""
        data-controlled=""
        data-placement={placement}
        className={cn('wii-toast-viewport', className)}
      >
        {children}
      </div>
    </UIPortal>
  )
}

export type ToastNotificationProps = Omit<ComponentPropsWithRef<'div'>, 'title'> & {
  title: ReactNode
  /** Optional native hover title; not a replacement for accessible content. */
  tooltip?: string
  description?: ReactNode
  variant?: ToastVariant
  count?: number
  actions?: ReactNode
  /** Optional manual dismissal; the caller owns visibility and all timing. */
  onDismiss?: () => void
  /** Accessible name of the built-in dismiss button; defaults to the localized close notification label. */
  dismissLabel?: string
}

/** Presentational notification. Never expires, queues or dismisses itself. */
function ToastNotification({
  title, tooltip, description, variant = 'info', count = 1, actions, onDismiss, dismissLabel,
  children, className, onKeyDown, ...props
}: ToastNotificationProps) {
  const text = useText()
  const isAlert = variant === 'danger'
  return (
    <div
      role={isAlert ? 'alert' : 'status'}
      aria-live={isAlert ? 'assertive' : 'polite'}
      aria-atomic="true"
      data-state="open"
      {...props}
      title={tooltip}
      data-wii-toast=""
      data-variant={variant}
      className={cn('wii-toast', className)}
      onKeyDown={event => {
        onKeyDown?.(event)
        if (onDismiss && event.key === 'Escape' && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          event.preventDefault()
          event.stopPropagation()
          onDismiss()
        }
      }}
    >
      <ToastIcon variant={variant} />
      <div className="wii-toast-body">
        <div className="wii-toast-title-row">
          <span className="wii-toast-title">{title}</span>
          {count > 1 && <span className="wii-toast-count" data-testid="toast-count">×{count}</span>}
        </div>
        {typeof description === 'string' && description !== '' ? <p className="wii-toast-description">{description}</p>
          : description != null && typeof description !== 'boolean' && description !== '' ? <div className="wii-toast-description">{description}</div> : null}
        {children != null && typeof children !== 'boolean' && <div className="wii-toast-description">{children}</div>}
      </div>
      {(actions != null || onDismiss) && (
        <div className="wii-toast-actions">
          {actions}
          {onDismiss && (
            <IconButton variant="ghost" size="xs" data-wii-toast-dismiss="" aria-label={dismissLabel?.trim() || text('closeNotification')} onClick={onDismiss}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </IconButton>
          )}
        </div>
      )}
    </div>
  )
}

const STACK_PEEK_PX = 30
const EXIT_FALLBACK_MS = 190

type DragAxis = 'x' | 'y' | null

function ToastCard({
  item,
  stackIndex,
  stackedCollapsed,
  marginTopPx,
  onHeightChange,
  onDismiss,
  onPauseChange,
  registerSlot,
}: {
  item: ToastItem
  stackIndex: number
  stackedCollapsed: boolean
  marginTopPx: number
  onHeightChange: (id: string, height: number) => void
  onDismiss: (id: string) => void
  onPauseChange: (id: string, reason: 'hover' | 'focus', active: boolean) => void
  registerSlot: (id: string, el: HTMLDivElement | null) => void
}) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [dragX, setDragX] = useState(0)
  const [swiping, setSwiping] = useState(false)
  const [exiting, setExiting] = useState<{ direction: -1 | 1 } | null>(null)
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dragStartRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    startedAt: number
    axis: DragAxis
    width: number
  } | null>(null)

  useEffect(() => {
    const el = cardRef.current
    if (!el) return
    const report = () => {
      const h = el.offsetHeight || Math.round(el.getBoundingClientRect().height)
      if (h > 0) onHeightChange(item.id, h)
    }
    report()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(report)
    ro.observe(el)
    return () => ro.disconnect()
  }, [item.id, item.title, item.description, onHeightChange])

  useEffect(
    () => () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current)
    },
    [],
  )

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (exiting || !isPrimaryPointerDown(event)) return
    const target = event.target as HTMLElement | null
    if (target?.closest('button, a, input, select, textarea')) return
    const width = cardRef.current?.offsetWidth || 320
    dragStartRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: Date.now(),
      axis: null,
      width,
    }
    setSwiping(true)
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Synthetic or inactive pointerId
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current
    if (!start || start.pointerId !== event.pointerId) return
    const dx = event.clientX - start.startX
    const dy = event.clientY - start.startY
    if (start.axis === null) {
      if (Math.hypot(dx, dy) < 4) return
      start.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      if (start.axis === 'x') {
        try {
          event.currentTarget.setPointerCapture?.(event.pointerId)
        } catch {
          // Synthetic pointer
        }
      }
    }
    if (start.axis !== 'x') return
    setDragX(dx)
  }

  const beginExit = (direction: -1 | 1) => {
    setExiting({ direction })
    const travel = (cardRef.current?.offsetWidth || 360) + 48
    setDragX(direction * travel)
    const reduce =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const delay = reduce ? 0 : EXIT_FALLBACK_MS
    exitTimerRef.current = setTimeout(() => onDismiss(item.id), delay)
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current
    if (!start || start.pointerId !== event.pointerId) return
    dragStartRef.current = null
    setSwiping(false)
    if (start.axis !== 'x') {
      setDragX(0)
      return
    }
    const dx = event.clientX - start.startX
    const distance = Math.abs(dx)
    const elapsed = Math.max(1, Date.now() - start.startedAt)
    const velocity = distance / elapsed
    if (distance >= 84 || (distance >= 32 && velocity >= 0.45)) {
      beginExit(dx >= 0 ? 1 : -1)
    } else {
      setDragX(0)
    }
  }

  const handlePointerCancel = () => {
    dragStartRef.current = null
    setSwiping(false)
    if (!exiting) setDragX(0)
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (!exiting) onDismiss(item.id)
    }
  }

  const stackScale = Math.max(0.88, 1 - stackIndex * 0.05)
  const transformParts: string[] = []
  if (dragX !== 0) transformParts.push(`translateX(${dragX}px)`)
  if (stackedCollapsed && stackIndex > 0) transformParts.push(`scale(${stackScale})`)

  const opacity =
    dragX !== 0 ? Math.max(0.2, 1 - Math.abs(dragX) / 190) : undefined

  return (
    <div
      ref={node => {
        registerSlot(item.id, node)
      }}
      className="wii-toast-slot"
      data-toast-slot-id={item.id}
      data-stack-index={stackIndex}
      data-expanded={stackedCollapsed ? 'false' : 'true'}
      style={{ marginTop: `${marginTopPx}px` }}
    >
      <ToastNotification
        ref={cardRef}
        title={item.title}
        description={item.description}
        variant={item.variant}
        count={item.count}
        onDismiss={() => onDismiss(item.id)}
        actions={item.action && (
          <Button className="wii-toast-action-btn" variant="outline" size="sm" onClick={() => item.action?.onClick()}>
            {item.action.label}
          </Button>
        )}
        data-toast-id={item.id}
        data-state={exiting ? 'exiting' : 'open'}
        data-swiping={swiping && dragX !== 0 ? '' : undefined}
        data-stack-index={stackIndex}
        style={{
          transform: transformParts.length > 0 ? transformParts.join(' ') : undefined,
          opacity,
          transition: exiting
            ? `transform ${EXIT_FALLBACK_MS}ms cubic-bezier(0.4, 0, 1, 1), opacity ${EXIT_FALLBACK_MS}ms ease`
            : undefined,
        }}
        onPointerEnter={() => onPauseChange(item.id, 'hover', true)}
        onPointerLeave={() => onPauseChange(item.id, 'hover', false)}
        onFocusCapture={() => onPauseChange(item.id, 'focus', true)}
        onBlurCapture={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            onPauseChange(item.id, 'focus', false)
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={handleKeyDown}
      />
    </div>
  )
}

function ToastProvider({
  children,
  maxVisible = 3,
  defaultDuration = 5000,
  dedupeWindowMs = 2000,
  stacked = false,
}: ToastProviderProps) {
  const text = useText()
  const [items, setItems] = useState<ToastItem[]>([])
  const [stackExpanded, setStackExpanded] = useState(false)
  const [heights, setHeights] = useState<Record<string, number>>({})
  const { motion } = useUIOptions()
  const slotRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const previousRectsRef = useRef<Map<string, DOMRect> | null>(null)
  const flipRafRef = useRef<number | null>(null)

  const capturePositions = useCallback(() => {
    const next = new Map<string, DOMRect>()
    for (const [id, el] of slotRefs.current) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 || rect.height > 0) next.set(id, rect)
    }
    previousRectsRef.current = next
  }, [])

  const registerSlot = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) slotRefs.current.set(id, el)
    else slotRefs.current.delete(id)
  }, [])

  const handleHeightChange = useCallback((id: string, height: number) => {
    setHeights(prev => (prev[id] === height ? prev : { ...prev, [id]: height }))
  }, [])
  const seqRef = useRef(0)
  const dismissedRef = useRef<Set<string>>(new Set())
  const pauseReasonsRef = useRef<Map<string, Set<'hover' | 'focus'>>>(new Map())
  const timersRef = useRef<Map<string, { timer: ReturnType<typeof setTimeout>; startedAt: number; remaining: number }>>(
    new Map(),
  )
  const hiddenRef = useRef(typeof document !== 'undefined' && document.visibilityState === 'hidden')
  const itemsRef = useRef<ToastItem[]>(items)
  const commitItems = useCallback(
    (updater: (prev: ToastItem[]) => ToastItem[]) => {
      capturePositions()
      const next = updater(itemsRef.current)
      itemsRef.current = next
      setItems(next)
    },
    [capturePositions],
  )

  // FLIP surviving slots after removals/reorders so stack gaps close smoothly.
  useLayoutEffect(() => {
    const previous = previousRectsRef.current
    previousRectsRef.current = null
    if (!previous) return
    const reduce =
      motion === 'reduced' ||
      (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    if (reduce) return
    for (const [id, el] of slotRefs.current) {
      const before = previous.get(id)
      if (!before || typeof el.animate !== 'function') continue
      const after = el.getBoundingClientRect()
      const dy = before.top - after.top
      const dx = before.left - after.left
      if (Math.abs(dy) < 1 && Math.abs(dx) < 1) continue
      el.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0)` },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: 260,
          easing: 'cubic-bezier(0.2, 0, 0, 1)',
        },
      )
    }
  }, [items, motion])

  useEffect(
    () => () => {
      if (flipRafRef.current !== null) cancelAnimationFrame(flipRafRef.current)
    },
    [],
  )

  const clearTimer = useCallback((id: string) => {
    const entry = timersRef.current.get(id)
    if (entry) {
      clearTimeout(entry.timer)
      timersRef.current.delete(id)
    }
  }, [])

  const isVisibleItem = useCallback(
    (id: string) => {
      const visibleSlice = itemsRef.current.slice(-maxVisible)
      return visibleSlice.some(t => t.id === id)
    },
    [maxVisible],
  )

  const isPaused = useCallback(
    (id: string) => {
      if (hiddenRef.current) return true
      if (!isVisibleItem(id)) return true
      const reasons = pauseReasonsRef.current.get(id)
      return Boolean(reasons && reasons.size > 0)
    },
    [isVisibleItem],
  )

  const recordDismissed = useCallback((key: string) => {
    dismissedRef.current.add(key)
    if (dismissedRef.current.size > 200) {
      const first = dismissedRef.current.values().next().value
      if (first !== undefined) dismissedRef.current.delete(first)
    }
  }, [])

  const dismiss = useCallback(
    (idOrTaskId: string) => {
      recordDismissed(idOrTaskId)
      let removedId: string | null = null
      commitItems(prev => {
        const target = prev.find(t => t.id === idOrTaskId || t.taskId === idOrTaskId)
        if (target) {
          removedId = target.id
          recordDismissed(target.id)
          if (target.taskId) recordDismissed(target.taskId)
          clearTimer(target.id)
          pauseReasonsRef.current.delete(target.id)
        }
        return prev.filter(t => t.id !== idOrTaskId && t.taskId !== idOrTaskId)
      })
      if (removedId) {
        const idToClean = removedId
        setHeights(prev => {
          if (!(idToClean in prev)) return prev
          const next = { ...prev }
          delete next[idToClean]
          return next
        })
      }
    },
    [clearTimer, commitItems, recordDismissed],
  )

  const scheduleTimer = useCallback(
    (id: string, remainingMs: number, persistent: boolean) => {
      clearTimer(id)
      if (persistent || !Number.isFinite(remainingMs) || remainingMs <= 0) return
      if (isPaused(id)) return
      const startedAt = Date.now()
      const timer = setTimeout(() => {
        timersRef.current.delete(id)
        dismiss(id)
      }, remainingMs)
      timersRef.current.set(id, { timer, startedAt, remaining: remainingMs })
    },
    [clearTimer, isPaused, dismiss],
  )

  const pauseItem = useCallback(
    (id: string) => {
      const entry = timersRef.current.get(id)
      if (!entry) return
      const elapsed = Date.now() - entry.startedAt
      const remaining = Math.max(0, entry.remaining - elapsed)
      clearTimeout(entry.timer)
      timersRef.current.delete(id)
      commitItems(prev =>
        prev.map(item => (item.id === id ? { ...item, remainingMs: remaining } : item)),
      )
    },
    [commitItems],
  )

  const resumeItem = useCallback(
    (id: string) => {
      if (isPaused(id)) return
      const item = itemsRef.current.find(t => t.id === id)
      if (!item || item.persistent) return
      scheduleTimer(item.id, item.remainingMs, item.persistent)
    },
    [isPaused, scheduleTimer],
  )

  const handlePauseChange = useCallback(
    (id: string, reason: 'hover' | 'focus', active: boolean) => {
      let set = pauseReasonsRef.current.get(id)
      if (!set) {
        set = new Set()
        pauseReasonsRef.current.set(id, set)
      }
      if (active) {
        if (!set.has(reason)) {
          set.add(reason)
          pauseItem(id)
        }
      } else {
        set.delete(reason)
        if (set.size === 0) {
          resumeItem(id)
        }
      }
    },
    [pauseItem, resumeItem],
  )

  useEffect(() => {
    if (typeof document === 'undefined') return
    const onVisibilityChange = () => {
      const hidden = document.visibilityState === 'hidden'
      hiddenRef.current = hidden
      if (hidden) {
        for (const item of itemsRef.current) {
          pauseItem(item.id)
        }
      } else {
        for (const item of itemsRef.current) {
          resumeItem(item.id)
        }
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [pauseItem, resumeItem])

  // Sync visibility-based timers: pause off-screen queued items, resume items entering visible window
  useEffect(() => {
    const visibleSet = new Set(items.slice(-maxVisible).map(t => t.id))
    for (const item of items) {
      if (visibleSet.has(item.id)) {
        if (!timersRef.current.has(item.id)) {
          resumeItem(item.id)
        }
      } else if (timersRef.current.has(item.id)) {
        pauseItem(item.id)
      }
    }
  }, [items, maxVisible, pauseItem, resumeItem])

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const entry of timers.values()) {
        clearTimeout(entry.timer)
      }
      timers.clear()
    }
  }, [])

  const show = useCallback(
    (options: ToastOptions): string => {
      const now = Date.now()
      const variant = options.variant ?? 'info'
      const persistent = options.persistent ?? (variant === 'loading' || options.duration === Infinity)
      const duration = persistent ? Infinity : (options.duration ?? defaultDuration)

      // Deduplicate matching dedupeKey within dedupeWindowMs
      if (options.dedupeKey) {
        const existing = itemsRef.current.find(
          item => item.dedupeKey === options.dedupeKey && now - item.updatedAt <= dedupeWindowMs,
        )
        if (existing) {
          const updated: ToastItem = {
            ...existing,
            title: options.title,
            description: options.description ?? existing.description,
            variant,
            duration,
            remainingMs: duration,
            persistent,
            count: existing.count + 1,
            updatedAt: now,
            action: options.action ?? existing.action,
          }
          commitItems(prev => prev.map(t => (t.id === existing.id ? updated : t)))
          scheduleTimer(existing.id, duration, persistent)
          return existing.id
        }
      }

      const id = options.id ?? options.taskId ?? `wii-toast-${++seqRef.current}`
      dismissedRef.current.delete(id)
      if (options.taskId) dismissedRef.current.delete(options.taskId)

      const next: ToastItem = {
        id,
        taskId: options.taskId,
        dedupeKey: options.dedupeKey,
        title: options.title,
        description: options.description,
        variant,
        duration,
        remainingMs: duration,
        persistent,
        count: 1,
        createdAt: now,
        updatedAt: now,
        action: options.action,
      }

      commitItems(prev => {
        const filtered = prev.filter(t => t.id !== id)
        return [...filtered, next]
      })
      scheduleTimer(id, duration, persistent)
      return id
    },
    [defaultDuration, dedupeWindowMs, scheduleTimer, commitItems],
  )

  const update = useCallback(
    (idOrTaskId: string, patch: Partial<Omit<ToastOptions, 'id'>>): boolean => {
      if (dismissedRef.current.has(idOrTaskId)) {
        return false
      }
      const existing = itemsRef.current.find(t => t.id === idOrTaskId || t.taskId === idOrTaskId)
      if (!existing) {
        return false
      }
      const nextVariant = patch.variant ?? existing.variant
      const nextPersistent =
        patch.persistent ??
        (patch.duration === Infinity ? true : nextVariant === 'loading' ? true : false)
      const nextDuration = nextPersistent ? Infinity : (patch.duration ?? defaultDuration)

      const updated: ToastItem = {
        ...existing,
        title: patch.title ?? existing.title,
        description: patch.description !== undefined ? patch.description : existing.description,
        variant: nextVariant,
        duration: nextDuration,
        remainingMs: nextDuration,
        persistent: nextPersistent,
        updatedAt: Date.now(),
        action: 'action' in patch ? patch.action : existing.action,
      }
      commitItems(prev => prev.map(t => (t.id === existing.id ? updated : t)))
      scheduleTimer(existing.id, nextDuration, nextPersistent)
      return true
    },
    [defaultDuration, scheduleTimer, commitItems],
  )

  const dismissAll = useCallback(() => {
    for (const item of itemsRef.current) {
      recordDismissed(item.id)
      if (item.taskId) recordDismissed(item.taskId)
      clearTimer(item.id)
      pauseReasonsRef.current.delete(item.id)
    }
    commitItems(() => [])
    setHeights({})
  }, [clearTimer, commitItems, recordDismissed])

  const controller = useMemo<ToastController>(
    () => ({ show, update, dismiss, dismissAll }),
    [show, update, dismiss, dismissAll],
  )

  const visibleItems = items.slice(-maxVisible)
  const isStackedCollapsed = stacked && !stackExpanded && visibleItems.length > 1

  return (
    <ToastContext.Provider value={controller}>
      {children}
      {visibleItems.length > 0 && (
        <UIPortal>
          <div
            className="wii-toast-viewport"
            data-wii-toast-viewport=""
            data-stacked={stacked ? '' : undefined}
            data-expanded={!isStackedCollapsed ? 'true' : 'false'}
            aria-label={text('notificationList')}
            onPointerEnter={() => stacked && setStackExpanded(true)}
            onPointerLeave={event => {
              if (!event.currentTarget.contains(document.activeElement)) setStackExpanded(false)
            }}
            onFocusCapture={() => stacked && setStackExpanded(true)}
            onBlurCapture={event => {
              if (stacked && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setStackExpanded(event.currentTarget.matches(':hover'))
              }
            }}
          >
            {visibleItems.map((item, idx) => {
              const prevItem = idx > 0 ? visibleItems[idx - 1] : undefined
              const prevHeight = prevItem ? (heights[prevItem.id] ?? 68) : 0
              const marginTopPx =
                idx === 0
                  ? 0
                  : isStackedCollapsed
                    ? -Math.max(0, prevHeight - STACK_PEEK_PX)
                    : 10
              return (
                <ToastCard
                  key={item.id}
                  item={item}
                  stackIndex={visibleItems.length - 1 - idx}
                  stackedCollapsed={isStackedCollapsed}
                  marginTopPx={marginTopPx}
                  onHeightChange={handleHeightChange}
                  onDismiss={dismiss}
                  onPauseChange={handlePauseChange}
                  registerSlot={registerSlot}
                />
              )
            })}
          </div>
        </UIPortal>
      )}
    </ToastContext.Provider>
  )
}

export const Toast = {
  Provider: ToastProvider,
  Viewport: ToastViewport,
  Notification: ToastNotification,
}
