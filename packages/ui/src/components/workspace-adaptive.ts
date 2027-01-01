import { useEffect, useState, type RefObject } from 'react'

export type WorkspaceContainerTier = 'compact' | 'medium' | 'wide'

export type WorkspaceContainerBreakpoints = {
  /** Width (px) below which container enters `compact` mode. Default 640. */
  compact?: number
  /** Width (px) below which container enters `medium` mode. Default 1024. */
  medium?: number
}

export type AdaptiveColumnPriority = 'essential' | 'standard' | 'optional'

/**
 * Pure breakpoint classifier for workspace containers (independent of window viewport width).
 */
export function resolveWorkspaceContainerTier(
  width: number,
  breakpoints?: WorkspaceContainerBreakpoints,
): WorkspaceContainerTier {
  const compactMax = breakpoints?.compact ?? 640
  const mediumMax = breakpoints?.medium ?? 1024
  if (width > 0 && width < compactMax) return 'compact'
  if (width > 0 && width < mediumMax) return 'medium'
  return 'wide'
}

/**
 * Filters columns based on workspace container tier and column priority:
 * - `wide`: all columns visible
 * - `medium`: hides `optional` columns
 * - `compact`: keeps only `essential` columns (falls back to first column if none marked essential)
 */
export function filterAdaptiveColumns<Col extends { priority?: AdaptiveColumnPriority }>(
  columns: ReadonlyArray<Col>,
  tier: WorkspaceContainerTier,
): Col[] {
  if (tier === 'wide') return columns.slice()
  if (tier === 'medium') {
    const next = columns.filter(c => c.priority !== 'optional')
    return next.length > 0 ? next : columns.slice(0, 1)
  }
  const essential = columns.filter(c => c.priority === 'essential')
  if (essential.length > 0) return essential
  const nonOptional = columns.filter(c => c.priority !== 'optional')
  return nonOptional.length > 0 ? nonOptional.slice(0, 2) : columns.slice(0, 1)
}

/**
 * Observes a workspace container's actual pixel width via `ResizeObserver` and returns `{ width, tier }`.
 */
export function useContainerBreakpoints(
  ref: RefObject<HTMLElement | null>,
  breakpoints?: WorkspaceContainerBreakpoints,
): { width: number; tier: WorkspaceContainerTier } {
  const compactMax = breakpoints?.compact ?? 640
  const mediumMax = breakpoints?.medium ?? 1024
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = (w: number) => {
      if (w > 0) setWidth(Math.round(w))
    }
    measure(el.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(entries => {
      const entry = entries[0]
      if (entry) measure(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])

  const tier = resolveWorkspaceContainerTier(width, { compact: compactMax, medium: mediumMax })
  return { width, tier }
}
