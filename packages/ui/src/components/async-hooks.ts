import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clampValidPage } from './data-table.js'
import { useText } from './locale.js'

/* -------------------------------------------------------------------------- */
/* 1. useLatestAsync — Request cancellation & stale response discarding       */
/* -------------------------------------------------------------------------- */

export type LatestAsyncState<T> = {
  data: T | undefined
  error: Error | null
  loading: boolean
  /** Execute an async task; cancels any in-flight prior task and ignores stale settlements. */
  run: (task: (signal: AbortSignal) => Promise<T>) => Promise<T | undefined>
  /** Abort the currently active request (if any) and clear loading state. */
  cancel: () => void
  /** Abort active request and reset state back to initialValue. */
  reset: (nextData?: T) => void
}

export function useLatestAsync<T>(initialValue?: T): LatestAsyncState<T> {
  const text = useText()
  const [data, setData] = useState<T | undefined>(initialValue)
  const [error, setError] = useState<Error | null>(null)
  const [loading, setLoading] = useState(false)
  const generationRef = useRef(0)
  const abortRef = useRef<AbortController | null>(null)

  const cancel = useCallback(() => {
    generationRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
    setLoading(false)
  }, [])

  const reset = useCallback(
    (nextData?: T) => {
      cancel()
      setData(nextData ?? initialValue)
      setError(null)
    },
    [cancel, initialValue],
  )

  const run = useCallback(async (task: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const generation = ++generationRef.current
    setLoading(true)
    setError(null)
    try {
      const result = await task(controller.signal)
      if (generation !== generationRef.current || controller.signal.aborted) {
        return undefined
      }
      setData(result)
      setLoading(false)
      return result
    } catch (err) {
      if (generation !== generationRef.current || controller.signal.aborted) {
        return undefined
      }
      const normalized = err instanceof Error ? err : new Error(String(err || text('requestFailed')))
      setError(normalized)
      setLoading(false)
      return undefined
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
    }
  }, [text])

  useEffect(
    () => () => {
      generationRef.current += 1
      abortRef.current?.abort()
      abortRef.current = null
    },
    [],
  )

  return { data, error, loading, run, cancel, reset }
}

/* -------------------------------------------------------------------------- */
/* 2. useOptimisticAction — Optimistic update with automatic rollback         */
/* -------------------------------------------------------------------------- */

export type OptimisticActionState<T> = {
  value: T
  pending: boolean
  error: Error | null
  /** Apply optimistic state immediately; automatically rolls back to snapshot if commit rejects. */
  mutate: (
    optimisticValue: T | ((prev: T) => T),
    commit: (nextValue: T, signal: AbortSignal) => Promise<T | void>,
  ) => Promise<boolean>
  /** Replace the committed state directly (e.g. from server sync). */
  setValue: (next: T) => void
  /** Clear the last error without altering value. */
  clearError: () => void
}

