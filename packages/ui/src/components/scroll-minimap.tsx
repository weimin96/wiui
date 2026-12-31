import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { useUIOptions } from './provider.js'

export type ScrollMinimapSection = {
  id: string
  label: string
}

export type ScrollMinimapProps = {
  /** Scrollable container containing targets marked with data-minimap-section={id}. */
  containerRef: RefObject<HTMLElement | null>
  sections: ScrollMinimapSection[]
  /** Accessible name for the minimap navigation. */
  label?: string
  /** Rail height in CSS pixels. */
  height?: number
  /** Offset from the container top used to determine the active section. */
  offset?: number
  className?: string
}

type MinimapView = {
  markers: Array<{ id: string; pct: number }>
  activeId: string
}

function findTarget(container: HTMLElement, id: string): HTMLElement | null {
  const attr = id.replace(/"/g, '\\"')
  const matches = container.querySelectorAll<HTMLElement>(
    `[data-minimap-section="${attr}"], [id="${attr}"]`,
  )
  for (const match of Array.from(matches)) {
    if (container.contains(match)) return match
  }
  return null
}

export function ScrollMinimap({
  containerRef,
  sections,
  label,
  height = 200,
  offset = 24,
  className,
}: ScrollMinimapProps) {
  const text = useText()
  const resolvedLabel = label ?? text('contentNavigation')
  const { motion } = useUIOptions()
  const [view, setView] = useState<MinimapView>({ markers: [], activeId: '' })
  const ringTimersRef = useRef<Map<HTMLElement, ReturnType<typeof setTimeout>>>(new Map())
  const reduced =
    motion === 'reduced' ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let raf = 0
    const measure = () => {
      raf = 0
      const containerRect = container.getBoundingClientRect()
      const scrollHeight = Math.max(1, container.scrollHeight)
      const markers: Array<{ id: string; pct: number }> = []
      let activeId = ''
      const probe = container.scrollTop + offset
      for (const section of sections) {
        const target = findTarget(container, section.id)
        if (!target) continue
        const rect = target.getBoundingClientRect()
        const top = rect.top - containerRect.top + container.scrollTop
        const pct = Math.max(0, Math.min(100, (top / scrollHeight) * 100))
        markers.push({ id: section.id, pct })
        if (top <= probe + 1) activeId = section.id
      }
      if (!activeId && markers.length > 0) activeId = markers[0]!.id
      setView(prev => {
        const same =
          prev.activeId === activeId &&
          prev.markers.length === markers.length &&
          prev.markers.every(
            (marker, index) =>
              marker.id === markers[index]?.id &&
              Math.abs(marker.pct - (markers[index]?.pct ?? Number.NaN)) < 0.25,
          )
        return same ? prev : { activeId, markers }
      })
    }
    const schedule = () => {
      if (raf) return
      raf = requestAnimationFrame(measure)
    }
    schedule()
    container.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(schedule)
      resizeObserver.observe(container)
      if (container.firstElementChild) resizeObserver.observe(container.firstElementChild)
    }
    let mutationObserver: MutationObserver | null = null
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(schedule)
      mutationObserver.observe(container, {
        childList: true,
        subtree: true,
        characterData: true,
      })
    }
    return () => {
      cancelAnimationFrame(raf)
      container.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      resizeObserver?.disconnect()
      mutationObserver?.disconnect()
    }
  }, [containerRef, sections, offset])

  useEffect(() => {
    const timers = ringTimersRef.current
    return () => {
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  }, [])

  const jumpTo = (id: string) => {
    const container = containerRef.current
    if (!container) return
    const target = findTarget(container, id)
    if (!target) return
    const containerRect = container.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const top = container.scrollTop + targetRect.top - containerRect.top - offset
    const nextTop = Math.max(0, top)
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ top: nextTop, behavior: reduced ? 'auto' : 'smooth' })
    } else {
      container.scrollTop = nextTop
    }
    setView(prev => (prev.activeId === id ? prev : { ...prev, activeId: id }))

    target.classList.remove('wii-minimap-focus-ring')
    // Restart the highlight when clicking the same target repeatedly.
    void target.offsetWidth
    target.classList.add('wii-minimap-focus-ring')
    const previous = ringTimersRef.current.get(target)
    if (previous) clearTimeout(previous)
    const timer = setTimeout(() => {
      target.classList.remove('wii-minimap-focus-ring')
      ringTimersRef.current.delete(target)
    }, reduced ? 650 : 950)
    ringTimersRef.current.set(target, timer)
  }

  return (
    <nav
      aria-label={resolvedLabel}
      data-wii-scroll-minimap=""
      className={cn('wii-minimap', className)}
      style={{ height: `${height}px` }}
    >
      <span className="wii-minimap-track" aria-hidden="true" />
      {view.markers.map(marker => {
        const section = sections.find(item => item.id === marker.id)
        const title = section?.label ?? marker.id
        const active = marker.id === view.activeId
        return (
          <button
            key={marker.id}
            type="button"
            className="wii-minimap-marker"
            style={{ top: `calc(5px + (100% - 10px) * ${(marker.pct / 100).toFixed(4)})` } as CSSProperties}
            aria-label={text('jumpTo', title)}
            aria-current={active ? 'true' : undefined}
            data-active={active ? '' : undefined}
            onClick={() => jumpTo(marker.id)}
          >
            <span className="wii-minimap-tick" aria-hidden="true" />
            <span className="wii-minimap-label" aria-hidden="true">
              {title}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