export function useOptimisticAction<T>(initialValue: T): OptimisticActionState<T> {
  const text = useText()
  const [value, setValueState] = useState<T>(initialValue)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const valueRef = useRef<T>(initialValue)
  const generationRef = useRef(0)
  const abortRef = useRef<AbortController | null>(null)

  const setValue = useCallback((next: T) => {
    valueRef.current = next
    setValueState(next)
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const mutate = useCallback(
    async (
      optimisticValue: T | ((prev: T) => T),
      commit: (nextValue: T, signal: AbortSignal) => Promise<T | void>,
    ): Promise<boolean> => {
      const snapshot = valueRef.current
      const next =
        typeof optimisticValue === 'function'
          ? (optimisticValue as (prev: T) => T)(snapshot)
          : optimisticValue

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      const generation = ++generationRef.current

      valueRef.current = next
      setValueState(next)
      setPending(true)
      setError(null)

      try {
        const confirmed = await commit(next, controller.signal)
        if (generation !== generationRef.current || controller.signal.aborted) {
          return false
        }
        if (confirmed !== undefined) {
          valueRef.current = confirmed
          setValueState(confirmed)
        }
        setPending(false)
        return true
      } catch (err) {
        if (generation !== generationRef.current || controller.signal.aborted) {
          return false
        }
        valueRef.current = snapshot
        setValueState(snapshot)
        setError(err instanceof Error ? err : new Error(String(err || text('actionFailedRolledBack'))))
        setPending(false)
        return false
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null
        }
      }
    },
    [text],
  )

  useEffect(
    () => () => {
      generationRef.current += 1
      abortRef.current?.abort()
      abortRef.current = null
    },
    [],
  )

  return { value, pending, error, mutate, setValue, clearError }
}

/* -------------------------------------------------------------------------- */
/* 3. useIdempotentAction — Duplicate-submit protection & idempotency keys    */
/* -------------------------------------------------------------------------- */

export type IdempotentActionOptions = {
  /** Custom key generator; defaults to crypto.randomUUID when available. */
  createKey?: () => string
}

export type IdempotentActionResult<Payload, Result> = {
  pending: boolean
  error: Error | null
  idempotencyKey: string | null
  /** Execute action once while in-flight; reuses key on retry of unchanged payload. */
  execute: (
    payload: Payload,
    runner: (payload: Payload, helpers: { idempotencyKey: string; signal: AbortSignal }) => Promise<Result>,
  ) => Promise<Result | undefined>
  cancel: () => void
  clearError: () => void
}

function defaultIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function useIdempotentAction<Payload = unknown, Result = void>(
  options?: IdempotentActionOptions,
): IdempotentActionResult<Payload, Result> {
  const text = useText()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null)
  const inFlightRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)
  const lastKeyRef = useRef<{ fingerprint: string; key: string } | null>(null)
  const createKeyRef = useRef(options?.createKey)

  useEffect(() => {
    createKeyRef.current = options?.createKey
  }, [options?.createKey])

  const cancel = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    inFlightRef.current = false
    setPending(false)
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const execute = useCallback(
    async (
      payload: Payload,
      runner: (payload: Payload, helpers: { idempotencyKey: string; signal: AbortSignal }) => Promise<Result>,
    ): Promise<Result | undefined> => {
      if (inFlightRef.current) return undefined
      inFlightRef.current = true
      setPending(true)
      setError(null)

      const fingerprint = JSON.stringify(payload)
      if (!lastKeyRef.current || lastKeyRef.current.fingerprint !== fingerprint) {
        const nextKey = createKeyRef.current?.() ?? defaultIdempotencyKey()
        lastKeyRef.current = { fingerprint, key: nextKey }
      }
      const key = lastKeyRef.current.key
      setIdempotencyKey(key)

      const controller = new AbortController()
      abortRef.current = controller

      try {
        const result = await runner(payload, { idempotencyKey: key, signal: controller.signal })
        if (controller.signal.aborted) return undefined
        lastKeyRef.current = null
        return result
      } catch (err) {
        if (controller.signal.aborted) return undefined
        setError(err instanceof Error ? err : new Error(String(err || text('submitFailedShort'))))
        return undefined
      } finally {
        if (abortRef.current === controller) abortRef.current = null
        inFlightRef.current = false
        setPending(false)
      }
    },
    [text],
  )

  useEffect(
    () => () => {
      abortRef.current?.abort()
      abortRef.current = null
      inFlightRef.current = false
    },
    [],
  )

  return { pending, error, idempotencyKey, execute, cancel, clearError }
}

/* -------------------------------------------------------------------------- */
/* 4. useAsyncDialog — Async dialog close guard & draft preservation          */
/* -------------------------------------------------------------------------- */

export type AsyncDialogState = {
  open: boolean
  submitting: boolean
  error: string | null
  openDialog: () => void
  /** Requests closing the dialog; blocked while submitting unless force=true. */
  requestClose: (force?: boolean) => boolean
  /** Compatible directly with Dialog.Root onOpenChange. */
  onOpenChange: (nextOpen: boolean) => void
  /** Runs async submit; closes on success, stays open with error preserved on failure. */
  submit: (task: (signal: AbortSignal) => Promise<void>) => Promise<boolean>
  clearError: () => void
}

export function useAsyncDialog(initialOpen = false): AsyncDialogState {
  const text = useText()
  const [open, setOpen] = useState(initialOpen)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submittingRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)

  const openDialog = useCallback(() => {
    setError(null)
    setOpen(true)
  }, [])

  const requestClose = useCallback((force = false): boolean => {
    if (submittingRef.current && !force) return false
    if (force && abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
      submittingRef.current = false
      setSubmitting(false)
    }
    setError(null)
    setOpen(false)
    return true
  }, [])

  const onOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) openDialog()
      else requestClose(false)
    },
    [openDialog, requestClose],
  )

  const submit = useCallback(async (task: (signal: AbortSignal) => Promise<void>): Promise<boolean> => {
    if (submittingRef.current) return false
    submittingRef.current = true
    setSubmitting(true)
    setError(null)
    const controller = new AbortController()
    abortRef.current = controller
    try {
      await task(controller.signal)
      if (controller.signal.aborted) return false
      setOpen(false)
      return true
    } catch (err) {
      if (controller.signal.aborted) return false
      setError(err instanceof Error && err.message ? err.message : text('saveFailedRetry'))
      return false
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      submittingRef.current = false
      setSubmitting(false)
    }
  }, [text])

  const clearError = useCallback(() => setError(null), [])

  useEffect(
    () => () => {
      abortRef.current?.abort()
      abortRef.current = null
      submittingRef.current = false
    },
    [],
  )

  return { open, submitting, error, openDialog, requestClose, onOpenChange, submit, clearError }
}

/* -------------------------------------------------------------------------- */
/* 5. usePaginatedState — Pagination clamping & filter-change recovery        */
/* -------------------------------------------------------------------------- */

export type PaginatedStateOptions = {
  total: number
  initialPage?: number
  initialPageSize?: number
  /** Any filter/search signature; when it changes, page resets to 1 automatically. */
  filterKey?: string
}

export type PaginatedState = {
  page: number
  pageSize: number
  totalPages: number
  setPage: (nextPage: number) => void
  setPageSize: (nextSize: number) => void
}

export function usePaginatedState({
  total,
  initialPage = 1,
  initialPageSize = 20,
  filterKey = '',
}: PaginatedStateOptions): PaginatedState {
  const [rawPage, setRawPage] = useState(initialPage)
  const [pageSize, setPageSizeState] = useState(Math.max(1, initialPageSize))
  const [lastFilterKey, setLastFilterKey] = useState(filterKey)

  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey)
    if (rawPage !== 1) setRawPage(1)
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const page = clampValidPage(rawPage, total, pageSize)

  const setPage = useCallback(
    (nextPage: number) => {
      setRawPage(clampValidPage(nextPage, total, pageSize))
    },
    [total, pageSize],
  )

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(Math.max(1, nextSize))
    setRawPage(1)
  }, [])

  return { page, pageSize, totalPages, setPage, setPageSize }
}

/* -------------------------------------------------------------------------- */
/* 6. useScopedState — Cross-workspace state isolation                        */
/* -------------------------------------------------------------------------- */

export type ScopedStateTuple<T> = [
  T,
  (next: T | ((prev: T) => T)) => void,
  { resetScope: () => void; clearAllScopes: () => void },
]

export function useScopedState<T>(
  scopeKey: string,
  initialValue: T | (() => T),
): ScopedStateTuple<T> {
  const resolveInitial = useCallback(
    () => (typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const [store, setStore] = useState<Record<string, T>>(() => ({
    [scopeKey]: resolveInitial(),
  }))

  const hasScope = Object.prototype.hasOwnProperty.call(store, scopeKey)
  const currentValue = hasScope ? store[scopeKey]! : resolveInitial()

  const setScopedValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      setStore(prev => {
        const base = Object.prototype.hasOwnProperty.call(prev, scopeKey)
          ? prev[scopeKey]!
          : resolveInitial()
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(base) : next
        return { ...prev, [scopeKey]: resolved }
      })
    },
    [scopeKey, resolveInitial],
  )

  const resetScope = useCallback(() => {
    setStore(prev => ({ ...prev, [scopeKey]: resolveInitial() }))
  }, [scopeKey, resolveInitial])

  const clearAllScopes = useCallback(() => {
    setStore({ [scopeKey]: resolveInitial() })
  }, [scopeKey, resolveInitial])

  const actions = useMemo(() => ({ resetScope, clearAllScopes }), [resetScope, clearAllScopes])

  return [currentValue, setScopedValue, actions]
}
